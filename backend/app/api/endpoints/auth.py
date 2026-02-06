from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.db.session import get_db
from app.core import security
from app.core.config import settings
import os
import uuid
import shutil
from fastapi import File, UploadFile, Form
from app.models.models import Worker, WorkerUpload
from datetime import timedelta
from typing import Optional, List
from app.schemas import worker as worker_schema
from app.schemas import job as job_schema
from app.api import deps

router = APIRouter()

@router.post("/register", response_model=worker_schema.WorkerResponse)
async def register_worker(
    full_name: str = Form(...),
    phone_number: str = Form(...),
    passport_number: str = Form(...),
    email: Optional[str] = Form(None),
    cv_file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    # Check if phone number exists
    result = await db.execute(select(Worker).where(Worker.phone_number == phone_number))
    if result.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Phone number already registered"
        )
    
    # Check if passport hash exists
    p_hash = security.hash_passport(passport_number)
    result = await db.execute(select(Worker).where(Worker.passport_no_hash == p_hash))
    if result.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passport number already registered"
        )
    
    # Create worker
    new_worker = Worker(
        full_name=full_name,
        phone_number=phone_number,
        email=email if email else None,
        passport_no_enc=security.encrypt_passport(passport_number),
        passport_no_hash=p_hash,
        password_hash=security.get_password_hash(passport_number)
    )
    
    db.add(new_worker)
    await db.flush() # Get ID without committing

    # Handle CV Upload
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_ext = os.path.splitext(cv_file.filename)[1]
    unique_filename = f"{uuid.uuid4()}_{phone_number}{file_ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(cv_file.file, buffer)
    
    new_upload = WorkerUpload(
        worker_id=new_worker.id,
        original_name=cv_file.filename,
        storage_path=file_path,
        mime_type=cv_file.content_type,
        size_bytes=os.path.getsize(file_path)
    )
    db.add(new_upload)
    
    await db.commit()
    # Refresh with uploads to compute cv_url
    result = await db.execute(
        select(Worker).where(Worker.id == new_worker.id).options(selectinload(Worker.uploads))
    )
    return result.scalars().first()

@router.post("/login")
async def login_worker(
    login_in: worker_schema.WorkerLogin,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Worker).where(Worker.phone_number == login_in.phone_number))
    worker = result.scalars().first()
    
    if not worker or not security.verify_password(login_in.passport_number, worker.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid phone number or passport number",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = security.create_access_token(
        data={"sub": str(worker.id), "role": "worker"}
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=worker_schema.WorkerResponse)
async def get_me(
    current_worker: Worker = Depends(deps.get_current_worker),
    db: AsyncSession = Depends(get_db)
):
    # Eager load uploads
    result = await db.execute(
        select(Worker).where(Worker.id == current_worker.id).options(selectinload(Worker.uploads))
    )
    return result.scalars().first()

@router.put("/me", response_model=worker_schema.WorkerResponse)
async def update_profile(
    update_in: worker_schema.WorkerUpdate,
    current_worker: Worker = Depends(deps.get_current_worker),
    db: AsyncSession = Depends(get_db)
):
    if update_in.full_name:
        current_worker.full_name = update_in.full_name
    if update_in.phone_number:
        # Check uniqueness
        if update_in.phone_number != current_worker.phone_number:
            res = await db.execute(select(Worker).where(Worker.phone_number == update_in.phone_number))
            if res.scalars().first():
                raise HTTPException(400, detail="Phone number already in use")
            current_worker.phone_number = update_in.phone_number
    if update_in.email:
        current_worker.email = update_in.email
    
    if update_in.passport_number:
        p_hash = security.hash_passport(update_in.passport_number)
        if p_hash != current_worker.passport_no_hash:
            res = await db.execute(select(Worker).where(Worker.passport_no_hash == p_hash))
            if res.scalars().first():
                raise HTTPException(400, detail="Passport number already in use")
            current_worker.passport_no_hash = p_hash
            current_worker.passport_no_enc = security.encrypt_passport(update_in.passport_number)
            # If they didn't provide a new password, update the password to match the new passport
            if not update_in.new_password:
                current_worker.password_hash = security.get_password_hash(update_in.passport_number)
    
    if update_in.new_password:
        current_worker.password_hash = security.get_password_hash(update_in.new_password)
    
    await db.commit()
    await db.refresh(current_worker)
    
    # Reload with uploads
    result = await db.execute(
        select(Worker).where(Worker.id == current_worker.id).options(selectinload(Worker.uploads))
    )
    return result.scalars().first()

@router.post("/cv", response_model=worker_schema.WorkerResponse)
async def update_cv(
    cv_file: UploadFile = File(...),
    current_worker: Worker = Depends(deps.get_current_worker),
    db: AsyncSession = Depends(get_db)
):
    # Handle CV Upload
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_ext = os.path.splitext(cv_file.filename)[1]
    unique_filename = f"{uuid.uuid4()}_{current_worker.phone_number}{file_ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(cv_file.file, buffer)
    
    new_upload = WorkerUpload(
        worker_id=current_worker.id,
        original_name=cv_file.filename,
        storage_path=file_path,
        mime_type=cv_file.content_type,
        size_bytes=os.path.getsize(file_path)
    )
    db.add(new_upload)
    
    await db.commit()
    
    # Reload with uploads
    result = await db.execute(
        select(Worker).where(Worker.id == current_worker.id).options(selectinload(Worker.uploads))
    )
    return result.scalars().first()
