import asyncio
import os
import sys

# Add backend directory to path to import app package
# Current file: backend/app/scripts/factory_reset.py
# Needed path: backend/
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.db.session import engine, Base
from app.models import models  # Ensure models are imported so metadata is populated

async def factory_reset():
    print("WARNING: This will delete all data and reset the database schema.")
    # confirm = input("Are you sure? (y/N): ")
    # if confirm.lower() != 'y':
    #     print("Reset aborted.")
    #     return
    print("Auto-confirming reset...")

    async with engine.begin() as conn:
        # Drop all tables
        print("Dropping tables...")
        await conn.run_sync(Base.metadata.drop_all)
        
        # Recreate all tables
        print("Recreating tables...")
        await conn.run_sync(Base.metadata.create_all)
        
        print("Database reset successfully.")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(factory_reset())
