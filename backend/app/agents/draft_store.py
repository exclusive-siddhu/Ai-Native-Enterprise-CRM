from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from threading import Lock
from typing import Any, Dict, Optional
import uuid

DRAFT_TTL_MINUTES = 15


@dataclass
class AssistantActionDraft:
    id: str
    user_id: str
    action: str
    payload: Dict[str, Any]
    tier: str  # "tier1" | "tier2"
    summary: str
    status: str = "DRAFT"  # DRAFT | CONFIRMED | CANCELLED | EXPIRED
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime = field(
        default_factory=lambda: datetime.now(timezone.utc) + timedelta(minutes=DRAFT_TTL_MINUTES)
    )
    result: Optional[Dict[str, Any]] = None
    link: Optional[str] = None
    approval_id: Optional[str] = None
    duplicate_warning: Optional[str] = None
    session_id: Optional[str] = None

    def is_expired(self) -> bool:
        return datetime.now(timezone.utc) > self.expires_at

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "action": self.action,
            "payload": self.payload,
            "tier": self.tier,
            "summary": self.summary,
            "status": self.status,
            "created_at": self.created_at.isoformat(),
            "expires_at": self.expires_at.isoformat(),
            "result": self.result,
            "link": self.link,
            "approval_id": self.approval_id,
            "duplicate_warning": self.duplicate_warning,
        }


class AssistantDraftStore:
    """Thread-safe in-memory store for assistant action drafts and multi-turn slot state."""

    def __init__(self):
        self._lock = Lock()
        self._drafts: Dict[str, AssistantActionDraft] = {}
        self._pending_slots: Dict[str, Dict[str, Any]] = {}

    def create_draft(
        self,
        *,
        user_id: str,
        action: str,
        payload: Dict[str, Any],
        tier: str,
        summary: str,
        duplicate_warning: Optional[str] = None,
        session_id: Optional[str] = None,
    ) -> AssistantActionDraft:
        draft_id = str(uuid.uuid4())
        draft = AssistantActionDraft(
            id=draft_id,
            user_id=user_id,
            action=action,
            payload=dict(payload),
            tier=tier,
            summary=summary,
            duplicate_warning=duplicate_warning,
            session_id=session_id,
        )
        with self._lock:
            self._drafts[draft_id] = draft
        return draft

    def get(self, draft_id: str) -> Optional[AssistantActionDraft]:
        with self._lock:
            draft = self._drafts.get(draft_id)
            if draft and draft.status == "DRAFT" and draft.is_expired():
                draft.status = "EXPIRED"
            return draft

    def mark_confirmed(self, draft_id: str, result: Dict[str, Any]) -> Optional[AssistantActionDraft]:
        with self._lock:
            draft = self._drafts.get(draft_id)
            if draft:
                draft.status = "CONFIRMED"
                draft.result = result
                draft.link = result.get("link")
                draft.approval_id = result.get("approval_id")
            return draft

    def mark_cancelled(self, draft_id: str) -> Optional[AssistantActionDraft]:
        with self._lock:
            draft = self._drafts.get(draft_id)
            if draft:
                draft.status = "CANCELLED"
            return draft

    def set_pending_slot(self, user_id: str, session_id: str, slot_data: Optional[Dict[str, Any]]) -> None:
        key = f"{user_id}:{session_id}"
        with self._lock:
            if slot_data is None:
                self._pending_slots.pop(key, None)
            else:
                now = datetime.now(timezone.utc)
                entry = dict(slot_data)
                entry.setdefault("created_at", now.isoformat())
                entry["expires_at"] = (now + timedelta(minutes=DRAFT_TTL_MINUTES)).isoformat()
                self._pending_slots[key] = entry

    def get_pending_slot(self, user_id: str, session_id: str) -> Optional[Dict[str, Any]]:
        key = f"{user_id}:{session_id}"
        with self._lock:
            entry = self._pending_slots.get(key)
            if not entry:
                return None
            exp_raw = entry.get("expires_at")
            if exp_raw:
                try:
                    if datetime.now(timezone.utc) > datetime.fromisoformat(exp_raw):
                        self._pending_slots.pop(key, None)
                        return None
                except Exception:
                    pass
            return entry

    def clear(self) -> None:
        with self._lock:
            self._drafts.clear()
            self._pending_slots.clear()


draft_store = AssistantDraftStore()
