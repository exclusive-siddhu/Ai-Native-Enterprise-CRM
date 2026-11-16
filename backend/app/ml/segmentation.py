from typing import List, Dict, Any
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from app.ml.features import prepare_churn_features


class CustomerSegmentation:
    def __init__(self, n_clusters: int = 3):
        self.n_clusters = n_clusters
        self.kmeans: KMeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        self.cluster_names = {
            0: "High Value & Engaged",
            1: "At Risk / Dormant",
            2: "Standard Growth Tier"
        }

    def fit_predict(self, df: pd.DataFrame) -> List[str]:
        X, _ = prepare_churn_features(df)
        labels = self.kmeans.fit_predict(X)
        return [self.cluster_names.get(lbl, f"Segment {lbl}") for lbl in labels]


customer_segmentation = CustomerSegmentation()
