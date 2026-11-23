from typing import Optional, List, Any
from datetime import datetime
from pydantic import BaseModel, model_validator
from app.models.interaction import InteractionType


class InteractionBase(BaseModel):
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    type: InteractionType = InteractionType.CALL
    raw_notes: str
    occurred_at: Optional[datetime] = None


class InteractionCreate(BaseModel):
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    type: Optional[InteractionType] = InteractionType.CALL
    channel: Optional[str] = None
    raw_notes: Optional[str] = None
    content: Optional[str] = None
    direction: Optional[str] = None
    subject: Optional[str] = None
    occurred_at: Optional[datetime] = None

    @model_validator(mode="before")
    @classmethod
    def normalize_interaction_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            # 1. Normalize type/channel
            raw_type = data.get("type") or data.get("channel") or "call"
            try:
                data["type"] = InteractionType(str(raw_type).lower())
            except ValueError:
                data["type"] = InteractionType.CALL

            # 2. Normalize raw_notes / content / subject / direction
            notes = data.get("raw_notes") or data.get("content") or ""
            subject = data.get("subject")
            direction = data.get("direction")
            headers = []
            if direction:
                headers.append(f"[{direction.capitalize()}]")
            if subject:
                headers.append(f"Subject: {subject}")

            if headers and notes:
                data["raw_notes"] = f"{' '.join(headers)}\n{notes}"
            elif headers and not notes:
                data["raw_notes"] = " ".join(headers)
            else:
                data["raw_notes"] = notes or "Activity logged."

            # Ensure empty strings for lead_id/customer_id are None
            if not data.get("lead_id"):
                data["lead_id"] = None
            if not data.get("customer_id"):
                data["customer_id"] = None

        return data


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
