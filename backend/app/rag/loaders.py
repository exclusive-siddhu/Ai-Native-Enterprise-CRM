import os
from typing import List, Dict, Any
import pypdf
from app.core.config import settings


def load_document_pages(file_path: str, filename: str) -> List[Dict[str, Any]]:
    """Extract plain text per page from uploaded PDF or TXT files."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    size_mb = os.path.getsize(file_path) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise ValueError(f"File size ({size_mb:.1f} MB) exceeds maximum allowed {settings.MAX_UPLOAD_SIZE_MB} MB")

    ext = os.path.splitext(filename)[1].lower()

    if ext == ".txt":
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read().strip()
        return [{"page_number": 1, "text": content}] if content else []

    if ext == ".pdf":
        pages: List[Dict[str, Any]] = []
        with open(file_path, "rb") as f:
            reader = pypdf.PdfReader(f)
            for page_idx, page in enumerate(reader.pages, start=1):
                page_text = (page.extract_text() or "").strip()
                if page_text:
                    pages.append({"page_number": page_idx, "text": page_text})
        return pages

    raise ValueError(f"Unsupported file extension '{ext}'. Only PDF and TXT documents are allowed.")


def load_document_text(file_path: str, filename: str) -> str:
    """Safely extract plain text from uploaded PDF or TXT files."""
    pages = load_document_pages(file_path, filename)
    return "\n\n".join(p["text"] for p in pages)
