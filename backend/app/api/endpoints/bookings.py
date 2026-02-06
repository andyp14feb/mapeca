from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, func
from app.db.session import get_db
from app.models.models import Booking, Job, Worker, BookingDecision, BookingStatus
from app.schemas import booking as booking_schema
from app.api import deps
from typing import List
from datetime import datetime
from sqlalchemy.orm import selectinload

router = APIRouter()

@router.post("/bookings", response_model=booking_schema.BookingResponse)
async def apply_job(
    booking_in: booking_schema.BookingCreate,
    db: AsyncSession = Depends(get_db),
    current_worker: Worker = Depends(deps.get_current_worker)
):
    # 1. Check if job exists and is active
    result = await db.execute(select(Job).where(Job.job_id == booking_in.job_id))
    job = result.scalars().first()
    if not job or not job.is_active:
        raise HTTPException(status_code=404, detail="Job not found or inactive")

    # 1.5 Global Settings Checks
    from app.models.models import GlobalSettings
    settings_res = await db.execute(select(GlobalSettings).where(GlobalSettings.id == 1))
    settings = settings_res.scalars().first()
    
    if settings:
        # Check Pending (Applied)
        pending_count_res = await db.execute(
            select(func.count(Booking.booking_id))
            .where(and_(Booking.worker_id == current_worker.id, Booking.decision == BookingDecision.PENDING))
        )
        pending_count = pending_count_res.scalar() or 0
        if pending_count >= settings.max_applied_jobs:
            raise HTTPException(
                status_code=400, 
                detail=f"Limit exceeded: You have {pending_count} pending applications. Max allowed is {settings.max_applied_jobs}."
            )
            
        # Check Approved (Booked)
        booked_count_res = await db.execute(
            select(func.count(Booking.booking_id))
            .where(and_(
                Booking.worker_id == current_worker.id, 
                Booking.decision == BookingDecision.APPROVED,
                Booking.status != BookingStatus.CANCELLED
            ))
        )
        booked_count = booked_count_res.scalar() or 0
        if booked_count >= settings.max_booked_jobs:
            raise HTTPException(
                status_code=400, 
                detail=f"Limit exceeded: You have {booked_count} confirmed bookings. Max allowed is {settings.max_booked_jobs}."
            )

    # 2. Check for date conflict (overlapping ranges)
    # A conflict occurs if: (new_start <= existing_end) AND (new_end >= existing_start)
    conflict_query = select(Booking).where(
        and_(
            Booking.worker_id == current_worker.id,
            Booking.decision.in_(["PENDING", "APPROVED"]),
            Booking.status != "CANCELLED",
            Booking.start_date <= job.end_date,
            Booking.end_date >= job.start_date
        )
    )
    result = await db.execute(conflict_query)
    if result.scalars().first():
        range_str = f"{job.start_date} to {job.end_date}"
        raise HTTPException(
            status_code=400, 
            detail=f"You already have an active booking that overlaps with {range_str}"
        )

    # 3. Create booking
    new_booking = Booking(
        worker_id=current_worker.id,
        job_id=job.job_id,
        start_date=job.start_date,
        end_date=job.end_date,
        decision=BookingDecision.PENDING
    )
    
    db.add(new_booking)
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Booking failed (possible conflict)")
    
    await db.refresh(new_booking, ["job"])
    return new_booking

@router.get("/bookings", response_model=List[booking_schema.BookingResponse])
async def get_my_bookings(
    db: AsyncSession = Depends(get_db),
    current_worker: Worker = Depends(deps.get_current_worker)
):
    result = await db.execute(
        select(Booking)
        .where(Booking.worker_id == current_worker.id)
        .options(
            selectinload(Booking.job), 
            selectinload(Booking.worker).selectinload(Worker.uploads)
        )
    )
    return result.scalars().all()
