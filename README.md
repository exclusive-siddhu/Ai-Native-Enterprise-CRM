# AI-Native Customer Relationship Management System (AI CRM)

> **Enterprise CRM functionality meets controlled Agentic AI, Explainable ML, and RAG.**

[![Stack](https://img.shields.io/badge/Stack-FastAPI%20%7C%20Postgres%20%7C%20Next.js%20%7C%20ADK-blue)](#)
[![Python](https://img.shields.io/badge/Python-3.12-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

---

## 📌 Project Overview

Traditional CRM platforms require sales teams to manually log interactions, score prospects, draft meeting summaries, and track delayed deals. The **AI-Native CRM** augments human sales workflows with autonomous AI agents powered by **Google Agent Development Kit (ADK)** and **Gemini**, grounded in customer documentation via **pgvector RAG**, and backed by explainable predictive analytics (**scikit-learn + SHAP**).

### Core Architectural Philosophy: "CRM First, AI Second"
1. **Independent Core Functionality**: The CRM is fully functional without AI. AI agents are layered on top strictly through controlled tools.
2. **Zero Direct DB Access for Agents**: Agents invoke tools $\rightarrow$ tools call the backend service layer $\rightarrow$ service layer accesses repositories. The same service layer powers the REST API.
3. **Deterministic Human Approval Gate**: Agents cannot autonomously modify critical business state (e.g. creating follow-ups, changing lead status, sending emails). Proposals enter the `approvals` table as `pending` and require manager/admin execution.
4. **Data Provenance**: Every AI output is tagged with its `source_type`: `rule_based`, `statistical`, `ml_model`, or `llm`.
5. **Single-Container Observability**: AI agent execution, latencies, and tool calls are traced in real time using **Arize Phoenix**.

---

## 🏗️ Architecture

```
┌─────────────────────────────────┐
│ Next.js + TS + Tailwind + shadcn│  Dashboard, Leads, Customers, Kanban Pipeline,
│ (frontend)                      │  Interactions, Knowledge, Agent Operations, Approvals
└───────────────┬─────────────────┘
                │ REST (httpOnly JWT Cookie)
┌───────────────▼─────────────────┐
│ FastAPI (backend)               │  routers → services → repositories (SQLAlchemy)
│  ├─ Auth & RBAC                 │
│  ├─ CRM Core Services           │◄──────────────┐
│  ├─ ML Services (Scikit + SHAP) │               │ tools call services
│  ├─ RAG Engine (pgvector)       │               │
│  └─ ADK Agent Runner            │               │
└───────┬────────────┬────────────┘               │
        │            │                    ┌───────┴────────┐
        │            │                    │ ADK Agents     │ Coordinator + 4 specialists
        │            │                    │ (Gemini 2.5)   │ tools = controlled functions
        │            │                    └───────┬────────┘
        │            │                            │ MCP client
┌───────▼────┐ ┌─────▼──────────┐         ┌───────▼────────┐
│ PostgreSQL │ │ pgvector       │         │ MCP Server     │ exposes read-only CRM tools
│ (CRM DB)   │ │ (embeddings)   │         │ (port 8001)    │ calls backend REST via token
└────────────┘ └────────────────┘         └────────────────┘
                       Arize Phoenix  ◄──── OpenInference traces from ADK
```

---

## 🚀 Quick Start (Development)

### Prerequisites
- [Docker](https://www.docker.com/) and Docker Compose
- [Node.js 20+](https://nodejs.org/) & [Python 3.12](https://www.python.org/)
- Google Gemini API Key

### 1. Clone & Configure Environment
```bash
cp .env.example .env
# Edit .env and supply your GOOGLE_API_KEY
```

### 2. Launch Local Environment via Docker Compose
```bash
docker compose up --build -d
```
The services will be reachable at:
- **Frontend Dashboard**: [http://localhost:3000](http://localhost:3000)
- **FastAPI Backend & Swagger**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Arize Phoenix Observability**: [http://localhost:6006](http://localhost:6006)
- **MCP Server**: [http://localhost:8001](http://localhost:8001)

---

## 📚 Project Documentation

Detailed project architecture, guides, and daily reports are located in `docs/`:

| Document | Description |
|---|---|
| [docs/requirements.md](docs/requirements.md) | Business problem, requirements, and functional modules specification |
| [docs/tech-selection.md](docs/tech-selection.md) | In-depth technology justification and dependency matrix |
| [docs/architecture.md](docs/architecture.md) | System components, agent hierarchy, data flow diagrams |
| [docs/workflow-diagram.md](docs/workflow-diagram.md) | Human-in-the-loop approval workflows and state machines |
| [docs/database-schema.md](docs/database-schema.md) | Database ERD, table definitions, and index strategies |
| [docs/api.md](docs/api.md) | Comprehensive REST API endpoint reference and schemas |
| [docs/agents.md](docs/agents.md) | Multi-agent ADK architecture, tool schemas, and permissions |
| [docs/ml-notes.md](docs/ml-notes.md) | ML methodology, synthetic data noise, and SHAP explainability |
| [docs/evaluation-report.md](docs/evaluation-report.md) | RAG grounding, citation accuracy, and security benchmarks |
| [docs/testing-report.md](docs/testing-report.md) | Automated test suite breakdown (24/24 unit tests passing) |
| [docs/security-checklist.md](docs/security-checklist.md) | Authentication, RBAC, anti-injection, and approval row-locking |
| [docs/deployment.md](docs/deployment.md) | Single-command Docker Compose deployment guide |
| [docs/known-limitations.md](docs/known-limitations.md) | Constraints, synthetic data boundaries, and production roadmap |
| [docs/daily-reports/](docs/daily-reports/) | Complete 20 working day progress reports (Day 01 to Day 20) |

---

## 🧪 Testing & Verification

Run the automated backend test suite (24 passing unit tests covering Auth, Leads, Customers, Pipeline Kanban, Interactions, Churn SHAP, Agent Tools, Coordinator, and RAG):
```bash
make test
# Or: cd backend && python -m pytest tests -v
```

Run the golden benchmark dataset evaluations (100% RAG accuracy, 5/5 security permissions):
```bash
make evals
# Or: python scripts/run_agent_evals.py
```

Build the Next.js production frontend (16/16 routes compiled):
```bash
cd frontend && npm run build
```

---

## 🔑 Pre-Seeded Demo Credentials

| Role | Corporate Email | Password | Access Privileges |
|---|---|---|---|
| **Admin** | `admin@crm.internal` | `password123` | Full system control, user provisioning, approval execution |
| **Sales Manager** | `manager@crm.internal` | `password123` | Pipeline overview, team assignment, approval execution |
| **Sales Rep** | `rep@crm.internal` | `password123` | Scoped deals/leads, task submission (no approval authority) |

---

## 👥 Candidate & Internship Details
- **Candidate**: Siddharth K.U
- **Department**: AI & Software Development
- **Internship Duration**: 20 Working Days (~4 hours/day)
- **Final Deliverable**: Functional AI-Native Customer Relationship Management System MVP
