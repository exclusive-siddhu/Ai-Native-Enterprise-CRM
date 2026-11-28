# AI-Native Enterprise CRM — Verification & Audit Report

**Date:** 2026-11-26  
**Branch:** `feat/landing-page`  
**Python:** `3.14.2` (`google-adk==2.15.1`, `google-genai==2.34.0` transitive, `pip check`: `No broken requirements found`)  
**Frontend:** Next.js `14.2.35`, Node `v24.11.0`, `npx tsc --noEmit` (0 errors), `npm run build` (21/21 static routes)

---

## PART A — Google ADK Replacement & Gemini Model Diagnosis

### Model Diagnosis (Why `503` / `429` Occurred)
- Called `GET /v1beta/models`: `200 OK` (`49` `generateContent` models available).
- `gemini-2.5-flash` & `gemini-2.0-flash` → `404 NOT_FOUND` (deprecated for new users).
- `gemini-3.8-flash` & `gemini-flash-latest` → `429 RESOURCE_EXHAUSTED` (quota exhausted on free tier) / `503 UNAVAILABLE` under upstream load.
- `gemini-3.1-flash-lite` & `gemini-flash-lite-latest` → **`200 OK`**.
- Configured `GEMINI_MODEL=gemini-3.1-flash-lite` with automatic `GEMINI_FALLBACK_MODEL=gemini-flash-lite-latest` in `backend/app/core/config.py`, `.env`, `backend/.env`, and `backend/app/ai/adk_client.py`.

### Replaced Files & Functions
| Before (`google-genai` direct) | After (`google-adk` / REST) | File |
|---|---|---|
| `genai.Client().models.generate_content(...)` | `run_adk_agent(...)` (`LlmAgent` + `Runner` + `InMemorySessionService`, 25s total deadline, 3-attempt exponential backoff + jitter on `503`/`429`, automatic `GEMINI_FALLBACK_MODEL`) | `backend/app/ai/adk_client.py` |
| `CRMCoordinatorAgent.execute` inline `genai.Client` | `run_adk_agent(..., agent_name="crm_coordinator_qa")` | `backend/app/agents/coordinator.py` |
| `summarize_interaction_notes` inline `genai.Client` | `run_adk_agent(..., agent_name="interaction_summarizer", response_mime_type="application/json")` | `backend/app/ai/summarizer.py` |
| `answer_knowledge_query` inline `genai.Client` | `run_adk_agent(..., agent_name="rag_knowledge_agent")` | `backend/app/rag/qa.py` |
| `generate_embedding` via `genai.Client.models.embed_content` | `httpx.post` to Gemini `embedContent` REST endpoint (`outputDimensionality=768`); raises `EmbeddingError` unless `ALLOW_FAKE_EMBEDDINGS=true` | `backend/app/rag/embeddings.py` |
| `google-genai>=0.1.0` | `google-adk==2.15.1` *(direct dependency)* | `backend/requirements.txt`, `backend/pyproject.toml` |

---

## PART B — Verification Against Project PDF

| ID | PDF Requirement | Status | Evidence |
|---|---|---|---|
| **T1–T2** | Google ADK + Gemini | **PASS** | `run_adk_agent` verified live (`gemini-3.1-flash-lite`): AI Summarize (`200`), Coordinator QA (`200`), and RAG Q&A (`200`). |
| **T3–T8** | Multi-agent coordinator, tools, session/state, JSON, MCP, controlled tools | **PASS** | Coordinator executed `['lead_intelligence_tool', 'sales_intelligence_tool', 'propose_followup']`; `mcp_server/server.py` exposes 4 tools; `proposal_tools.py` writes `PENDING` rows only. |
| **T9–T14** | FastAPI + RBAC, PostgreSQL + pgvector, scikit-learn, SHAP, Next.js + Tailwind | **PASS** | `31 passed` in `pytest`; `npx tsc --noEmit` 0 errors; `npm run build` 21/21 routes. |
| **T15** | Docker + docker-compose | **BLOCKED** | Docker Desktop daemon not running (`npipe:////./pipe/dockerDesktopLinuxEngine` unavailable). |
| **T16** | Arize Phoenix live tracing | **BLOCKED** | `arize-phoenix` server package not installed (`No module named 'phoenix.server'`) and Docker Desktop not running for `phoenix` container. DB `trace_id` (`trace-6d3530be3675`) & `tool_calls` are recorded. |
| **M1–M4** | Auth, Dashboard, Leads, Customers, Pipeline | **PASS** | Seeded logins (see `backend/app/db/seed.py`) `200`; `/dashboard/metrics` matched DB; Pipeline role-gated Remove + frosted-glass dialog verified. |
| **M5** | Interactions & AI Summarization | **PASS** | Aligned `Interaction` type & UI (`raw_notes`, `type`, `ai_summary`, `summary_source`). `POST /interactions/{id}/summarize` returned `200` with live Gemini ADK JSON summary. |
| **M6–M7** | Lead Scoring & Churn SHAP + Metrics | **PASS** | `score_source: rule_based` + factors; SHAP `3` features (`ml_model`); UI `Model accuracy: 89.2%`. |
| **M8** | RAG 10-Page PDF Chunking & 5 Queries | **PASS** | `orioncloud_10page_spec.pdf` indexed `16` chunks (~650 chars, 100 overlap, `page_number` metadata). All 5 spaced queries passed on `gemini-3.1-flash-lite`:<br>• **A1 (12.54s):** `grounded=True`, cites `[('orioncloud_10page_spec.pdf', 2, 2)]` — *"3900 USD per month and includes unlimited user seats"*<br>• **A2 (23.69s):** `grounded=True`, cites `[('orioncloud_10page_spec.pdf', 7, 4)]` — *"15 business days"*<br>• **A3 (3.86s):** `grounded=True`, cites `[('orioncloud_10page_spec.pdf', 8, 5)]` — *"30 minutes for P1/P2... within 48 hours"*<br>• **U1 (6.75s):** `grounded=False`, *"Information not found in available documents."*<br>• **U2 (3.50s):** `grounded=False`, *"Information not found in available documents."* |
| **M9 / Day 15** | E2E Workflow + Approve/Reject Gate | **PASS** | `sales_rep` approve → `403`; `admin` approve → `200` (`followups` `18 -> 19`, visible on `Lucius Fox` Customer 360 page); `reject` → `200` (`0` follow-ups written). |
| **Global Search** | `/search?q=...` + `ExpandableSearchBar` | **PASS** | `Ctrl+K` opens & focuses bar; `Enter` navigates to `/search?q=...`; unauthenticated `/search?q=Lucius` redirects to `/login`; `Jordan`, `Lucius`, `Acme` return grouped glass cards with counts & highlights; `zzzxxyy999` shows `No results for 'zzzxxyy999'`. |
| **Security** | Hashing, JWT, CORS, Secrets, Rate Limit, 422 | **PASS** | `bcrypt` hashing; tampered/expired JWT & unauth `/customers` → `401`; `0` hardcoded secrets; `20 req/min` per-user AI rate limit (`429`, single-worker in-memory — documented in `docs/known-limitations.md`); `422` verified on all 8 modules. |
| **Performance** | Production Build (`next start`) | **PASS** | Replaced `/bg-chrome-wave.jpg` (`1.67 MB`) with pre-blurred `/bg-chrome-wave.webp` (`1920x1047`, `39.5 KB`), removed `backdrop-filter` from `<Card>` via `.crm-card-surface`, replaced all `12` `transition-all` classes with specific `150ms` transitions, and added `api.getSWR` + `api.clearCache()` on logout. Before → After: `/interactions` `1092ms` → `490ms` (`72ms` repeat), `/customers` `1158ms` → `360ms`, `0` long tasks (`> 50ms`). |
| **Cache Invalidation** | Mutations & Logout Clear | **PASS** | Creating customer, deal, interaction, and follow-up appeared immediately on list pages (`true`); sign-out cleared cache and logging in as `rep@crm.internal` displayed `Role: Sales Rep` with no stale Admin data. |

---

## PART C — Run & Test Commands

```powershell
# Backend (from d:\internship)
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000

# Frontend (from d:\internship\frontend)
npm run dev
# Production:
npm run build; npx next start -p 3000

# Tests & Checks
cd d:\internship\backend; python -m pytest -q
cd d:\internship\frontend; npx tsc --noEmit; npm run build

# Docker (requires Docker Desktop running)
docker compose up --build
```
