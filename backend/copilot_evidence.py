import json
import math

import pandas as pd

from backend.transaction_detective_engine import (
    select_monthly_records,
    build_data_quality_audit
)


# ==================================================
# 01 — Financial Interpretation Rules
# ==================================================

INTERPRETATION_RULES = [

    "All monetary amounts are in Indian Rupees (INR).",

    "Use only verified financial figures supplied "
    "in the evidence package.",

    "Do not invent transactions, income, expenses "
    "or financial balances.",

    "Missing recorded income does not mean zero income.",

    "Recorded cash flow is not a verified bank balance.",

    "Savings-labeled outflows are not verified savings.",

    "Potential category mismatches require user review.",

    "Temporary category corrections are not automatically "
    "carried into this evidence package.",

    "Distinguish recorded observations from hypothetical "
    "financial scenarios.",

    "Never describe projected spending reductions "
    "as guaranteed savings.",

    "Only answer personal financial questions within "
    "the selected user and month."

]


# ==================================================
# 02 — Formatting Utilities
# ==================================================

def money(value):

    if value is None:

        return "Not available"

    return f"₹{float(value):,.2f}"


def round_money(value):

    return round(float(value), 2)


# ==================================================
# 03 — Build Verified Financial Evidence
# ==================================================

def build_copilot_evidence(user_id, month):

    selected, eligible, expenses = (
        select_monthly_records(user_id, month)
    )

    audit = build_data_quality_audit(
        selected,
        eligible,
        expenses
    )

    income_records = eligible[
        eligible["financial_purpose"] == "Income"
    ]

    transfer_records = eligible[
        eligible["financial_purpose"] == "Savings Transfer"
    ]

    income_observed = not income_records.empty

    recorded_income = (

        round_money(
            income_records["amount_numeric"].sum()
        )

        if income_observed

        else None

    )

    recorded_expenses = round_money(
        expenses["amount_numeric"].sum()
    )

    savings_labeled_outflows = round_money(
        transfer_records["amount_numeric"].sum()
    )

    recorded_outflows = round_money(
        recorded_expenses + savings_labeled_outflows
    )

    recorded_difference = (

        round_money(
            recorded_income - recorded_expenses
        )

        if income_observed

        else None

    )

    net_recorded_cashflow = (

        round_money(
            recorded_income - recorded_outflows
        )

        if income_observed

        else None

    )


    # ==============================================
    # 04 — Category-Level Evidence
    # ==============================================

    categories = []

    grouped = (

        expenses.groupby("original_category")

        ["amount_numeric"]

        .agg(["sum", "count"])

        .reset_index()

        .sort_values(
            ["sum", "original_category"],
            ascending=[False, True]
        )

    )

    for _, row in grouped.iterrows():

        amount = round_money(row["sum"])

        share = (

            round(
                amount / recorded_expenses * 100,
                2
            )

            if recorded_expenses > 0

            else 0.0

        )

        categories.append({

            "category": str(
                row["original_category"]
            ),

            "amount": amount,

            "transactions": int(row["count"]),

            "expense_share_pct": share

        })


    # ==============================================
    # 05 — Transaction-Level Evidence
    # ==============================================

    transactions = []

    sorted_expenses = expenses.sort_values(
        ["amount_numeric", "record_id"],
        ascending=[False, True]
    )

    for _, row in sorted_expenses.iterrows():

        transactions.append({

            "record_id": str(row["record_id"]),

            "date": (

                str(row["date_clean"])[:10]

                if pd.notna(row["date_clean"])

                else None

            ),

            "category": str(
                row["original_category"]
            ),

            "amount": round_money(
                row["amount_numeric"]
            )

        })


    # ==============================================
    # 06 — Evidence Package
    # ==============================================

    evidence = {

        "report_type":
            "monthly_recorded_financial_evidence",

        "user_id": str(user_id),

        "month": str(month),

        "currency": "INR",

        "dataset_origin": "Original",

        "financial_totals": {

            "income_observed":
                income_observed,

            "recorded_income":
                recorded_income,

            "recorded_expenses":
                recorded_expenses,

            "savings_labeled_outflows":
                savings_labeled_outflows,

            "recorded_outflows":
                recorded_outflows,

            "recorded_difference":
                recorded_difference,

            "net_recorded_cashflow":
                net_recorded_cashflow,

            "income_transactions":
                int(len(income_records)),

            "expense_transactions":
                int(len(expenses)),

            "transfer_transactions":
                int(len(transfer_records)),

            "average_expense": (

                round_money(
                    recorded_expenses / len(expenses)
                )

                if len(expenses) > 0

                else None

            )

        },

        "expense_categories": categories,

        "expense_transactions": transactions,

        "data_quality": {

            "selected_records":
                int(len(selected)),

            "eligible_records":
                int(len(eligible)),

            "excluded_records":
                int(len(selected) - len(eligible)),

            "warnings":
                list(audit["warnings"]),

            "description_checks":
                audit["description_checks"],

            "flagged_expenses":
                audit["flagged_expenses"],

            "category_corrections_status":
                "Original recorded categories; "
                "no temporary corrections applied."

        },

        "interpretation_rules":
            list(INTERPRETATION_RULES)

    }


    # ==============================================
    # 07 — Evidence Validation
    # ==============================================

    def reconcile(first, second):

        return math.isclose(
            first,
            second,
            rel_tol=0,
            abs_tol=0.0100001
        )


    validation = {

        "category_totals_reconcile":

            reconcile(

                sum(
                    item["amount"]
                    for item in categories
                ),

                recorded_expenses

            ),

        "transaction_totals_reconcile":

            reconcile(

                sum(
                    item["amount"]
                    for item in transactions
                ),

                recorded_expenses

            ),

        "outflow_totals_reconcile":

            reconcile(

                recorded_expenses
                + savings_labeled_outflows,

                recorded_outflows

            ),

        "transaction_counts_reconcile":

            len(eligible) == (

                len(income_records)

                + len(expenses)

                + len(transfer_records)

            ),

        "category_counts_reconcile":

            sum(
                item["transactions"]
                for item in categories
            ) == len(expenses),

        "original_data_only":

            bool(

                selected["dataset_origin"]

                .astype(str)

                .str.strip()

                .str.lower()

                .eq("original")

                .all()

            ),

        "synthetic_subdivisions_excluded":

            bool(

                selected["is_synthetic_subdivision"]

                .eq(False)

                .all()

            ),

        "missing_income_preserved":

            (

                recorded_income is not None

                and recorded_difference is not None

                and net_recorded_cashflow is not None

            )

            if income_observed

            else

            (

                recorded_income is None

                and recorded_difference is None

                and net_recorded_cashflow is None

            )

    }

    evidence["validation"] = validation

    if not all(validation.values()):

        failed_checks = [

            name

            for name, passed in validation.items()

            if not passed

        ]

        raise RuntimeError(

            "Copilot evidence validation failed: "

            + ", ".join(failed_checks)

        )

    # Reject non-serializable or non-finite evidence.

    json.dumps(
        evidence,
        ensure_ascii=False,
        allow_nan=False
    )

    return evidence