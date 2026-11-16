# Daily Progress Report — Day 02

**Date**: 2026-10-21  
**Candidate**: Siddharth K.U  
**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Phase**: Phase 1 — System Architecture, Setup & Research  

---

## 1. Tasks Completed
- Explored Google Agent Development Kit (ADK) architecture and documentation.
- Investigated agent coordination patterns (`sub_agents` transfer vs `AgentTool` wrapping).
- Researched session persistence and session services for long-lived conversational memory.
- Defined the Human-in-the-Loop permission model and role constraints.

## 2. Technologies Studied
- **Google ADK & Gemini 2.5 API**: Examined `Agent`, `AgentTool`, and session state mechanisms.
- **Arize Phoenix / OpenInference**: Researched OpenTelemetry-based tracing for ADK agent runs.
- **Model Context Protocol (MCP)**: Studied MCP server/client architecture and tool definitions.

## 3. Features Implemented
- Designed the ADK coordinator and specialist agent hierarchy.
- Established the permission matrix: sales reps are scoped to assigned leads; write actions require human manager approval.
- Created `app/agents/permissions.py` with `is_tool_allowed()` role-checking logic.

## 4. Problems Encountered
- In standard ADK, `sub_agents` uses transfer-of-control, which prevents the coordinator from synthesizing results across multiple specialists before returning a response.
- `InMemorySessionService` loses conversation history across container restarts.

## 5. Solutions Attempted
- Decided to wrap specialist agents as callable `AgentTool`s so the coordinator agent retains conversational control.
- Designed database-backed session models (`agent_sessions`, `agent_runs`) to persist multi-turn conversational traces reliably.

## 6. GitHub Commits / Code References
- Added: `backend/app/agents/permissions.py`
- Added: `docs/agents.md`

## 7. Next Working Day's Objectives
- Implement SQLAlchemy 2.0 database models and Alembic database migration scripts.
- Configure pgvector extension for 768-dimensional vector embeddings.
