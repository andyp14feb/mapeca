from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, or_, func, extract
from app.db.session import get_db
from app.models.models import Booking, Job, Worker, AdminUser, WorkStatus, BookingStatus, BookingDecision
from app.api import deps
from typing import List, Optional
from datetime import datetime, date
from openpyxl import Workbook
from io import BytesIO
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import selectinload

router = APIRouter()

@router.get("/jobs", tags=["Admin Reports"])
async def get_jobs_report(
    city: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    min_fee: Optional[float] = None,
    max_fee: Optional[float] = None,
    min_transport: Optional[float] = None,
    max_transport: Optional[float] = None,
    category: Optional[str] = None,
    is_active: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    query = select(Job).order_by(Job.start_date.desc())
    
    if city:
        query = query.where(Job.location.ilike(f"%{city}%"))
    if start_date and start_date != "":
        try:
            query = query.where(Job.start_date >= datetime.strptime(start_date, "%Y-%m-%d").date())
        except ValueError: pass
    if end_date and end_date != "":
        try:
            query = query.where(Job.end_date <= datetime.strptime(end_date, "%Y-%m-%d").date())
        except ValueError: pass
    if min_fee is not None:
        query = query.where(Job.fee >= min_fee)
    if max_fee is not None:
        query = query.where(Job.fee <= max_fee)
    if min_transport is not None:
        query = query.where(Job.transport >= min_transport)
    if max_transport is not None:
        query = query.where(Job.transport <= max_transport)
    if category:
        query = query.where(Job.category.ilike(f"%{category}%"))
    if is_active is not None:
        query = query.where(Job.is_active == is_active)
    
    result = await db.execute(query)
    jobs = result.scalars().all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Jobs Report"
    
    headers = ["Job ID", "Project ID", "Category", "Description", "Location", "Start Date", "End Date", "Fee", "Transport", "Total (Fee+Transp)", "Main Quota", "Waiting Quota", "Occupied", "Active"]
    ws.append(headers)

    for job in jobs:
        fee = float(job.fee) if job.fee else 0
        transp = float(job.transport) if job.transport else 0
        ws.append([
            job.job_id, job.project_id, job.category, job.description, job.location,
            job.start_date.strftime("%Y-%m-%d"), job.end_date.strftime("%Y-%m-%d"),
            fee, transp, fee + transp,
            job.main_quota, job.waiting_quota, f"{job.main_occupied}/{job.main_quota}",
            "Yes" if job.is_active else "No"
        ])

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    filename = f"jobs_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/bookings", tags=["Admin Reports"])
async def get_bookings_report(
    worker_query: Optional[str] = None,
    decision: Optional[str] = None,
    work_status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    query = select(Booking).join(Worker).join(Job).order_by(Booking.created_at.desc())
    
    if worker_query and worker_query.strip():
        query = query.where(or_(
            Worker.full_name.ilike(f"%{worker_query}%"),
            Worker.phone_number.ilike(f"%{worker_query}%")
        ))
    if decision:
        query = query.where(Booking.decision == decision)
    if work_status:
        query = query.where(Booking.work_status == work_status)
    
    query = query.options(selectinload(Booking.worker), selectinload(Booking.job))
    
    result = await db.execute(query)
    bookings = result.scalars().all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Review Deck Report"
    
    headers = ["Booking ID", "Worker Name", "Phone", "Job ID", "Mission", "Start Date", "End Date", "Decision", "Work Status", "Booking Status", "Fee", "Transport", "Total"]
    ws.append(headers)

    for b in bookings:
        fee = float(b.job.fee) if b.job and b.job.fee else 0
        transp = float(b.job.transport) if b.job and b.job.transport else 0
        ws.append([
            b.booking_id, b.worker.full_name if b.worker else "N/A", b.worker.phone_number if b.worker else "N/A",
            b.job_id, b.job.description if b.job else "N/A",
            b.job.start_date.strftime("%Y-%m-%d") if b.job else "N/A",
            b.job.end_date.strftime("%Y-%m-%d") if b.job else "N/A",
            b.decision, b.work_status or "None", b.status or "OK",
            fee, transp, fee + transp
        ])

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    filename = f"bookings_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/worker-fees", tags=["Admin Reports"])
async def get_worker_fees_report(
    worker_query: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    # Total fee per worker (only for DONE or PAID bookings)
    query = select(
        Worker.full_name,
        Worker.phone_number,
        func.sum(Job.fee).label("total_fee"),
        func.sum(Job.transport).label("total_transport"),
        func.count(Booking.booking_id).label("job_count")
    ).join(Booking, Worker.id == Booking.worker_id).join(Job, Booking.job_id == Job.job_id)\
     .where(Booking.work_status.in_([WorkStatus.DONE, WorkStatus.PAID]))
    
    if worker_query and worker_query.strip():
        query = query.where(or_(
            Worker.full_name.ilike(f"%{worker_query}%"),
            Worker.phone_number.ilike(f"%{worker_query}%")
        ))
    
    query = query.group_by(Worker.id).order_by(func.sum(Job.fee).desc())

    result = await db.execute(query)
    rows = result.all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Summary Worker Fees"
    ws.append(["Worker Name", "Phone", "Total Fee", "Total Transport", "Grand Total", "Jobs Completed"])

    for row in rows:
        fee = float(row.total_fee or 0)
        transp = float(row.total_transport or 0)
        ws.append([row.full_name, row.phone_number, fee, transp, fee + transp, row.job_count])

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=worker_fees_summary.xlsx"}
    )

@router.get("/budget", tags=["Admin Reports"])
async def get_budget_report(
    start_date: date,
    end_date: date,
    db: AsyncSession = Depends(get_db),
    admin: AdminUser = Depends(deps.get_current_admin)
):
    # Total spend/budget for date range
    query = select(Job).where(and_(Job.start_date >= start_date, Job.end_date <= end_date))
    result = await db.execute(query)
    jobs = result.scalars().all()

    wb = Workbook()
    ws = wb.active
    ws.title = "Budget Analysis"
    ws.append(["Project ID", "Category", "Date Range", "Main Quota", "Fee/Person", "Transp/Person", "Total/Person", "Total Budget (Capacity)"])

    total_budget = 0
    for job in jobs:
        fee = job.fee or 0
        transp = job.transport or 0
        per_person = fee + transp
        row_budget = per_person * (job.main_quota or 0)
        total_budget += row_budget
        ws.append([
            job.project_id, job.category, f"{job.start_date} -> {job.end_date}",
            job.main_quota, float(fee), float(transp), float(per_person), float(row_budget)
        ])
    
    ws.append([])
    ws.append(["TOTAL PERIOD BUDGET", "", "", "", "", "", "", float(total_budget)])

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=budget_report_{start_date}_{end_date}.xlsx"}
    )

