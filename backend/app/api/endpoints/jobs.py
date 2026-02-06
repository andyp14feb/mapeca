from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_, func
from app.db.session import get_db
from app.models.models import Job, Booking, Worker, GlobalSettings
from app.schemas import job as job_schema
from app.schemas import admin_management as admin_mgmt_schema
from app.api import deps
from typing import List
from datetime import datetime, date

router = APIRouter()

@router.get("/jobs", response_model=List[admin_mgmt_schema.TaggedJobResponse])
async def list_jobs(
    category: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    min_fee: float | None = None,
    max_fee: float | None = None,
    min_transport: float | None = None,
    max_transport: float | None = None,
    db: AsyncSession = Depends(get_db),
    token_data: dict = Depends(deps.get_current_user_token)
):
    # 1. If Admin, return all items via list_admin_jobs logic or similar
    # But this is a worker-facing list with conflict checks.
    
    # Common count calculation
    async def attach_counts(jobs_list):
        ids = [j.job_id for j in jobs_list]
        if not ids: return jobs_list
        from app.models.models import BookingDecision, BookingStatus
        counts_res = await db.execute(
            select(Booking.job_id, func.count(func.distinct(Booking.worker_id)))
            .where(and_(
                Booking.job_id.in_(ids),
                Booking.decision.in_([BookingDecision.PENDING, BookingDecision.APPROVED]),
                or_(Booking.status != BookingStatus.CANCELLED, Booking.status == None)
            ))
            .group_by(Booking.job_id)
        )
        counts_map = {row[0]: row[1] for row in counts_res.all()}
        for j in jobs_list:
            j.worker_applied_active_count = counts_map.get(j.job_id, 0)
        return jobs_list

    if token_data["role"] in ["admin", "superadmin", "ADMIN", "SUPERADMIN"]:
         query = select(Job).where(Job.is_active == True)
         if category and category.strip():
             query = query.where(Job.category.ilike(f"%{category}%"))
         if start_date:
             query = query.where(Job.start_date >= start_date)
         if end_date:
             query = query.where(Job.end_date <= end_date)
         if min_fee is not None:
             query = query.where(Job.fee >= min_fee)
         if max_fee is not None:
             query = query.where(Job.fee <= max_fee)
         if min_transport is not None:
             query = query.where(Job.transport >= min_transport)
         if max_transport is not None:
             query = query.where(Job.transport <= max_transport)
         
         result = await db.execute(query)
         jobs_all = result.scalars().all()
         return await attach_counts(jobs_all)

    # 2. If Worker, perform conflict checks
    worker_id = token_data["id"]
    
    # Get worker's active booking intervals
    active_bookings_query = select(Booking.start_date, Booking.end_date).where(
        and_(
            Booking.worker_id == worker_id,
            Booking.decision.in_(["PENDING", "APPROVED"]),
            Booking.status != "CANCELLED"
        )
    )
    result = await db.execute(active_bookings_query)
    intervals = result.all()
    
    # Get active jobs
    jobs_query = select(Job).where(Job.is_active == True)
    if category and category.strip():
        jobs_query = jobs_query.where(Job.category.ilike(f"%{category}%"))
    if start_date:
        jobs_query = jobs_query.where(Job.start_date >= start_date)
    if end_date:
        jobs_query = jobs_query.where(Job.end_date <= end_date)
    if min_fee is not None:
        jobs_query = jobs_query.where(Job.fee >= min_fee)
    if max_fee is not None:
        jobs_query = jobs_query.where(Job.fee <= max_fee)
    if min_transport is not None:
        jobs_query = jobs_query.where(Job.transport >= min_transport)
    if max_transport is not None:
        jobs_query = jobs_query.where(Job.transport <= max_transport)
        
    result = await db.execute(jobs_query)
    all_active_jobs = result.scalars().all()

    available_jobs = []
    for job in all_active_jobs:
        has_conflict = False
        for start_date_val, end_date_val in intervals:
            if job.start_date <= end_date_val and job.end_date >= start_date_val:
                has_conflict = True
                break
        if not has_conflict:
            available_jobs.append(job)

    return await attach_counts(available_jobs)

@router.post("/admin/jobs", response_model=job_schema.JobResponse)
async def create_job(
    job_in: job_schema.JobCreate,
    db: AsyncSession = Depends(get_db),
    admin: deps.AdminUser = Depends(deps.get_current_admin)
):
    new_job = Job(
        **job_in.dict(),
        created_by_admin_id=admin.id
    )
    db.add(new_job)
    await db.commit()
    await db.refresh(new_job)
    return new_job

@router.get("/public/settings", response_model=admin_mgmt_schema.GlobalSettingsResponse)
async def get_public_settings(
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(GlobalSettings).where(GlobalSettings.id == 1))
    settings = result.scalars().first()
    if not settings:
        settings = GlobalSettings(id=1)
        db.add(settings)
        await db.commit()
        await db.refresh(settings)
    return settings
