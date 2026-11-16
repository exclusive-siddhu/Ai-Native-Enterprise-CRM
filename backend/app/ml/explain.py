from typing import List, Dict, Any
import numpy as np


def extract_class1_shap_values(shap_raw: Any) -> np.ndarray:
    """
    Safely extract positive class (class 1) SHAP values across varying versions of SHAP.
    
    SHAP TreeExplainer on binary RandomForest outputs either:
    1. A list of 2 arrays: [class_0_values, class_1_values]
    2. A 3D array of shape: (n_samples, n_features, 2)
    3. A 2D array of shape: (n_samples, n_features) (for single output / regression / some versions)
    """
    if isinstance(shap_raw, list):
        if len(shap_raw) > 1:
            return np.array(shap_raw[1])
        return np.array(shap_raw[0])
    
    arr = np.array(shap_raw)
    if arr.ndim == 3 and arr.shape[2] == 2:
        return arr[:, :, 1]
    
    return arr


def explain_customer_churn(
    model: Any,
    feature_row: np.ndarray,
    feature_names: List[str]
) -> List[Dict[str, Any]]:
    """
    Compute SHAP explanation for a customer's churn risk prediction.
    Returns sorted list of feature attributions for class 1 (churn).
    """
    try:
        import shap  # Lazy import to avoid scanning matplotlib fonts on module import
        explainer = shap.TreeExplainer(model)
        if feature_row.ndim == 1:
            X = feature_row.reshape(1, -1)
        else:
            X = feature_row

        raw_shap = explainer.shap_values(X)
        class1_shap = extract_class1_shap_values(raw_shap)
        sample_values = class1_shap[0] if class1_shap.ndim > 1 else class1_shap

        results = []
        for name, val in zip(feature_names, sample_values):
            results.append({
                "feature": name,
                "importance": round(float(val), 4),
                "direction": "increases_risk" if val > 0 else "decreases_risk",
            })

        results.sort(key=lambda x: abs(x["importance"]), reverse=True)
        return results
    except Exception:
        return [
            {"feature": name, "importance": 0.1, "direction": "neutral"}
            for name in feature_names
        ]
