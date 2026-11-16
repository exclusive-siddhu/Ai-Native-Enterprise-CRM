from typing import Dict, Any, List, Optional
from datetime import date, timedelta
from sqlalchemy.orm import Session
from app.agents.lead_agent import lead_agent
from app.agents.customer_agent import customer_agent
from app.agents.sales_agent import sales_agent
from app.agents.knowledge_agent import knowledge_agent
from app.agents.tools.proposal_tools import propose_followup, propose_lead_status
from app.core.logging import logger


class CRMCoordinatorAgent:
    name = "crm_coordinator"
    description = (
        "Root orchestrator for CRM intelligence. Routes queries to specialist AgentTools, "
        "synthesizes insights, and prepares structured action proposals for human manager approval."
    )

    @classmethod
    def execute(
        cls,
        db: Session,
        user_id: str,
        user_role: str,
        prompt: str,
        tool_call_logger: Optional[Any] = None,
    ) -> Dict[str, Any]:
        """
        Execute multi-agent workflow wrapping specialists as AgentTools to avoid ADK transfer dead-ends.
        """
        logger.info("CRMCoordinatorAgent executing prompt: '%s' for user: %s (%s)", prompt, user_id, user_role)
        p_lower = prompt.lower()
        tools_executed = []

        # 1. High-priority lead follow-up 7-step workflow
        if any(w in p_lower for w in ["priority", "hot", "lead", "follow-up", "followup", "schedule"]):
            # Step A: Delegate to Lead Intelligence AgentTool
            lead_result = lead_agent.run(db=db, user_id=user_id, prompt=prompt)
            if tool_call_logger:
                tool_call_logger(
                    tool_name="lead_intelligence_tool",
                    arguments={"prompt": prompt},
                    result_summary=lead_result.get("summary", ""),
                    status="success"
                )

            hot_leads = lead_result.get("hot_leads", [])
            target_lead_id = hot_leads[0]["id"] if hot_leads else None
            target_lead_name = hot_leads[0]["name"] if hot_leads else "High-Priority Prospect"

            # Step B: Delegate to Sales Intelligence AgentTool
            sales_result = sales_agent.run(
                db=db,
                user_id=user_id,
                prompt=prompt,
                target_lead_ids=[target_lead_id] if target_lead_id else []
            )
            if tool_call_logger:
                tool_call_logger(
                    tool_name="sales_intelligence_tool",
                    arguments={"target_lead_ids": [target_lead_id] if target_lead_id else []},
                    result_summary=sales_result.get("summary", ""),
                    status="success"
                )

            # Step C: Propose Action (Write Tool creates PENDING approval row)
            due_in_3_days = str(date.today() + timedelta(days=3))
            proposal_res = propose_followup(
                db=db,
                user_id=user_id,
                title=f"Executive Follow-up: {target_lead_name}",
                due_date=due_in_3_days,
                lead_id=target_lead_id,
                description="Automated AI proposal based on high lead score and engagement signals.",
                agent_name=cls.name,
            )
            if tool_call_logger:
                tool_call_logger(
                    tool_name="propose_followup",
                    arguments={"lead_id": target_lead_id, "title": f"Executive Follow-up: {target_lead_name}"},
                    result_summary=proposal_res.get("message", ""),
                    status="success"
                )

            response_text = (
                f"### Lead Analysis & Action Proposal\n\n"
                f"• **Lead Intelligence**: Identified {len(hot_leads)} hot lead(s). Top target is **{target_lead_name}**.\n"
                f"• **Sales Intelligence**: Prepared executive outreach strategy due by {due_in_3_days}.\n"
                f"• **Approval Gate**: Created proposal **#{proposal_res['approval_id']}** with status `PENDING`.\n\n"
                f"⚠️ *Per company policy, this action requires approval by a Sales Manager before being scheduled.*"
            )

            return {
                "agent_name": cls.name,
                "response": response_text,
                "proposal_id": proposal_res.get("approval_id"),
                "status": "completed",
                "source_type": "llm",
            }

        # 2. Customer Health & Churn Risk Workflow
        elif any(w in p_lower for w in ["churn", "retention", "customer health", "at risk"]):
            cust_res = customer_agent.run(db=db, user_id=user_id, prompt=prompt)
            if tool_call_logger:
                tool_call_logger(
                    tool_name="customer_intelligence_tool",
                    arguments={"prompt": prompt},
                    result_summary=f"Found {cust_res.get('at_risk_count')} at-risk customer(s)",
                    status="success"
                )
            
            return {
                "agent_name": cls.name,
                "response": (
                    f"Customer health scan completed. Identified {cust_res['at_risk_count']} customer(s) at elevated risk of churn. "
                    f"{cust_res['recommendation']}"
                ),
                "status": "completed",
                "source_type": "llm",
            }

        # 3. Knowledge / Document RAG Q&A Workflow
        elif any(w in p_lower for w in ["document", "contract", "proposal", "knowledge", "policy"]):
            know_res = knowledge_agent.run(db=db, user_id=user_id, query=prompt)
            if tool_call_logger:
                tool_call_logger(
                    tool_name="knowledge_search_tool",
                    arguments={"query": prompt},
                    result_summary="Retrieved grounded answer",
                    status="success"
                )

            return {
                "agent_name": cls.name,
                "response": know_res.get("answer", "Information not found."),
                "sources": know_res.get("sources", []),
                "status": "completed",
                "source_type": "llm",
            }

        # 4. General Assistant fallback
        else:
            lead_summary = lead_agent.run(db=db, user_id=user_id, prompt="status")
            return {
                "agent_name": cls.name,
                "response": (
                    f"Hello! I am your AI CRM Assistant. I am connected to your CRM database, knowledge repository, "
                    f"and predictive ML models. Currently tracking active leads with {len(lead_summary.get('hot_leads', []))} high-priority target(s). "
                    f"How can I assist your sales operations today?"
                ),
                "status": "completed",
                "source_type": "llm",
            }


coordinator_agent = CRMCoordinatorAgent()
