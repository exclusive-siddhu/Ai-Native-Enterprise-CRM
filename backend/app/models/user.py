import uuid
import enum
from sqlalchemy import String, Boolean, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TimestampMixin


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    MANAGER = "manager"
    SALES_MANAGER = "sales_manager"
    SALES_REP = "sales_rep"


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.SALES_REP, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    assigned_leads = relationship("Lead", back_populates="owner", foreign_keys="Lead.owner_id")
    assigned_customers = relationship("Customer", back_populates="owner", foreign_keys="Customer.owner_id")
    assigned_opportunities = relationship("Opportunity", back_populates="owner", foreign_keys="Opportunity.owner_id")
    assigned_followups = relationship("Followup", back_populates="assignee", foreign_keys="Followup.assigned_to")
    reviewed_approvals = relationship("Approval", back_populates="reviewer", foreign_keys="Approval.reviewed_by")
