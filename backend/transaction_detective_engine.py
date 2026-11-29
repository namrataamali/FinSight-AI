
import re
import math

import numpy as np
import pandas as pd

from backend.data_engine import load_dataset


# ==================================================
# FINSIGHT AI — TRANSACTION DETECTIVE ENGINE
# ==================================================


# 01 — Description matching rules

AUDIT_KEYWORDS = {
    "Food": [
        "grocery", "groceries", "restaurant", "food"
    ],
    "Rent": [
        "rent"
    ],
    "Travel": [
        "taxi", "bus", "train", "fuel", "petrol"
    ],
    "Utilities": [
        "electricity", "water bill", "internet bill"
    ],
    "Entertainment": [
        "movie", "cinema", "concert"
    ],
    "Education": [
        "tuition", "course fee", "textbook"
    ],
    "Health": [
        "medicine", "hospital", "pharmacy"
    ],
}


REVIEW_KEYWORDS = {
    "Rent": [
        "rent payment", "monthly rent", "house rent"
    ],
    "Food": [
        "grocery", "groceries", "restaurant"
    ],
    "Travel": [
        "petrol", "fuel", "taxi", "bus fare"
    ],
    "Utilities": [
        "electricity bill", "water bill"
    ],
    "Entertainment": [
        "movie tickets", "cinema"
    ],
    "Education": [
        "tuition fee", "course fee"
    ],
    "Health": [
        "medicine", "hospital", "pharmacy"
    ],
}


DESCRIPTION_STATUSES = [
    "NO DESCRIPTION",
    "UNVERIFIABLE",
    "AMBIGUOUS",
    "KEYWORD AGREEMENT",
    "POTENTIAL CATEGORY MISMATCH",
]


# ==================================================
# 02 — Utility functions
# ==================================================

def clean_text(value):

    if pd.isna(value):
        return ""

    text = str(value).strip()

    if text.lower() in {"nan", "none", "null"}:
        return ""

    return text


def round_money(value):

    return round(float(value), 2)


def keyword_matches(note, rules):

    text = clean_text(note).lower()

    if not text:
        return []

    matches = []

    for category, terms in rules.items():

        matched_terms = []

        for term in terms:

            pattern = (
                r"\b" + re.escape(term) + r"\b"
            )

            if re.search(pattern, text):
                matched_terms.append(term)

        if matched_terms:

            matches.append({
                "category": category,
                "matched_terms": matched_terms,
            })

    return matches


# ==================================================
# 03 — Select original user-month records
# ==================================================

def select_monthly_records(user_id, month):

    if not isinstance(user_id, str) or not user_id.strip():

        raise ValueError("A valid user ID is required.")

    if not isinstance(month, str) or not re.fullmatch(
        r"\d{4}-(0[1-9]|1[0-2])", month
    ):

        raise ValueError("Month must use YYYY-MM format.")

    df = load_dataset()

    required = [
        "record_id",
        "user_id",
        "month",
        "dataset_origin",
        "financial_eligible",
        "category_eligible",
        "financial_purpose",
        "amount_numeric",
        "category_clean",
        "notes",
        "category_review_flag",
        "is_synthetic_subdivision",
        "date_clean",
    ]

    missing = [
        column for column in required
        if column not in df.columns
    ]

    if missing:

        raise ValueError(
            f"Required dataset columns missing: {missing}"
        )

    selected = df.loc[
        df["user_id"].astype(str).eq(user_id)
        & df["month"].astype(str).eq(month)
        & df["dataset_origin"].astype(str)
            .str.lower().eq("original")
        & df["is_synthetic_subdivision"].eq(False)
    ].copy()

    if selected.empty:

        raise ValueError(
            "No original records found for this user-month."
        )

    eligible = selected.loc[
        selected["financial_eligible"].eq(True)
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

    if eligible["record_id"].duplicated().any():

        raise ValueError(
            "Duplicate eligible record IDs detected."
        )

    expenses = eligible.loc[
        eligible["financial_purpose"].eq("Expense")
    ].copy()

    expenses["original_category"] = (
        expenses["category_clean"]
        .where(
            expenses["category_eligible"].eq(True),
            "Uncategorized"
        )
        .fillna("Uncategorized")
        .astype(str)
        .str.strip()
        .replace("", "Uncategorized")
    )

    return selected, eligible, expenses


# ==================================================
# 04 — Description quality checks
# ==================================================

def check_transaction_description(note, category):

    text = clean_text(note)

    if not text:
        return "NO DESCRIPTION"

    matches = keyword_matches(
        text,
        AUDIT_KEYWORDS
    )

    if not matches:
        return "UNVERIFIABLE"

    if len(matches) > 1:
        return "AMBIGUOUS"

    if matches[0]["category"] == category:
        return "KEYWORD AGREEMENT"

    return "POTENTIAL CATEGORY MISMATCH"


# ==================================================
# 05 — Build monthly data quality audit
# ==================================================

def build_data_quality_audit(
    selected,
    eligible,
    expenses
):

    income = eligible.loc[
        eligible["financial_purpose"].eq("Income")
    ]

    transfers = eligible.loc[
        eligible["financial_purpose"].eq(
            "Savings Transfer"
        )
    ]

    description_checks = {
        status: 0
        for status in DESCRIPTION_STATUSES
    }

    flagged_expenses = []

    for _, row in expenses.iterrows():

        category = row["original_category"]

        status = check_transaction_description(
            row["notes"],
            category
        )

        description_checks[status] += 1

        if status == "POTENTIAL CATEGORY MISMATCH":

            flagged_expenses.append({
                "record_id": str(row["record_id"]),
                "category": category,
                "description": clean_text(row["notes"]),
                "amount": round_money(
                    row["amount_numeric"]
                ),
                "description_check": status,
            })

    warnings = []

    if income.empty:

        warnings.append(
            "No eligible income transactions were "
            "recorded for this month."
        )

    else:

        warnings.append(
            "Recorded income may not represent "
            "total actual income."
        )

    if not transfers.empty:

        warnings.append(
            "Savings-labeled outflows are not "
            "verified savings transfers."
        )

    if flagged_expenses:

        warnings.append(
            "Some expense descriptions suggest "
            "potential category inconsistencies."
        )

    if expenses.empty:

        warnings.append(
            "No eligible expense transactions found."
        )

    excluded_records = len(selected) - len(eligible)

    if excluded_records > 0:

        warnings.append(
            f"{excluded_records} records were excluded "
            "from financial calculations."
        )

    uncategorized_count = int(
        expenses["original_category"]
        .eq("Uncategorized")
        .sum()
    )

    if uncategorized_count > 0:

        warnings.append(
            f"{uncategorized_count} eligible expenses "
            "have an unavailable or ineligible category."
        )

    if description_checks["NO DESCRIPTION"] > 0:

        warnings.append(
            "Some expense transactions have no description."
        )

    coverage_pct = (
        len(eligible) / len(selected) * 100
        if len(selected) > 0
        else 0
    )

    return {
        "selected_records": int(len(selected)),
        "eligible_records": int(len(eligible)),
        "excluded_records": int(excluded_records),
        "income_records": int(len(income)),
        "expense_records": int(len(expenses)),
        "savings_labeled_records": int(len(transfers)),
        "uncategorized_expenses": uncategorized_count,
        "financial_eligibility_pct": round(
            coverage_pct, 2
        ),
        "description_checks": description_checks,
        "flagged_expenses": flagged_expenses,
        "warnings": warnings,
        "validation": {
            "record_counts_reconcile": bool(
                len(eligible) + excluded_records
                == len(selected)
            ),
            "description_checks_reconcile": bool(
                sum(description_checks.values())
                == len(expenses)
            ),
        },
    }


# ==================================================
# 06 — Generate transaction review queue
# ==================================================

def create_transaction_review_queue(expenses):

    review_queue = []

    for _, row in expenses.iterrows():

        description = clean_text(row["notes"])

        original_category = row["original_category"]

        matches = keyword_matches(
            description,
            REVIEW_KEYWORDS
        )

        if len(matches) != 1:
            continue

        suggested_category = matches[0]["category"]

        if suggested_category == original_category:
            continue

        # Avoid suggestions when broader audit rules
        # indicate conflicting category evidence.

        audit_matches = keyword_matches(
            description,
            AUDIT_KEYWORDS
        )

        if len(audit_matches) != 1:
            continue

        if audit_matches[0]["category"] != suggested_category:
            continue

        matched_terms = matches[0]["matched_terms"]

        review_queue.append({
            "record_id": str(row["record_id"]),
            "date": clean_text(row["date_clean"]),
            "description": description,
            "amount": round_money(
                row["amount_numeric"]
            ),
            "original_category": original_category,
            "suggested_category": suggested_category,
            "matched_keywords": matched_terms,
            "reason": (
                f"Description contains "
                f"{', '.join(matched_terms)}, "
                f"suggesting {suggested_category} "
                f"instead of {original_category}."
            ),
            "detection_method": "Keyword-based heuristic",
            "review_status": "Needs User Confirmation",
            "decision": "pending",
            "effective_category": original_category,
        })

    review_queue.sort(
        key=lambda item: item["amount"],
        reverse=True
    )

    return review_queue


# ==================================================
# 07 — Apply explicit review decisions
# ==================================================

def apply_category_review_decisions(
    review_queue,
    decisions
):

    if not isinstance(decisions, dict):

        raise ValueError(
            "Review decisions must be a dictionary."
        )

    valid_ids = {
        item["record_id"]
        for item in review_queue
    }

    if not set(decisions).issubset(valid_ids):

        raise ValueError(
            "A decision references a record outside "
            "the selected review queue."
        )

    for action in decisions.values():

        if action not in ("accept", "reject"):

            raise ValueError(
                "Review decisions must be accept or reject."
            )

    reviewed = []

    for item in review_queue:

        record = item.copy()

        decision = decisions.get(
            record["record_id"],
            "pending"
        )

        record["decision"] = decision

        if decision == "accept":

            record["effective_category"] = (
                record["suggested_category"]
            )

            record["review_status"] = "Accepted"

        elif decision == "reject":

            record["effective_category"] = (
                record["original_category"]
            )

            record["review_status"] = "Rejected"

        else:

            record["effective_category"] = (
                record["original_category"]
            )

            record["review_status"] = (
                "Needs User Confirmation"
            )

        reviewed.append(record)

    return reviewed


# ==================================================
# 08 — Correction-aware spending comparison
# ==================================================

def build_corrected_spending_breakdown(
    expenses,
    reviewed
):

    working = expenses.copy()

    accepted = [
        item for item in reviewed
        if item["decision"] == "accept"
    ]

    correction_map = {
        item["record_id"]: item["effective_category"]
        for item in accepted
    }

    expense_ids = set(
        working["record_id"].astype(str)
    )

    if not set(correction_map).issubset(expense_ids):

        raise ValueError(
            "Accepted corrections contain records "
            "outside the selected expenses."
        )

    working["effective_category"] = (
        working["original_category"]
    )

    mapped_categories = (
        working["record_id"]
        .astype(str)
        .map(correction_map)
    )

    mask = mapped_categories.notna()

    working.loc[
        mask, "effective_category"
    ] = mapped_categories.loc[mask]

    original = (
        working.groupby("original_category")[
            "amount_numeric"
        ]
        .sum()
        .to_dict()
    )

    corrected = (
        working.groupby("effective_category")[
            "amount_numeric"
        ]
        .sum()
        .to_dict()
    )

    total_original = float(
        working["amount_numeric"].sum()
    )

    total_corrected = float(
        sum(corrected.values())
    )

    all_categories = sorted(
        set(original) | set(corrected)
    )

    comparison = []

    for category in all_categories:

        before = float(
            original.get(category, 0)
        )

        after = float(
            corrected.get(category, 0)
        )

        comparison.append({
            "category": category,
            "original_amount": round_money(before),
            "corrected_amount": round_money(after),
            "change": round_money(after - before),
            "original_share_pct": round(
                before / total_original * 100, 2
            ) if total_original > 0 else 0,
            "corrected_share_pct": round(
                after / total_corrected * 100, 2
            ) if total_corrected > 0 else 0,
        })

    comparison.sort(
        key=lambda item: item["corrected_amount"],
        reverse=True
    )

    totals_reconcile = math.isclose(
        total_original,
        total_corrected,
        rel_tol=0,
        abs_tol=0.01
    )

    if not totals_reconcile:

        raise ValueError(
            "Correction validation failed: "
            "total expenses must remain unchanged."
        )

    return {
        "category_comparison": comparison,
        "total_original_expenses": round_money(
            total_original
        ),
        "total_corrected_expenses": round_money(
            total_corrected
        ),
        "accepted_corrections": len(accepted),
        "total_reclassified_amount": round_money(
            sum(
                item["amount"]
                for item in accepted
            )
        ),
        "validation": {
            "expense_totals_unchanged": totals_reconcile,
            "accepted_records_within_scope": True,
        },
    }


# ==================================================
# 09 — Main Transaction Detective report
# ==================================================

def get_transaction_detective_report(
    user_id,
    month,
    decisions=None
):

    if decisions is None:
        decisions = {}

    selected, eligible, expenses = (
        select_monthly_records(
            user_id,
            month
        )
    )

    audit = build_data_quality_audit(
        selected,
        eligible,
        expenses
    )

    review_queue = create_transaction_review_queue(
        expenses
    )

    reviewed = apply_category_review_decisions(
        review_queue,
        decisions
    )

    corrected_report = (
        build_corrected_spending_breakdown(
            expenses,
            reviewed
        )
    )

    accepted_count = sum(
        item["decision"] == "accept"
        for item in reviewed
    )

    rejected_count = sum(
        item["decision"] == "reject"
        for item in reviewed
    )

    pending_count = sum(
        item["decision"] == "pending"
        for item in reviewed
    )

    return {
        "status": "success",
        "module": "Transaction Detective",
        "user_id": user_id,
        "month": month,
        "currency": "INR",
        "dataset_origin": "Original",

        "audit": audit,

        "review_summary": {
            "total_flagged": len(reviewed),
            "pending": pending_count,
            "accepted": accepted_count,
            "rejected": rejected_count,
            "total_amount_requiring_review": round_money(
                sum(
                    item["amount"]
                    for item in reviewed
                )
            ),
            "pending_review_amount": round_money(
                sum(
                    item["amount"]
                    for item in reviewed
                    if item["decision"] == "pending"
                )
            ),
        },

        "review_queue": reviewed,

        "corrected_spending": corrected_report,

        "validation": {
            "original_data_only": True,
            "synthetic_subdivisions_excluded": True,
            "decisions_reconcile": (
                accepted_count
                + rejected_count
                + pending_count
                == len(reviewed)
            ),
            "expense_totals_unchanged": (
                corrected_report["validation"][
                    "expense_totals_unchanged"
                ]
            ),
            "corrections_are_temporary": True,
        },

        "interpretation_note": (
            "Transaction Detective uses rule-based "
            "description checks to identify potential "
            "category inconsistencies. Suggestions are "
            "not verified corrections or evidence of fraud. "
            "Missing or unverifiable descriptions do not "
            "necessarily indicate incorrect transactions. "
            "Accepted corrections affect only the temporary "
            "review report. Original records remain unchanged."
        ),
    }
