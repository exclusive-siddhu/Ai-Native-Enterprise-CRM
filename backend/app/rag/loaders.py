import os
from typing import Tuple
import pypdf
from app.core.config import settings


def load_document_text(file_path: str, filename: str) -> str:
    """Safely extract plain text from uploaded PDF or TXT files."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"File not found: {file_path}")

    # Check file size (max 10MB)
    size_mb = os.path.getsize(file_path) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise ValueError(f"File size ({size_mb:.1f} MB) exceeds maximum allowed {settings.MAX_UPLOAD_SIZE_MB} MB")

    ext = os.path.splitext(filename)[1].lower()

    if ext == ".txt":
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()

    elif ext == ".pdf":
        text_parts = []
        with open(file_path, "rb") as f:
            reader = pypdf.PdfReader(f)
            for page_idx, page in enumerate(reader.pages):
                page_text = page.extract_text() or ""
                if page_text.strip():
                    text_parts.append(page_text.strip())
        return "\n\n".join(text_parts)

    else:
        raise ValueError(f"Unsupported file extension '{ext}'. Only PDF and TXT documents are allowed.")
