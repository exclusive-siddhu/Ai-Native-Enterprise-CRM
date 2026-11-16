import pytest
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from app.ml.explain import extract_class1_shap_values, explain_customer_churn


def test_extract_class1_shap_values_shapes():
    """Verify that extract_class1_shap_values handles list of classes, 3D array, and 2D array."""
    # Case 1: List of 2 arrays (older SHAP version for binary classification)
    list_shap = [
        np.array([[-0.2, 0.1], [0.3, -0.4]]), # Class 0
        np.array([[0.2, -0.1], [-0.3, 0.4]]), # Class 1
    ]
    res1 = extract_class1_shap_values(list_shap)
    np.testing.assert_array_equal(res1, list_shap[1])

    # Case 2: 3D array (samples, features, classes) (newer SHAP versions)
    arr_3d = np.zeros((2, 2, 2))
    arr_3d[:, :, 0] = list_shap[0]
    arr_3d[:, :, 1] = list_shap[1]
    res2 = extract_class1_shap_values(arr_3d)
    np.testing.assert_array_equal(res2, list_shap[1])

    # Case 3: 2D array
    arr_2d = np.array([[0.2, -0.1], [-0.3, 0.4]])
    res3 = extract_class1_shap_values(arr_2d)
    np.testing.assert_array_equal(res3, arr_2d)


def test_live_shap_tree_explainer():
    """Train a tiny binary RandomForest and verify SHAP produces valid class 1 explanations."""
    X = np.array([
        [10.0, 5.0, 0.0, 5000.0],
        [45.0, 1.0, 2.0, 1000.0],
        [15.0, 8.0, 0.0, 12000.0],
        [60.0, 0.0, 3.0, 500.0],
    ])
    y = np.array([0, 1, 0, 1])

    rf = RandomForestClassifier(n_estimators=10, max_depth=3, random_state=42)
    rf.fit(X, y)

    feature_names = ["days_since_last_interaction", "interaction_count", "overdue_followups_count", "total_won_value"]
    sample_to_explain = np.array([50.0, 1.0, 2.0, 800.0])

    explanations = explain_customer_churn(rf, sample_to_explain, feature_names)
    assert len(explanations) == 4
    # Ensure items have feature, importance, direction
    for exp in explanations:
        assert "feature" in exp
        assert "importance" in exp
        assert exp["direction"] in ["increases_risk", "decreases_risk", "neutral"]
