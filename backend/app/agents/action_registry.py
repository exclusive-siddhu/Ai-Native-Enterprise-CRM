from dataclasses import dataclass
from datetime import date, datetime
from typing import Any, Callable, Dict, List, Optional, Type
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.lead import LeadStatus, LeadPriority
from app.models.customer import CustomerStatus
from app.models.opportunity import OpportunityStage, OpportunityOutcome
from app.models.followup import FollowupStatus
from app.models.interaction import InteractionType

from app.schemas.lead import LeadCreate, LeadUpdate
from app.schemas.customer import CustomerCreate, CustomerUpdate
from app.schemas.opportunity import OpportunityCreate, OpportunityUpdate
from app.schemas.interaction import InteractionCreate
from app.schemas.followup import FollowupCreate
from app.schemas.approval import ApprovalCreateRequest

from app.services.lead_service import lead_service
from app.services.customer_service import customer_service
from app.services.opportunity_service import opportunity_service
from app.services.interaction_service import interaction_service
from app.services.followup_service import followup_service
from app.services.dashboard_service import dashboard_service
from app.services.analytics_service import analytics_service
from app.services.approval_service import approval_service
from app.ai.summarizer import summarize_interaction_notes
from app.rag.qa import answer_knowledge_query

from app.repositories.lead_repo import lead_repo
from app.repositories.customer_repo import customer_repo
from app.repositories.opportunity_repo import opportunity_repo
from app.repositories.interaction_repo import interaction_repo
from app.repositories.followup_repo import followup_repo

ALL_ROLES = [UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_MANAGER, UserRole.SALES_REP]
MANAGER_AND_ADMIN = [UserRole.ADMIN, UserRole.MANAGER, UserRole.SALES_MANAGER]


class EmptyInput(BaseModel):
    pass


class MoveStageInput(BaseModel):
    opportunity_id: str
    new_stage: OpportunityStage


class CompleteFollowupInput(BaseModel):
    followup_id: str


class RescheduleFollowupInput(BaseModel):
    followup_id: str
    due_date: date


class SummarizeInteractionInput(BaseModel):
    interaction_id: str


class UpdateLeadActionInput(BaseModel):
    lead_id: str
    status: Optional[LeadStatus] = None
    priority: Optional[LeadPriority] = None
    notes: Optional[str] = None
    phone: Optional[str] = None


class UpdateCustomerActionInput(BaseModel):
    customer_id: str
    status: Optional[CustomerStatus] = None
    notes: Optional[str] = None
    phone: Optional[str] = None


class UpdateOpportunityActionInput(BaseModel):
    opportunity_id: str
    value: Optional[float] = None
    expected_close_date: Optional[date] = None
    owner_id: Optional[str] = None
    title: Optional[str] = None


class AddNoteInput(BaseModel):
    lead_id: Optional[str] = None
    customer_id: Optional[str] = None
    note: str = Field(..., min_length=1)


class MarkWonLostInput(BaseModel):
    opportunity_id: str
    stage: str  # "closed_won" | "closed_lost"
    title: Optional[str] = None


class ReassignOwnerInput(BaseModel):
    entity_type: str
    entity_id: str
    new_owner_id: str


class ConvertLeadInput(BaseModel):
    lead_id: str
    create_opportunity: bool = True
    opportunity_title: Optional[str] = None
    opportunity_value: float = 25000.0


class DeleteRecordInput(BaseModel):
    entity_type: str
    entity_id: str
    label: Optional[str] = None


@dataclass
class ActionSpec:
    name: str
    description: str
    tier: str  # "read" | "tier1" | "tier2" | "unsupported"
    allowed_roles: List[UserRole]
    input_schema: Optional[Type[BaseModel]]
    executor: Optional[Callable[[Session, User, Dict[str, Any]], Dict[str, Any]]] = None
    entity_type: str = ""
    link_base: str = "/dashboard"


# ---------------------------------------------------------------------------
# Read-only executors (role-scoped, max 10 items + total count)
# ---------------------------------------------------------------------------
def exec_list_leads(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    rows = lead_service.list_leads(
        db=db,
        current_user=user,
        query=params.get("text") or params.get("query"),
        status=LeadStatus(params["status"]) if params.get("status") else None,
        priority=LeadPriority(params["priority"]) if params.get("priority") else None,
        limit=200,
    )
    items = [
        {
            "id": l.id,
            "name": f"{l.first_name} {l.last_name}",
            "email": l.email,
            "company": l.company,
            "status": l.status.value,
            "priority": l.priority.value,
            "score": l.score,
            "score_source": l.score_source,
            "score_factors": l.score_factors,
        }
        for l in rows
    ]
    limit = min(int(params.get("limit", 10)), 10)
    return {"total": len(items), "items": items[:limit], "link": "/leads"}


def exec_get_lead(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    lead = lead_repo.get(db, params["lead_id"])
    if not lead:
        return {"error": "Lead not found"}
    if user.role == UserRole.SALES_REP and lead.owner_id and lead.owner_id != user.id:
        return {"error": "Access denied: lead belongs to another representative"}
    inters = interaction_repo.get_by_lead(db, lead.id)[:5]
    fus = [f for f in followup_service.list_followups(db, user) if f.lead_id == lead.id][:5]
    return {
        "id": lead.id,
        "name": f"{lead.first_name} {lead.last_name}",
        "email": lead.email,
        "company": lead.company,
        "industry": lead.industry,
        "source": lead.source,
        "status": lead.status.value,
        "priority": lead.priority.value,
        "score": lead.score,
        "score_source": lead.score_source,
        "score_factors": lead.score_factors,
        "recent_interactions": [{"type": i.type.value, "notes": i.raw_notes, "date": str(i.created_at.date())} for i in inters],
        "followups": [{"title": f.title, "due_date": str(f.due_date), "status": f.status.value} for f in fus],
        "link": "/leads",
    }


def exec_list_customers(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    rows = customer_service.list_customers(
        db=db,
        current_user=user,
        query=params.get("text") or params.get("query"),
        status=CustomerStatus(params["status"]) if params.get("status") else None,
        limit=200,
    )
    items = [
        {
            "id": c.id,
            "name": c.name,
            "company": c.company,
            "email": c.email,
            "status": c.status.value,
            "churn_risk_score": c.churn_risk_score,
        }
        for c in rows
    ]
    limit = min(int(params.get("limit", 10)), 10)
    return {"total": len(items), "items": items[:limit], "link": "/customers"}


def exec_get_customer(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    cust = customer_repo.get(db, params["customer_id"])
    if not cust:
        return {"error": "Customer not found"}
    if user.role == UserRole.SALES_REP and cust.owner_id and cust.owner_id != user.id:
        return {"error": "Access denied"}
    inters = interaction_repo.get_by_customer(db, cust.id)[:5]
    fus = followup_service.list_followups(db, user, customer_id=cust.id)[:5]
    return {
        "id": cust.id,
        "name": cust.name,
        "company": cust.company,
        "email": cust.email,
        "status": cust.status.value,
        "churn_risk_score": cust.churn_risk_score,
        "recent_interactions": [{"type": i.type.value, "notes": i.raw_notes, "date": str(i.created_at.date())} for i in inters],
        "followups": [{"title": f.title, "due_date": str(f.due_date), "status": f.status.value} for f in fus],
        "link": "/customers",
    }


def exec_list_opportunities(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    rows = opportunity_service.list_opportunities(
        db=db,
        current_user=user,
        stage=OpportunityStage(params["stage"]) if params.get("stage") else None,
        limit=200,
    )
    if user.role == UserRole.SALES_REP:
        rows = [o for o in rows if not o.owner_id or o.owner_id == user.id]
    text = (params.get("text") or "").lower()
    if text:
        rows = [o for o in rows if text in (o.title or "").lower()]
    if params.get("this_month"):
        today = date.today()
        rows = [
            o for o in rows
            if o.expected_close_date and o.expected_close_date.year == today.year and o.expected_close_date.month == today.month
        ]
    if params.get("overdue"):
        today = date.today()
        rows = [
            o for o in rows
            if o.outcome == OpportunityOutcome.OPEN and o.expected_close_date and o.expected_close_date < today
        ]
    items = [
        {
            "id": o.id,
            "title": o.title,
            "value": o.value,
            "stage": o.stage.value,
            "outcome": o.outcome.value,
            "expected_close_date": str(o.expected_close_date) if o.expected_close_date else None,
        }
        for o in rows
    ]
    limit = min(int(params.get("limit", 10)), 10)
    return {"total": len(items), "items": items[:limit], "link": "/pipeline"}


def exec_list_interactions(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    if params.get("customer_id"):
        rows = interaction_service.get_timeline_for_customer(db, params["customer_id"])
    elif params.get("lead_id"):
        rows = interaction_service.get_timeline_for_lead(db, params["lead_id"])
    else:
        rows = interaction_repo.get_multi(db, limit=100)
    items = [
        {
            "id": i.id,
            "type": i.type.value,
            "raw_notes": i.raw_notes,
            "ai_summary": i.ai_summary,
            "created_at": str(i.created_at.date()),
        }
        for i in rows
    ]
    limit = min(int(params.get("limit", 10)), 10)
    return {"total": len(items), "items": items[:limit], "link": "/interactions"}


def exec_list_followups(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    rows = followup_service.list_followups(
        db,
        user,
        pending_only=bool(params.get("pending_only") or params.get("overdue")),
        customer_id=params.get("customer_id"),
    )
    if params.get("overdue"):
        today = date.today()
        rows = [f for f in rows if f.status == FollowupStatus.PENDING and f.due_date and f.due_date < today]
    items = [
        {
            "id": f.id,
            "title": f.title,
            "due_date": str(f.due_date),
            "status": f.status.value,
            "lead_id": f.lead_id,
            "customer_id": f.customer_id,
        }
        for f in rows
    ]
    limit = min(int(params.get("limit", 10)), 10)
    return {"total": len(items), "items": items[:limit], "link": "/followups"}


def exec_pipeline_summary(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    return {**analytics_service.get_pipeline_kpis(db).model_dump(), "link": "/pipeline"}


def exec_dashboard_summary(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    return {**dashboard_service.get_summary(db).model_dump(), "link": "/dashboard"}


def exec_search_knowledge(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    res = answer_knowledge_query(
        db=db,
        query=params.get("query", ""),
        customer_id=params.get("customer_id"),
        uploaded_by=user.id,
    )
    return {**res.model_dump(), "link": "/knowledge"}


def exec_get_opportunity(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    opp = opportunity_repo.get(db, params.get("opportunity_id", ""))
    if not opp:
        return {"error": "Opportunity not found"}
    if user.role == UserRole.SALES_REP and opp.owner_id and opp.owner_id != user.id:
        return {"error": "Access denied"}
    return {
        "id": opp.id,
        "title": opp.title,
        "value": opp.value,
        "stage": opp.stage.value,
        "outcome": opp.outcome.value,
        "expected_close_date": str(opp.expected_close_date) if opp.expected_close_date else None,
        "customer_id": opp.customer_id,
        "lead_id": opp.lead_id,
        "link": "/pipeline",
    }


def exec_score_lead(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    from app.services.scoring_service import scoring_service
    lead = lead_repo.get(db, params.get("lead_id", ""))
    if not lead:
        return {"error": "Lead not found"}
    if user.role == UserRole.SALES_REP and lead.owner_id and lead.owner_id != user.id:
        return {"error": "Access denied"}
    scored = scoring_service.score_lead(db, lead)
    return {
        "id": scored.id,
        "name": f"{scored.first_name} {scored.last_name}",
        "score": scored.score,
        "priority": scored.priority.value if scored.priority else None,
        "score_source": scored.score_source,
        "score_factors": scored.score_factors,
        "link": "/leads",
    }


def exec_list_agent_runs(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    from app.repositories.agent_repo import agent_run_repo
    runs = agent_run_repo.get_multi(db, limit=10)
    if user.role == UserRole.SALES_REP:
        runs = [r for r in runs if r.user_id == user.id]
    items = [
        {
            "id": r.id,
            "agent_name": r.agent_name,
            "status": r.status.value,
            "duration_ms": r.duration_ms,
            "created_at": str(r.created_at),
        }
        for r in runs[:10]
    ]
    return {"total": len(items), "items": items, "link": "/agents"}


# ---------------------------------------------------------------------------
# Tier 1 Executors (run ONLY after human confirms draft, as logged-in user)
# ---------------------------------------------------------------------------
def exec_create_lead(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    obj = lead_service.create_lead(db, LeadCreate(**payload), current_user=user)
    return {"id": obj.id, "label": f"{obj.first_name} {obj.last_name}", "link": "/leads"}


def exec_update_lead(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = UpdateLeadActionInput(**payload)
    lead = lead_repo.get(db, data.lead_id)
    if not lead:
        raise ValueError("Lead not found.")
    if user.role == UserRole.SALES_REP and lead.owner_id and lead.owner_id != user.id:
        raise PermissionError("You do not have permission to update another representative's lead.")
    upd = LeadUpdate(**data.model_dump(exclude={"lead_id"}, exclude_none=True))
    obj = lead_service.update_lead(db, data.lead_id, upd, current_user=user)
    return {"id": obj.id, "label": f"{obj.first_name} {obj.last_name}", "status": obj.status.value, "link": "/leads"}


def exec_create_customer(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    obj = customer_service.create_customer(db, CustomerCreate(**payload), current_user=user)
    return {"id": obj.id, "label": obj.name, "link": "/customers"}


def exec_update_customer(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = UpdateCustomerActionInput(**payload)
    cust = customer_repo.get(db, data.customer_id)
    if not cust:
        raise ValueError("Customer not found.")
    if user.role == UserRole.SALES_REP and cust.owner_id and cust.owner_id != user.id:
        raise PermissionError("You do not have permission to update another representative's customer.")
    upd = CustomerUpdate(**data.model_dump(exclude={"customer_id"}, exclude_none=True))
    obj = customer_repo.update(db, cust, upd.model_dump(exclude_unset=True))
    return {"id": obj.id, "label": obj.name, "link": "/customers"}


def exec_create_opportunity(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    obj = opportunity_service.create_opportunity(db, OpportunityCreate(**payload), current_user=user)
    return {"id": obj.id, "label": obj.title, "value": obj.value, "link": "/pipeline"}


def exec_update_opportunity(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = UpdateOpportunityActionInput(**payload)
    opp = opportunity_repo.get(db, data.opportunity_id)
    if not opp:
        raise ValueError("Opportunity not found.")
    if user.role == UserRole.SALES_REP and opp.owner_id and opp.owner_id != user.id:
        raise PermissionError("You do not have permission to update another representative's deal.")
    upd = OpportunityUpdate(**data.model_dump(exclude={"opportunity_id"}, exclude_none=True))
    obj = opportunity_repo.update(db, opp, upd.model_dump(exclude_unset=True))
    return {"id": obj.id, "label": obj.title, "value": obj.value, "link": "/pipeline"}


def exec_move_opportunity_stage(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = MoveStageInput(**payload)
    if data.new_stage in (OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST):
        raise PermissionError("Moving a deal to Closed Won or Closed Lost requires manager approval.")
    opp = opportunity_repo.get(db, data.opportunity_id)
    if not opp:
        raise ValueError("Opportunity not found.")
    if user.role == UserRole.SALES_REP and opp.owner_id and opp.owner_id != user.id:
        raise PermissionError("You do not have permission to move another representative's deal.")
    obj = opportunity_service.update_stage(db, data.opportunity_id, data.new_stage, current_user=user)
    return {"id": obj.id, "label": obj.title, "stage": obj.stage.value, "link": "/pipeline"}


def exec_log_interaction(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    obj = interaction_service.create_interaction(db, InteractionCreate(**payload), current_user=user)
    return {"id": obj.id, "label": f"{obj.type.value} interaction", "link": "/interactions"}


def exec_create_followup(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    obj = followup_service.create_followup(db, FollowupCreate(**payload), current_user=user)
    return {"id": obj.id, "label": obj.title, "due_date": str(obj.due_date), "link": "/followups"}


def exec_complete_followup(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = CompleteFollowupInput(**payload)
    fu = followup_repo.get(db, data.followup_id)
    if not fu:
        raise ValueError("Follow-up not found.")
    if user.role == UserRole.SALES_REP and fu.assigned_to and fu.assigned_to != user.id:
        raise PermissionError("You can only complete follow-ups assigned to you.")
    obj = followup_service.mark_completed(db, data.followup_id, current_user=user)
    return {"id": obj.id, "label": obj.title, "status": obj.status.value, "link": "/followups"}


def exec_reschedule_followup(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = RescheduleFollowupInput(**payload)
    fu = followup_repo.get(db, data.followup_id)
    if not fu:
        raise ValueError("Follow-up not found.")
    if user.role == UserRole.SALES_REP and fu.assigned_to and fu.assigned_to != user.id:
        raise PermissionError("You can only reschedule your own follow-ups.")
    fu.due_date = data.due_date
    db.commit()
    db.refresh(fu)
    return {"id": fu.id, "label": fu.title, "due_date": str(fu.due_date), "link": "/followups"}


def exec_list_approvals(db: Session, user: User, params: Dict[str, Any]) -> Dict[str, Any]:
    from app.repositories.approval_repo import approval_repo
    rows = approval_repo.get_pending(db, limit=50)
    if params.get("mine"):
        rows = [r for r in rows if r.requested_by_user_id == user.id]
    elif params.get("needs_my_decision"):
        rows = [r for r in rows if r.requested_by_user_id != user.id]
    items = [
        {
            "id": r.id,
            "action_type": r.action_type,
            "summary": approval_service.build_summary(db, r),
            "status": r.status.value,
            "requested_by_user_id": r.requested_by_user_id,
            "created_at": str(r.created_at.date()),
        }
        for r in rows[:10]
    ]
    return {"total": len(rows), "items": items, "link": "/approvals"}


def exec_add_note(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = AddNoteInput(**payload)
    obj = interaction_service.create_interaction(
        db,
        InteractionCreate(lead_id=data.lead_id, customer_id=data.customer_id, type=InteractionType.NOTE, raw_notes=data.note),
        current_user=user,
    )
    return {"id": obj.id, "label": "Note added", "link": "/interactions"}


def exec_summarize_interaction(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
    data = SummarizeInteractionInput(**payload)
    inter = interaction_repo.get(db, data.interaction_id)
    if not inter:
        raise ValueError("Interaction not found.")
    res = summarize_interaction_notes(inter.raw_notes)
    inter.ai_summary = res["summary"]
    inter.action_items = res["action_items"]
    inter.summary_source = "llm"
    db.commit()
    return {"id": inter.id, "label": "Interaction summarized", "ai_summary": inter.ai_summary, "link": "/interactions"}


# ---------------------------------------------------------------------------
# Tier 2 Executors (create PENDING Approval Center proposals)
# ---------------------------------------------------------------------------
def exec_tier2_proposal(action_type: str) -> Callable[[Session, User, Dict[str, Any]], Dict[str, Any]]:
    def _runner(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
        approval = approval_service.propose_action(
            db=db,
            request=ApprovalCreateRequest(
                action_type=action_type,
                payload=payload,
                requested_by_agent="crm_coordinator",
                requested_via="AI Assistant",
            ),
            current_user=user,
        )
        return {
            "approval_id": approval.id,
            "status": approval.status.value,
            "link": "/approvals",
        }
    return _runner


ACTION_REGISTRY: Dict[str, ActionSpec] = {
    # Read-only
    "list_leads": ActionSpec("list_leads", "List leads with optional filters", "read", ALL_ROLES, None, exec_list_leads, "lead", "/leads"),
    "get_lead": ActionSpec("get_lead", "Get lead profile, interactions, and follow-ups", "read", ALL_ROLES, None, exec_get_lead, "lead", "/leads"),
    "list_customers": ActionSpec("list_customers", "List customers with optional filters", "read", ALL_ROLES, None, exec_list_customers, "customer", "/customers"),
    "get_customer": ActionSpec("get_customer", "Get customer 360 details and timeline", "read", ALL_ROLES, None, exec_get_customer, "customer", "/customers"),
    "list_opportunities": ActionSpec("list_opportunities", "List pipeline deals with filters", "read", ALL_ROLES, None, exec_list_opportunities, "opportunity", "/pipeline"),
    "list_interactions": ActionSpec("list_interactions", "List interactions for lead/customer", "read", ALL_ROLES, None, exec_list_interactions, "interaction", "/interactions"),
    "list_followups": ActionSpec("list_followups", "List follow-ups including overdue", "read", ALL_ROLES, None, exec_list_followups, "followup", "/followups"),
    "pipeline_summary": ActionSpec("pipeline_summary", "Get pipeline stage summary KPIs", "read", ALL_ROLES, None, exec_pipeline_summary, "opportunity", "/pipeline"),
    "dashboard_summary": ActionSpec("dashboard_summary", "Get executive dashboard KPIs", "read", ALL_ROLES, None, exec_dashboard_summary, "dashboard", "/dashboard"),
    "list_approvals": ActionSpec("list_approvals", "List pending approval requests", "read", ALL_ROLES, None, exec_list_approvals, "approval", "/approvals"),
    "get_opportunity": ActionSpec("get_opportunity", "Get deal details by ID", "read", ALL_ROLES, None, exec_get_opportunity, "opportunity", "/pipeline"),
    "score_lead": ActionSpec("score_lead", "Compute or explain lead score and factors", "read", ALL_ROLES, None, exec_score_lead, "lead", "/leads"),
    "list_agent_runs": ActionSpec("list_agent_runs", "List recent agent runs (read only)", "read", ALL_ROLES, None, exec_list_agent_runs, "agent_run", "/agents"),
    "search_knowledge": ActionSpec("search_knowledge", "Search uploaded RAG documents", "read", ALL_ROLES, None, exec_search_knowledge, "document", "/knowledge"),
    # Tier 1
    "create_lead": ActionSpec("create_lead", "Create a new lead", "tier1", ALL_ROLES, LeadCreate, exec_create_lead, "lead", "/leads"),
    "update_lead": ActionSpec("update_lead", "Update lead fields", "tier1", ALL_ROLES, UpdateLeadActionInput, exec_update_lead, "lead", "/leads"),
    "create_customer": ActionSpec("create_customer", "Create a new customer", "tier1", ALL_ROLES, CustomerCreate, exec_create_customer, "customer", "/customers"),
    "update_customer": ActionSpec("update_customer", "Update customer fields", "tier1", ALL_ROLES, UpdateCustomerActionInput, exec_update_customer, "customer", "/customers"),
    "create_opportunity": ActionSpec("create_opportunity", "Create a new deal", "tier1", ALL_ROLES, OpportunityCreate, exec_create_opportunity, "opportunity", "/pipeline"),
    "update_opportunity": ActionSpec("update_opportunity", "Update deal value, close date, or owner", "tier1", ALL_ROLES, UpdateOpportunityActionInput, exec_update_opportunity, "opportunity", "/pipeline"),
    "move_opportunity_stage": ActionSpec("move_opportunity_stage", "Move deal stage (not won/lost)", "tier1", ALL_ROLES, MoveStageInput, exec_move_opportunity_stage, "opportunity", "/pipeline"),
    "log_interaction": ActionSpec("log_interaction", "Log a call, meeting, email, or note", "tier1", ALL_ROLES, InteractionCreate, exec_log_interaction, "interaction", "/interactions"),
    "create_followup": ActionSpec("create_followup", "Schedule a follow-up task", "tier1", ALL_ROLES, FollowupCreate, exec_create_followup, "followup", "/followups"),
    "complete_followup": ActionSpec("complete_followup", "Mark a follow-up task completed", "tier1", ALL_ROLES, CompleteFollowupInput, exec_complete_followup, "followup", "/followups"),
    "reschedule_followup": ActionSpec("reschedule_followup", "Reschedule a follow-up due date", "tier1", ALL_ROLES, RescheduleFollowupInput, exec_reschedule_followup, "followup", "/followups"),
    "add_note": ActionSpec("add_note", "Add a note to a lead or customer", "tier1", ALL_ROLES, AddNoteInput, exec_add_note, "interaction", "/interactions"),
    "summarize_interaction": ActionSpec("summarize_interaction", "Summarize an interaction using AI", "tier1", ALL_ROLES, SummarizeInteractionInput, exec_summarize_interaction, "interaction", "/interactions"),
    # Tier 2 (goes to Approval Center as PENDING; only Manager/Admin can approve in Approval Center)
    "mark_opportunity_won_lost": ActionSpec("mark_opportunity_won_lost", "Mark deal Closed Won or Closed Lost (requires approval)", "tier2", ALL_ROLES, MarkWonLostInput, exec_tier2_proposal("mark_opportunity_won_lost"), "approval", "/approvals"),
    "reassign_owner": ActionSpec("reassign_owner", "Reassign record owner (requires approval)", "tier2", MANAGER_AND_ADMIN, ReassignOwnerInput, exec_tier2_proposal("reassign_owner"), "approval", "/approvals"),
    "convert_lead_to_customer": ActionSpec("convert_lead_to_customer", "Convert qualified lead to customer (requires approval)", "tier2", ALL_ROLES, ConvertLeadInput, exec_tier2_proposal("convert_lead_to_customer"), "approval", "/approvals"),
    "delete_record": ActionSpec("delete_record", "Delete a CRM record (requires manager approval)", "tier2", ALL_ROLES, DeleteRecordInput, exec_tier2_proposal("delete_record"), "approval", "/approvals"),
    # Unsupported
    "send_email": ActionSpec("send_email", "Unsupported: cannot send external emails", "unsupported", ALL_ROLES, None),
    "send_sms": ActionSpec("send_sms", "Unsupported: cannot send SMS messages", "unsupported", ALL_ROLES, None),
    "change_user_role": ActionSpec("change_user_role", "Unsupported: cannot change user roles", "unsupported", [], None),
    "change_password": ActionSpec("change_password", "Unsupported: cannot change passwords", "unsupported", [], None),
}
