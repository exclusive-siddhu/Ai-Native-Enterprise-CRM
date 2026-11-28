import os
import random
import time
import uuid
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
from typing import Optional
from google.adk.agents import LlmAgent
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai.types import Content, Part
from app.core.config import settings
from app.core.logging import logger


class ADKExecutionError(Exception):
    """Raised when Google ADK execution fails after retries."""


def _is_retryable_error(exc: Exception) -> bool:
    msg = str(exc).upper()
    return "503" in msg or "UNAVAILABLE" in msg or "429" in msg or "RESOURCE_EXHAUSTED" in msg


_SESSION_SERVICE = InMemorySessionService()


def _invoke_adk_once(
    prompt: str,
    system_instruction: str,
    agent_name: str,
    user_id: str,
    response_mime_type: Optional[str],
    model_name: str,
    tools: Optional[list] = None,
    session_id: Optional[str] = None,
) -> str:
    agent_kwargs: dict = {
        "name": agent_name,
        "model": model_name,
        "instruction": system_instruction,
    }
    if response_mime_type:
        agent_kwargs["generate_content_config"] = {"response_mime_type": response_mime_type}
    if tools:
        agent_kwargs["tools"] = tools

    agent = LlmAgent(**agent_kwargs)
    runner = Runner(
        app_name="ai_crm",
        agent=agent,
        session_service=_SESSION_SERVICE,
        auto_create_session=True,
    )

    message = Content(role="user", parts=[Part.from_text(text=prompt)])
    final_parts: list[str] = []

    for event in runner.run(
        user_id=user_id,
        session_id=session_id or str(uuid.uuid4()),
        new_message=message,
    ):
        if event.is_final_response() and event.content and event.content.parts:
            for part in event.content.parts:
                if getattr(part, "text", None):
                    final_parts.append(part.text)

    return "".join(final_parts).strip()


def run_adk_agent(
    prompt: str,
    system_instruction: str,
    *,
    agent_name: str = "crm_adk_agent",
    user_id: str = "system",
    session_id: Optional[str] = None,
    response_mime_type: Optional[str] = None,
    tools: Optional[list] = None,
    max_attempts: int = 3,
    timeout_seconds: float = 25.0,
) -> str:
    """Execute a Google ADK LlmAgent (optionally with function tools) with a strict deadline and 503/429 backoff."""
    if settings.GOOGLE_API_KEY and not os.environ.get("GOOGLE_API_KEY"):
        os.environ["GOOGLE_API_KEY"] = settings.GOOGLE_API_KEY

    models_to_try = [settings.GEMINI_MODEL]
    fallback = (getattr(settings, "GEMINI_FALLBACK_MODEL", "") or "").strip()
    if fallback and fallback not in models_to_try:
        models_to_try.append(fallback)

    deadline = time.monotonic() + timeout_seconds
    last_exc: Optional[Exception] = None

    for model_name in models_to_try:
        for attempt in range(max_attempts):
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                break
            pool = ThreadPoolExecutor(max_workers=1)
            try:
                future = pool.submit(
                    _invoke_adk_once,
                    prompt=prompt,
                    system_instruction=system_instruction,
                    agent_name=agent_name,
                    user_id=user_id,
                    response_mime_type=response_mime_type,
                    model_name=model_name,
                    tools=tools,
                    session_id=session_id,
                )
                return future.result(timeout=remaining)
            except FuturesTimeoutError as exc:
                last_exc = exc
                logger.warning("ADK call on %s exceeded remaining deadline (%.1fs).", model_name, timeout_seconds)
                break
            except Exception as exc:
                last_exc = exc
                if not _is_retryable_error(exc) or attempt == max_attempts - 1:
                    break
                base_delay = 2 ** attempt
                delay = base_delay + random.uniform(0.0, 0.5)
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    break
                sleep_for = min(delay, remaining)
                logger.warning(
                    "ADK call on %s transient error (attempt %d/%d), retrying in %.2fs: %s",
                    model_name,
                    attempt + 1,
                    max_attempts,
                    sleep_for,
                    type(exc).__name__,
                )
                time.sleep(sleep_for)
            finally:
                pool.shutdown(wait=False, cancel_futures=True)

        if model_name != models_to_try[-1] and (deadline - time.monotonic()) > 0:
            logger.warning("Primary model %s failed; falling back to %s.", model_name, models_to_try[-1])

    logger.error("ADK execution failed after %d attempt(s): %s", max_attempts, type(last_exc).__name__ if last_exc else "timeout")
    raise ADKExecutionError("AI is busy, try again.")


def run_adk_agent_with_tools(
    prompt: str,
    system_instruction: str,
    tools: list,
    *,
    agent_name: str = "crm_command_agent",
    user_id: str = "system",
    session_id: Optional[str] = None,
    max_attempts: int = 3,
    timeout_seconds: float = 25.0,
) -> str:
    """Execute a Google ADK LlmAgent with Python function tools and persistent session memory."""
    return run_adk_agent(
        prompt=prompt,
        system_instruction=system_instruction,
        agent_name=agent_name,
        user_id=user_id,
        session_id=session_id,
        tools=tools,
        max_attempts=max_attempts,
        timeout_seconds=timeout_seconds,
    )
