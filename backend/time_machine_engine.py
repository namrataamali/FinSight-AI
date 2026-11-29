
import math
from numbers import Real

from backend.financial_engine import (
    monthly_financial_breakdown
)


# --------------------------------------------------
# 1. Personal Planning Lab
# --------------------------------------------------

def financial_time_machine_v2(
    monthly_income,
    fixed_expenses,
    essential_variable_expenses,
    discretionary_spending,
    savings_target_pct=20,
    income_change=0,
    fixed_expense_change=0,
    essential_expense_change=0,
    discretionary_change=0,
    months=12
):

    values = {
        "monthly_income": monthly_income,
        "fixed_expenses": fixed_expenses,
        "essential_variable_expenses":
            essential_variable_expenses,
        "discretionary_spending": discretionary_spending,
        "savings_target_pct": savings_target_pct,
        "income_change": income_change,
        "fixed_expense_change": fixed_expense_change,
        "essential_expense_change": essential_expense_change,
        "discretionary_change": discretionary_change
    }

    for name, value in values.items():

        if (
            isinstance(value, bool)
            or not isinstance(value, Real)
            or not math.isfinite(value)
        ):
            raise ValueError(
                f"{name} must be a finite numeric value."
            )

    if (
        isinstance(months, bool)
        or not isinstance(months, int)
        or not 1 <= months <= 60
    ):
        raise ValueError(
            "Months must be an integer between 1 and 60."
        )

    if not 0 <= savings_target_pct <= 100:
        raise ValueError(
            "Savings target must be between 0 and 100."
        )

    def calculate_position(
        income,
        fixed,
        essential,
        discretionary
    ):

        if income <= 0:
            raise ValueError("Income must be positive.")

        if min(fixed, essential, discretionary) < 0:
            raise ValueError("Expenses cannot be negative.")

        total_spending = (
            fixed + essential + discretionary
        )

        net_capacity = income - total_spending

        desired_savings = (
            income * savings_target_pct / 100
        )

        affordable_savings = min(
            desired_savings,
            max(0, net_capacity)
        )

        remaining_after_savings = (
            net_capacity - affordable_savings
        )

        if net_capacity < 0:
            status = "CASH DEFICIT"

        elif affordable_savings + 0.005 < desired_savings:
            status = "SAVINGS TARGET CONSTRAINED"

        else:
            status = "PLAN FEASIBLE"

        return {
            "income": round(income, 2),
            "fixed_expenses": round(fixed, 2),
            "essential_expenses": round(essential, 2),
            "discretionary_spending": round(discretionary, 2),
            "total_spending": round(total_spending, 2),
            "net_capacity": round(net_capacity, 2),
            "desired_savings": round(desired_savings, 2),
            "affordable_savings": round(affordable_savings, 2),
            "remaining_after_savings": round(
                remaining_after_savings, 2
            ),
            "status": status
        }

    baseline = calculate_position(
        monthly_income,
        fixed_expenses,
        essential_variable_expenses,
        discretionary_spending
    )

    scenario = calculate_position(
        monthly_income + income_change,
        fixed_expenses + fixed_expense_change,
        essential_variable_expenses
        + essential_expense_change,
        discretionary_spending + discretionary_change
    )

    monthly_change = round(
        scenario["net_capacity"]
        - baseline["net_capacity"],
        2
    )

    timeline = []

    for month_number in range(months + 1):

        baseline_capacity = round(
            month_number * baseline["net_capacity"],
            2
        )

        scenario_capacity = round(
            month_number * scenario["net_capacity"],
            2
        )

        timeline.append({
            "month": month_number,
            "baseline_capacity": baseline_capacity,
            "scenario_capacity": scenario_capacity,
            "cumulative_difference": round(
                scenario_capacity - baseline_capacity,
                2
            )
        })

    return {
        "status": "success",
        "mode": "personal_planning",
        "currency": "INR",
        "baseline": baseline,
        "scenario": scenario,
        "savings_target_pct": savings_target_pct,
        "monthly_capacity_change": monthly_change,
        "total_capacity_change": round(
            monthly_change * months,
            2
        ),
        "months": months,
        "timeline": timeline,
        "interpretation_note": (
            "Deterministic planning simulation based on "
            "user-entered monthly amounts. Assumes constant "
            "monthly income and spending. Does not predict "
            "actual savings, investment returns or bank balances."
        )
    }


# --------------------------------------------------
# 2. Historical Financial Simulator
# --------------------------------------------------

def simulate_historical_scenario(
    user_id,
    month,
    category_reductions=None,
    income_change=0,
    months=12
):

    if category_reductions is None:
        category_reductions = {}

    if not isinstance(category_reductions, dict):
        raise ValueError(
            "Category reductions must be a dictionary."
        )

    if (
        isinstance(income_change, bool)
        or not isinstance(income_change, Real)
        or not math.isfinite(income_change)
    ):
        raise ValueError(
            "Income change must be a finite number."
        )

    if (
        isinstance(months, bool)
        or not isinstance(months, int)
        or not 1 <= months <= 60
    ):
        raise ValueError(
            "Months must be between 1 and 60."
        )

    summary = monthly_financial_breakdown(
        user_id,
        month
    )

    categories = summary["category_breakdown"]

    available_categories = {
        item["category"] for item in categories
    }

    for category, percentage in category_reductions.items():

        if category not in available_categories:
            raise ValueError(
                f"Unknown spending category: {category}"
            )

        if (
            isinstance(percentage, bool)
            or not isinstance(percentage, Real)
            or not math.isfinite(percentage)
            or not 0 <= percentage <= 100
        ):
            raise ValueError(
                "Reduction percentages must be between 0 and 100."
            )

    baseline_income = summary["recorded_income"]

    baseline_expenses = summary["recorded_expenses"]

    savings_outflows = summary["savings_labeled_outflows"]

    if baseline_income is None:

        if income_change != 0:
            raise ValueError(
                "Income adjustments require recorded income."
            )

        scenario_income = None

    else:

        scenario_income = round(
            baseline_income + income_change,
            2
        )

        if scenario_income < 0:
            raise ValueError(
                "Scenario income cannot be negative."
            )

    category_comparison = []

    total_reduction = 0.0

    for item in categories:

        category = item["category"]

        original_amount = float(item["amount"])

        reduction_pct = float(
            category_reductions.get(category, 0)
        )

        reduction_amount = round(
            original_amount * reduction_pct / 100,
            2
        )

        scenario_amount = round(
            original_amount - reduction_amount,
            2
        )

        total_reduction += reduction_amount

        category_comparison.append({
            "category": category,
            "baseline_amount": original_amount,
            "reduction_pct": reduction_pct,
            "reduction_amount": reduction_amount,
            "scenario_amount": scenario_amount
        })

    total_reduction = round(total_reduction, 2)

    scenario_expenses = round(
        baseline_expenses - total_reduction,
        2
    )

    def calculate_position(income, expenses):

        total_outflows = round(
            expenses + savings_outflows,
            2
        )

        return {
            "recorded_income": income,
            "recorded_expenses": expenses,
            "savings_labeled_outflows": savings_outflows,
            "total_outflows": total_outflows,
            "recorded_difference": (
                round(income - expenses, 2)
                if income is not None
                else None
            ),
            "net_recorded_cashflow": (
                round(income - total_outflows, 2)
                if income is not None
                else None
            )
        }

    baseline = calculate_position(
        baseline_income,
        baseline_expenses
    )

    scenario = calculate_position(
        scenario_income,
        scenario_expenses
    )

    monthly_capacity_change = (
        round(
            scenario["net_recorded_cashflow"]
            - baseline["net_recorded_cashflow"],
            2
        )
        if baseline_income is not None
        else None
    )

    timeline = []

    for month_number in range(months + 1):

        timeline.append({
            "month": month_number,
            "baseline_cumulative_expenses": round(
                baseline_expenses * month_number,
                2
            ),
            "scenario_cumulative_expenses": round(
                scenario_expenses * month_number,
                2
            ),
            "cumulative_expense_reduction": round(
                total_reduction * month_number,
                2
            ),
            "cumulative_capacity_change": (
                round(
                    monthly_capacity_change * month_number,
                    2
                )
                if monthly_capacity_change is not None
                else None
            )
        })

    return {
        "status": "success",
        "mode": "historical_simulation",
        "user_id": summary["user_id"],
        "month": summary["month"],
        "currency": "INR",
        "dataset_origin": "Original",
        "income_observed": summary["income_observed"],
        "baseline": baseline,
        "scenario": scenario,
        "category_comparison": category_comparison,
        "monthly_expense_reduction": total_reduction,
        "total_expense_reduction": round(
            total_reduction * months,
            2
        ),
        "monthly_capacity_change": monthly_capacity_change,
        "total_capacity_change": (
            round(monthly_capacity_change * months, 2)
            if monthly_capacity_change is not None
            else None
        ),
        "months": months,
        "timeline": timeline,
        "interpretation_note": (
            "Hypothetical simulation using recorded historical "
            "transactions. Future months assume the same "
            "baseline and adjustments repeat. Recorded data "
            "may be incomplete. Expense reductions are not "
            "verified savings. Original transactions remain unchanged."
        )
    }


# --------------------------------------------------
# 3. Local testing
# --------------------------------------------------

if __name__ == "__main__":

    import json

    print("\nFINSIGHT AI — PERSONAL PLANNING LAB")
    print("=" * 60)

    personal_result = financial_time_machine_v2(
        monthly_income=60000,
        fixed_expenses=22000,
        essential_variable_expenses=12000,
        discretionary_spending=8000,
        savings_target_pct=20,
        income_change=5000,
        fixed_expense_change=2000,
        essential_expense_change=-1000,
        discretionary_change=-2000,
        months=12
    )

    print(json.dumps(
        personal_result,
        indent=2,
        ensure_ascii=False
    ))

    print("\nFINSIGHT AI — HISTORICAL SIMULATOR")
    print("=" * 60)

    historical_result = simulate_historical_scenario(
        user_id="U110",
        month="2021-07",
        category_reductions={
            "Entertainment": 15
        },
        months=12
    )

    print(json.dumps(
        historical_result,
        indent=2,
        ensure_ascii=False
    ))

    print("\nVALIDATION")
    print("=" * 60)

    assert personal_result["monthly_capacity_change"] == 6000

    assert personal_result["total_capacity_change"] == 72000

    assert len(personal_result["timeline"]) == 13

    assert math.isclose(
        historical_result["monthly_expense_reduction"],
        1348.65,
        abs_tol=0.01
    )

    assert math.isclose(
        historical_result["scenario"]["recorded_expenses"],
        38807.35,
        abs_tol=0.01
    )

    assert math.isclose(
        historical_result["total_expense_reduction"],
        16183.80,
        abs_tol=0.01
    )

    assert len(historical_result["timeline"]) == 13

    print("Personal monthly calculation: PASSED")
    print("Personal cumulative calculation: PASSED")
    print("Historical expense reduction: PASSED")
    print("Historical scenario expenses: PASSED")
    print("Historical cumulative reduction: PASSED")
    print("Timeline validation: PASSED")

    print("\nALL TIME MACHINE TESTS PASSED!")
