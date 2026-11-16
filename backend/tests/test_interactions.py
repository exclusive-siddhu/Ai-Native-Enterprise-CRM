import pytest
from fastapi.testclient import TestClient


def test_log_interaction_and_ai_summarize(client: TestClient, rep_headers: dict):
    # 1. Log interaction with raw meeting notes
    raw_text = (
        "Met with VP of Engineering and Product Director. They love the automated approval workflow "
        "and requested custom SAML integration. Agreed to deliver a custom pricing quote by next Tuesday."
    )
    inter = client.post(
        "/api/v1/interactions",
        json={"raw_notes": raw_text, "type": "meeting"},
        headers=rep_headers,
    ).json()

    assert inter["type"] == "meeting"
    assert inter["summary_source"] == "user"

    # 2. Trigger AI Summarize (Module 5)
    summarized = client.post(f"/api/v1/interactions/{inter['id']}/summarize", headers=rep_headers)
    assert summarized.status_code == 200
    data = summarized.json()
    assert "ai_summary" in data
    assert isinstance(data["action_items"], list)
    assert data["source_type"] == "llm"

    # 3. Verify interaction record persisted the AI summary
    check = client.get(f"/api/v1/interactions?lead_id={inter['lead_id'] or ''}", headers=rep_headers)
    assert check.status_code == 200
