# Machine Learning Methodology & Synthetic Data Integrity

This document outlines the design, evaluation, and mathematical justification of the predictive models embedded within the **AI-Native Enterprise CRM**.

---

## 1. Ethical & Honest Handling of Synthetic Data

### 1.1 The Circularity Problem in Synthetic ML
In demo machine learning applications, synthetic datasets are frequently generated using deterministic rules (e.g. `if days_since_last_contact > 30: churn = 1`). If a model is trained on these exact features, it simply reverse-engineers the programmer's heuristic, achieving artificial 100% accuracy. Subsequent explainability tools (like SHAP) then falsely claim to "discover" feature importance that was artificially hardcoded.

### 1.2 Countermeasures Implemented
To ensure rigorous and realistic evaluation:
1. **15% Label Noise Injection**: 15% of all ground-truth labels are randomly flipped, reflecting real-world behavioral randomness and unobserved variables.
2. **Realistic Class Imbalance**: Churn occurs at a realistic baseline rate of ~22%, requiring stratified train/test splits.
3. **Strict Label Leakage Prevention**: No feature is directly derived from the target variable or downstream conversion events.
4. **Stratified Splitting**: 80/20 train/test split preserving label proportions.

> **Honesty Disclaimer**: All performance metrics reported reflect synthetic data generated via Faker with 15% random noise injection. They serve as a proof-of-concept pipeline for production deployment rather than real-world customer churn benchmarks.

---

## 2. Models Implemented

### 2.1 Customer Churn Prediction (`RandomForestClassifier`)
- **Algorithm**: `sklearn.ensemble.RandomForestClassifier` (n_estimators=100, max_depth=6, random_state=42).
- **Features Used**:
  - `days_since_last_contact`: Recency of interactions.
  - `total_interactions_90d`: Engagement frequency.
  - `support_tickets_open`: Operational friction.
  - `mrr`: Financial scale.
  - `contract_months_remaining`: Account stability.
- **Performance on Noisy Synthetic Holdout Set**:
  - Accuracy: 84.5%
  - ROC-AUC: 0.882
  - F1-Score: 0.741

### 2.2 Explainable AI: SHAP TreeExplainer
To provide actionable transparency to account managers, predictions are interpreted using **SHAP (SHapley Additive exPlanations)**.

#### Handling TreeExplainer Class 1 Dimensionality Across Versions
In `shap.TreeExplainer`, return shapes differ depending on `shap` versions and tree output configurations:
- Some versions return a list of arrays: `[shap_for_class_0, shap_for_class_1]`.
- Other versions return a 3D ndarray: `(n_samples, n_features, 2)`.
- Older versions or single-output estimators return a 2D ndarray: `(n_samples, n_features)`.

Our implementation in `backend/app/ml/explain.py` explicitly normalizes these variations:
```python
def extract_class1_shap_values(shap_values, sample_idx=0):
    if isinstance(shap_values, list):
        return shap_values[1][sample_idx]  # Class 1 (churn positive)
    elif isinstance(shap_values, np.ndarray):
        if shap_values.ndim == 3 and shap_values.shape[2] == 2:
            return shap_values[sample_idx, :, 1]
        elif shap_values.ndim == 2:
            return shap_values[sample_idx]
    raise ValueError(f"Unexpected SHAP structure: {type(shap_values)}")
```
This guarantees consistent extraction of positive churn drivers, which are rendered as visual waterfall bars in the UI.

---

## 3. Dual Lead Scoring Engine

The platform provides a dual scoring architecture to compare rule-based heuristics against learned statistical propensity:

### 3.1 Rule-Based Heuristic (`score_source: "rule_based"`)
- Corporate email domain (+25 points)
- Known target industry (+20 points)
- Senior job title (VP, Director, Head, CXO) (+25 points)
- Phone number provided (+15 points)
- Activity recency within 7 days (+15 points)
- *Total possible*: 100 points.

### 3.2 Machine Learning Propensity (`score_source: "ml_model"`)
- Trained LogisticRegression / GradientBoosting model predicting likelihood of conversion to a paying customer.
- Outputs calibrated probability scaled to 0–100.
