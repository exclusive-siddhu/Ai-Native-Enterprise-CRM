from typing import List
import httpx
from app.core.config import settings
from app.ai.mock_provider import mock_llm
from app.core.logging import logger


class EmbeddingError(Exception):
    """Raised when embedding generation fails and fake fallback is disabled."""


def generate_embedding(text: str) -> List[float]:
    """Generate 768-dimensional embedding vector for RAG similarity indexing."""
    if not settings.has_valid_gemini_key:
        if settings.ALLOW_FAKE_EMBEDDINGS:
            return mock_llm.generate_embedding(text, dim=settings.EMBEDDING_DIM)
        logger.warning("Embedding requested without valid Gemini API key and ALLOW_FAKE_EMBEDDINGS=false.")
        raise EmbeddingError("Embedding service unavailable: valid Gemini API key is not configured.")

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.EMBEDDING_MODEL}:embedContent"
        resp = httpx.post(
            url,
            params={"key": settings.GOOGLE_API_KEY},
            json={
                "model": f"models/{settings.EMBEDDING_MODEL}",
                "content": {"parts": [{"text": text}]},
                "outputDimensionality": settings.EMBEDDING_DIM,
            },
            timeout=15.0,
        )
        resp.raise_for_status()
        data = resp.json()
        values = data.get("embedding", {}).get("values")
        if values:
            return list(values)
        raise EmbeddingError("Embedding API returned empty vector.")

    except EmbeddingError:
        if settings.ALLOW_FAKE_EMBEDDINGS:
            return mock_llm.generate_embedding(text, dim=settings.EMBEDDING_DIM)
        raise
    except Exception as exc:
        # Log only exception type/status without exposing request URL or API key
        status_code = getattr(getattr(exc, "response", None), "status_code", None)
        logger.warning(
            "Embedding generation failed (%s%s).",
            type(exc).__name__,
            f" status={status_code}" if status_code else "",
        )
        if settings.ALLOW_FAKE_EMBEDDINGS:
            return mock_llm.generate_embedding(text, dim=settings.EMBEDDING_DIM)
        raise EmbeddingError("Failed to generate embedding from Gemini API.")
