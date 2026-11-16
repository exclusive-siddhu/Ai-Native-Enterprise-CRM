# Daily Progress Report — Day 12

**Date**: 2026-10-31  
**Candidate**: Siddharth K.U  
**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Phase**: Phase 3 — AI Intelligence, Machine Learning & RAG  

---

## 1. Tasks Completed
- Trained `RandomForestClassifier` for customer churn prediction.
- Implemented explainable AI module using SHAP `TreeExplainer` in `backend/app/ml/explain.py`.
- Developed robust Class 1 SHAP value extractor handling 2D, 3D, and list shapes across library versions.
- Trained dual lead scoring model and saved joblib artifacts.

## 2. Technologies Studied
- **SHAP (SHapley Additive exPlanations)**: TreeExplainer mechanics and local feature attributions.
- **SHAP Dimensionality**: Version variations returning list vs ndarray for binary classifiers.
- **Model Serialization**: Safely persisting scikit-learn pipelines with `joblib`.

## 3. Features Implemented
- Trained artifacts: `churn_model.joblib`, `lead_model.joblib`, `metrics.json`.
- Explainability endpoint: `GET /api/v1/analytics/churn/explain/{customer_id}` returning top features, impact values, and risk categories (`source_type: "ml_model"`).
- Automated tests in `tests/test_churn_shap.py` testing shape normalization and live explainers.

## 4. Problems Encountered
- `import shap` imports `matplotlib`, which triggers a 15-second system font scan on Windows, severely slowing down process startup.

## 5. Solutions Attempted
- Made `import shap` lazy inside `explain_customer_churn()`, reducing application startup time from 15s to under 1s.

## 6. GitHub Commits / Code References
- Added: `backend/app/ml/churn.py`
- Added: `backend/app/ml/explain.py`
- Added: `backend/app/ml/train.py`
- Added: `backend/tests/test_churn_shap.py`

## 7. Next Working Day's Objectives
- Build Grounded Knowledge Base RAG pipeline using 768-dimensional embeddings and pgvector.
- Implement anti-injection XML delimiters and citation extraction.
