
from pathlib import Path
from functools import lru_cache

import joblib
import numpy as np
import pandas as pd

from backend.financial_engine import get_eligible_transactions


BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    BASE_DIR / "models" /
    "finsight_kmeans_segmentation.joblib"
)


# --------------------------------------------------
# 1. Load trained segmentation model
# --------------------------------------------------

@lru_cache(maxsize=1)
def load_segmentation_model():

    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Segmentation model not found: {MODEL_PATH}"
        )

    artifact = joblib.load(MODEL_PATH)

    expected_features = (
        len(artifact["share_features"])
        + len(artifact["behavior_features"])
    )

    if artifact["model"].n_features_in_ != expected_features:
        raise ValueError("Model feature dimensions do not match.")

    if (
        artifact["scaler"].n_features_in_
        != len(artifact["behavior_features"])
    ):
        raise ValueError("Scaler feature dimensions do not match.")

    return artifact


# --------------------------------------------------
# 2. Generate monthly spending features
# --------------------------------------------------

def build_spending_features(user_id, month):

    df = get_eligible_transactions()

    user_id = str(user_id).strip()

    try:
        month = pd.Period(
            month, freq="M"
        ).strftime("%Y-%m")

    except (ValueError, TypeError):
        raise ValueError("Month must be in YYYY-MM format.")

    monthly_data = df.loc[
        df["user_id"].astype(str).eq(user_id)
        & df["month"].astype(str).eq(month)
    ].copy()

    if monthly_data.empty:
        raise ValueError(
            "No eligible records found for this user and month."
        )

    expenses = monthly_data.loc[
        monthly_data["financial_purpose"].eq("Expense")
    ].copy()

    total_expenses = float(
        expenses["amount_numeric"].sum()
    )

    # Match original notebook category preparation
    expenses["category_clean"] = (
        expenses["category_clean"]
        .astype("string")
        .str.strip()
        .str.title()
        .fillna("Unknown")
    )

    category_amounts = (
        expenses.groupby(
            "category_clean",
            observed=True
        )["amount_numeric"]
        .sum()
        .sort_values(ascending=False)
    )

    if total_expenses > 0:
        category_shares = (
            category_amounts / total_expenses
        )
    else:
        category_shares = category_amounts * 0.0

    # Include all categories in concentration
    concentration = float(
        category_shares.pow(2).sum()
    )

    active_categories = int(
        category_amounts.gt(0).sum()
    )

    largest_share = (
        float(category_shares.max())
        if not category_shares.empty
        else 0.0
    )

    features = {}

    for category, share in category_shares.items():

        feature_name = (
            "share_"
            + str(category).lower().replace(" ", "_")
        )

        features[feature_name] = float(share)

    features["spending_concentration"] = concentration

    features["active_spending_categories"] = (
        active_categories
    )

    features["log_monthly_expenses"] = float(
        np.log1p(total_expenses)
    )

    category_breakdown = [
        {
            "category": str(category),
            "amount": round(float(amount), 2),
            "percentage": round(
                float(category_shares.loc[category]) * 100,
                2
            )
        }
        for category, amount in category_amounts.items()
    ]

    return {
        "user_id": user_id,
        "month": month,
        "dataset_origin": "Original",
        "currency": "INR",
        "recorded_expenses": total_expenses,
        "expense_transactions": int(len(expenses)),
        "active_spending_categories": active_categories,
        "spending_concentration": concentration,
        "largest_category_share": largest_share,
        "category_breakdown": category_breakdown,
        "features": features,
        "validation": {
            "category_totals_reconcile": bool(
                np.isclose(
                    category_amounts.sum(),
                    total_expenses,
                    rtol=0,
                    atol=0.01
                )
            ),
            "category_shares_reconcile": bool(
                np.isclose(
                    category_shares.sum(),
                    1.0 if total_expenses > 0 else 0.0,
                    rtol=0,
                    atol=1e-8
                )
            )
        }
    }


# --------------------------------------------------
# 3. Predict Spending DNA cluster
# --------------------------------------------------

def predict_spending_dna(user_id, month):

    artifact = load_segmentation_model()

    report = build_spending_features(
        user_id,
        month
    )

    minimum_categories = int(
        artifact["minimum_active_categories"]
    )

    report["minimum_required_categories"] = (
        minimum_categories
    )

    report["model_information"] = {
        "algorithm": artifact["model_type"],
        "number_of_clusters": int(
            artifact["n_clusters"]
        ),
        "training_source": artifact["training_source"],
        "validation": artifact["validation"],
        "limitations": artifact["limitations"]
    }

    # Do not force predictions on insufficient data
    if (
        report["recorded_expenses"] <= 0
        or report["active_spending_categories"]
        < minimum_categories
    ):

        report.update({
            "status": "insufficient_data",
            "cluster_id": None,
            "spending_pattern": None,
            "description": (
                "At least two active spending categories "
                "and positive recorded expenses are "
                "required for Spending DNA analysis."
            ),
            "cluster_distances": []
        })

        return report

    if not all(report["validation"].values()):
        raise ValueError(
            "Spending feature reconciliation failed."
        )

    features = report["features"]

    share_features = artifact["share_features"]

    behavior_features = artifact["behavior_features"]

    # Category shares remain unscaled
    share_values = np.array(
        [
            features.get(feature, 0.0)
            for feature in share_features
        ],
        dtype=float
    ).reshape(1, -1)

    # Preserve feature names and original order
    behavior_values = pd.DataFrame(
        [
            {
                feature: features[feature]
                for feature in behavior_features
            }
        ],
        columns=behavior_features
    )

    # Apply saved scaler without refitting
    behavior_scaled = artifact["scaler"].transform(
        behavior_values
    )

    # Match original weighted preprocessing
    model_input = np.column_stack([
        share_values * artifact["share_weight"],
        behavior_scaled * artifact["behavior_weight"]
    ])

    if not np.isfinite(model_input).all():
        raise ValueError(
            "Non-finite model input detected."
        )

    model = artifact["model"]

    cluster_id = int(
        model.predict(model_input)[0]
    )

    distances = model.transform(model_input)[0]

    cluster_details = (
        artifact["cluster_descriptions"][cluster_id]
    )

    cluster_distances = [
        {
            "cluster_id": int(index),
            "name": artifact[
                "cluster_descriptions"
            ][index]["name"],
            "distance": round(float(distance), 6),
            "selected": bool(index == cluster_id)
        }
        for index, distance in enumerate(distances)
    ]

    cluster_distances.sort(
        key=lambda item: item["distance"]
    )

    report.update({
        "status": "success",
        "cluster_id": cluster_id,
        "spending_pattern": cluster_details["name"],
        "description": cluster_details["description"],
        "cluster_distances": cluster_distances,
        "interpretation_note": (
            "This cluster describes recorded monthly "
            "spending patterns, not financial health, "
            "creditworthiness or a permanent personality. "
            "Cluster distances are not probabilities."
        )
    })

    report["validation"].update({
        "model_input_features": int(
            model_input.shape[1]
        ),
        "all_model_inputs_finite": True,
        "saved_scaler_used": True
    })

    return report


# --------------------------------------------------
# 4. Local testing
# --------------------------------------------------

if __name__ == "__main__":

    import json

    result = predict_spending_dna(
        "U110",
        "2021-07"
    )

    print(
        json.dumps(
            result,
            indent=2,
            ensure_ascii=False
        )
    )
