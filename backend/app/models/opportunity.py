import uuid
import enum
from typing import Optional
from datetime import date
from sqlalchemy import String, Float, Enum, ForeignKey, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TimestampMixin


class OpportunityStage(str, enum.Enum):
    DISCOVERY = "discovery"
    PROPOSAL = "proposal"
    NEGOTIATION = "negotiation"
    CLOSED_WON = "closed_won"
    CLOSED_LOST = "closed_lost"


class OpportunityOutcome(str, enum.Enum):
    OPEN = "open"
    WON = "won"
    LOST = "lost"


class Opportunity(Base, TimestampMixin):
    __tablename__ = "opportunities"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    lead_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("leads.id"), nullable=True, index=True)
    customer_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("customers.id"), nullable=True, index=True)
    stage: Mapped[OpportunityStage] = mapped_column(Enum(OpportunityStage), default=OpportunityStage.DISCOVERY, index=True, nullable=False)
    value: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    expected_close_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    outcome: Mapped[OpportunityOutcome] = mapped_column(Enum(OpportunityOutcome), default=OpportunityOutcome.OPEN, index=True, nullable=False)
    owner_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True, index=True)

    # Relationships
    lead = relationship("Lead", back_populates="opportunities")
    customer = relationship("Customer", back_populates="opportunities")
    owner = relationship("User", back_populates="assigned_opportunities", foreign_keys=[owner_id])
