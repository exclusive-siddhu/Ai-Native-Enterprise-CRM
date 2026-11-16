from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel
from app.models.interaction import InteractionType


class InteractionBase(BaseModel):
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    type: InteractionType = InteractionType.CALL
    raw_notes: str
    occurred_at: Optional[datetime] = None


class InteractionCreate(InteractionBase):
    pass


class InteractionResponse(InteractionBase):
    id: str
    ai_summary: Optional[str] = None
    action_items: Optional[List[str]] = None
    summary_source: str = "user"
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SummarizeResponse(BaseModel):
    interaction_id: str
    ai_summary: str
    action_items: List[str]
    suggested_followups: List[str]
    source_type: str = "llm"
