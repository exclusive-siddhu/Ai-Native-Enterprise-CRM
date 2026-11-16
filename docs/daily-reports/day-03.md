# Daily Progress Report — Day 03

**Date**: 2026-10-22  
**Candidate**: Siddharth K.U  
**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Phase**: Phase 1 — System Architecture, Setup & Research  

---

## 1. Tasks Completed
- Designed the relational and vector schema for PostgreSQL 16.
- Configured Alembic migration environment with pgvector support (`CREATE EXTENSION IF NOT EXISTS vector;`).
- Built SQLAlchemy 2.0 ORM models for all core CRM entities.
- Created synthetic data generators with Faker for accounts, leads, deals, and interactions.

## 2. Technologies Studied
- **SQLAlchemy 2.0 Declarative Mapping**: Explored `Mapped[...]` and `mapped_column()` type annotations.
- **pgvector Extension**: Investigated cosine distance indexing (`vector_cosine_ops`) and IVFFlat list partitioning.
- **Alembic Database Migrations**: Configured `env.py` to auto-detect vector types and table schema changes.

## 3. Features Implemented
- Created complete entity models: `User`, `Lead`, `Customer`, `Opportunity`, `Interaction`, `Followup`, `Approval`, `Document`, `DocumentChunk`, `AgentSession`, `AgentRun`, `ActivityLog`.
- Configured fallback vector column typing for SQLite testing environments (`JSON` array fallback when `HAS_PGVECTOR` is false).
- Created initial Alembic migration `001_initial_schema.py`.

## 4. Problems Encountered
- SQLite does not natively support PostgreSQL's `vector(768)` type during offline unit tests.
- Circular relationships between `Lead` and `Customer` during conversion foreign key resolution.

## 5. Solutions Attempted
- Introduced conditional vector type mapping: uses `Vector(768)` when connected to PostgreSQL and `JSON` list fallback for SQLite in-memory tests.
- Used string-based foreign key references (`ForeignKey("customers.id")`) with deferred relationship resolution.

## 6. GitHub Commits / Code References
- Added: `backend/alembic/versions/001_initial_schema.py`
- Added: `backend/app/models/*.py`
- Added: `backend/app/db/session.py`

## 7. Next Working Day's Objectives
- Implement authentication layer with bcrypt password hashing and JWT cookies.
- Build Role-Based Access Control (RBAC) middleware and user repository.
