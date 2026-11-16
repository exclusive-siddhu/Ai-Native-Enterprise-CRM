import json
from typing import Dict, Any, List


class MockLLMProvider:
    """Deterministic mock provider for offline tests and CI environments."""

    @staticmethod
    def generate_chat_response(prompt: str) -> str:
        prompt_lower = prompt.lower()
        if "lead" in prompt_lower or "priority" in prompt_lower:
            return (
                "Based on the analysis of current open leads, Lead #1 (Acme Corp) has a hot score of 85.0 "
                "driven by corporate domain and recent inquiries. I recommend scheduling an executive follow-up call."
            )
        elif "churn" in prompt_lower or "customer" in prompt_lower:
            return (
                "Customer health review shows 2 accounts at elevated risk due to over 45 days since last interaction. "
                "Recommended action: send account check-in email."
            )
        elif "summarize" in prompt_lower:
            return json.dumps({
                "summary": "Client expressed strong interest in enterprise deployment. Requested proposal revision by Friday.",
                "action_items": [
                    "Revise pricing tier for 500+ seats",
                    "Send updated security compliance whitepaper"
                ],
                "suggested_followups": [
                    "Schedule proposal review call for Thursday"
                ]
            })
        else:
            return "I have analyzed your request and retrieved the relevant CRM records. How would you like to proceed?"

    @staticmethod
    def generate_embedding(text: str, dim: int = 768) -> List[float]:
        """Generate deterministic pseudo-embedding based on word-level hash composition."""
        import hashlib
        import re
        words = re.findall(r"\w+", text.lower())
        if not words:
            words = ["empty"]

        vec = [0.0] * dim
        for w in words:
            seed = int(hashlib.md5(w.encode("utf-8")).hexdigest(), 16)
            for i in range(dim):
                val = ((seed * (i + 1) * 9301 + 49297) % 233280) / 233280.0
                vec[i] += val * 2.0 - 1.0

        norm = sum(x * x for x in vec) ** 0.5
        return [round(x / norm, 4) for x in vec] if norm > 0 else vec


mock_llm = MockLLMProvider()
