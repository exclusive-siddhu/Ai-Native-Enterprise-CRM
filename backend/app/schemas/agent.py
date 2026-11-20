from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from app.models.agent_run import AgentRunStatus


class AgentInfoResponse(BaseModel):
    name: str
    display_name: str
    description: str
    role: str
    tools: List[str]


class AgentTaskRequest(BaseModel):
    agent_name: str = "crm_coordinator"
    prompt: str
    session_id: Optional[str] = None
    context: Optional[Dict[str, Any]] = None


class ToolCallResponse(BaseModel):
    id: str
    tool_name: str
    arguments: Optional[Dict[str, Any]] = None
    result_summary: Optional[str] = None
    status: str
    duration_ms: int
    created_at: datetime

    class Config:
        from_attributes = True


class AgentRunResponse(BaseModel):
    id: str
    agent_name: str
    input_prompt: str
    output_result: Optional[str] = None
    response: Optional[str] = None
    proposed_approval_id: Optional[str] = None
    status: AgentRunStatus
    trace_id: Optional[str] = None
    duration_ms: int
    created_at: datetime
    tool_calls: List[ToolCallResponse] = []

    class Config:
        from_attributes = True


class ChatRequest(BaseModel):
    prompt: str
    session_id: Optional[str] = None
    agent_name: str = "crm_coordinator"


class AgentSessionResponse(BaseModel):
    id: str
    title: str
    created_at: datetime
    message_count: int = 0

    class Config:
        from_attributes = True


class ChatMessageResponse(BaseModel):
    id: str
    role: str
    content: str
    tool_calls: Optional[List[Dict[str, Any]]] = None
    source_type: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
