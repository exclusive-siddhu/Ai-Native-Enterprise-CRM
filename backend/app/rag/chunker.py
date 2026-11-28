from typing import List, Dict, Any, Optional


def _find_boundary(text: str, start: int, end: int) -> int:
    """Prefer paragraph, then sentence, then newline/space boundaries within [start, end]."""
    min_pos = start + max(1, (end - start) // 3)
    for sep in ("\n\n", ". ", "? ", "! ", "\n", " "):
        idx = text.rfind(sep, min_pos, end)
        if idx != -1:
            return idx + len(sep)
    return end


def split_text_into_chunks(
    text: str,
    chunk_size: int = 650,
    overlap: int = 100,
    page_number: Optional[int] = None,
    start_index: int = 0,
) -> List[Dict[str, Any]]:
    """
    Split text into ~500-800 character overlapping chunks on paragraph/sentence boundaries.
    """
    chunks: List[Dict[str, Any]] = []
    if not text or not text.strip():
        return chunks

    cleaned = text.strip()
    start = 0
    chunk_index = start_index

    while start < len(cleaned):
        end = start + chunk_size
        if end >= len(cleaned):
            chunk_text = cleaned[start:].strip()
            if chunk_text:
                entry: Dict[str, Any] = {"chunk_index": chunk_index, "text": chunk_text}
                if page_number is not None:
                    entry["metadata_info"] = {"page_number": page_number}
                chunks.append(entry)
            break

        split_point = _find_boundary(cleaned, start, end)
        chunk_text = cleaned[start:split_point].strip()
        if chunk_text:
            entry = {"chunk_index": chunk_index, "text": chunk_text}
            if page_number is not None:
                entry["metadata_info"] = {"page_number": page_number}
            chunks.append(entry)
            chunk_index += 1

        next_start = max(split_point - overlap, start + 1)
        # Advance past leading whitespace so chunks don't overlap on spaces alone
        while next_start < len(cleaned) and cleaned[next_start].isspace():
            next_start += 1
        start = next_start

    return chunks


def split_pages_into_chunks(
    pages: List[Dict[str, Any]],
    chunk_size: int = 650,
    overlap: int = 100,
) -> List[Dict[str, Any]]:
    """Chunk multi-page documents while preserving each chunk's page_number metadata."""
    all_chunks: List[Dict[str, Any]] = []
    next_idx = 0
    for page in pages:
        page_chunks = split_text_into_chunks(
            page.get("text", ""),
            chunk_size=chunk_size,
            overlap=overlap,
            page_number=page.get("page_number"),
            start_index=next_idx,
        )
        all_chunks.extend(page_chunks)
        next_idx += len(page_chunks)
    return all_chunks
