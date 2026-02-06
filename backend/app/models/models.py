from datetime import datetime, date
from typing import Optional, List
from sqlalchemy import (
    Column, Integer, BigInteger, String, Boolean, DateTime, Date, 
    Numeric, ForeignKey, Enum, Text, LargeBinary, UniqueConstraint, 
    Index, func
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import JSONB
import enum
import os
from app.db.session import Base

class AdminRole(str, enum.Enum):
    SUPERADMIN = "SUPERADMIN"
    ADMIN = "ADMIN"

class BookingDecision(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"

class BookingStatus(str, enum.Enum):
    MAIN = "MAIN"
    WAITING = "WAITING"
    CANCELLED = "CANCELLED"

class WorkStatus(str, enum.Enum):
    PENDING = "PENDING"
    ONGOING = "ONGOING"
    DONE = "DONE"
    PAID = "PAID"

class AdminUser(Base):
    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    username: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[AdminRole] = mapped_column(Enum(AdminRole), default=AdminRole.ADMIN, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    created_jobs = relationship("Job", back_populates="creator")
    decided_bookings = relationship("Booking", foreign_keys="Booking.decided_by_admin_id", back_populates="decider")
    cancelled_bookings = relationship("Booking", foreign_keys="Booking.cancelled_by_admin_id", back_populates="canceller")
    logs = relationship("AdminActionLog", back_populates="admin_user")

class Worker(Base):
    __tablename__ = "workers"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(Text, nullable=False)
    phone_number: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    email: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    passport_no_enc: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    passport_no_hash: Mapped[str] = mapped_column(Text, unique=True, index=True, nullable=False)
    
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    bookings = relationship("Booking", back_populates="worker", cascade="all, delete-orphan")
    uploads = relationship("WorkerUpload", back_populates="worker", cascade="all, delete-orphan")

    @property
    def cv_url(self) -> Optional[str]:
        if self.uploads:
            # Assumes the first upload is the CV for now
            return f"/static/uploads/{os.path.basename(self.uploads[0].storage_path)}"
        return None

class Job(Base):
    __tablename__ = "jobs"

    job_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    start_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    end_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    
    project_id: Mapped[str] = mapped_column(Text, nullable=False)
    location: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    project_sub_group_id1: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    project_sub_group_id2: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    category: Mapped[Optional[str]] = mapped_column(Text, nullable=True) # e.g. "Security", "Cleaning", "Admin"
    
    fee: Mapped[Optional[float]] = mapped_column(Numeric(14, 2), nullable=True)
    transport: Mapped[Optional[float]] = mapped_column(Numeric(14, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="IDR", nullable=False)  # ISO 4217 currency code
    
    main_quota: Mapped[int] = mapped_column(Integer, nullable=False)
    waiting_quota: Mapped[int] = mapped_column(Integer, nullable=False)
    
    main_occupied: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    waiting_occupied: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    
    created_by_admin_id: Mapped[Optional[int]] = mapped_column(BigInteger, ForeignKey("admin_users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    creator = relationship("AdminUser", back_populates="created_jobs")
    bookings = relationship("Booking", back_populates="job", cascade="all, delete-orphan")

class GlobalSettings(Base):
    __tablename__ = "global_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1) # Only one row
    max_applied_jobs: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    max_booked_jobs: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    
    # CMS Fields
    hero_title: Mapped[str] = mapped_column(Text, default="Ramadan Operations")
    hero_subtitle: Mapped[str] = mapped_column(Text, default="Simplified")
    hero_description: Mapped[str] = mapped_column(Text, default="Join the thecompany team. Find, apply, and manage your work schedule during the holy month with ease.")
    
    feature_1_title: Mapped[str] = mapped_column(Text, default="Smart Scheduling")
    feature_1_desc: Mapped[str] = mapped_column(Text, default="Our system automatically prevents double-bookings, ensuring a fair shift distribution for everyone.")
    
    feature_2_title: Mapped[str] = mapped_column(Text, default="Self-Service")
    feature_2_desc: Mapped[str] = mapped_column(Text, default="Apply directly through our portal. No more waiting for WhatsApp confirmations to know your status.")
    
    feature_3_title: Mapped[str] = mapped_column(Text, default="Secure Access")
    feature_3_desc: Mapped[str] = mapped_column(Text, default="Your data is protected. Use your phone and passport number to access your unique worker portal.")
    
    footer_text: Mapped[str] = mapped_column(Text, default="© 2026 thecompany Operations. All rights reserved.")
    
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

class JobCategory(Base):
    __tablename__ = "job_categories"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

class Booking(Base):
    __tablename__ = "bookings"

    booking_id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    worker_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("workers.id", ondelete="CASCADE"), nullable=False)
    job_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("jobs.job_id", ondelete="RESTRICT"), nullable=False)
    
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    
    decision: Mapped[BookingDecision] = mapped_column(Enum(BookingDecision), default=BookingDecision.PENDING, nullable=False)
    status: Mapped[Optional[BookingStatus]] = mapped_column(Enum(BookingStatus), nullable=True)
    work_status: Mapped[WorkStatus] = mapped_column(Enum(WorkStatus), default=WorkStatus.PENDING, nullable=False)
    
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    decided_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    decided_by_admin_id: Mapped[Optional[int]] = mapped_column(BigInteger, ForeignKey("admin_users.id"), nullable=True)
    
    cancelled_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    cancelled_by_admin_id: Mapped[Optional[int]] = mapped_column(BigInteger, ForeignKey("admin_users.id"), nullable=True)

    worker = relationship("Worker", back_populates="bookings")
    job = relationship("Job", back_populates="bookings")
    decider = relationship("AdminUser", foreign_keys=[decided_by_admin_id], back_populates="decided_bookings")
    canceller = relationship("AdminUser", foreign_keys=[cancelled_by_admin_id], back_populates="cancelled_bookings")

    __table_args__ = (
        UniqueConstraint("worker_id", "job_id", name="uq_worker_job"),
    )

class WorkerUpload(Base):
    __tablename__ = "worker_uploads"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    worker_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("workers.id", ondelete="CASCADE"), nullable=False)
    original_name: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    mime_type: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    size_bytes: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    worker = relationship("Worker", back_populates="uploads")

class AdminActionLog(Base):
    __tablename__ = "admin_actions_log"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    admin_user_id: Mapped[Optional[int]] = mapped_column(BigInteger, ForeignKey("admin_users.id"), nullable=True)
    action_type: Mapped[str] = mapped_column(Text, nullable=False)
    entity_type: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    entity_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    payload_json: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    admin_user = relationship("AdminUser", back_populates="logs")
