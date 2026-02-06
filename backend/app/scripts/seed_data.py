import asyncio
import os
import sys
from datetime import date, timedelta
from sqlalchemy.future import select

# Add backend directory to path to import app package
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from app.db.session import AsyncSessionLocal
from app.models.models import Worker, Job, Booking, AdminUser, BookingDecision, BookingStatus, WorkerUpload, AdminRole, JobCategory, GlobalSettings
from app.core import security
from app.core.config import settings

async def seed_data():
    async with AsyncSessionLocal() as db:
        # 1. Ensure we have a Superadmin
        admin_res = await db.execute(select(AdminUser).where(AdminUser.username == "admin"))
        admin = admin_res.scalars().first()
        if not admin:
            admin = AdminUser(
                username="admin",
                email="admin@thecompany.com",
                password_hash=security.get_password_hash("wakakaka"),
                role=AdminRole.SUPERADMIN
            )
            db.add(admin)
            await db.flush()
        
        # 2. Global Settings (Limits)
        res_settings = await db.execute(select(GlobalSettings).where(GlobalSettings.id == 1))
        g_settings = res_settings.scalars().first()
        if not g_settings:
            g_settings = GlobalSettings(id=1, max_applied_jobs=5, max_booked_jobs=3)
            db.add(g_settings)
            await db.flush()

        # 3. Job Categories
        categories_list = ["Security", "Cleaning", "Admin", "General", "Driver", "Porter"]
        for cat_name in categories_list:
            res_cat = await db.execute(select(JobCategory).where(JobCategory.name == cat_name))
            if not res_cat.scalars().first():
                db.add(JobCategory(name=cat_name, is_active=True))
        await db.flush()

        # 4. Jobs
        # Job 1: Fully Booked (Main Quota Full)
        job_full = Job(
            start_date=date.today() + timedelta(days=1),
            end_date=date.today() + timedelta(days=3),
            description="Full Job - Security Detail",
            project_id="PROJ-FULL-001",
            location="Jakarta Terminal 3",
            category="Security",
            main_quota=2,
            waiting_quota=2,
            fee=300.0,
            currency="IDR",
            created_by_admin_id=admin.id
        )
        db.add(job_full)

        # Job 2: Partial Full (Main Partial, Waiting Partial)
        job_partial = Job(
            start_date=date.today() + timedelta(days=5),
            end_date=date.today() + timedelta(days=7),
            description="Partial Job - Cleaning Crew",
            project_id="PROJ-PART-002",
            location="Bali Airport",
            category="Cleaning",
            main_quota=5,
            waiting_quota=5,
            fee=150.0,
            currency="IDR",
            created_by_admin_id=admin.id
        )
        db.add(job_partial)

        # Job 3: Empty Job
        job_empty = Job(
            start_date=date.today() + timedelta(days=10),
            end_date=date.today() + timedelta(days=12),
            description="Empty Job - Admin Support",
            project_id="PROJ-EMPTY-003",
            location="Surabaya Office",
            category="Admin",
            main_quota=10,
            waiting_quota=10,
            fee=200.0,
            currency="IDR",
            created_by_admin_id=admin.id
        )
        db.add(job_empty)

        # Job 4: Another active job for testing limits
        job_limit_test = Job(
            start_date=date.today() + timedelta(days=15),
            end_date=date.today() + timedelta(days=16),
            description="General Porter Work",
            project_id="PROJ-LIMIT-004",
            location="Medan Airport",
            category="Porter",
            main_quota=10,
            waiting_quota=10,
            fee=100.0,
            currency="IDR",
            created_by_admin_id=admin.id
        )
        db.add(job_limit_test)
        
        await db.flush()

        # 5. Workers
        # Worker A: Fully Booked (Reached max_booked_jobs limit)
        worker_full = Worker(
            full_name="Worker Full Assigned",
            phone_number="0811111111",
            passport_no_enc=security.encrypt_passport("PASS001"),
            passport_no_hash=security.hash_passport("PASS001"),
            password_hash=security.get_password_hash("PASS001")
        )
        db.add(worker_full)

        # Worker B: Max Pending (Reached max_applied_jobs limit)
        worker_pending = Worker(
            full_name="Worker Max Pending",
            phone_number="0822222222",
            passport_no_enc=security.encrypt_passport("PASS002"),
            passport_no_hash=security.hash_passport("PASS002"),
            password_hash=security.get_password_hash("PASS002")
        )
        db.add(worker_pending)

        # Worker C: Mixed (Some booked, some pending)
        worker_mixed = Worker(
            full_name="Worker Mixed Status",
            phone_number="0833333333",
            passport_no_enc=security.encrypt_passport("PASS003"),
            passport_no_hash=security.hash_passport("PASS003"),
            password_hash=security.get_password_hash("PASS003")
        )
        db.add(worker_mixed)

        # Extra workers to fill the "Full Job"
        worker_extra1 = Worker(full_name="Extra Worker 1", phone_number="089001", passport_no_enc=security.encrypt_passport("EX001"), passport_no_hash=security.hash_passport("EX001"), password_hash=security.get_password_hash("EX001"))
        worker_extra2 = Worker(full_name="Extra Worker 2", phone_number="089002", passport_no_enc=security.encrypt_passport("EX002"), passport_no_hash=security.hash_passport("EX002"), password_hash=security.get_password_hash("EX002"))
        db.add(worker_extra1)
        db.add(worker_extra2)

        await db.flush()

        # 6. Bookings & Scenarios

        # Scenario: Filling Job 1 (Full Job)
        # Main Quota is 2
        for w in [worker_extra1, worker_extra2]:
            db.add(Booking(
                worker_id=w.id, job_id=job_full.job_id,
                start_date=job_full.start_date, end_date=job_full.end_date,
                decision=BookingDecision.APPROVED, status=BookingStatus.MAIN,
                decided_by_admin_id=admin.id
            ))
            job_full.main_occupied += 1

        # Scenario: Partial Job (Job 2)
        # Main Quota 5, Waiting Quota 5
        # 1 Main, 1 Waiting
        db.add(Booking(
            worker_id=worker_mixed.id, job_id=job_partial.job_id,
            start_date=job_partial.start_date, end_date=job_partial.end_date,
            decision=BookingDecision.APPROVED, status=BookingStatus.MAIN,
            decided_by_admin_id=admin.id
        ))
        job_partial.main_occupied += 1
        
        db.add(Booking(
            worker_id=worker_extra1.id, job_id=job_partial.job_id,
            start_date=job_partial.start_date, end_date=job_partial.end_date,
            decision=BookingDecision.APPROVED, status=BookingStatus.WAITING,
            decided_by_admin_id=admin.id
        ))
        job_partial.waiting_occupied += 1

        # Scenario: Worker A Reached Full Booked Quota (Limit = 3)
        # We need 3 approved bookings on different non-conflicting jobs
        # Let's create dummy jobs for this
        for i in range(3):
            dummy_job = Job(
                start_date=date.today() + timedelta(days=30 + i*5),
                end_date=date.today() + timedelta(days=30 + i*5 + 2),
                description=f"Limit Job {i}", project_id=f"LIM-{worker_full.id}-{i}",
                location="Remote", category="General", main_quota=5, waiting_quota=5,
                fee=100.0, currency="IDR", created_by_admin_id=admin.id
            )
            db.add(dummy_job)
            await db.flush()
            db.add(Booking(
                worker_id=worker_full.id, job_id=dummy_job.job_id,
                start_date=dummy_job.start_date, end_date=dummy_job.end_date,
                decision=BookingDecision.APPROVED, status=BookingStatus.MAIN,
                decided_by_admin_id=admin.id
            ))
            dummy_job.main_occupied += 1

        # Scenario: Worker B Reached Max Pending Quota (Limit = 5)
        for i in range(5):
             dummy_job = Job(
                start_date=date.today() + timedelta(days=60 + i*5),
                end_date=date.today() + timedelta(days=60 + i*5 + 2),
                description=f"Pending Job {i}", project_id=f"PEN-{worker_pending.id}-{i}",
                location="Remote", category="General", main_quota=5, waiting_quota=5,
                fee=100.0, currency="IDR", created_by_admin_id=admin.id
            )
             db.add(dummy_job)
             await db.flush()
             db.add(Booking(
                worker_id=worker_pending.id, job_id=dummy_job.job_id,
                start_date=dummy_job.start_date, end_date=dummy_job.end_date,
                decision=BookingDecision.PENDING
            ))

        # Scenario: Worker C Mixed (1 Booked, 1 Pending)
        # Already has 1 booked in job_partial
        # Add 1 pending
        dummy_job_c = Job(
            start_date=date.today() + timedelta(days=100),
            end_date=date.today() + timedelta(days=102),
            description="Worker C Future Job", project_id=f"MIX-{worker_mixed.id}",
            location="Remote", category="General", main_quota=5, waiting_quota=5,
            fee=100.0, currency="IDR", created_by_admin_id=admin.id
        )
        db.add(dummy_job_c)
        await db.flush()
        db.add(Booking(
            worker_id=worker_mixed.id, job_id=dummy_job_c.job_id,
            start_date=dummy_job_c.start_date, end_date=dummy_job_c.end_date,
            decision=BookingDecision.PENDING
        ))

        await db.commit()
        print("--- Complex Seeding Completed Successfully ---")
        print("Admin: admin / wakakaka")
        print("Workers (All Passwords are their Passports, e.g. PASS001):")
        print("- 0811111111 (Full Assigned)")
        print("- 0822222222 (Reached Max Pending)")
        print("- 0833333333 (Mixed Status)")

if __name__ == "__main__":
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(seed_data())
