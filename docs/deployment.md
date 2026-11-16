# Deployment & Infrastructure Guide

This guide covers deploying the **AI-Native Enterprise CRM** using Docker Compose.

---

## 1. System Requirements & Port Allocations

| Container Service | Base Image | Internal Port | Host Port | Purpose |
|---|---|---|---|---|
| `db` | `pgvector/pgvector:pg16` | 5432 | 5432 | PostgreSQL 16 + pgvector |
| `backend` | Python 3.12-slim | 8000 | 8000 | FastAPI REST API & ADK Agents |
| `frontend` | Node 20-alpine | 3000 | 3000 | Next.js 14 App Router UI |
| `mcp_server` | Python 3.12-slim | 8001 | 8001 | Standalone Model Context Protocol Server |
| `phoenix` | `arizephoenix/phoenix:latest` | 6006 | 6006 | OpenTelemetry Agent Tracing UI |

---

## 2. Quick Start: Single-Command Launch

### 2.1 Clone and Configure Environment
```bash
git clone <repo-url> ai-crm
cd ai-crm
cp .env.example .env
```

Ensure your `.env` contains your Gemini API key (or leave empty to run in deterministic offline mock mode):
```ini
GOOGLE_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
SECRET_KEY=generate_a_secure_32_byte_secret_key
```

### 2.2 Launch Containers
```bash
docker compose up -d --build
```

### 2.3 Verify Service Health
Check that all 5 containers are running and healthy:
```bash
docker compose ps
```

Visit the services in your browser:
- **Web CRM Frontend**: [http://localhost:3000](http://localhost:3000)
- **FastAPI OpenAPI Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Arize Phoenix Observability**: [http://localhost:6006](http://localhost:6006)
- **Standalone MCP Server**: [http://localhost:8001/mcp/health](http://localhost:8001/mcp/health)

---

## 3. Seed Data & Train Machine Learning Models

Inside the running backend container or from host:
```bash
# Seed synthetic accounts, leads, deals, and sample approvals
make seed

# Retrain RandomForest Churn and Lead Propensity models
make train

# Run the full automated test suite
make test

# Run RAG golden benchmark evaluations
make evals
```

---

## 4. Default Seeded Credentials

| Role | Email | Password | Access Scope |
|---|---|---|---|
| **Admin** | `admin@crm.internal` | `password123` | Complete platform control, user admin, approvals |
| **Sales Manager** | `manager@crm.internal` | `password123` | Pipeline oversight, rep allocations, approvals execution |
| **Sales Rep** | `rep@crm.internal` | `password123` | Scoped leads/deals, task submission (no approval authority) |
