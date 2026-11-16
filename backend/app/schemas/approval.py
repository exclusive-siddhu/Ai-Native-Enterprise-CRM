from typing import Optional, Dict, Any, List
from datetime import datetime, date
from pydantic import BaseModel, Field
from app.models.approval import ApprovalStatus
from app.models.lead import LeadStatus


class FollowupPayloadSchema(BaseModel):
    title: str = Field(..., min_length=3)
    due_date: str  # YYYY-MM-DD
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    description: Optional[str] = None
    assigned_to: Optional[str] = None


class LeadStatusPayloadSchema(BaseModel):
    lead_id: str
    new_status: LeadStatus
    notes: Optional[str] = None


class InteractionPayloadSchema(BaseModel):
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    raw_notes: str
    type: str = "note"


class ApprovalCreateRequest(BaseModel):
    action_type: str
    payload: Dict[str, Any]
    requested_by_agent: str


class ApprovalActionRequest(BaseModel):
    review_notes: Optional[str] = None


class ApprovalResponse(BaseModel):
    id: str
    action_type: str
    payload: Dict[str, Any]
    status: ApprovalStatus
    requested_by_agent: str
    requested_by_user_id: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_notes: Optional[str] = None
    execution_result: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
