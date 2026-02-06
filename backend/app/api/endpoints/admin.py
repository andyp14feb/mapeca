from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_, update
from app.db.session import get_db
from app.models.models import Booking, Job, AdminUser, Worker, BookingDecision, BookingStatus, WorkStatus
from app.schemas import booking as booking_schema
from app.schemas import worker as worker_schema
from app.schemas import job as job_schema
from app.schemas import admin_management as admin_mgmt_schema
from app.api import deps
from app.core import security
from typing import List
from datetime import datetime, date
from sqlalchemy.orm import selectinload
from sqlalchemy import func

router = APIRouter()

@router.get("/workers", response_model=List[worker_schema.WorkerResponse])
async def list_workers(
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    result = await db.execute(
        select(Worker).options(selectinload(Worker.uploads)).order_by(Worker.created_at.desc())
    )
    return result.scalars().all()

@router.get("/settings", response_model=admin_mgmt_schema.GlobalSettingsResponse)
async def get_settings(
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    from app.models.models import GlobalSettings
    result = await db.execute(select(GlobalSettings).where(GlobalSettings.id == 1))
    settings = result.scalars().first()
    if not settings:
        settings = GlobalSettings(id=1)
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    
    # Fallback to defaults for any newly added NULL columns in existing rows
    settings.hero_title = settings.hero_title or "Ramadan Operations"
    settings.hero_subtitle = settings.hero_subtitle or "Simplified"
    settings.hero_description = settings.hero_description or "Join the thecompany team. Find, apply, and manage your work schedule during the holy month with ease."
    settings.feature_1_title = settings.feature_1_title or "Smart Scheduling"
    settings.feature_1_desc = settings.feature_1_desc or "Our system automatically prevents double-bookings, ensuring a fair shift distribution for everyone."
    settings.feature_2_title = settings.feature_2_title or "Self-Service"
    settings.feature_2_desc = settings.feature_2_desc or "Apply directly through our portal. No more waiting for WhatsApp confirmations to know your status."
    settings.feature_3_title = settings.feature_3_title or "Secure Access"
    settings.feature_3_desc = settings.feature_3_desc or "Your data is protected. Use your phone and passport number to access your unique worker portal."
    settings.footer_text = settings.footer_text or "© 2026 thecompany Operations. All rights reserved."

    return settings

@router.put("/settings", response_model=admin_mgmt_schema.GlobalSettingsResponse)
async def update_settings(
    settings_in: admin_mgmt_schema.GlobalSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    from app.models.models import GlobalSettings
    result = await db.execute(select(GlobalSettings).where(GlobalSettings.id == 1))
    settings = result.scalars().first()
    if not settings:
        settings = GlobalSettings(id=1)
        db.add(settings)
    
    settings.max_applied_jobs = settings_in.max_applied_jobs
    settings.max_booked_jobs = settings_in.max_booked_jobs
    
    settings.hero_title = settings_in.hero_title
    settings.hero_subtitle = settings_in.hero_subtitle
    settings.hero_description = settings_in.hero_description
    
    settings.feature_1_title = settings_in.feature_1_title
    settings.feature_1_desc = settings_in.feature_1_desc
    
    settings.feature_2_title = settings_in.feature_2_title
    settings.feature_2_desc = settings_in.feature_2_desc
    
    settings.feature_3_title = settings_in.feature_3_title
    settings.feature_3_desc = settings_in.feature_3_desc
    
    settings.footer_text = settings_in.footer_text
    
    await db.commit()
    await db.refresh(settings)
    return settings

@router.put("/profile", response_model=admin_mgmt_schema.AdminResponse)
async def update_profile(
    profile_in: admin_mgmt_schema.AdminProfileUpdate,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    if profile_in.username:
        # Check if username exists
        result = await db.execute(select(AdminUser).where(and_(AdminUser.username == profile_in.username, AdminUser.id != admin.id)))
        if result.scalars().first():
            raise HTTPException(status_code=400, detail="Username already taken")
        admin.username = profile_in.username
    
    if profile_in.email:
        # Check if email exists
        result = await db.execute(select(AdminUser).where(and_(AdminUser.email == profile_in.email, AdminUser.id != admin.id)))
        if result.scalars().first():
            raise HTTPException(status_code=400, detail="Email already taken")
        admin.email = profile_in.email
    
    if profile_in.password:
        admin.password_hash = security.get_password_hash(profile_in.password)
    
    await db.commit()
    await db.refresh(admin)
    return admin

@router.post("/create", response_model=admin_mgmt_schema.AdminResponse)
async def create_new_admin(
    admin_in: admin_mgmt_schema.AdminCreate,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    # Only superadmins can create new admins? Let's check role
    from app.models.models import AdminRole
    if admin.role != AdminRole.SUPERADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only Superadmin can create new admins")
    
    # Check if username/email exists
    result = await db.execute(select(AdminUser).where(or_(AdminUser.username == admin_in.username, AdminUser.email == admin_in.email)))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Username or email already taken")
    
    new_admin = AdminUser(
        username=admin_in.username,
        email=admin_in.email,
        password_hash=security.get_password_hash(admin_in.password),
        role=admin_in.role,
        is_active=True
    )
    db.add(new_admin)
    await db.commit()
    await db.refresh(new_admin)
    return new_admin

@router.get("/categories", response_model=List[job_schema.JobCategoryResponse])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    from app.models.models import JobCategory
    result = await db.execute(select(JobCategory).order_by(JobCategory.name.asc()))
    return result.scalars().all()

@router.post("/categories", response_model=job_schema.JobCategoryResponse)
async def create_category(
    cat_in: job_schema.JobCategoryCreate,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    from app.models.models import JobCategory
    # Check if exists
    result = await db.execute(select(JobCategory).where(JobCategory.name == cat_in.name))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Category already exists")
    
    new_cat = JobCategory(name=cat_in.name, is_active=cat_in.is_active)
    db.add(new_cat)
    await db.commit()
    await db.refresh(new_cat)
    return new_cat

@router.put("/categories/{cat_id}", response_model=job_schema.JobCategoryResponse)
async def update_category(
    cat_id: int,
    cat_in: job_schema.JobCategoryCreate,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    from app.models.models import JobCategory
    result = await db.execute(select(JobCategory).where(JobCategory.id == cat_id))
    category = result.scalars().first()
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    category.name = cat_in.name
    category.is_active = cat_in.is_active
    
    await db.commit()
    await db.refresh(category)
    return category

@router.post("/login")
async def admin_login(
    login_in: worker_schema.WorkerLogin, # Reusing login schema for simplicity
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(AdminUser).where(AdminUser.username == login_in.phone_number))
    admin = result.scalars().first()
    
    from app.core import security
    if not admin or not security.verify_password(login_in.passport_number, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = security.create_access_token(
        data={"sub": str(admin.id), "role": admin.role.value}
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.put("/bookings/{booking_id}/work-status", response_model=booking_schema.BookingResponse)
async def update_work_status(
    booking_id: int,
    work_status: WorkStatus,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    result = await db.execute(select(Booking).where(Booking.booking_id == booking_id))
    booking = result.scalars().first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    booking.work_status = work_status
    await db.commit()
    await db.refresh(booking)
    return booking

@router.put("/bookings/{booking_id}/approve", response_model=booking_schema.BookingResponse)
async def approve_booking(
    booking_id: int,
    approve_type: str, # "MAIN" or "WAITING"
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    # 1. Fetch booking with Job for locking
    result = await db.execute(select(Booking).where(Booking.booking_id == booking_id))
    booking = result.scalars().first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # 2. Lock job manually (SELECT FOR UPDATE)
    result = await db.execute(
        select(Job).where(Job.job_id == booking.job_id).with_for_update()
    )
    job = result.scalars().first()
    
    # 3. Handle different scenarios
    if booking.decision == BookingDecision.PENDING:
        # New approval
        if approve_type == "MAIN":
            if job.main_occupied >= job.main_quota:
                raise HTTPException(status_code=400, detail="Main quota full")
            job.main_occupied += 1
            booking.status = BookingStatus.MAIN
        elif approve_type == "WAITING":
            if job.waiting_occupied >= job.waiting_quota:
                raise HTTPException(status_code=400, detail="Waiting quota full")
            job.waiting_occupied += 1
            booking.status = BookingStatus.WAITING
        else:
            raise HTTPException(status_code=400, detail="Invalid approve type")
        
        booking.decision = BookingDecision.APPROVED
        booking.decided_at = datetime.utcnow()
        booking.decided_by_admin_id = admin.id
        
    elif booking.decision == BookingDecision.APPROVED and booking.status == BookingStatus.WAITING and approve_type == "MAIN":
        # Promote from WAITING to MAIN
        if job.main_occupied >= job.main_quota:
            raise HTTPException(status_code=400, detail="Main quota full")
        
        # Release waiting quota
        job.waiting_occupied = max(0, job.waiting_occupied - 1)
        # Occupy main quota
        job.main_occupied += 1
        booking.status = BookingStatus.MAIN
        
    else:
        raise HTTPException(status_code=400, detail="Invalid operation for current booking state")

    await db.commit()
    
    # Refresh with relationships loaded
    result = await db.execute(
        select(Booking)
        .where(Booking.booking_id == booking_id)
        .options(
            selectinload(Booking.worker).selectinload(Worker.uploads),
            selectinload(Booking.job)
        )
    )
    booking = result.scalars().first()
    return booking

@router.put("/bookings/{booking_id}/reject", response_model=booking_schema.BookingResponse)
async def reject_booking(
    booking_id: int,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    result = await db.execute(select(Booking).where(Booking.booking_id == booking_id))
    booking = result.scalars().first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    booking.decision = BookingDecision.REJECTED
    booking.decided_at = datetime.utcnow()
    booking.decided_by_admin_id = admin.id
    
    await db.commit()
    
    # Refresh with relationships loaded
    result = await db.execute(
        select(Booking)
        .where(Booking.booking_id == booking_id)
        .options(
            selectinload(Booking.worker).selectinload(Worker.uploads),
            selectinload(Booking.job)
        )
    )
    booking = result.scalars().first()
    return booking

@router.put("/bookings/{booking_id}/cancel", response_model=booking_schema.BookingResponse)
async def cancel_booking(
    booking_id: int,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    # 1. Fetch booking with Job for locking
    result = await db.execute(select(Booking).where(Booking.booking_id == booking_id))
    booking = result.scalars().first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking.status == BookingStatus.CANCELLED:
         raise HTTPException(status_code=400, detail="Booking already cancelled")

    # 2. If it was approved, we need to release quota
    if booking.decision == BookingDecision.APPROVED:
        result = await db.execute(
            select(Job).where(Job.job_id == booking.job_id).with_for_update()
        )
        job = result.scalars().first()
        if job:
            if booking.status == BookingStatus.MAIN:
                job.main_occupied = max(0, job.main_occupied - 1)
            elif booking.status == BookingStatus.WAITING:
                job.waiting_occupied = max(0, job.waiting_occupied - 1)

    # 3. Update booking
    booking.status = BookingStatus.CANCELLED
    # We keep the decision as it was, or maybe set to REJECTED? 
    # Usually CANCELLED is a separate status in v1.2.
    booking.cancelled_at = datetime.utcnow()
    booking.cancelled_by_admin_id = admin.id
    
    await db.commit()
    
    # Refresh with relationships loaded
    result = await db.execute(
        select(Booking)
        .where(Booking.booking_id == booking_id)
        .options(
            selectinload(Booking.worker).selectinload(Worker.uploads),
            selectinload(Booking.job)
        )
    )
    booking = result.scalars().first()
    return booking

@router.get("/jobs", response_model=admin_mgmt_schema.PaginatedJobsResponse)
async def list_admin_jobs(
    city: str | None = None,
    category: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    is_active: bool | None = None,
    min_fee: float | None = None,
    max_fee: float | None = None,
    min_transport: float | None = None,
    max_transport: float | None = None,
    sort_by: str | None = None,
    sort_dir: str | None = "asc",
    page: int = 1,
    size: int = 10,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    query = select(Job)
    
    if city and city.strip():
        query = query.where(Job.location.ilike(f"%{city}%"))
    if category and category.strip():
        query = query.where(Job.category.ilike(f"%{category}%"))
    if start_date:
        query = query.where(Job.start_date >= start_date)
    if end_date:
        query = query.where(Job.end_date <= end_date)
    if is_active is not None:
        query = query.where(Job.is_active == is_active)
    if min_fee is not None:
        query = query.where(Job.fee >= min_fee)
    if max_fee is not None:
        query = query.where(Job.fee <= max_fee)
    if min_transport is not None:
        query = query.where(Job.transport >= min_transport)
    if max_transport is not None:
        query = query.where(Job.transport <= max_transport)

    # Count total
    total_res = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_res.scalar() or 0

    # Apply pagination and sorting
    if sort_by:
        field = getattr(Job, sort_by, None)
        if field:
            if sort_dir == "desc":
                query = query.order_by(field.desc())
            else:
                query = query.order_by(field.asc())
        else:
            query = query.order_by(Job.start_date.desc())
    else:
        query = query.order_by(Job.start_date.desc())

    query = query.offset((page - 1) * size).limit(size)
    result = await db.execute(query)
    items = result.scalars().all()

    # Calculate worker_applied_active_count for each job
    # Count unique workers who have non-cancelled/non-rejected bookings for these jobs
    job_ids = [j.job_id for j in items]
    if job_ids:
        counts_res = await db.execute(
            select(Booking.job_id, func.count(func.distinct(Booking.worker_id)))
            .where(and_(
                Booking.job_id.in_(job_ids),
                Booking.decision.in_([BookingDecision.PENDING, BookingDecision.APPROVED]),
                or_(Booking.status != BookingStatus.CANCELLED, Booking.status == None)
            ))
            .group_by(Booking.job_id)
        )
        counts_map = {row[0]: row[1] for row in counts_res.all()}
        for j in items:
            j.worker_applied_active_count = counts_map.get(j.job_id, 0)
    else:
        for j in items:
            j.worker_applied_active_count = 0

    import math
    return {
        "items": items,
        "total": total,
        "page": page,
        "size": size,
        "pages": math.ceil(total / size) if total > 0 else 0
    }

@router.get("/bookings", response_model=admin_mgmt_schema.PaginatedBookingsResponse)
async def list_admin_bookings(
    worker_query: str | None = None,
    decision: BookingDecision | None = None,
    work_status: WorkStatus | None = None,
    sort_by: str | None = None,
    sort_dir: str | None = "asc",
    page: int = 1,
    size: int = 10,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    query = select(Booking).join(Worker, Booking.worker_id == Worker.id)
    
    if worker_query and worker_query.strip():
        query = query.where(or_(
            Worker.full_name.ilike(f"%{worker_query}%"),
            Worker.phone_number.ilike(f"%{worker_query}%")
        ))
    if decision:
        query = query.where(Booking.decision == decision)
    if work_status:
        query = query.where(Booking.work_status == work_status)

    # Count total
    total_res = await db.execute(select(func.count()).select_from(query.subquery()))
    total = total_res.scalar() or 0

    # Apply pagination and sorting
    if sort_by:
        if sort_by == "worker_name":
            field = Worker.full_name
        elif sort_by == "mission":
            field = Job.description
        else:
            field = getattr(Booking, sort_by, None)
        
        if field:
            if sort_dir == "desc":
                query = query.order_by(field.desc())
            else:
                query = query.order_by(field.asc())
        else:
            query = query.order_by(Booking.created_at.desc())
    else:
        query = query.order_by(Booking.created_at.desc())

    query = query.options(
        selectinload(Booking.worker).selectinload(Worker.uploads), 
        selectinload(Booking.job)
    ).offset((page - 1) * size).limit(size)
    
    result = await db.execute(query)
    bookings = result.scalars().all()

    # Get PENDING application counts for each worker
    worker_ids = {b.worker_id for b in bookings}
    if worker_ids:
        counts_res = await db.execute(
            select(Booking.worker_id, func.count(Booking.booking_id))
            .where(and_(Booking.worker_id.in_(worker_ids), Booking.decision == BookingDecision.PENDING))
            .group_by(Booking.worker_id)
        )
        counts_map = {row[0]: row[1] for row in counts_res.all()}
        for b in bookings:
            b.worker_applied_count = counts_map.get(b.worker_id, 0)
    else:
        for b in bookings:
            b.worker_applied_count = 0

    import math
    return {
        "items": bookings,
        "total": total,
        "page": page,
        "size": size,
        "pages": math.ceil(total / size) if total > 0 else 0
    }

