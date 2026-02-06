import asyncio
import os
import sys
from sqlalchemy.future import select

# Add backend directory to path to import app package
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.db.session import AsyncSessionLocal
from app.models.models import Worker, Job

async def check_db():
    try:
        async with AsyncSessionLocal() as db:
            workers = await db.execute(select(Worker))
            jobs = await db.execute(select(Job))
            w_count = len(workers.scalars().all())
            j_count = len(jobs.scalars().all())
            print(f"Workers: {w_count}")
            print(f"Jobs: {j_count}")
    except Exception as e:
        print(f"Error connecting or querying database: {e}")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(check_db())
