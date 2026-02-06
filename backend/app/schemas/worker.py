from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional
from datetime import datetime

class WorkerBase(BaseModel):
    full_name: str
    phone_number: str
    email: Optional[EmailStr] = None

    @field_validator('email', mode='before')
    @classmethod
    def empty_string_to_none(cls, v: str) -> Optional[str]:
        if v == "":
            return None
        return v

class WorkerCreate(WorkerBase):
    passport_number: str = Field(..., min_length=6)

class WorkerLogin(BaseModel):
    phone_number: str
    passport_number: str

class WorkerUpdate(BaseModel):
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    email: Optional[EmailStr] = None
    passport_number: Optional[str] = None
    new_password: Optional[str] = None

class WorkerResponse(WorkerBase):
    id: int
    created_at: datetime
    cv_url: Optional[str] = None

    class Config:
        from_attributes = True
