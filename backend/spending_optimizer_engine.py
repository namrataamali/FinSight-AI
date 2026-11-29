import math
from decimal import Decimal, ROUND_HALF_UP
from numbers import Real

from backend.transaction_detective_engine import (
    select_monthly_records,
    build_data_quality_audit,
    check_transaction_description,
)


# ==================================================
# 01 — Configuration
# ==================================================

DEFAULT_FLEXIBLE_CATEGORIES = {
    "Entertainment"
}

ALWAYS_PROTECTED_CATEGORIES = {
    "Rent",
    "Health",
    "Uncategorized"
}

UNSAFE_DESCRIPTION_STATUSES = {
    "POTENTIAL CATEGORY MISMATCH",
    "AMBIGUOUS"
}


# ==================================================
# 02 — Monetary calculation helpers
# ==================================================

def to_cents(value):
    return int(
        (Decimal(str(value)) * 100).quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP
        )
    )


def to_money(cents):
    return cents / 100


def percentage_amount(cents, percentage):
    return int(
        (
            Decimal(cents)
            * Decimal(str(percentage))
            / Decimal("100")
        ).quantize(
            Decimal("1"),
            rounding=ROUND_HALF_UP
        )
    )


def validate_percentage(name, value, maximum=100):

    if (
        isinstance(value, bool)
        or not isinstance(value, Real)
        or not math.isfinite(value)
    ):
        raise ValueError(
            f"{name} must be a finite number."
        )

    if not 0 <= value <= maximum:
        raise ValueError(
            f"{name} must be between 0 and {maximum}."
        )


# ==================================================
# 03 — Main Spending Optimizer
# ==================================================

def get_spending_optimizer_report(
    user_id,
    month,
    target_reduction_pct=10,
    max_category_reduction_pct=20,
    months=12,
    flexible_categories=None,
    protected_categories=None
):

    # ----------------------------------------------
    # Validate scenario inputs
    # ----------------------------------------------

    validate_percentage(
        "Target reduction",
        target_reduction_pct,
        maximum=50
    )

    validate_percentage(
        "Maximum category reduction",
        max_category_reduction_pct,
        maximum=50
    )

    if (
        isinstance(months, bool)
        or not isinstance(months, int)
        or not 1 <= months <= 60
    ):
        raise ValueError(
            "Months must be an integer between 1 and 60."
        )

    for name, values in {
        "Flexible categories": flexible_categories,
        "Protected categories": protected_categories
    }.items():

        if values is not None:

            if not isinstance(values, list):
                raise ValueError(
                    f"{name} must be a list."
                )

            if any(
                not isinstance(value, str)
                or not value.strip()
                for value in values
            ):
                raise ValueError(
                    f"{name} contains an invalid category."
                )

    # ----------------------------------------------
    # Retrieve eligible original records
    # ----------------------------------------------

    selected, eligible, expenses = (
        select_monthly_records(user_id, month)
    )

    audit = build_data_quality_audit(
        selected,
        eligible,
        expenses
    )

    expenses = expenses.copy()

    available_categories = set(
        expenses["original_category"].unique()
    )

    flexible = (
        DEFAULT_FLEXIBLE_CATEGORIES
        & available_categories
        if flexible_categories is None
        else set(flexible_categories)
    )

    protected = (
        set(protected_categories or [])
        | ALWAYS_PROTECTED_CATEGORIES
    )

    requested_categories = (
        set(flexible_categories or [])
        | set(protected_categories or [])
    )

    unknown_categories = (
        requested_categories - available_categories
    )

    if unknown_categories:
        raise ValueError(
            "Unknown categories: "
            + ", ".join(sorted(unknown_categories))
        )

    flexible = flexible - protected

    # ----------------------------------------------
    # Recorded financial totals
    # ----------------------------------------------

    income_records = eligible.loc[
        eligible["financial_purpose"].eq("Income")
    ]

    transfer_records = eligible.loc[
        eligible["financial_purpose"].eq(
            "Savings Transfer"
        )
    ]

    income_observed = not income_records.empty

    income_cents = (
        sum(
            to_cents(value)
            for value in income_records["amount_numeric"]
        )
        if income_observed
        else None
    )

    transfer_cents = sum(
        to_cents(value)
        for value in transfer_records["amount_numeric"]
    )

    # ----------------------------------------------
    # Evaluate individual expense records
    # ----------------------------------------------

    category_data = {}

    flagged_cents = 0
    flagged_count = 0

    for _, row in expenses.iterrows():

        category = str(row["original_category"])
        amount = to_cents(row["amount_numeric"])

        description_status = (
            check_transaction_description(
                row["notes"],
                category
            )
        )

        if category not in category_data:

            category_data[category] = {
                "category": category,
                "recorded_cents": 0,
                "eligible_cents": 0,
                "protected_cents": 0,
                "flagged_cents": 0,
                "transaction_count": 0
            }

        item = category_data[category]

        item["recorded_cents"] += amount
        item["transaction_count"] += 1

        unsafe_description = (
            description_status
            in UNSAFE_DESCRIPTION_STATUSES
        )

        if unsafe_description:

            item["flagged_cents"] += amount

            flagged_cents += amount
            flagged_count += 1

        if (
            category in flexible
            and not unsafe_description
        ):

            item["eligible_cents"] += amount

        else:

            item["protected_cents"] += amount

    # ----------------------------------------------
    # Determine maximum reduction capacity
    # ----------------------------------------------

    total_expense_cents = sum(
        item["recorded_cents"]
        for item in category_data.values()
    )

    target_cents = percentage_amount(
        total_expense_cents,
        target_reduction_pct
    )

    for item in category_data.values():

        item["capacity_cents"] = min(
            item["eligible_cents"],
            percentage_amount(
                item["eligible_cents"],
                max_category_reduction_pct
            )
        )

        item["reduction_cents"] = 0

    maximum_capacity_cents = sum(
        item["capacity_cents"]
        for item in category_data.values()
    )

    achievable_cents = min(
        target_cents,
        maximum_capacity_cents
    )

    # ----------------------------------------------
    # Rank opportunities
    # ----------------------------------------------

    ranked_categories = sorted(
        category_data.values(),
        key=lambda item: (
            -item["capacity_cents"],
            -item["recorded_cents"],
            item["category"]
        )
    )

    # ----------------------------------------------
    # Allocate reductions proportionally
    # ----------------------------------------------

    if maximum_capacity_cents > 0:

        allocated_cents = 0
        remainders = []

        for item in ranked_categories:

            numerator = (
                achievable_cents
                * item["capacity_cents"]
            )

            allocation, remainder = divmod(
                numerator,
                maximum_capacity_cents
            )

            item["reduction_cents"] = allocation

            allocated_cents += allocation

            remainders.append(
                (remainder, item)
            )

        remaining_cents = (
            achievable_cents - allocated_cents
        )

        remainders.sort(
            key=lambda pair: (
                -pair[0],
                pair[1]["category"]
            )
        )

        for _, item in remainders:

            if remaining_cents <= 0:
                break

            if (
                item["reduction_cents"]
                < item["capacity_cents"]
            ):

                item["reduction_cents"] += 1
                remaining_cents -= 1

    # ----------------------------------------------
    # Build category-level recommendations
    # ----------------------------------------------

    recommendations = []

    for item in ranked_categories:

        category = item["category"]

        recorded = item["recorded_cents"]
        reduction = item["reduction_cents"]

        scenario = recorded - reduction

        if category in ALWAYS_PROTECTED_CATEGORIES:

            status = "PROTECTED"

            reason = (
                "This category is protected by the "
                "optimizer's conservative policy."
            )

        elif category in protected:

            status = "PROTECTED"

            reason = (
                "This category is protected by "
                "your selected preferences."
            )

        elif category not in flexible:

            status = "NOT SELECTED"

            reason = (
                "This category has not been approved "
                "for hypothetical reductions."
            )

        elif item["eligible_cents"] == 0:

            status = "REVIEW REQUIRED"

            reason = (
                "No eligible spending remains after "
                "transaction quality checks."
            )

        elif reduction > 0:

            status = "REDUCTION OPPORTUNITY"

            reason = (
                "A hypothetical reduction was allocated "
                "within your selected category limit."
            )

        else:

            status = "NO REDUCTION"

            reason = (
                "No reduction is required or available "
                "under the current scenario."
            )

        recommendations.append({

            "category": category,

            "recorded_amount": to_money(recorded),

            "eligible_amount": to_money(
                item["eligible_cents"]
            ),

            "protected_amount": to_money(
                item["protected_cents"]
            ),

            "flagged_amount": to_money(
                item["flagged_cents"]
            ),

            "maximum_reduction": to_money(
                item["capacity_cents"]
            ),

            "proposed_reduction": to_money(
                reduction
            ),

            "scenario_amount": to_money(scenario),

            "reduction_pct": round(
                reduction / recorded * 100,
                2
            ) if recorded else 0,

            "transaction_count": (
                item["transaction_count"]
            ),

            "status": status,

            "reason": reason
        })

    # ----------------------------------------------
    # Financial impact
    # ----------------------------------------------

    actual_reduction_cents = sum(
        item["reduction_cents"]
        for item in ranked_categories
    )

    scenario_expense_cents = (
        total_expense_cents
        - actual_reduction_cents
    )

    baseline_outflows = (
        total_expense_cents + transfer_cents
    )

    scenario_outflows = (
        scenario_expense_cents + transfer_cents
    )

    target_gap_cents = max(
        0,
        target_cents - actual_reduction_cents
    )

    if total_expense_cents == 0:

        feasibility_status = "NO EXPENSE DATA"

    elif target_cents == 0:

        feasibility_status = "NO REDUCTION REQUESTED"

    elif actual_reduction_cents == 0:

        feasibility_status = "NO ELIGIBLE OPPORTUNITIES"

    elif target_gap_cents == 0:

        feasibility_status = "TARGET FEASIBLE"

    else:

        feasibility_status = "TARGET CONSTRAINED"

    # ----------------------------------------------
    # Projection timeline
    # ----------------------------------------------

    timeline = [
        {
            "month": index,

            "baseline_expenses": to_money(
                total_expense_cents * index
            ),

            "scenario_expenses": to_money(
                scenario_expense_cents * index
            ),

            "cumulative_reduction": to_money(
                actual_reduction_cents * index
            )
        }

        for index in range(months + 1)
    ]

    # ----------------------------------------------
    # Integrity validation
    # ----------------------------------------------

    validation = {

        "category_totals_reconcile": (
            sum(
                item["recorded_cents"]
                for item in ranked_categories
            )
            == total_expense_cents
        ),

        "scenario_totals_reconcile": (
            sum(
                item["recorded_cents"]
                - item["reduction_cents"]
                for item in ranked_categories
            )
            == scenario_expense_cents
        ),

        "protected_categories_unchanged": all(
            item["reduction_cents"] == 0
            for item in ranked_categories
            if item["category"] not in flexible
        ),

        "reduction_limits_respected": all(
            0 <= item["reduction_cents"]
            <= item["capacity_cents"]
            for item in ranked_categories
        ),

        "protected_amounts_preserved": all(
            item["recorded_cents"]
            - item["reduction_cents"]
            >= item["protected_cents"]
            for item in ranked_categories
        ),

        "allocation_reconciles": (
            actual_reduction_cents
            == achievable_cents
        ),

        "target_not_exceeded": (
            actual_reduction_cents <= target_cents
        ),

        "projection_reconciles": (
            timeline[-1]["cumulative_reduction"]
            == to_money(
                actual_reduction_cents * months
            )
        )
    }

    if not all(validation.values()):

        raise RuntimeError(
            "Spending Optimizer integrity "
            "validation failed."
        )

    # ----------------------------------------------
    # Data quality warnings
    # ----------------------------------------------

    warnings = list(audit["warnings"])

    if flagged_count > 0:

        warnings.append(
            "Potential category mismatches and "
            "ambiguous transactions are excluded "
            "from reduction opportunities."
        )

    if not income_observed:

        warnings.append(
            "No eligible income was recorded. "
            "Income-dependent metrics are unavailable."
        )

    if total_expense_cents == 0:

        warnings.append(
            "No eligible expense records are available."
        )

    if target_gap_cents > 0:

        warnings.append(
            "The requested target cannot be fully "
            "achieved under the current protections "
            "and reduction limits."
        )

    warnings.append(
        "Missing or unverifiable descriptions do not "
        "establish whether an expense is discretionary. "
        "All proposed reductions require user judgment."
    )

    # ----------------------------------------------
    # Final API-ready response
    # ----------------------------------------------

    return {

        "status": "success",

        "module": "Spending Optimizer",

        "user_id": user_id,

        "month": month,

        "currency": "INR",

        "dataset_origin": "Original",

        "method": (
            "Constraint-based proportional "
            "spending reduction"
        ),

        "settings": {

            "target_reduction_pct": (
                float(target_reduction_pct)
            ),

            "max_category_reduction_pct": (
                float(max_category_reduction_pct)
            ),

            "months": months,

            "available_categories": sorted(
                available_categories
            ),

            "flexible_categories": sorted(flexible),

            "protected_categories": sorted(
                protected & available_categories
            ),

            "always_protected_categories": sorted(
                ALWAYS_PROTECTED_CATEGORIES
                & available_categories
            )
        },

        "baseline": {

            "income_observed": income_observed,

            "recorded_income": (
                to_money(income_cents)
                if income_observed
                else None
            ),

            "recorded_expenses": to_money(
                total_expense_cents
            ),

            "savings_labeled_outflows": to_money(
                transfer_cents
            ),

            "total_recorded_outflows": to_money(
                baseline_outflows
            ),

            "recorded_difference": (
                to_money(
                    income_cents - total_expense_cents
                )
                if income_observed
                else None
            ),

            "net_recorded_cashflow": (
                to_money(
                    income_cents - baseline_outflows
                )
                if income_observed
                else None
            )
        },

        "optimization": {

            "feasibility_status": feasibility_status,

            "target_reduction": to_money(
                target_cents
            ),

            "maximum_possible_reduction": to_money(
                maximum_capacity_cents
            ),

            "monthly_reduction": to_money(
                actual_reduction_cents
            ),

            "annual_reduction": to_money(
                actual_reduction_cents * 12
            ),

            "projected_reduction": to_money(
                actual_reduction_cents * months
            ),

            "target_gap": to_money(
                target_gap_cents
            ),

            "target_achievement_pct": round(
                actual_reduction_cents
                / target_cents * 100,
                2
            ) if target_cents else 100.0,

            "actual_reduction_pct": round(
                actual_reduction_cents
                / total_expense_cents * 100,
                2
            ) if total_expense_cents else 0.0,

            "scenario_expenses": to_money(
                scenario_expense_cents
            ),

            "scenario_total_outflows": to_money(
                scenario_outflows
            ),

            "scenario_recorded_difference": (
                to_money(
                    income_cents
                    - scenario_expense_cents
                )
                if income_observed
                else None
            ),

            "scenario_net_recorded_cashflow": (
                to_money(
                    income_cents - scenario_outflows
                )
                if income_observed
                else None
            )
        },

        "recommendations": recommendations,

        "timeline": timeline,

        "data_quality": {

            "selected_records": len(selected),

            "eligible_records": len(eligible),

            "expense_records": len(expenses),

            "flagged_transactions": flagged_count,

            "flagged_amount": to_money(
                flagged_cents
            ),

            "warnings": list(dict.fromkeys(warnings))
        },

        "validation": validation,

        "interpretation_note": (
            "This is a deterministic planning scenario, "
            "not a machine-learning forecast or guaranteed "
            "savings recommendation. Reductions are based "
            "on selected historical spending and user "
            "constraints. Projections assume the same "
            "monthly spending pattern repeats. Original "
            "records are not modified. Temporary review "
            "decisions from Transaction Detective are "
            "not automatically carried into this module."
        )
    }