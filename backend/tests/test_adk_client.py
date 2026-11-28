from unittest.mock import patch
import pytest
from app.ai.adk_client import run_adk_agent, ADKExecutionError
from app.core.config import settings


def test_adk_retries_on_503_then_succeeds(monkeypatch):
    monkeypatch.setattr(settings, "GOOGLE_API_KEY", "test-key-not-used")
    calls = {"count": 0}

    def fake_invoke(**kwargs):
        calls["count"] += 1
        if calls["count"] == 1:
            raise RuntimeError("503 UNAVAILABLE: temporary spike")
        return "Recovered ADK answer"

    with patch("app.ai.adk_client._invoke_adk_once", side_effect=fake_invoke), \
         patch("app.ai.adk_client.time.sleep") as mock_sleep:
        out = run_adk_agent("hello", "system", max_attempts=3, timeout_seconds=30.0)

    assert out == "Recovered ADK answer"
    assert calls["count"] == 2
    assert mock_sleep.call_count == 1


def test_adk_raises_clean_error_after_exhausting_retries(monkeypatch):
    monkeypatch.setattr(settings, "GOOGLE_API_KEY", "test-key-not-used")

    with patch("app.ai.adk_client._invoke_adk_once", side_effect=RuntimeError("429 RESOURCE_EXHAUSTED")), \
         patch("app.ai.adk_client.time.sleep"):
        with pytest.raises(ADKExecutionError, match="AI is busy"):
            run_adk_agent("hello", "system", max_attempts=3, timeout_seconds=25.0)
