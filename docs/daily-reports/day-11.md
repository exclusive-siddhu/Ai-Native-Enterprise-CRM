# Daily Progress Report — Day 11

**Date**: 2026-10-30  
**Candidate**: Siddharth K.U  
**Project**: AI-Native Customer Relationship Management System (AI CRM)  
**Phase**: Phase 3 — AI Intelligence, Machine Learning & RAG  

---

## 1. Tasks Completed
- Built synthetic ML dataset generator in `backend/app/ml/data/generate_datasets.py`.
- Injected 15% random label noise to prevent artificial circularity.
- Implemented realistic class imbalance (~22% churn rate) and stratified 80/20 train/test splitting.
- Built feature engineering module in `backend/app/ml/features.py`.

## 2. Technologies Studied
- **Data Leakage in Synthetic Pipelines**: Ensuring features are calculated exclusively using prior historical data.
- **Stratified Sampling**: Preserving class proportions during train/test splits for imbalanced targets.

## 3. Features Implemented
- Generated `sample_leads.csv` and `sample_customers.csv`.
- Feature extractors: `extract_lead_features()`, `extract_customer_features()`.
- Verified zero label leakage: target column is isolated from feature matrix.

## 4. Problems Encountered
- Naive synthetic generation achieved 99% accuracy because features were too cleanly separated by the generating rules.

## 5. Solutions Attempted
- Introduced 15% label noise injection (randomly flipping binary labels) and added continuous jitter to numerical signals, resulting in a realistic 84.5% accuracy.

## 6. GitHub Commits / Code References
- Added: `backend/app/ml/data/generate_datasets.py`
- Added: `backend/app/ml/features.py`
- Added: `docs/ml-notes.md`

## 7. Next Working Day's Objectives
- Train RandomForest Churn Model and implement SHAP TreeExplainer.
- Handle SHAP shape differences across library versions for Class 1 extraction.
