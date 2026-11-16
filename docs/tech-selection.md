# Technology Selection & Architecture Decision Records (ADR)

**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Candidate**: Siddharth K.U  
**Status**: Approved Specification  

---

## 1. Executive Summary & Stack Matrix

| Domain | Selected Technology | Alternative Evaluated | Key Justification |
|---|---|---|---|
| **Backend Framework** | **FastAPI (Python 3.12)** | Django, Flask, Express.js | High performance, native async, automatic OpenAPI docs, first-class Pydantic v2 data validation, and seamless integration with Python AI/ML ecosystem. |
| **Primary Database** | **PostgreSQL 16 + pgvector** | MongoDB, MySQL, Pinecone | Single battle-tested database handling both relational CRM entities and high-dimensional vector embeddings, eliminating distributed data synchronization overhead. |
| **Agentic Framework** | **Google Agent Development Kit (ADK)** | LangChain, CrewAI, AutoGen | First-party integration with Gemini 2.5, native tool calling, session management, and official compliance with internship assignment specification. |
| **LLM & Embeddings** | **Gemini 2.5 Flash + gemini-embedding-001** | GPT-4o, Claude 3.5 Sonnet | Fast inference speed, large context window, low cost, native structured function calling, and 768-dim embeddings matching `pgvector` index sizing. |
| **Observability** | **Arize Phoenix (Single Container)** | Self-hosted Langfuse, Cloud Langfuse | Single-container deployment (`docker run -p 6006:6006 arizephoenix/phoenix:latest`), zero external dependencies (no Redis, ClickHouse, or MinIO), and native OpenInference tracing. |
| **Predictive ML & Explainability** | **scikit-learn + SHAP (TreeExplainer)** | XGBoost, PyTorch, LightGBM | Lightweight, fast training on tabular synthetic datasets, battle-tested classification baselines, and interpretable Shapley feature attributions. |
| **Integration Protocol** | **Model Context Protocol (MCP)** | Direct REST calls, GraphQL | Standards-compliant agent-to-tool interface isolating CRM read APIs into a discrete service with token authentication. |
| **Frontend Platform** | **Next.js (App Router) + TypeScript** | Vite + React SPA, Vue, Angular | Server-side rendering, robust file-based routing, native API handling, strict type safety, and active enterprise ecosystem. |
| **UI Component System** | **Tailwind CSS + shadcn/ui** | Hand-written CSS, Material UI, Chakra UI | Zero-runtime CSS, highly customizable unstyled accessible primitives (Radix UI), rapid UI development without bloating bundle size. |

---

## 2. In-Depth Architecture Decision Records (ADRs)

### ADR 01: Observability Platform Selection (Arize Phoenix vs Langfuse)
- **Context**: The project brief requires AI observability (tracing agent runs, tool calls, latencies, and token costs).
- **Options Evaluated**:
  1. *Self-Hosted Langfuse*: Requires 6 separate containers (Langfuse Web, Langfuse Worker, Postgres, ClickHouse, Redis, MinIO), consuming 4+ GB of RAM and considerable setup overhead.
  2. *Langfuse Cloud*: Dependent on cloud credentials and internet connectivity.
  3. *Arize Phoenix*: Single standalone container, requires no external database, natively compatible with OpenTelemetry and OpenInference.
- **Decision**: **Arize Phoenix**.
- **Consequences**: Runs effortlessly inside our local Docker Compose stack (`arizephoenix/phoenix:latest`), exposes an intuitive visualization dashboard at port 6006, and keeps development streamlined.

---

### ADR 02: Google ADK Agent Coordination Strategy (AgentTool vs sub_agents Transfer)
- **Context**: The CRM requires a coordinator agent to run a multi-step workflow: analyze leads via `lead_intelligence`, generate follow-up tasks via `sales_intelligence`, and submit proposals to the approval engine.
- **Gotchas Discovered**:
  1. ADK's native `sub_agents` mechanism uses agent transfer (handing over control to the child agent permanently rather than returning control to the parent).
  2. Setting `output_schema` directly on a tool-using ADK agent suppresses tool execution capabilities in certain versions.
- **Decision**:
  - Specialist agents (`lead_intelligence`, `sales_intelligence`, `knowledge_agent`) are wrapped as **`AgentTool`s** under the `crm_coordinator`.
  - Structured output enforcement is executed via a dedicated post-execution parsing step (`Pydantic` schema validation).
- **Consequences**: The coordinator retains control across multi-agent steps, aggregates intermediate tool results, and can cleanly create pending approval records.

---

### ADR 03: Vector Storage & Embedding Dimensions
- **Context**: Document chunk vectors must be indexed for fast cosine similarity searches.
- **Model Choice**: Google `gemini-embedding-001` (configured with `output_dimensionality=768`) to align directly with PostgreSQL `vector(768)`.
- **Database Indexing**: pgvector using an `HNSW` (Hierarchical Navigable Small World) index for low-latency similarity queries:
  ```sql
  CREATE INDEX ON document_chunks USING hnsw (embedding vector_cosine_ops);
  ```
- **Consequences**: Avoids mismatch between embedding outputs and database schema while keeping vector storage inside the primary CRM database.

---

### ADR 04: Python 3.12 Pinning & Windows LF Formatting
- **Context**: Host machine has Python 3.14 installed. Many production ML and binary wheels (e.g. `shap`, `scikit-learn`, `psycopg`) do not have universal pre-built Windows wheels for Python 3.14.
- **Decision**:
  - Pin Docker containers to `python:3.12-slim`.
  - Recommend local virtual environments on Python 3.12.
  - Enforce `* text=auto eol=lf` in `.gitattributes` to prevent Windows CRLF line endings from breaking Linux container entrypoint scripts.
- **Consequences**: Reliable builds with zero native compilation failures across environments.

---

### ADR 05: Frontend Component Architecture (shadcn/ui over Hand-Crafted UI)
- **Context**: The project timeline is 20 working days (~4 hours/day). Hand-writing modal dialogs, accessible tables, dropdown menus, and tabs consumes excessive time without adding AI/CRM value.
- **Decision**: Adopt **shadcn/ui** primitives built on Tailwind CSS and Radix UI.
- **Consequences**: Saves an estimated 20–25 development hours, ensures WCAG accessibility compliance, and allows full customization of components.
