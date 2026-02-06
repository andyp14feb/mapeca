from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.config import settings
from app.db.session import get_db
from app.models.models import Worker, AdminUser, AdminRole

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/worker/login") # Adjust based on actual path

async def get_current_user_token(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        role: str = payload.get("role")
        if user_id is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token: sub missing")
        return {"id": int(user_id), "role": role}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    except JWTError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=f"Invalid token: {str(e)}")

async def get_current_worker(token_data: dict = Depends(get_current_user_token), db: AsyncSession = Depends(get_db)):
    if token_data["role"] != "worker":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a worker")
    result = await db.execute(select(Worker).where(Worker.id == token_data["id"]))
    worker = result.scalars().first()
    if not worker:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Worker not found")
    return worker

async def get_current_admin(token_data: dict = Depends(get_current_user_token), db: AsyncSession = Depends(get_db)):
    if token_data["role"] not in ["admin", "superadmin", "ADMIN", "SUPERADMIN"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not an admin")
    result = await db.execute(select(AdminUser).where(AdminUser.id == token_data["id"]))
    admin = result.scalars().first()
    if not admin or not admin.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Admin not found or inactive")
    return admin
