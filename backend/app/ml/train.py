import os
import json
import pandas as pd
from app.ml.data.generate_datasets import generate_synthetic_leads, generate_synthetic_customers
from app.ml.lead_scoring import lead_scoring_model
from app.ml.churn import churn_model
from app.core.logging import logger

ARTIFACTS_DIR = os.path.join(os.path.dirname(__file__), "artifacts")
METRICS_PATH = os.path.join(ARTIFACTS_DIR, "metrics.json")


def train_all_models():
    """CLI training pipeline generating data, training models, and saving honest metrics."""
    os.makedirs(ARTIFACTS_DIR, exist_ok=True)

    logger.info("Generating synthetic datasets with noise and imbalance...")
    df_leads = generate_synthetic_leads(600)
    df_customers = generate_synthetic_customers(500)

    logger.info("Training Lead Scoring classification model...")
    lead_metrics = lead_scoring_model.train(df_leads)

    logger.info("Training Churn Risk Random Forest model...")
    churn_metrics = churn_model.train(df_customers)

    metrics_payload = {
        "disclaimer": "Metrics calculated on synthetic tabular data with 15% random label noise and natural class imbalance.",
        "lead_scoring_model": {
            "algorithm": "LogisticRegression",
            "samples": len(df_leads),
            "conversion_rate": round(float(df_leads["converted"].mean()), 3),
            "metrics": lead_metrics,
        },
        "churn_risk_model": {
            "algorithm": "RandomForestClassifier",
            "samples": len(df_customers),
            "churn_rate": round(float(df_customers["churned"].mean()), 3),
            "metrics": churn_metrics,
        }
    }

    with open(METRICS_PATH, "w") as f:
        json.dump(metrics_payload, f, indent=2)

    logger.info("Saved trained artifacts and metrics to %s", METRICS_PATH)
    return metrics_payload


if __name__ == "__main__":
    train_all_models()
