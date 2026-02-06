import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

async def migrate():
    if not DATABASE_URL:
        print("DATABASE_URL not found in environment")
        return

    engine = create_async_engine(DATABASE_URL)
    
    queries = [
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS hero_title TEXT NOT NULL DEFAULT 'Ramadan Operations'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS hero_subtitle TEXT NOT NULL DEFAULT 'Simplified'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS hero_description TEXT NOT NULL DEFAULT 'Join the thecompany team. Find, apply, and manage your work schedule during the holy month with ease.'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS feature_1_title TEXT NOT NULL DEFAULT 'Smart Scheduling'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS feature_1_desc TEXT NOT NULL DEFAULT 'Our system automatically prevents double-bookings, ensuring a fair shift distribution for everyone.'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS feature_2_title TEXT NOT NULL DEFAULT 'Self-Service'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS feature_2_desc TEXT NOT NULL DEFAULT 'Apply directly through our portal. No more waiting for WhatsApp confirmations to know your status.'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS feature_3_title TEXT NOT NULL DEFAULT 'Secure Access'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS feature_3_desc TEXT NOT NULL DEFAULT 'Your data is protected. Use your phone and passport number to access your unique worker portal.'",
        "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS footer_text TEXT NOT NULL DEFAULT '© 2026 thecompany Operations. All rights reserved.'"
    ]

    async with engine.begin() as conn:
        for query in queries:
            try:
                print(f"Executing: {query}")
                await conn.execute(text(query))
            except Exception as e:
                print(f"Error executing {query}: {e}")
    
    print("Migration complete!")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(migrate())
