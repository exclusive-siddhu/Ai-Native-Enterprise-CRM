# Known Limitations & Production Roadmap

This document presents a critical, transparent self-assessment of the current implementation and outlines architectural milestones required for enterprise scale.

---

## 1. Current Constraints & Known Limitations

### 1.1 Synthetic Dataset Boundaries
- **Behavioral Uniformity**: The synthetic dataset generated via Faker cannot fully reflect subtle real-world customer churn indicators (such as executive sponsor turnover, unlogged Zoom calls, or macroeconomic vendor consolidation).
- **Rule Artifacts**: Although 15% random noise and class imbalance were introduced to avoid circularity, synthetic features still exhibit higher linearity than real enterprise telemetry.

### 1.2 In-Memory Vector Fallback vs Distributed Vector Search
- When running in SQLite testing mode or environments without `pgvector` loaded, vector similarity falls back to an in-memory NumPy cosine similarity scan. While instantaneous for thousands of chunks, production deployments with millions of vectors require partitioned `pgvector` IVFFlat or HNSW indexes.

### 1.3 LLM Context Window Constraints
- Customer interactions are summarized per-session or per-interaction. Extremely long multi-year account histories (e.g. 100+ lengthy meeting transcripts) require hierarchical map-reduce summarization or vector memory clustering to avoid context overflow.

### 1.4 Single-Worker Approval Execution & Rate Limiting
- The current row-locked approval executor handles concurrent requests safely using database locks. In a globally distributed multi-region cluster, an event-driven task queue (such as Celery or Temporal) would be preferable for asynchronous multi-step action orchestration.
- **In-memory rate limiting**: The per-user AI endpoint rate limit (`backend/app/core/rate_limit.py`, 20 req/min) is stored in process memory, so it works only with one worker; multi-worker deployments require a shared store such as Redis.

---

## 2. Production Roadmap

1. **Email & Calendar Integrations**: Native OAuth2 connectors for Google Workspace (Gmail / Google Calendar) and Microsoft 365 to stream real customer correspondence into the interaction pipeline.
2. **Automated HNSW Vector Indexing**: Transitioning pgvector indexes to HNSW for lower query latency at scale (>1,000,000 document chunks).
3. **Multi-Model Fallback Routing**: Dynamic model routing (e.g. Gemini 2.5 Flash for high-speed triage, Gemini 2.5 Pro for complex strategic deal analysis).
4. **Continuous Online Learning**: Incremental training hooks that update RandomForest hyperparameters as human managers approve or reject proposed customer interventions.
