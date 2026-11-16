from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.repositories.base import BaseRepository
from app.models.agent_session import AgentSession, AgentSessionMessage
from app.models.agent_run import AgentRun, ToolCall


class AgentSessionRepository(BaseRepository[AgentSession]):
    def __init__(self):
        super().__init__(AgentSession)

    def get_by_user(self, db: Session, user_id: str) -> List[AgentSession]:
        stmt = select(AgentSession).where(AgentSession.user_id == user_id).order_by(AgentSession.updated_at.desc())
        return list(db.execute(stmt).scalars().all())


class AgentRunRepository(BaseRepository[AgentRun]):
    def __init__(self):
        super().__init__(AgentRun)

    def get_by_user(self, db: Session, user_id: str, limit: int = 50) -> List[AgentRun]:
        stmt = select(AgentRun).where(AgentRun.user_id == user_id).order_by(AgentRun.created_at.desc()).limit(limit)
        return list(db.execute(stmt).scalars().all())


class ToolCallRepository(BaseRepository[ToolCall]):
    def __init__(self):
        super().__init__(ToolCall)

    def get_by_run(self, db: Session, run_id: str) -> List[ToolCall]:
        stmt = select(ToolCall).where(ToolCall.run_id == run_id).order_by(ToolCall.created_at.asc())
        return list(db.execute(stmt).scalars().all())


agent_session_repo = AgentSessionRepository()
agent_run_repo = AgentRunRepository()
tool_call_repo = ToolCallRepository()
