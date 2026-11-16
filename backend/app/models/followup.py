import uuid
import enum
from typing import Optional
from datetime import date
from sqlalchemy import String, Enum, ForeignKey, Text, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TimestampMixin


class FollowupStatus(str, enum.Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class FollowupCreatedByType(str, enum.Enum):
    USER = "user"
    AGENT = "agent"


class Followup(Base, TimestampMixin):
    __tablename__ = "followups"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    lead_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("leads.id"), nullable=True, index=True)
    customer_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("customers.id"), nullable=True, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    due_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    status: Mapped[FollowupStatus] = mapped_column(Enum(FollowupStatus), default=FollowupStatus.PENDING, index=True, nullable=False)
    assigned_to: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    created_by_type: Mapped[FollowupCreatedByType] = mapped_column(Enum(FollowupCreatedByType), default=FollowupCreatedByType.USER, nullable=False)

    # Relationships
    lead = relationship("Lead", back_populates="followups")
    customer = relationship("Customer", back_populates="followups")
    assignee = relationship("User", back_populates="assigned_followups", foreign_keys=[assigned_to])
