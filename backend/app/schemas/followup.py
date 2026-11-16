from typing import Optional
from datetime import datetime, date
from pydantic import BaseModel
from app.models.followup import FollowupStatus, FollowupCreatedByType


class FollowupBase(BaseModel):
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    due_date: date
    assigned_to: Optional[str] = None


class FollowupCreate(FollowupBase):
    created_by_type: FollowupCreatedByType = FollowupCreatedByType.USER


class FollowupUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[date] = None
    status: Optional[FollowupStatus] = None
    assigned_to: Optional[str] = None


class FollowupResponse(FollowupBase):
    id: str
    status: FollowupStatus
    created_by_type: FollowupCreatedByType
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
