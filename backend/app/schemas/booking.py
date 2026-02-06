from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional
from app.models.models import BookingDecision, BookingStatus, WorkStatus
from app.schemas import worker as worker_schema
from app.schemas import job as job_schema

class BookingBase(BaseModel):
    job_id: int

class BookingCreate(BookingBase):
    pass

class BookingResponse(BaseModel):
    booking_id: int
    worker_id: int
    job_id: int
    start_date: date
    end_date: date
    decision: BookingDecision
    status: Optional[BookingStatus] = None
    work_status: WorkStatus
    created_at: datetime
    decided_at: Optional[datetime] = None
    
    # Nested details for Admin visibility
    worker: Optional[worker_schema.WorkerResponse] = None
    job: Optional[job_schema.JobResponse] = None
    worker_applied_count: Optional[int] = 0

    class Config:
        from_attributes = True
