import asyncio
import os
import sys

# Add parent directory to path to import app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db.session import engine, Base
from app.models import models # Ensure models are loaded

async def recreate_db():
    print("WARNING: This will delete ALL data in the database.")
    print("Dropping all tables...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        print("Creating all tables...")
        await conn.run_sync(Base.metadata.create_all)
    print("Recreation complete.")

if __name__ == "__main__":
    asyncio.run(recreate_db())
