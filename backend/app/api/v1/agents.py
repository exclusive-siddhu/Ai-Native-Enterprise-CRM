from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.core.deps import get_current_user
from app.core.rate_limit import rate_limit_ai
from app.agents.runner import agent_runner
from app.repositories.agent_repo import agent_run_repo, agent_session_repo
from app.schemas.agent import (
    AgentInfoResponse,
    AgentTaskRequest,
    AgentRunResponse,
    AgentSessionResponse,
    ChatMessageResponse,
    ToolCallResponse,
    ChatRequest,
)
from app.models.user import User

router = APIRouter(prefix="/agents", tags=["Agent Operations"])

AGENT_ROSTER: List[AgentInfoResponse] = [
    AgentInfoResponse(
        name="crm_coordinator",
        display_name="CRM Workflow Coordinator",
        description="Root parent agent coordinating multi-agent CRM operations, proposal drafting, and human approval submission.",
        role="Orchestrator",
        tools=["lead_intelligence_tool", "customer_intelligence_tool", "sales_intelligence_tool", "knowledge_search_tool", "propose_followup"],
    ),
    AgentInfoResponse(
        name="lead_intelligence",
        display_name="Lead Intelligence Agent",
        description="Analyzes lead attributes, interaction counts, and predicts conversion priority categories (Hot/Warm/Cold).",
        role="Specialist",
        tools=["get_leads", "get_lead_details", "get_lead_score"],
    ),
    AgentInfoResponse(
        name="customer_intelligence",
        display_name="Customer Intelligence Agent",
        description="Assesses account engagement timelines, monitors retention, and explains churn risk factors using SHAP.",
        role="Specialist",
        tools=["get_customer", "get_customer_timeline", "get_churn_risk"],
    ),
    AgentInfoResponse(
        name="sales_intelligence",
        display_name="Sales Pipeline Agent",
        description="Tracks opportunity velocity, identifies delayed deals, and structures proactive outreach plans.",
        role="Specialist",
        tools=["get_opportunities", "get_delayed_deals", "draft_followup_plan"],
    ),
    AgentInfoResponse(
        name="knowledge_agent",
        display_name="Customer Knowledge Agent",
        description="Retrieves grounded answers with exact source citations from customer contracts and proposals.",
        role="Specialist",
        tools=["search_customer_documents", "mcp_knowledge_lookup"],
    ),
]


@router.get("", response_model=List[AgentInfoResponse])
def list_available_agents(
    current_user: User = Depends(get_current_user),
):
    """Module 9: Display roster of available AI agents and their tools."""
    return AGENT_ROSTER


@router.post("/run", response_model=AgentRunResponse)
def submit_agent_task(
    task_req: AgentTaskRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(rate_limit_ai),
):
    """Module 9: Submit task to AI agent with tool execution tracking and telemetry."""
    return agent_runner.run_task(db=db, current_user=current_user, request=task_req)


@router.post("/chat", response_model=AgentRunResponse)
def chat_with_agent(
    chat_req: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(rate_limit_ai),
):
    """Module 9: Chat directly with CRM Coordinator agent."""
    task_req = AgentTaskRequest(
        agent_name=chat_req.agent_name,
        prompt=chat_req.prompt,
        session_id=chat_req.session_id,
    )
    return agent_runner.run_task(db=db, current_user=current_user, request=task_req)


@router.get("/runs", response_model=List[AgentRunResponse])
def list_agent_runs(
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Module 9: Display agent execution history and status."""
    runs = agent_run_repo.get_by_user(db, current_user.id, limit=limit)
    res = []
    for r in runs:
        item = AgentRunResponse.model_validate(r)
        item.tool_calls = [ToolCallResponse.model_validate(tc) for tc in r.tool_calls]
        res.append(item)
    return res


@router.get("/runs/{id}", response_model=AgentRunResponse)
def get_agent_run(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve detailed run status and tool call execution logs."""
    run = agent_run_repo.get(db, id)
    if not run:
        raise HTTPException(status_code=404, detail="Agent run not found")
    res = AgentRunResponse.model_validate(run)
    res.tool_calls = [ToolCallResponse.model_validate(tc) for tc in run.tool_calls]
    return res


@router.get("/sessions", response_model=List[AgentSessionResponse])
def list_chat_sessions(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List persistent agent chat sessions."""
    sessions = agent_session_repo.get_by_user(db, current_user.id)
    res = []
    for s in sessions:
        r = AgentSessionResponse.model_validate(s)
        r.message_count = len(s.messages) if s.messages else 0
        res.append(r)
    return res


@router.get("/sessions/{id}/messages", response_model=List[ChatMessageResponse])
def get_session_messages(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve persistent conversation history for a session."""
    from app.agents.session_service import session_service
    messages = session_service.get_session_history(db, id)
    return [ChatMessageResponse.model_validate(m) for m in messages]
