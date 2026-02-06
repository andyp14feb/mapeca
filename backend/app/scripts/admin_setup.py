import asyncio
import os
import sys
from sqlalchemy.future import select

# Add backend directory to path to import app package
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.db.session import AsyncSessionLocal
from app.models.models import AdminUser, AdminRole
from app.core import security

async def create_super_admin():
    async with AsyncSessionLocal() as db:
        # Check if any admin exists
        result = await db.execute(select(AdminUser))
        if result.scalars().first():
            print("Admin already exists. Skipping.")
            return

        super_admin = AdminUser(
            email="admin@thecompany.com",
            username="admin",
            password_hash=security.get_password_hash("wakakaka"),
            role=AdminRole.SUPERADMIN,
            is_active=True
        )
        db.add(super_admin)
        await db.commit()
        print("Super Admin created: admin / wakakaka")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(create_super_admin())
