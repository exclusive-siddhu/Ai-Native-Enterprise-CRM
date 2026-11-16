import uuid
import enum
from typing import Optional, Dict, Any
from sqlalchemy import String, Float, Enum, ForeignKey, JSON, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TimestampMixin


class CustomerStatus(str, enum.Enum):
    ACTIVE = "active"
    AT_RISK = "at_risk"
    CHURNED = "churned"
    INACTIVE = "inactive"


class Customer(Base, TimestampMixin):
    __tablename__ = "customers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    company: Mapped[str] = mapped_column(String(255), index=True, nullable=False)
    industry: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[CustomerStatus] = mapped_column(Enum(CustomerStatus), default=CustomerStatus.ACTIVE, index=True, nullable=False)
    
    # Predictive Churn Risk & Explainability (SHAP)
    churn_risk_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    churn_risk_source: Mapped[str] = mapped_column(String(50), default="statistical", nullable=False)  # statistical | ml_model
    shap_factors: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    segment_label: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Ownership & Metadata
    owner_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    owner = relationship("User", back_populates="assigned_customers", foreign_keys=[owner_id])
    originating_lead = relationship("Lead", back_populates="converted_customer", foreign_keys="Lead.converted_customer_id", uselist=False)
    opportunities = relationship("Opportunity", back_populates="customer", cascade="all, delete-orphan")
    interactions = relationship("Interaction", back_populates="customer", cascade="all, delete-orphan")
    followups = relationship("Followup", back_populates="customer", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="customer", cascade="all, delete-orphan")
