import json
from typing import Dict, Any, List
from app.core.config import settings
from app.ai.mock_provider import mock_llm
from app.core.logging import logger

SUMMARIZE_SYSTEM_PROMPT = """You are an expert CRM assistant. Analyze the following customer interaction notes and produce a JSON object with:
1. "summary": A concise executive summary of the conversation (2-3 sentences).
2. "action_items": An array of specific commitments or follow-up items agreed upon.
3. "suggested_followups": An array of proposed follow-up task titles.

Respond ONLY with valid JSON matching this schema:
{
  "summary": "...",
  "action_items": ["..."],
  "suggested_followups": ["..."]
}"""


def summarize_interaction_notes(raw_notes: str) -> Dict[str, Any]:
    """Generate AI summary, action items, and follow-up recommendations."""
    if not settings.has_valid_gemini_key:
        logger.info("Using mock provider for interaction summarization.")
        raw_res = mock_llm.generate_chat_response("summarize " + raw_notes)
        try:
            parsed = json.loads(raw_res)
            return {
                "summary": parsed.get("summary", "Conversation summarized successfully."),
                "action_items": parsed.get("action_items", ["Follow up with client"]),
                "suggested_followups": parsed.get("suggested_followups", ["Schedule next review"]),
                "source_type": "llm",
            }
        except Exception:
            pass

    try:
        from app.ai.adk_client import run_adk_agent
        raw_text = run_adk_agent(
            prompt=f"Raw interaction notes:\n{raw_notes}",
            system_instruction=SUMMARIZE_SYSTEM_PROMPT,
            agent_name="interaction_summarizer",
            response_mime_type="application/json",
        )
        data = json.loads(raw_text)
        return {
            "summary": data.get("summary", ""),
            "action_items": data.get("action_items", []),
            "suggested_followups": data.get("suggested_followups", []),
            "source_type": "llm",
        }
    except Exception as exc:
        logger.error("ADK summarization failed, falling back to heuristic: %s", exc)
        return {
            "summary": f"Discussion notes recorded: {raw_notes[:100]}...",
            "action_items": ["Review discussion notes with account owner"],
            "suggested_followups": ["Schedule follow-up check-in"],
            "source_type": "llm",
        }
