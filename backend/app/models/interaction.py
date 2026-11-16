import uuid
import enum
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone
from sqlalchemy import String, Enum, ForeignKey, JSON, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TimestampMixin


class InteractionType(str, enum.Enum):
    CALL = "call"
    MEETING = "meeting"
    EMAIL = "email"
    NOTE = "note"


class Interaction(Base, TimestampMixin):
    __tablename__ = "interactions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    lead_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("leads.id"), nullable=True, index=True)
    customer_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("customers.id"), nullable=True, index=True)
    type: Mapped[InteractionType] = mapped_column(Enum(InteractionType), default=InteractionType.CALL, nullable=False)
    
    # Content & Notes
    raw_notes: Mapped[str] = mapped_column(Text, nullable=False)
    ai_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    action_items: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    summary_source: Mapped[str] = mapped_column(String(50), default="user", nullable=False)  # user | llm
    
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
    created_by: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)

    # Relationships
    lead = relationship("Lead", back_populates="interactions")
    customer = relationship("Customer", back_populates="interactions")
    author = relationship("User", foreign_keys=[created_by])
