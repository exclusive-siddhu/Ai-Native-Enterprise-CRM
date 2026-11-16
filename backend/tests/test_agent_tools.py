import pytest
from sqlalchemy.orm import Session
from app.agents.coordinator import coordinator_agent
from app.agents.lead_agent import lead_agent
from app.agents.sales_agent import sales_agent
from app.models.user import User, UserRole


def test_lead_intelligence_agent(db_session: Session):
    rep = db_session.query(User).filter(User.role == UserRole.SALES_REP).first()
    res = lead_agent.run(db_session, user_id=rep.id, prompt="Analyze high priority leads")
    assert res["agent"] == "lead_intelligence"
    assert res["status"] == "success"
    assert "summary" in res


def test_sales_intelligence_agent(db_session: Session):
    rep = db_session.query(User).filter(User.role == UserRole.SALES_REP).first()
    res = sales_agent.run(db_session, user_id=rep.id, prompt="Review delayed pipeline")
    assert res["agent"] == "sales_intelligence"
    assert "followup_plan" in res


def test_coordinator_agent_workflow(db_session: Session):
    rep = db_session.query(User).filter(User.role == UserRole.SALES_REP).first()
    tool_calls_logged = []

    def mock_logger(tool_name, arguments, result_summary, status):
        tool_calls_logged.append(tool_name)

    res = coordinator_agent.execute(
        db=db_session,
        user_id=rep.id,
        user_role=rep.role.value,
        prompt="Identify hot priority leads and schedule followups",
        tool_call_logger=mock_logger,
    )

    assert res["status"] == "completed"
    assert "proposal_id" in res
    assert "lead_intelligence_tool" in tool_calls_logged
    assert "sales_intelligence_tool" in tool_calls_logged
    assert "propose_followup" in tool_calls_logged
