from fastapi.testclient import TestClient
from app.ai.reply_writer import sanitize_plain_text


def test_sanitize_plain_text_strips_markdown_and_emojis_preserves_numbers():
    raw = (
        "### Lead Analysis & Proposal\n\n"
        "- **Jordan Bell** (`Acme Corp`) has a score of `88/100` worth $120,000.00 (89.2% confidence).\n"
        "• Scheduled for 2026-12-01. ⚠️\n\n"
        "1. Review the lead in [Approval Center](/approvals).\n"
        "2. Contact __Jordan__ soon."
    )
    cleaned = sanitize_plain_text(raw)
    for forbidden in ("#", "*", "`", "__", "⚠️", "•"):
        assert forbidden not in cleaned
    assert "$120,000.00" in cleaned
    assert "89.2%" in cleaned
    assert "2026-12-01" in cleaned
    assert "1. Review the lead in Approval Center." in cleaned
    assert "2. Contact Jordan soon." in cleaned


def test_agents_run_returns_agents_used_and_plain_text(client: TestClient, admin_headers: dict):
    res = client.post(
        "/api/v1/agents/run",
        json={"agent_name": "crm_coordinator", "prompt": "Identify the high-priority leads."},
        headers=admin_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert "agents_used" in data
    assert any(a["id"] == "lead_intelligence" for a in data["agents_used"])
    assert data["model_name"]
    for forbidden in ("###", "**", "`", "⚠️"):
        assert forbidden not in data["response"]
