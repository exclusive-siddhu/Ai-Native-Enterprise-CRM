from typing import List, Dict, Any, Tuple
import pandas as pd
import numpy as np


def prepare_lead_features(df: pd.DataFrame) -> Tuple[pd.DataFrame, List[str]]:
    """Transform raw lead DataFrame into numeric feature matrix."""
    df_feat = df.copy()

    # Domain feature (1 for corporate, 0 for generic)
    if "email" in df_feat.columns:
        df_feat["is_corporate_email"] = df_feat["email"].apply(
            lambda x: 0 if any(str(x).lower().endswith(d) for d in ["@gmail.com", "@yahoo.com", "@hotmail.com"]) else 1
        )
    else:
        df_feat["is_corporate_email"] = 1

    # Source one-hot / categorical map
    source_map = {"referral": 3, "partner": 3, "website": 2, "inbound": 2, "event": 1, "outbound": 0}
    df_feat["source_tier"] = df_feat.get("source", "website").astype(str).str.lower().map(source_map).fillna(1)

    # Industry tier
    ind_map = {"technology": 3, "finance": 3, "healthcare": 2, "saas": 3, "retail": 1}
    df_feat["industry_tier"] = df_feat.get("industry", "technology").astype(str).str.lower().map(ind_map).fillna(1)

    # Interaction count (continuous numeric)
    if "interaction_count" not in df_feat.columns:
        df_feat["interaction_count"] = 0

    feature_cols = ["is_corporate_email", "source_tier", "industry_tier", "interaction_count"]
    return df_feat[feature_cols], feature_cols


def prepare_churn_features(df: pd.DataFrame) -> Tuple[pd.DataFrame, List[str]]:
    """Extract predictive churn features from customer engagement records."""
    df_feat = df.copy()

    # Days since last interaction (higher = higher churn risk)
    if "days_since_last_interaction" not in df_feat.columns:
        df_feat["days_since_last_interaction"] = 15

    # Interaction frequency (touches in past 90 days)
    if "interaction_count" not in df_feat.columns:
        df_feat["interaction_count"] = 5

    # Overdue followups count
    if "overdue_followups_count" not in df_feat.columns:
        df_feat["overdue_followups_count"] = 0

    # Total opportunity won value
    if "total_won_value" not in df_feat.columns:
        df_feat["total_won_value"] = 5000.0

    feature_cols = [
        "days_since_last_interaction",
        "interaction_count",
        "overdue_followups_count",
        "total_won_value"
    ]
    return df_feat[feature_cols], feature_cols
