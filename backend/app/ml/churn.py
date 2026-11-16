from typing import Tuple, Dict, Any, Optional
import os
import joblib
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, roc_auc_score
from app.ml.features import prepare_churn_features
from app.ml.explain import explain_customer_churn

MODEL_DIR = os.path.join(os.path.dirname(__file__), "artifacts")
CHURN_MODEL_PATH = os.path.join(MODEL_DIR, "churn_model.joblib")


class ChurnModel:
    def __init__(self):
        self.model: Optional[RandomForestClassifier] = None
        self.feature_names = [
            "days_since_last_interaction",
            "interaction_count",
            "overdue_followups_count",
            "total_won_value"
        ]
        self._load_or_init()

    def _load_or_init(self):
        if os.path.exists(CHURN_MODEL_PATH):
            try:
                self.model = joblib.load(CHURN_MODEL_PATH)
            except Exception:
                self.model = None

    def train(self, df: pd.DataFrame) -> Dict[str, float]:
        """Train Random Forest classifier on synthetic customer dataset with noise."""
        X, cols = prepare_churn_features(df)
        y = df["churned"].values

        # Stratified train/test split
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        clf = RandomForestClassifier(n_estimators=50, max_depth=5, random_state=42)
        clf.fit(X_train, y_train)

        y_pred = clf.predict(X_test)
        y_prob = clf.predict_proba(X_test)[:, 1]

        metrics = {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
        }

        os.makedirs(MODEL_DIR, exist_ok=True)
        joblib.dump(clf, CHURN_MODEL_PATH)
        self.model = clf
        return metrics

    def predict_risk(self, customer_features: Dict[str, Any]) -> Dict[str, Any]:
        """Predict churn probability and generate SHAP explanation."""
        df_row = pd.DataFrame([customer_features])
        X, cols = prepare_churn_features(df_row)

        if self.model is None:
            # Baseline statistical score
            days = customer_features.get("days_since_last_interaction", 15)
            prob = min(max(days / 60.0, 0.05), 0.95)
            return {
                "churn_risk_score": round(prob, 2),
                "churn_risk_source": "statistical",
                "shap_factors": [
                    {"feature": "days_since_last_interaction", "importance": 0.5, "direction": "increases_risk"}
                ]
            }

        prob = float(self.model.predict_proba(X)[0, 1])
        shap_factors = explain_customer_churn(self.model, X.values[0], self.feature_names)

        return {
            "churn_risk_score": round(prob, 2),
            "churn_risk_source": "ml_model",
            "shap_factors": shap_factors,
        }


churn_model = ChurnModel()
