from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from app.repositories.agent_repo import agent_session_repo
from app.models.agent_session import AgentSession, AgentSessionMessage


class DatabaseSessionService:
    """PostgreSQL database-backed session service for ADK agents ensuring conversation persistence."""

    @staticmethod
    def get_or_create_session(db: Session, session_id: Optional[str], user_id: str, title: str = "CRM Assistant Session") -> AgentSession:
        if session_id:
            session = agent_session_repo.get(db, session_id)
            if session and session.user_id == user_id:
                return session

        # Create new session
        new_session = agent_session_repo.create(
            db,
            {
                "user_id": user_id,
                "title": title,
                "session_metadata": {"created_via": "adk_runner"},
            },
        )
        return new_session

    @staticmethod
    def add_message(
        db: Session,
        session_id: str,
        role: str,
        content: str,
        tool_calls: Optional[List[Dict[str, Any]]] = None,
        source_type: Optional[str] = None,
    ) -> AgentSessionMessage:
        msg = AgentSessionMessage(
            session_id=session_id,
            role=role,
            content=content,
            tool_calls=tool_calls,
            source_type=source_type,
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)
        return msg

    @staticmethod
    def get_session_history(db: Session, session_id: str) -> List[AgentSessionMessage]:
        session = agent_session_repo.get(db, session_id)
        if not session:
            return []
        return session.messages


session_service = DatabaseSessionService()
