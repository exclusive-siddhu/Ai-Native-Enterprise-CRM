from typing import List
from app.core.config import settings
from app.ai.mock_provider import mock_llm
from app.core.logging import logger


def generate_embedding(text: str) -> List[float]:
    """Generate 768-dimensional embedding vector for RAG similarity indexing."""
    if settings.MOCK_LLM or not settings.GOOGLE_API_KEY:
        return mock_llm.generate_embedding(text, dim=settings.EMBEDDING_DIM)

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GOOGLE_API_KEY)
        response = client.models.embed_content(
            model=settings.EMBEDDING_MODEL,
            contents=text,
            config=types.EmbedContentConfig(
                output_dimensionality=settings.EMBEDDING_DIM
            )
        )
        # Extract values
        if hasattr(response, "embedding") and hasattr(response.embedding, "values"):
            return list(response.embedding.values)
        elif hasattr(response, "embeddings") and len(response.embeddings) > 0:
            return list(response.embeddings[0].values)
        else:
            return mock_llm.generate_embedding(text, dim=settings.EMBEDDING_DIM)

    except Exception as exc:
        logger.warning("Gemini embedding generation failed (%s), using deterministic fallback.", exc)
        return mock_llm.generate_embedding(text, dim=settings.EMBEDDING_DIM)
