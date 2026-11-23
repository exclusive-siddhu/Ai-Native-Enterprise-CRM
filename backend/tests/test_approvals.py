import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from app.models.approval import Approval, ApprovalStatus
from app.models.followup import Followup


def test_approval_lifecycle_and_security(client: TestClient, rep_headers: dict, manager_headers: dict, db_session: Session):
    # 1. Agent creates an approval proposal
    payload = {
        "action_type": "create_followup",
        "payload": {
            "title": "Quarterly Business Review with Enterprise Lead",
            "due_date": "2026-11-25",
            "description": "Recommended by sales agent",
        },
        "requested_by_agent": "crm_coordinator",
    }
    
    # We can invoke through agent tool or directly test service/endpoint
    from app.services.approval_service import approval_service
    from app.schemas.approval import ApprovalCreateRequest
    from app.models.user import User

    manager = db_session.query(User).filter(User.email == "test_manager@crm.internal").first()
    rep = db_session.query(User).filter(User.email == "test_rep@crm.internal").first()

    approval = approval_service.propose_action(
        db_session,
        ApprovalCreateRequest(**payload),
        current_user=rep,
    )
    assert approval.status == ApprovalStatus.PENDING

    # 2. Sales rep attempts to approve -> MUST FAIL with 403 Forbidden
    rep_approve_resp = client.post(
        f"/api/v1/approvals/{approval.id}/approve",
        headers=rep_headers,
    )
    assert rep_approve_resp.status_code == 403

    # 3. Manager approves -> MUST SUCCEED with 200 OK
    mgr_approve_resp = client.post(
        f"/api/v1/approvals/{approval.id}/approve",
        json={"review_notes": "Approved for outreach."},
        headers=manager_headers,
    )
    assert mgr_approve_resp.status_code == 200
    data = mgr_approve_resp.json()
    assert data["status"] == "executed"
    assert "followup_id" in data["execution_result"]

    # 4. Verify followup was created in database
    followup_id = data["execution_result"]["followup_id"]
    followup = db_session.query(Followup).filter(Followup.id == followup_id).first()
    assert followup is not None
    assert followup.title == "Quarterly Business Review with Enterprise Lead"

    # 5. Idempotent check: approving again returns executed record without duplicating followup
    count_before = db_session.query(Followup).count()
    re_approve = client.post(
        f"/api/v1/approvals/{approval.id}/approve",
        headers=manager_headers,
    )
    assert re_approve.status_code == 200
    assert db_session.query(Followup).count() == count_before


def test_invalid_action_type_rejected(db_session: Session):
    from app.services.approval_service import approval_service
    from app.schemas.approval import ApprovalCreateRequest
    from app.models.user import User

    manager = db_session.query(User).filter(User.email == "test_manager@crm.internal").first()
    with pytest.raises(ValueError, match="not permitted"):
        approval_service.propose_action(
            db_session,
            ApprovalCreateRequest(
                action_type="delete_database",  # Not in whitelist!
                payload={},
                requested_by_agent="malicious_agent",
            ),
            current_user=manager,
        )


def test_admin_and_agent_approval_resolution(client: TestClient, admin_headers: dict, db_session: Session):
    from app.services.approval_service import approval_service
    from app.schemas.approval import ApprovalCreateRequest
    from app.models.user import User

    admin = db_session.query(User).filter(User.email == "test_admin@crm.internal").first()

    # Admin dispatches agent which drafts an action (requested_by_user_id == admin.id)
    approval = approval_service.propose_action(
        db_session,
        ApprovalCreateRequest(
            action_type="create_followup",
            payload={
                "title": "Admin Created Action",
                "due_date": "2026-11-28",
                "description": "Admin review test",
            },
            requested_by_agent="coordinator_agent",
        ),
        current_user=admin,
    )

    # Admin approves their own agent-requested proposal -> MUST SUCCEED (Admin override + agent proposal)
    resp = client.post(
        f"/api/v1/approvals/{approval.id}/approve",
        headers=admin_headers,
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "executed"
