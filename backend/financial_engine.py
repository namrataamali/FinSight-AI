
import pandas as pd
import numpy as np

from backend.data_engine import load_dataset


# ==================================================
# 01. FINANCIALLY ELIGIBLE TRANSACTIONS
# ==================================================

def get_eligible_transactions():

    df = load_dataset()

    eligible = df.loc[
        df["dataset_origin"].eq("Original")
        & df["financial_eligible"].eq(True)
        & df["is_synthetic_subdivision"].eq(False)
    ].copy()

    eligible["amount_numeric"] = pd.to_numeric(
        eligible["amount_numeric"],
        errors="coerce"
    )

    eligible = eligible.loc[
        eligible["amount_numeric"].notna()
        & np.isfinite(eligible["amount_numeric"])
        & eligible["amount_numeric"].gt(0)
    ].copy()

    return eligible


# ==================================================
# 02. AVAILABLE USERS
# ==================================================

def get_available_users():

    df = get_eligible_transactions()

    return sorted(
        df["user_id"]
        .dropna()
        .astype(str)
        .unique()
        .tolist()
    )


# ==================================================
# 03. AVAILABLE MONTHS
# ==================================================

def get_available_months(user_id):

    df = get_eligible_transactions()

    subset = df.loc[
        df["user_id"].astype(str).eq(str(user_id))
    ]

    return sorted(
        subset["month"]
        .dropna()
        .astype(str)
        .unique()
        .tolist(),
        reverse=True
    )


# ==================================================
# 04. MONTHLY FINANCIAL INTELLIGENCE
# ==================================================

def monthly_financial_breakdown(user_id, month):

    df = get_eligible_transactions()

    user_id = str(user_id).strip()

    if not user_id:
        raise ValueError("A valid user ID is required.")

    try:
        selected_month = pd.Period(
            month, freq="M"
        ).strftime("%Y-%m")

    except (ValueError, TypeError):
        raise ValueError("Month must be in YYYY-MM format.")

    subset = df.loc[
        df["user_id"].astype(str).eq(user_id)
        & df["month"].astype(str).eq(selected_month)
    ].copy()

    if subset.empty:
        raise ValueError(
            "No eligible transactions found for this user and month."
        )

    # Separate financial transaction types

    income = subset.loc[
        subset["financial_purpose"].eq("Income")
    ].copy()

    expenses = subset.loc[
        subset["financial_purpose"].eq("Expense")
    ].copy()

    transfers = subset.loc[
        subset["financial_purpose"].eq("Savings Transfer")
    ].copy()

    # Financial totals

    income_total = float(
        income["amount_numeric"].sum()
    )

    expense_total = float(
        expenses["amount_numeric"].sum()
    )

    transfer_total = float(
        transfers["amount_numeric"].sum()
    )

    total_outflows = expense_total + transfer_total

    income_observed = not income.empty

    # Income minus ordinary expenses

    recorded_difference = (
        income_total - expense_total
        if income_observed else None
    )

    # Income minus all recorded outflows

    net_recorded_cashflow = (
        income_total - total_outflows
        if income_observed else None
    )

    # Average expense

    average_expense = (
        expense_total / len(expenses)
        if len(expenses) > 0 else 0
    )

    # ==================================================
    # 05. CATEGORY-WISE SPENDING
    # ==================================================

    category_expenses = expenses.copy()

    category_expenses["category_clean"] = (
        category_expenses["category_clean"]
        .where(
            category_expenses["category_eligible"].eq(True)
        )
        .fillna("Uncategorized")
    )

    categories = (
        category_expenses
        .groupby("category_clean")["amount_numeric"]
        .sum()
        .sort_values(ascending=False)
    )

    category_breakdown = [
        {
            "category": str(category),

            "amount": round(float(amount), 2),

            "percentage": round(
                float(amount) / expense_total * 100,
                2
            ) if expense_total > 0 else 0
        }

        for category, amount in categories.items()
    ]

    # Highest spending category

    highest_spending_category = (
        category_breakdown[0]
        if category_breakdown else None
    )

    # ==================================================
    # 06. TOP FIVE EXPENSE TRANSACTIONS
    # ==================================================

    top_expenses = (
        category_expenses
        .sort_values(
            "amount_numeric",
            ascending=False
        )
        [[
            "date_clean",
            "category_clean",
            "amount_numeric",
            "record_id"
        ]]
        .head(5)
    )

    top_expenses = (
        top_expenses
        .astype(object)
        .where(pd.notna(top_expenses), None)
        .to_dict(orient="records")
    )

    # ==================================================
    # 07. FINANCIAL VALIDATION
    # ==================================================

    category_total = float(categories.sum())

    category_totals_reconcile = bool(
        np.isclose(
            category_total,
            expense_total,
            rtol=0,
            atol=0.01
        )
    )

    # ==================================================
    # 08. JSON RESPONSE FOR FASTAPI AND REACT
    # ==================================================

    return {

        "user_id": user_id,

        "month": selected_month,

        "currency": "INR",

        "dataset_origin": "Original",

        "income_observed": income_observed,

        "recorded_income": (
            round(income_total, 2)
            if income_observed else None
        ),

        "recorded_expenses": round(
            expense_total, 2
        ),

        "savings_labeled_outflows": round(
            transfer_total, 2
        ),

        "total_recorded_outflows": round(
            total_outflows, 2
        ),

        "recorded_difference": (
            round(recorded_difference, 2)
            if recorded_difference is not None else None
        ),

        "net_recorded_cashflow": (
            round(net_recorded_cashflow, 2)
            if net_recorded_cashflow is not None else None
        ),

        "income_transactions": int(len(income)),

        "expense_transactions": int(len(expenses)),

        "transfer_transactions": int(len(transfers)),

        "total_eligible_records": int(len(subset)),

        "average_expense": round(
            average_expense, 2
        ),

        "highest_spending_category": (
            highest_spending_category
        ),

        "category_breakdown": category_breakdown,

        "top_expenses": top_expenses,

        "validation": {
            "category_totals_reconcile": (
                category_totals_reconcile
            ),

            "synthetic_records_excluded": True,

            "original_data_only": True
        },

        "interpretation_note": (
            "Recorded transactions may not represent complete "
            "financial activity. Savings-labeled outflows are "
            "not verified savings. Recorded differences are "
            "not verified savings, debt, or bank balance."
        )
    }
