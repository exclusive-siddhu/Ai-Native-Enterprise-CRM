from typing import Dict, Any, Optional
import os
import joblib
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, roc_auc_score
from app.ml.features import prepare_lead_features
from app.models.lead import LeadPriority

MODEL_DIR = os.path.join(os.path.dirname(__file__), "artifacts")
LEAD_MODEL_PATH = os.path.join(MODEL_DIR, "lead_model.joblib")


class LeadScoringModel:
    def __init__(self):
        self.model: Optional[LogisticRegression] = None
        self._load_or_init()

    def _load_or_init(self):
        if os.path.exists(LEAD_MODEL_PATH):
            try:
                self.model = joblib.load(LEAD_MODEL_PATH)
            except Exception:
                self.model = None

    def train(self, df: pd.DataFrame) -> Dict[str, float]:
        """Train classifier on synthetic lead conversion data."""
        X, cols = prepare_lead_features(df)
        y = df["converted"].values

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        clf = LogisticRegression(random_state=42, max_iter=200)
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
        joblib.dump(clf, LEAD_MODEL_PATH)
        self.model = clf
        return metrics

    def predict_score(self, lead_dict: Dict[str, Any]) -> Dict[str, Any]:
        """Compute ML score (0-100) and priority category."""
        df_row = pd.DataFrame([lead_dict])
        X, cols = prepare_lead_features(df_row)

        if self.model is None:
            # Fall back to heuristic rule
            from app.services.lead_service import lead_service
            return lead_service.calculate_rule_based_score(lead_dict)

        prob = float(self.model.predict_proba(X)[0, 1])
        final_score = round(prob * 100.0, 1)

        if final_score >= 75.0:
            priority = LeadPriority.HOT
        elif final_score >= 40.0:
            priority = LeadPriority.WARM
        else:
            priority = LeadPriority.COLD

        # Feature coefficients breakdown
        coefficients = dict(zip(cols, self.model.coef_[0]))

        return {
            "score": final_score,
            "priority": priority,
            "score_source": "ml_model",
            "factors": {k: {"weight": round(float(v), 3)} for k, v in coefficients.items()}
        }


lead_scoring_model = LeadScoringModel()
