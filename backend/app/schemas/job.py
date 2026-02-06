from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional
from decimal import Decimal

class JobBase(BaseModel):
    start_date: date
    end_date: date
    description: str
    project_id: str
    location: Optional[str] = None
    project_sub_group_id1: Optional[str] = None
    project_sub_group_id2: Optional[str] = None
    category: Optional[str] = None
    fee: Optional[Decimal] = None
    transport: Optional[Decimal] = None
    currency: str = "IDR"
    main_quota: int
    waiting_quota: int

class JobCreate(JobBase):
    pass

class JobResponse(JobBase):
    job_id: int
    main_occupied: int
    waiting_occupied: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class JobCategoryBase(BaseModel):
    name: str
    is_active: bool = True

class JobCategoryCreate(JobCategoryBase):
    pass

class JobCategoryResponse(JobCategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
