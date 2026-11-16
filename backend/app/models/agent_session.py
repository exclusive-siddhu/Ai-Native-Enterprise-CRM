import uuid
from typing import Optional, Dict, Any, List
from datetime import datetime, timezone
from sqlalchemy import String, ForeignKey, JSON, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db.base import Base, TimestampMixin


class AgentSession(Base, TimestampMixin):
    __tablename__ = "agent_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), default="CRM Assistant Session", nullable=False)
    session_metadata: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    messages = relationship("AgentSessionMessage", back_populates="session", cascade="all, delete-orphan", order_by="AgentSessionMessage.created_at")


class AgentSessionMessage(Base, TimestampMixin):
    __tablename__ = "agent_session_messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id: Mapped[str] = mapped_column(String(36), ForeignKey("agent_sessions.id"), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(50), nullable=False)  # user | assistant | system | tool
    content: Mapped[str] = mapped_column(Text, nullable=False)
    tool_calls: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(JSON, nullable=True)
    source_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Relationships
    session = relationship("AgentSession", back_populates="messages")
