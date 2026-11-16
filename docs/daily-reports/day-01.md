# Daily Progress Report — Day 01

**Date**: 2026-11-16  
**Candidate**: Siddharth K.U  
**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Phase**: Phase 1 — Research and Architecture  

---

## 1. Tasks Completed
- Researched enterprise CRM workflows (HubSpot, Zoho CRM) covering lead lifecycles, deal stage progression, customer 360 views, and interaction timelines.
- Formulated the core system design philosophy: **"CRM First, AI Second"**, ensuring the CRM functions reliably on its own before layering AI capabilities.
- Defined detailed functional requirements across all 9 mandatory modules specified in the internship assignment brief.
- Authored the Technology Selection document and Architecture Decision Records (ADRs) evaluating backend frameworks, database solutions, observability backends, and UI libraries.
- Drafted comprehensive workflow diagrams including the end-to-end 7-step autonomous workflow, the human-in-the-loop approval state machine, and the RAG ingestion pipeline.
- Designed the system architecture specifying the multi-agent hierarchy using Google ADK with `AgentTool` encapsulation to prevent agent transfer dead-ends.
- Initialized the Git repository and configured repository-wide foundation files (`.gitattributes`, `.gitignore`, `.dockerignore`, `.env.example`, `README.md`).
- Established the daily progress reporting standard with `docs/daily-reports/TEMPLATE.md`.

## 2. Technologies Studied
- **Google Agent Development Kit (ADK) & Gemini 2.5 Flash**: Studied agent coordination patterns, function calling mechanisms, session management, and the behavioral difference between `sub_agents` transfer and `AgentTool` orchestration.
- **Model Context Protocol (MCP)**: Investigated the client-server protocol for exposing tools securely over HTTP/SSE without allowing external processes direct database access.
- **PostgreSQL & pgvector**: Studied HNSW indexing for vector similarity search and confirmed 768-dimension configuration matching `gemini-embedding-001`.
- **Arize Phoenix**: Researched single-container OpenInference/OTel trace collectors as a lightweight alternative to multi-container Langfuse setups.
- **SHAP (SHapley Additive exPlanations)**: Studied TreeExplainer output variations across scikit-learn versions to ensure safe binary class 1 extraction.

## 3. Features Implemented
- Repository foundation initialized with line-ending normalization (`eol=lf`) in `.gitattributes` to prevent Windows/Linux container incompatibilities.
- Complete documentation suite created:
  - `docs/requirements.md`: Detailed functional requirements for Modules 1 through 9.
  - `docs/tech-selection.md`: Technical stack justification and 5 Architecture Decision Records.
  - `docs/workflow-diagram.md`: Visual sequence diagrams, state machines, and data flow pipelines.
  - `docs/architecture.md`: Layered system architecture, agent hierarchy, and security matrices.
  - `docs/daily-reports/TEMPLATE.md`: Standardized report template.
- Master implementation plan artifact formulated and user-approved.

## 4. Problems Encountered
1. **ADK Agent Transfer Trap**: Under standard ADK `sub_agents`, delegating control transfers execution to the child agent permanently, making it difficult for a coordinator to aggregate results from both `lead_intelligence` and `sales_intelligence` in a single pass.
2. **Heavyweight Observability Overhead**: Self-hosting Langfuse requires 6 distinct containers (Web, Worker, Postgres, ClickHouse, Redis, MinIO), which is excessively resource-heavy for a local laptop and tight daily timeline.
3. **ML Circularity & Label Leakage**: Training a model on purely deterministic synthetic data results in circular rules where the ML model merely repeats the rule-based formula.

## 5. Solutions Attempted
1. **AgentTool Encapsulation**: Designed the specialist agents to be wrapped as `AgentTool`s under the `crm_coordinator`, preserving coordinator execution context and enabling linear aggregation of outputs before invoking `propose_action`.
2. **Arize Phoenix Adoption**: Replaced the multi-container Langfuse setup with a single standalone Arize Phoenix container (`arizephoenix/phoenix:latest`), reducing memory footprint and simplifying docker composition while retaining full OpenInference tracing.
3. **Noise & Imbalance Injection**: Designed synthetic data generators to inject 15% random label noise and natural class imbalance (~18% conversion rate), ensuring honest evaluation metrics.

## 6. GitHub Commits / Code References
- **Initial Repository Setup & Foundation (Commit: `db6ee78`)**:
  - `d:/internship/.gitattributes`
  - `d:/internship/.gitignore`
  - `d:/internship/.dockerignore`
  - `d:/internship/.env.example`
  - `d:/internship/README.md`
- **Architecture & Specifications Documentation**:
  - `d:/internship/docs/requirements.md`
  - `d:/internship/docs/tech-selection.md`
  - `d:/internship/docs/workflow-diagram.md`
  - `d:/internship/docs/architecture.md`
  - `d:/internship/docs/daily-reports/TEMPLATE.md`
  - `d:/internship/docs/daily-reports/day-01.md`

## 7. Next Working Day's Objectives
- **Day 02 Focus — Google ADK Fundamentals & Agent Spikes**:
  - Set up Python 3.12 virtual environment and install `google-adk`, `google-genai`, `fastapi`, and `pydantic`.
  - Create a basic ADK agent spike connecting to Gemini 2.5 Flash.
  - Implement structured output parsing pattern that avoids disabling agent tool calling.
  - Build `backend/app/ai/mock_provider.py` to enable deterministic offline test execution (`MOCK_LLM=true`).
  - Document Day 02 progress in `docs/daily-reports/day-02.md`.
