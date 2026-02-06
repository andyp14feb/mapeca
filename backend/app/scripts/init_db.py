import asyncio
import asyncpg
import sys
import os

# Add backend directory to path to import app package
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.core.config import settings
from app.db.session import engine, Base
# Import models to ensure they are registered with Base.metadata
from app.models import models

async def init_db():
    # 1. Parse Database URL
    db_url = settings.DATABASE_URL
    # Format: postgresql+asyncpg://user:pass@host:port/dbname
    base_url, db_name = db_url.rsplit('/', 1)
    
    # We remove the +asyncpg for the underlying driver connection if present
    # asyncpg.connect expects a standard postgresql URL
    postgres_url = base_url.replace("postgresql+asyncpg", "postgresql") + "/postgres"
    
    print(f"Connecting to system database 'postgres' to check for '{db_name}'...")
    
    try:
        # Connect to 'postgres' database to create the target database
        conn = await asyncpg.connect(postgres_url)
        try:
            # Check if database exists
            exists = await conn.fetchval("SELECT 1 FROM pg_database WHERE datname = $1", db_name)
            
            if not exists:
                print(f"Database '{db_name}' does not exist. Creating it...")
                # CREATE DATABASE cannot be run in a transaction block
                await conn.execute(f'CREATE DATABASE "{db_name}"')
                print(f"Database '{db_name}' created successfully.")
            else:
                print(f"Database '{db_name}' already exists.")
        finally:
            await conn.close()

        # 2. Now use SQLAlchemy to create tables
        print("Initializing tables via SQLAlchemy...")
        async with engine.begin() as conn:
            # We don't drop tables here, just create what's missing
            await conn.run_sync(Base.metadata.create_all)
        print("Initialization complete.")

    except Exception as e:
        print(f"Error during initialization: {e}")
        sys.exit(1)

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(init_db())
