import time
from collections import defaultdict, deque
from threading import Lock
from fastapi import Depends, HTTPException, status
from app.core.deps import get_current_user
from app.models.user import User

_LOCK = Lock()
_USER_WINDOWS: dict[str, deque[float]] = defaultdict(deque)
_ACTION_WINDOWS: dict[str, deque[float]] = defaultdict(deque)

AI_RATE_LIMIT_MAX_REQUESTS = 20
AI_RATE_LIMIT_WINDOW_SECONDS = 60
ACTION_RATE_LIMIT_MAX_REQUESTS = 30
ACTION_RATE_LIMIT_WINDOW_SECONDS = 60


def rate_limit_ai(current_user: User = Depends(get_current_user)) -> User:
    """Per-user sliding-window rate limit (20 requests/minute) for AI endpoints."""
    now = time.monotonic()
    cutoff = now - AI_RATE_LIMIT_WINDOW_SECONDS

    with _LOCK:
        q = _USER_WINDOWS[current_user.id]
        while q and q[0] < cutoff:
            q.popleft()
        if len(q) >= AI_RATE_LIMIT_MAX_REQUESTS:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded for AI endpoints (20 requests per minute). Please try again shortly.",
            )
        q.append(now)

    return current_user


def rate_limit_actions(current_user: User = Depends(get_current_user)) -> User:
    """Separate per-user rate limit (30 requests/minute) for assistant action confirm/cancel endpoints."""
    now = time.monotonic()
    cutoff = now - ACTION_RATE_LIMIT_WINDOW_SECONDS

    with _LOCK:
        q = _ACTION_WINDOWS[current_user.id]
        while q and q[0] < cutoff:
            q.popleft()
        if len(q) >= ACTION_RATE_LIMIT_MAX_REQUESTS:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded for action confirmations (30 requests per minute). Please try again shortly.",
            )
        q.append(now)

    return current_user
