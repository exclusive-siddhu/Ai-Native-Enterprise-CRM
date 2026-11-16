.PHONY: help up dev down build test evals seed train lint

help:
	@echo "Available commands:"
	@echo "  make up       - Start all containers in background (Postgres, Backend, Frontend, MCP, Phoenix)"
	@echo "  make dev      - Start development mode with hot-reloading"
	@echo "  make down     - Stop all containers and teardown networks"
	@echo "  make build    - Rebuild Docker images"
	@echo "  make test     - Run pytest backend test suite (24 unit tests)"
	@echo "  make evals    - Run RAG golden evaluations & agent security tests"
	@echo "  make seed     - Seed synthetic CRM database"
	@echo "  make train    - Retrain ML models (RandomForest Churn & Lead Scoring)"

up:
	docker compose up -d

dev:
	docker compose -f docker-compose.yml -f docker-compose.dev.yml up

down:
	docker compose down

build:
	docker compose build

test:
	cd backend && python -m pytest tests -v

evals:
	python scripts/run_agent_evals.py

seed:
	python scripts/seed_synthetic_data.py

train:
	python scripts/train_ml_models.py
