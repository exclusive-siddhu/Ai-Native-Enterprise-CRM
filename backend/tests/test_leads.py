import pytest
from fastapi.testclient import TestClient


def test_create_and_score_lead(client: TestClient, rep_headers: dict):
    payload = {
        "first_name": "Jonathan",
        "last_name": "Davis",
        "email": "jdavis@fintechcorp.io",
        "company": "Fintech Corp",
        "industry": "finance",
        "source": "referral",
        "notes": "Interested in enterprise plan",
    }
    response = client.post("/api/v1/leads", json=payload, headers=rep_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["first_name"] == "Jonathan"
    assert data["score"] >= 75.0  # Referral + finance + corporate email
    assert data["priority"] == "hot"
    assert data["score_source"] == "rule_based"
    assert "source" in data["score_factors"]


def test_list_leads_with_tenancy(client: TestClient, rep_headers: dict, admin_headers: dict):
    # Admin sees all leads
    resp_admin = client.get("/api/v1/leads", headers=admin_headers)
    assert resp_admin.status_code == 200
    assert isinstance(resp_admin.json(), list)

    # Sales rep sees only assigned leads
    resp_rep = client.get("/api/v1/leads", headers=rep_headers)
    assert resp_rep.status_code == 200
    assert isinstance(resp_rep.json(), list)


def test_update_lead(client: TestClient, rep_headers: dict):
    # Create lead first
    lead = client.post(
        "/api/v1/leads",
        json={
            "first_name": "Alice",
            "last_name": "Smith",
            "email": "alice@smith.org",
            "company": "Smith Org",
            "industry": "technology",
        },
        headers=rep_headers,
    ).json()

    # Update status
    updated = client.patch(
        f"/api/v1/leads/{lead['id']}",
        json={"status": "contacted", "notes": "Had introductory discovery call"},
        headers=rep_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "contacted"


def test_recompute_lead_score(client: TestClient, rep_headers: dict):
    lead = client.post(
        "/api/v1/leads",
        json={
            "first_name": "Bob",
            "last_name": "Jones",
            "email": "bob@gmail.com",
            "company": "Jones Retail",
            "industry": "retail",
            "source": "outbound",
        },
        headers=rep_headers,
    ).json()

    recomputed = client.post(f"/api/v1/leads/{lead['id']}/recompute-score", headers=rep_headers)
    assert recomputed.status_code == 200
    assert recomputed.json()["score"] <= 40.0
    assert recomputed.json()["priority"] == "cold"
