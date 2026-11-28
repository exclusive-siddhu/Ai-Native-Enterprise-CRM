from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, model_validator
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
    result: Optional[Any] = None
    status: str
    duration_ms: int
    latency_ms: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True

    @model_validator(mode="after")
    def sync_result_and_latency(self) -> "ToolCallResponse":
        if self.latency_ms is None and self.duration_ms is not None:
            self.latency_ms = self.duration_ms
        if self.result is None and self.result_summary is not None:
            self.result = self.result_summary
        return self


class AgentUsedItem(BaseModel):
    id: str
    label: str


class ActionDraftResponse(BaseModel):
    id: str
    action: str
    tier: str
    status: str
    summary: str
    payload: Dict[str, Any] = {}
    defaults_applied: List[str] = []
    duplicate_warning: Optional[str] = None
    missing_fields: List[str] = []
    expires_at: Optional[datetime] = None
    result: Optional[Dict[str, Any]] = None


class AgentRunResponse(BaseModel):
    id: str
    agent_name: str
    input_prompt: str
    prompt: Optional[str] = None
    output_result: Optional[str] = None
    response: Optional[str] = None
    proposed_approval_id: Optional[str] = None
    session_id: Optional[str] = None
    model_name: Optional[str] = None
    agents_used: List[AgentUsedItem] = []
    action_drafts: List[ActionDraftResponse] = []
    status: AgentRunStatus
    trace_id: Optional[str] = None
    duration_ms: int
    created_at: datetime
    tool_calls: List[ToolCallResponse] = []

    class Config:
        from_attributes = True

    @model_validator(mode="after")
    def sync_prompt_and_response(self) -> "AgentRunResponse":
        if not self.prompt and self.input_prompt:
            self.prompt = self.input_prompt
        if not self.response and self.output_result:
            self.response = self.output_result
        return self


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
