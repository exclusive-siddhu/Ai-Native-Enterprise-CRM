import pytest
from fastapi.testclient import TestClient


def test_explain_lead_score(client: TestClient, rep_headers: dict):
    lead = client.post(
        "/api/v1/leads",
        json={
            "first_name": "Sophia",
            "last_name": "Taylor",
            "email": "sophia@taylorlaw.com",
            "company": "Taylor Law Partners",
            "industry": "finance",
            "source": "partner",
        },
        headers=rep_headers,
    ).json()

    resp = client.get(f"/api/v1/scoring/leads/{lead['id']}/explain", headers=rep_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["lead_id"] == lead["id"]
    assert "factors" in data
    assert data["score_source"] in ["rule_based", "ml_model"]
    assert "recommendation" in data
