from typing import List, Dict, Any


def split_text_into_chunks(text: str, chunk_size: int = 1200, overlap: int = 150) -> List[Dict[str, Any]]:
    """
    Split text into overlapping character chunks with word-boundary awareness.
    Default ~1200 characters corresponds to ~300-400 tokens with 50-token overlap.
    """
    chunks = []
    if not text or not text.strip():
        return chunks

    cleaned = text.strip()
    start = 0
    chunk_index = 0

    while start < len(cleaned):
        end = start + chunk_size
        if end >= len(cleaned):
            chunk_text = cleaned[start:].strip()
            if chunk_text:
                chunks.append({"chunk_index": chunk_index, "text": chunk_text})
            break

        # Attempt to split at a newline or space boundary
        split_point = cleaned.rfind("\n", start, end)
        if split_point == -1 or split_point <= start:
            split_point = cleaned.rfind(" ", start, end)
        if split_point == -1 or split_point <= start:
            split_point = end

        chunk_text = cleaned[start:split_point].strip()
        if chunk_text:
            chunks.append({"chunk_index": chunk_index, "text": chunk_text})
            chunk_index += 1

        start = max(split_point - overlap, start + 1)

    return chunks
