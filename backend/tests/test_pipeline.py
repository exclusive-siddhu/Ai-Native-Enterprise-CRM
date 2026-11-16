import pytest
from fastapi.testclient import TestClient


def test_opportunity_lifecycle_and_kanban(client: TestClient, rep_headers: dict):
    # 1. Create opportunity
    payload = {
        "title": "Quantum Leap AI Infrastructure",
        "value": 120000.0,
        "stage": "discovery",
    }
    created = client.post("/api/v1/opportunities", json=payload, headers=rep_headers).json()
    assert created["stage"] == "discovery"
    assert created["outcome"] == "open"

    # 2. Drag card to 'proposal'
    moved = client.patch(
        f"/api/v1/opportunities/{created['id']}/stage?new_stage=proposal",
        headers=rep_headers,
    )
    assert moved.status_code == 200
    assert moved.json()["stage"] == "proposal"

    # 3. Check Kanban board contains the card in 'proposal' column
    kanban = client.get("/api/v1/opportunities/kanban", headers=rep_headers).json()
    assert "proposal" in kanban
    assert any(opp["id"] == created["id"] for opp in kanban["proposal"])

    # 4. Move to 'closed_won' -> outcome auto-updates to 'won'
    won = client.patch(
        f"/api/v1/opportunities/{created['id']}/stage?new_stage=closed_won",
        headers=rep_headers,
    ).json()
    assert won["stage"] == "closed_won"
    assert won["outcome"] == "won"
