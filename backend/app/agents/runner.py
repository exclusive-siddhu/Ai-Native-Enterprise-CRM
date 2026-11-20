import time
import uuid
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.agents.coordinator import coordinator_agent
from app.agents.session_service import session_service
from app.repositories.agent_repo import agent_run_repo, tool_call_repo
from app.models.agent_run import AgentRun, AgentRunStatus, ToolCall
from app.models.user import User
from app.schemas.agent import AgentTaskRequest, AgentRunResponse, ToolCallResponse
from app.observability.tracing import setup_observability, get_tracer
from app.core.logging import logger


class AgentRunner:
    def __init__(self):
        setup_observability()

    @staticmethod
    def run_task(
        db: Session,
        current_user: User,
        request: AgentTaskRequest,
    ) -> AgentRunResponse:
        """Execute agent workflow, persisting run records, session history, and telemetry."""
        start_time = time.time()
        trace_id = f"trace-{uuid.uuid4().hex[:12]}"

        # 1. Create run record
        run = agent_run_repo.create(
            db,
            {
                "user_id": current_user.id,
                "agent_name": request.agent_name,
                "input_prompt": request.prompt,
                "status": AgentRunStatus.RUNNING,
                "trace_id": trace_id,
            },
        )

        # 2. Get or initialize persistent session
        session = session_service.get_or_create_session(
            db=db,
            session_id=request.session_id,
            user_id=current_user.id,
            title=f"Chat: {request.prompt[:30]}..."
        )

        # Save user message to persistent DB session
        session_service.add_message(
            db=db,
            session_id=session.id,
            role="user",
            content=request.prompt,
        )

        tool_calls_recorded = []

        def log_tool_call(tool_name: str, arguments: Dict[str, Any], result_summary: str, status: str = "success"):
            tc = tool_call_repo.create(
                db,
                {
                    "run_id": run.id,
                    "tool_name": tool_name,
                    "arguments": arguments,
                    "result_summary": result_summary,
                    "status": status,
                    "duration_ms": 120,
                },
            )
            tool_calls_recorded.append(tc)

        try:
            # 3. Execute coordinator agent
            tracer = get_tracer()
            with tracer.start_as_current_span("agent_execution") as span:
                span.set_attribute("agent.name", request.agent_name)
                span.set_attribute("user.id", current_user.id)
                span.set_attribute("user.role", current_user.role.value)

                execution_result = coordinator_agent.execute(
                    db=db,
                    user_id=current_user.id,
                    user_role=current_user.role.value,
                    prompt=request.prompt,
                    tool_call_logger=log_tool_call,
                )

            duration_ms = int((time.time() - start_time) * 1000)
            output_text = execution_result.get("response", "Task completed.")

            # 4. Update run record
            run.status = AgentRunStatus.COMPLETED
            run.output_result = output_text
            run.duration_ms = duration_ms
            db.commit()
            db.refresh(run)

            # 5. Persist assistant response in session
            session_service.add_message(
                db=db,
                session_id=session.id,
                role="assistant",
                content=output_text,
                source_type=execution_result.get("source_type", "llm"),
                tool_calls=[
                    {"name": tc.tool_name, "args": tc.arguments, "status": tc.status}
                    for tc in tool_calls_recorded
                ],
            )

            return AgentRunResponse(
                id=run.id,
                agent_name=run.agent_name,
                input_prompt=run.input_prompt,
                output_result=run.output_result,
                response=run.output_result,
                proposed_approval_id=execution_result.get("proposal_id"),
                status=run.status,
                trace_id=run.trace_id,
                duration_ms=run.duration_ms,
                created_at=run.created_at,
                tool_calls=[ToolCallResponse.model_validate(tc) for tc in tool_calls_recorded],
            )

        except Exception as exc:
            duration_ms = int((time.time() - start_time) * 1000)
            run.status = AgentRunStatus.FAILED
            run.output_result = f"Execution failed: {str(exc)}"
            run.duration_ms = duration_ms
            db.commit()
            db.refresh(run)
            logger.error("Agent execution failed for run %s: %s", run.id, exc)

            return AgentRunResponse(
                id=run.id,
                agent_name=run.agent_name,
                input_prompt=run.input_prompt,
                output_result=run.output_result,
                status=run.status,
                trace_id=run.trace_id,
                duration_ms=run.duration_ms,
                created_at=run.created_at,
                tool_calls=[],
            )


agent_runner = AgentRunner()
