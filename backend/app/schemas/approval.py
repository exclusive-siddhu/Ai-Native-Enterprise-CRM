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


class OpportunityOutcomePayloadSchema(BaseModel):
    opportunity_id: str
    stage: str  # "closed_won" | "closed_lost"
    title: Optional[str] = None


class ReassignOwnerPayloadSchema(BaseModel):
    entity_type: str  # "lead" | "customer" | "opportunity" | "followup"
    entity_id: str
    new_owner_id: str


class ConvertLeadPayloadSchema(BaseModel):
    lead_id: str
    create_opportunity: bool = True
    opportunity_title: Optional[str] = None
    opportunity_value: float = 25000.0


class DeleteRecordPayloadSchema(BaseModel):
    entity_type: str  # "lead" | "customer" | "opportunity" | "followup" | "document"
    entity_id: str
    label: Optional[str] = None


class ApprovalCreateRequest(BaseModel):
    action_type: str
    payload: Dict[str, Any]
    requested_by_agent: str
    requested_via: Optional[str] = "AI Assistant"


class ApprovalActionRequest(BaseModel):
    review_notes: Optional[str] = None
    decision_note: Optional[str] = None
    reason: Optional[str] = None


class ApprovalResponse(BaseModel):
    id: str
    action_type: str
    payload: Dict[str, Any]
    status: ApprovalStatus
    requested_by_agent: str
    requested_by_user_id: Optional[str] = None
    requested_via: Optional[str] = None
    requested_by_name: Optional[str] = None
    requested_by_role: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_notes: Optional[str] = None
    decided_by_user_id: Optional[str] = None
    decided_by_name: Optional[str] = None
    decided_by_role: Optional[str] = None
    decided_at: Optional[datetime] = None
    decision: Optional[str] = None
    decision_note: Optional[str] = None
    executed_at: Optional[datetime] = None
    summary: Optional[str] = None
    execution_result: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
