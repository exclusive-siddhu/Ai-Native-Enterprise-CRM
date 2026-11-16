import pytest
from fastapi.testclient import TestClient


def test_customer_creation(client: TestClient, rep_headers: dict):
    payload = {
        "name": "Starlight Ventures",
        "email": "hello@starlight.vc",
        "company": "Starlight Ventures",
        "industry": "finance",
    }
    response = client.post("/api/v1/customers", json=payload, headers=rep_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Starlight Ventures"
    assert data["status"] == "active"


def test_lead_conversion_to_customer(client: TestClient, rep_headers: dict):
    # 1. Create a qualified lead
    lead = client.post(
        "/api/v1/leads",
        json={
            "first_name": "Daniel",
            "last_name": "Craig",
            "email": "daniel@mi6corp.uk",
            "company": "MI6 Security Solutions",
            "industry": "technology",
            "source": "referral",
        },
        headers=rep_headers,
    ).json()

    # 2. Convert lead to customer with linked opportunity
    convert_payload = {
        "lead_id": lead["id"],
        "opportunity_title": "MI6 Annual Enterprise Deployment",
        "opportunity_value": 85000.0,
    }
    resp = client.post("/api/v1/customers/convert", json=convert_payload, headers=rep_headers)
    assert resp.status_code == 200
    cust_data = resp.json()
    assert cust_data["company"] == "MI6 Security Solutions"

    # Verify lead status updated to converted
    lead_check = client.get(f"/api/v1/leads/{lead['id']}", headers=rep_headers).json()
    assert lead_check["status"] == "converted"
    assert lead_check["converted_customer_id"] == cust_data["id"]
