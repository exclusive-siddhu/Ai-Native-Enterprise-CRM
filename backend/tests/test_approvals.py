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

    # 5. Repeat approve returns 409 Conflict without duplicating followup
    count_before = db_session.query(Followup).count()
    re_approve = client.post(
        f"/api/v1/approvals/{approval.id}/approve",
        headers=manager_headers,
    )
    assert re_approve.status_code == 409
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


def test_admin_and_agent_approval_resolution(
    client: TestClient,
    admin_headers: dict,
    manager_headers: dict,
    rep_headers: dict,
    db_session: Session,
):
    from app.services.approval_service import approval_service
    from app.schemas.approval import ApprovalCreateRequest
    from app.models.user import User

    admin = db_session.query(User).filter(User.email == "test_admin@crm.internal").first()
    manager = db_session.query(User).filter(User.email == "test_manager@crm.internal").first()
    rep = db_session.query(User).filter(User.email == "test_rep@crm.internal").first()

    # 1. Admin dispatches agent -> automatically approved & executed without pending approval
    followups_before_admin = db_session.query(Followup).count()
    admin_approval = approval_service.propose_action(
        db_session,
        ApprovalCreateRequest(
            action_type="create_followup",
            payload={
                "title": "Admin Auto-Approved Action",
                "due_date": "2026-11-28",
                "description": "Admin auto-approve test",
            },
            requested_by_agent="coordinator_agent",
            requested_via="AI Assistant",
        ),
        current_user=admin,
    )
    assert admin_approval.status == ApprovalStatus.EXECUTED
    assert admin_approval.decision == "approved"
    assert admin_approval.decided_by_user_id == admin.id
    assert db_session.query(Followup).count() == followups_before_admin + 1

    # 2. Manager dispatches agent -> stays PENDING; Manager tries to self-approve -> 403 + audit entry
    approval = approval_service.propose_action(
        db_session,
        ApprovalCreateRequest(
            action_type="create_followup",
            payload={
                "title": "Manager Created Action",
                "due_date": "2026-11-28",
                "description": "Manager review test",
            },
            requested_by_agent="coordinator_agent",
            requested_via="AI Assistant",
        ),
        current_user=manager,
    )
    assert approval.status == ApprovalStatus.PENDING

    followups_before = db_session.query(Followup).count()

    self_approve = client.post(f"/api/v1/approvals/{approval.id}/approve", headers=manager_headers)
    assert self_approve.status_code == 403
    assert "cannot approve a request you made" in self_approve.json()["detail"].lower()
    assert db_session.query(Followup).count() == followups_before
    from app.models.activity_log import ActivityLog
    blocked_log = (
        db_session.query(ActivityLog)
        .filter(ActivityLog.entity_id == approval.id, ActivityLog.action == "approval_self_approve_blocked")
        .first()
    )
    assert blocked_log is not None

    # 3. Requester (Manager) rejecting their own request works as withdrawal -> 200
    withdrawable = approval_service.propose_action(
        db_session,
        ApprovalCreateRequest(
            action_type="create_followup",
            payload={"title": "Withdrawable Action", "due_date": "2026-11-29"},
            requested_by_agent="crm_coordinator",
        ),
        current_user=manager,
    )
    self_reject = client.post(
        f"/api/v1/approvals/{withdrawable.id}/reject",
        json={"reason": "Withdrawn by requester"},
        headers=manager_headers,
    )
    assert self_reject.status_code == 200
    assert self_reject.json()["status"] == "rejected"
    assert self_reject.json()["decision"] == "rejected"

    # 4. Sales Rep cannot reject even someone else's request -> 403
    rep_reject = client.post(f"/api/v1/approvals/{approval.id}/reject", headers=rep_headers)
    assert rep_reject.status_code == 403

    # 5. Different approver (Admin) approves Manager's request; forged body fields cannot override decider
    resp = client.post(
        f"/api/v1/approvals/{approval.id}/approve",
        json={
            "decision_note": "Approved by admin",
            "decided_by_user_id": manager.id,
            "requested_by_user_id": rep.id,
            "status": "pending",
        },
        headers=admin_headers,
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "executed"
    assert body["decision"] == "approved"
    assert body["executed_at"] is not None
    assert body["decided_by_user_id"] == admin.id
    assert body["decided_by_name"] == admin.full_name
    assert body["decided_at"] is not None
    assert body["requested_by_user_id"] == manager.id
    assert body["requested_by_name"] == manager.full_name
    assert body["requested_via"] == "AI Assistant"
    assert "Manager Created Action" in body["summary"]
    assert db_session.query(Followup).count() == followups_before + 1

    # 6. Reject stores reason and writes nothing to CRM
    rep_req = approval_service.propose_action(
        db_session,
        ApprovalCreateRequest(
            action_type="create_followup",
            payload={"title": "Rep Followup", "due_date": "2026-11-30"},
            requested_by_agent="crm_coordinator",
        ),
        current_user=rep,
    )
    followups_before_rej = db_session.query(Followup).count()
    rej_resp = client.post(
        f"/api/v1/approvals/{rep_req.id}/reject",
        json={"reason": "Not needed this quarter"},
        headers=admin_headers,
    )
    assert rej_resp.status_code == 200
    rej_data = rej_resp.json()
    assert rej_data["status"] == "rejected"
    assert rej_data["decision_note"] == "Not needed this quarter"
    assert rej_data["decided_by_user_id"] == admin.id
    assert db_session.query(Followup).count() == followups_before_rej

    # 7. Legacy row without requested_by_user_id displays "Unknown (before tracking)" and can be decided
    legacy = Approval(
        action_type="create_followup",
        payload={"title": "Legacy Task", "due_date": "2026-12-01"},
        status=ApprovalStatus.PENDING,
        requested_by_agent="crm_coordinator",
        requested_by_user_id=None,
    )
    db_session.add(legacy)
    db_session.commit()
    db_session.refresh(legacy)

    listed = client.get("/api/v1/approvals", headers=admin_headers).json()
    legacy_item = next(x for x in listed if x["id"] == legacy.id)
    assert legacy_item["requested_by_name"] == "Unknown (before tracking)"

    legacy_approve = client.post(f"/api/v1/approvals/{legacy.id}/approve", headers=admin_headers)
    assert legacy_approve.status_code == 200
    assert legacy_approve.json()["status"] == "executed"
