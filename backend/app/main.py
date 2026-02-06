from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.endpoints import auth, jobs, bookings, admin, reports
from app.core.config import settings
from app.db.session import get_db
from sqlalchemy import text
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Run migrations on startup
    async for db in get_db():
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
            "ALTER TABLE global_settings ADD COLUMN IF NOT EXISTS footer_text TEXT NOT NULL DEFAULT '© 2026 thecompany Operations. All rights reserved.'",
            "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'work_status') THEN CREATE TYPE work_status AS ENUM ('PENDING', 'ONGOING', 'DONE', 'PAID'); END IF; END$$;",
            "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS work_status work_status NOT NULL DEFAULT 'PENDING'"
        ]
        for query in queries:
            try:
                await db.execute(text(query))
            except Exception as e:
                print(f"Migration error: {e}")
        await db.commit()
        break # Only need to run once
    yield

app = FastAPI(title="Mapeca API", version="1.2", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Mapeca API is running", "version": "1.2"}

from fastapi.staticfiles import StaticFiles
import os

# Ensure upload directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

app.mount("/static/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include routers
app.include_router(auth.router, prefix="/api/worker", tags=["Worker Auth"])
app.include_router(jobs.router, prefix="/api", tags=["Jobs"])
app.include_router(bookings.router, prefix="/api", tags=["Bookings"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin"])
app.include_router(reports.router, prefix="/api/admin/reports", tags=["Reports"])

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 3000)))
