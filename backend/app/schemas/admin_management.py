from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional
from app.models.models import AdminRole
from app.schemas.pagination import PaginatedResponse
from app.schemas.job import JobResponse
from app.schemas.booking import BookingResponse

class TaggedJobResponse(JobResponse):
    worker_applied_active_count: Optional[int] = 0

class PaginatedJobsResponse(PaginatedResponse[TaggedJobResponse]):
    pass

class PaginatedBookingsResponse(PaginatedResponse[BookingResponse]):
    pass

class AdminBase(BaseModel):
    username: str
    email: EmailStr
    role: AdminRole = AdminRole.ADMIN

class AdminCreate(AdminBase):
    password: str

class AdminResponse(AdminBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class AdminProfileUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None

class GlobalSettingsBase(BaseModel):
    max_applied_jobs: int
    max_booked_jobs: int
    
    hero_title: str
    hero_subtitle: str
    hero_description: str
    
    feature_1_title: str
    feature_1_desc: str
    
    feature_2_title: str
    feature_2_desc: str
    
    feature_3_title: str
    feature_3_desc: str
    
    footer_text: str

class GlobalSettingsResponse(GlobalSettingsBase):
    id: int
    updated_at: datetime

    class Config:
        from_attributes = True

class GlobalSettingsUpdate(GlobalSettingsBase):
    pass
