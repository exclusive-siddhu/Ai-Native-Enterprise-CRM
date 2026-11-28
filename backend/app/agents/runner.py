import time
import uuid
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.agents.coordinator import coordinator_agent, AGENT_LABELS
from app.agents.lead_agent import lead_agent
from app.agents.customer_agent import customer_agent
from app.agents.sales_agent import sales_agent
from app.agents.knowledge_agent import knowledge_agent
from app.agents.session_service import session_service
from app.ai.reply_writer import sanitize_plain_text
from app.core.config import settings
from app.repositories.agent_repo import agent_run_repo, tool_call_repo
from app.models.agent_run import AgentRun, AgentRunStatus, ToolCall
from app.models.user import User
from app.schemas.agent import AgentTaskRequest, AgentRunResponse, ToolCallResponse, AgentUsedItem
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

        # Load recent session history (last 6 messages) before saving current turn
        prior_msgs = session_service.get_session_history(db, session.id) or []
        history_turns = [
            {"role": m.role, "content": m.content}
            for m in prior_msgs[-6:]
        ]

        # Save user message to persistent DB session
        session_service.add_message(
            db=db,
            session_id=session.id,
            role="user",
            content=request.prompt,
        )

        tool_calls_recorded = []
        last_tool_mark = [time.perf_counter()]

        def log_tool_call(tool_name: str, arguments: Dict[str, Any], result_summary: Any, status: str = "success"):
            now = time.perf_counter()
            measured_ms = max(1, int((now - last_tool_mark[0]) * 1000))
            last_tool_mark[0] = now
            summary_str = result_summary if isinstance(result_summary, str) else str(result_summary)
            tc = tool_call_repo.create(
                db,
                {
                    "run_id": run.id,
                    "tool_name": tool_name,
                    "arguments": arguments,
                    "result_summary": summary_str,
                    "status": status,
                    "duration_ms": measured_ms,
                },
            )
            tool_calls_recorded.append(tc)

        try:
            # 3. Execute requested agent
            tracer = get_tracer()
            with tracer.start_as_current_span("agent_execution") as span:
                span.set_attribute("agent.name", request.agent_name)
                span.set_attribute("user.id", current_user.id)
                span.set_attribute("user.role", current_user.role.value)

                if request.agent_name == "lead_intelligence":
                    execution_result = lead_agent.run(
                        db=db,
                        user_id=current_user.id,
                        prompt=request.prompt,
                        tool_call_logger=log_tool_call,
                    )
                elif request.agent_name == "customer_intelligence":
                    execution_result = customer_agent.run(
                        db=db,
                        user_id=current_user.id,
                        prompt=request.prompt,
                        tool_call_logger=log_tool_call,
                    )
                elif request.agent_name == "sales_intelligence":
                    execution_result = sales_agent.run(
                        db=db,
                        user_id=current_user.id,
                        prompt=request.prompt,
                        tool_call_logger=log_tool_call,
                    )
                elif request.agent_name == "knowledge_agent":
                    execution_result = knowledge_agent.run(
                        db=db,
                        user_id=current_user.id,
                        query=request.prompt,
                        tool_call_logger=log_tool_call,
                    )
                else:
                    execution_result = coordinator_agent.execute(
                        db=db,
                        user_id=current_user.id,
                        user_role=current_user.role.value,
                        prompt=request.prompt,
                        tool_call_logger=log_tool_call,
                        history=history_turns,
                        session_id=session.id,
                    )

            duration_ms = int((time.time() - start_time) * 1000)
            output_text = sanitize_plain_text(execution_result.get("response", "Task completed."))
            raw_agents = execution_result.get("agents_used") or [
                {"id": request.agent_name, "label": AGENT_LABELS.get(request.agent_name, request.agent_name)}
            ]
            agents_used = [AgentUsedItem(**a) for a in raw_agents]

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
                session_id=session.id,
                model_name=settings.GEMINI_MODEL,
                agents_used=agents_used,
                action_drafts=execution_result.get("action_drafts", []),
                status=run.status,
                trace_id=run.trace_id,
                duration_ms=run.duration_ms,
                created_at=run.created_at,
                tool_calls=[ToolCallResponse.model_validate(tc) for tc in tool_calls_recorded],
            )

        except Exception as exc:
            logger.error("Agent execution failed for run %s: %s", run.id, exc)
            db.rollback()
            duration_ms = int((time.time() - start_time) * 1000)
            friendly_msg = "The AI is busy or hit a temporary issue. Please try again in a moment."
            run_row = agent_run_repo.get(db, run.id) or run
            run_row.status = AgentRunStatus.FAILED
            run_row.output_result = friendly_msg
            run_row.duration_ms = duration_ms
            db.commit()
            db.refresh(run_row)

            return AgentRunResponse(
                id=run_row.id,
                agent_name=run_row.agent_name,
                input_prompt=run_row.input_prompt,
                output_result=friendly_msg,
                response=friendly_msg,
                session_id=session.id,
                agents_used=[AgentUsedItem(id="crm_coordinator", label="Workflow Coordinator")],
                status=run_row.status,
                trace_id=run_row.trace_id,
                duration_ms=run_row.duration_ms,
                created_at=run_row.created_at,
                tool_calls=[],
            )


agent_runner = AgentRunner()
