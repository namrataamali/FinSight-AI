import re
import math

from backend.copilot_evidence import build_copilot_evidence

from backend.spending_optimizer_engine import (
    get_spending_optimizer_report
)

from backend.time_machine_engine import (
    simulate_historical_scenario
)

from backend.spending_dna_engine import (
    predict_spending_dna
)

from backend.transaction_detective_engine import (
    get_transaction_detective_report
)


# ==================================================
# 01 — Configuration
# ==================================================

SUGGESTED_QUESTIONS = [
    "Summarize my financial month",
    "Where did my money go?",
    "What was my largest transaction?",
    "How much did I spend on food?",
    "What is my recorded cash flow?",
    "What is my spending personality?",
    "Are there any category inconsistencies?",
    "How can I reduce my expenses by 10%?",
    "What if I reduce food expenses by 20%?",
    "How can I save ₹5000 next month?",
    "What is an emergency fund?",
    "What is my highest spending category?"
]

KNOWN_CATEGORIES = {
    "Food",
    "Travel",
    "Entertainment",
    "Utilities",
    "Education",
    "Rent",
    "Health",
    "Uncategorized"
}

DEFAULT_FLEXIBLE_CATEGORIES = {
    "Food",
    "Travel",
    "Entertainment"
}

CATEGORY_ALIASES = {
    "groceries": "Food",
    "medical": "Health",
    "healthcare": "Health",
    "transport": "Travel",
    "transportation": "Travel"
}

GUIDANCE = {
    "emergency fund": (
        "An emergency fund is money reserved for "
        "unexpected essential expenses, such as medical "
        "bills, urgent repairs or temporary loss of income. "
        "It is generally kept accessible and separate "
        "from everyday spending."
    ),
    "compound interest": (
        "Compound interest means earning interest on "
        "both the original amount and previously "
        "accumulated interest."
    ),
    "inflation": (
        "Inflation is a general increase in prices "
        "over time, reducing the purchasing power "
        "of money."
    ),
    "budget": (
        "A budget is a plan for allocating income "
        "toward expenses, financial obligations and "
        "savings goals. A realistic budget requires "
        "complete income and expense information."
    ),
    "diversification": (
        "Diversification means spreading exposure "
        "across different assets or sources of risk. "
        "It can reduce concentration risk but does "
        "not eliminate the possibility of losses."
    ),
    "financial literacy": (
        "Financial literacy is the ability to "
        "understand and manage financial decisions, "
        "including budgeting, saving, borrowing "
        "and evaluating financial risks."
    ),
    "50/30/20": (
        "The 50/30/20 rule is a budgeting framework "
        "that allocates 50% of take-home income to "
        "needs, 30% to wants and 20% to savings or "
        "debt repayment. It is a general framework, "
        "not a universal financial recommendation."
    )
}


# ==================================================
# 02 — Utility Functions
# ==================================================

def money(value):

    if value is None:
        return "Not available"

    value = float(value)

    if value < 0:
        return f"−₹{abs(value):,.2f}"

    return f"₹{value:,.2f}"


def normalize_question(question):

    if not isinstance(question, str):
        raise ValueError("Question must be a string.")

    question = re.sub(r"\s+", " ", question).strip()

    if not question:
        raise ValueError("Please enter a financial question.")

    if len(question) > 1000:
        raise ValueError(
            "Question must not exceed 1000 characters."
        )

    return question


def contains_any(question, phrases):

    return any(
        phrase in question
        for phrase in phrases
    )


def match_categories(question, evidence):

    known = KNOWN_CATEGORIES.union({
        item["category"]
        for item in evidence["expense_categories"]
    })

    matched = set()

    for category in known:

        if re.search(
            rf"\b{re.escape(category.lower())}\b",
            question.lower()
        ):
            matched.add(category)

    for alias, category in CATEGORY_ALIASES.items():

        if re.search(
            rf"\b{re.escape(alias)}\b",
            question.lower()
        ):
            matched.add(category)

    return sorted(matched)


def extract_percentages(question):

    matches = re.findall(
        r"(?<![\w.,])([+-]?\d+(?:\.\d+)?)"
        r"\s*(?:%|percent\b)",
        question
    )

    return [
        float(value)
        for value in matches
        if math.isfinite(float(value))
    ]


def extract_money_targets(question):

    matches = re.findall(
        r"\b(?:save|reduce.*?by|cut.*?by)\s*"
        r"(?:₹\s*|rs\.?\s*|inr\s*)?"
        r"([+-]?\d[\d,]*(?:\.\d+)?)"
        r"(?![\d,.])"
        r"(?!\s*(?:%|percent\b))",
        question
    )

    values = []

    for match in matches:

        unsigned = match.lstrip("+-")
        integer = unsigned.split(".")[0]

        if "," in integer:

            western = re.fullmatch(
                r"\d{1,3}(?:,\d{3})+",
                integer
            )

            indian = re.fullmatch(
                r"\d{1,2}(?:,\d{2})*,\d{3}",
                integer
            )

            if not western and not indian:
                raise ValueError("Invalid monetary target.")

        value = float(match.replace(",", ""))

        if not math.isfinite(value):
            raise ValueError("Invalid monetary target.")

        values.append(value)

    return values


def extract_projection_months(question):

    matches = re.findall(
        r"\b(?:for|over)\s+(\d+)\s*(months?|years?)\b",
        question
    )

    if not matches:
        return 12

    if len(matches) != 1:
        raise ValueError(
            "Please specify one projection period."
        )

    amount, unit = matches[0]

    months = int(amount)

    if unit.startswith("year"):
        months *= 12

    if not 1 <= months <= 60:
        raise ValueError(
            "Projection period must be between "
            "1 and 60 months."
        )

    return months


# ==================================================
# 03 — Intent Classification
# ==================================================

def classify_financial_question(question):

    q = normalize_question(question).lower()

    educational = contains_any(q, [
        "what is",
        "what are",
        "define",
        "meaning of",
        "explain the concept of"
    ])

    if educational and any(
        topic in q for topic in GUIDANCE
    ):
        return "general_financial_guidance"

    if contains_any(q, [
        "spending personality",
        "spending dna",
        "spending profile",
        "spending cluster",
        "financial personality",
        "spending behavior",
        "spending behaviour"
    ]):
        return "spending_dna"

    if contains_any(q, [
        "category inconsisten",
        "incorrectly categorized",
        "wrong category",
        "category mismatch",
        "flagged transaction",
        "data quality",
        "suspicious transaction",
        "transaction detective",
        "missing description"
    ]):
        return "transaction_detective"

    if contains_any(q, [
        "what if",
        "simulate",
        "hypothetical",
        "time machine"
    ]):
        return "financial_time_machine"

    if contains_any(q, [
        "how can i save",
        "how do i save",
        "how can i reduce",
        "how do i reduce",
        "where should i cut",
        "where can i cut",
        "spend less",
        "reduce my expenses",
        "reduce my spending",
        "cut my expenses",
        "optimize",
        "optimise",
        "savings goal",
        "reduce costs"
    ]):
        return "spending_optimizer"

    if contains_any(q, [
        "next month",
        "next year",
        "forecast",
        "predict my",
        "afford",
        "budget plan"
    ]):
        return "financial_planning"

    if contains_any(q, [
        "summarize",
        "summarise",
        "summary",
        "financial overview",
        "financial month",
        "where did my money go",
        "where does my money go",
        "spending breakdown",
        "expense breakdown",
        "income and expenses"
    ]):
        return "financial_summary"

    if contains_any(q, [
        "how much",
        "how many",
        "income",
        "expense",
        "spent",
        "spend",
        "transaction",
        "cash flow",
        "cashflow",
        "saving",
        "transfer",
        "outflow",
        "balance",
        "category",
        "earn",
        "salary"
    ]):
        return "financial_analytics"

    return "unsupported"


# ==================================================
# 04 — Contextual Follow-up Suggestions
# ==================================================

def get_follow_up_questions(capability, evidence):

    categories = evidence["expense_categories"]

    flexible = [
        item["category"]
        for item in categories
        if item["category"] in DEFAULT_FLEXIBLE_CATEGORIES
    ]

    category = flexible[0] if flexible else None

    scenario = (
        f"What if I reduce {category.lower()} "
        "expenses by 20%?"
        if category else
        "What is my recorded cash flow?"
    )

    suggestions = {
        "financial_summary": [
            "Where did I spend the most?",
            "Are there any category inconsistencies?",
            "How can I reduce my expenses by 10%?"
        ],
        "financial_analytics": [
            "Summarize my financial month",
            "What is my recorded cash flow?",
            scenario
        ],
        "spending_dna": [
            "Where did I spend the most?",
            "Are there any category inconsistencies?",
            "How can I reduce my expenses by 10%?"
        ],
        "transaction_detective": [
            "Summarize my financial month",
            "What was my largest transaction?",
            "How can I reduce my expenses by 10%?"
        ],
        "spending_optimizer": [
            "How can I reduce my expenses by 5%?",
            scenario,
            "What is my recorded cash flow?"
        ],
        "financial_time_machine": [
            "How can I reduce my expenses by 10%?",
            "Summarize my financial month",
            "What is my recorded cash flow?"
        ],
        "general_financial_guidance": [
            "What is a budget?",
            "What is compound interest?",
            "What is inflation?"
        ]
    }

    return suggestions.get(
        capability,
        SUGGESTED_QUESTIONS[:3]
    )


# ==================================================
# 05 — Visualization Response Builders
# ==================================================

def metric(label, value, unit="INR"):

    return {
        "label": label,
        "value": value,
        "unit": unit
    }


def build_visualization(capability, details):

    if capability == "financial_summary":

        totals = details["financial_totals"]

        return {
            "type": "financial_overview",
            "title": "Monthly Financial Overview",
            "metrics": [
                metric(
                    "Recorded income",
                    totals["recorded_income"]
                ),
                metric(
                    "Recorded expenses",
                    totals["recorded_expenses"]
                ),
                metric(
                    "Net recorded cash flow",
                    totals["net_recorded_cashflow"]
                )
            ],
            "chart": {
                "type": "category_bar",
                "data": details["expense_categories"]
            }
        }

    if capability == "spending_dna":

        return {
            "type": "spending_fingerprint",
            "title": details["spending_pattern"],
            "metrics": [
                metric(
                    "Active categories",
                    details["active_spending_categories"],
                    "count"
                ),
                metric(
                    "Expense transactions",
                    details["expense_transactions"],
                    "count"
                ),
                metric(
                    "Largest category share",
                    round(
                        details["largest_category_share"] * 100,
                        2
                    ),
                    "percent"
                )
            ],
            "chart": {
                "type": "radar",
                "data": details["category_breakdown"]
            }
        }

    if capability == "spending_optimizer":

        result = details["optimization"]

        return {
            "type": "optimization",
            "title": "Spending Reduction Plan",
            "metrics": [
                metric(
                    "Requested reduction",
                    result["target_reduction"]
                ),
                metric(
                    "Potential monthly reduction",
                    result["monthly_reduction"]
                ),
                metric(
                    "Remaining target gap",
                    result["target_gap"]
                ),
                metric(
                    "Target achievement",
                    result["target_achievement_pct"],
                    "percent"
                )
            ],
            "chart": {
                "type": "reduction_opportunities",
                "data": details["recommendations"]
            },
            "timeline": details["timeline"],
            "feasibility_status": result[
                "feasibility_status"
            ]
        }

    if capability == "financial_time_machine":

        return {
            "type": "scenario_comparison",
            "title": "Financial Time Machine",
            "metrics": [
                metric(
                    "Monthly expense reduction",
                    details["monthly_expense_reduction"]
                ),
                metric(
                    "Projected expense reduction",
                    details["total_expense_reduction"]
                ),
                metric(
                    "Projection period",
                    details["months"],
                    "months"
                )
            ],
            "chart": {
                "type": "scenario_timeline",
                "data": details["timeline"]
            },
            "baseline": details["baseline"],
            "scenario": details["scenario"],
            "category_comparison": details[
                "category_comparison"
            ]
        }

    if capability == "transaction_detective":

        summary = details["review_summary"]

        return {
            "type": "transaction_review",
            "title": "Transaction Investigation",
            "metrics": [
                metric(
                    "Transactions requiring review",
                    summary["total_flagged"],
                    "count"
                ),
                metric(
                    "Amount requiring review",
                    summary["total_amount_requiring_review"]
                )
            ],
            "transactions": [
                {
                    "record_id": item["record_id"],
                    "amount": item["amount"],
                    "original_category": item[
                        "original_category"
                    ],
                    "suggested_category": item[
                        "suggested_category"
                    ],
                    "review_status": item["review_status"]
                }
                for item in details["review_queue"]
            ]
        }

    if capability == "financial_analytics":

        if "categories" in details:

            return {
                "type": "category_analysis",
                "title": "Category Spending Analysis",
                "chart": {
                    "type": "category_bar",
                    "data": details["categories"]
                }
            }

        if "recorded_expenses" in details:

            return {
                "type": "financial_metrics",
                "title": "Recorded Financial Metrics",
                "metrics": [
                    metric(
                        "Recorded expenses",
                        details["recorded_expenses"]
                    )
                ]
            }

    return None


# ==================================================
# 06 — Qualitative AI Evidence
# ==================================================

def build_ai_context(capability, details, evidence):

    totals = evidence["financial_totals"]

    if capability == "financial_summary":

        facts = []

        if totals["income_observed"]:

            net = totals["net_recorded_cashflow"]

            if net < 0:
                facts.append(
                    "Recorded outflows exceeded recorded income."
                )

            elif net > 0:
                facts.append(
                    "Recorded income exceeded recorded outflows."
                )

            else:
                facts.append(
                    "Recorded income and outflows were equal."
                )

        else:
            facts.append(
                "Recorded income is unavailable."
            )

        if evidence["data_quality"]["flagged_expenses"]:
            facts.append(
                "Potential category inconsistencies "
                "require user confirmation."
            )

        facts.append(
            "Recorded activity may not represent "
            "the complete financial position."
        )

        return facts

    if capability == "spending_dna":

        return [
            details["description"],
            "The spending cluster describes a recorded "
            "monthly pattern rather than a permanent personality.",
            "Cluster membership is not a financial health score."
        ]

    if capability == "spending_optimizer":

        result = details["optimization"]

        facts = [
            "The reduction plan is hypothetical.",
            "Protected and flagged expenses remain unchanged."
        ]

        if result["target_gap"] > 0:

            facts.append(
                "The requested target cannot be fully "
                "achieved under the selected constraints."
            )

        elif result["target_reduction"] > 0:

            facts.append(
                "The requested target is achievable "
                "within the simulated constraints."
            )

        else:

            facts.append(
                "No expense reduction was requested."
            )

        return facts

    if capability == "financial_time_machine":

        return [
            "The scenario changes selected recorded expenses.",
            "Recorded income remains unchanged.",
            "Future projections assume the same "
            "adjustments repeat.",
            "Expense reductions are not guaranteed savings."
        ]

    if capability == "transaction_detective":

        if details["review_queue"]:

            return [
                "Some transaction descriptions suggest "
                "potential category inconsistencies.",
                "Suggestions require user confirmation.",
                "Category mismatches are not proof of fraud."
            ]

        return [
            "No transactions met the current review rules.",
            "This does not establish that all "
            "categories are correct."
        ]

    return []


# ==================================================
# 07 — Standard Response Structure
# ==================================================

def create_response(
    evidence,
    question,
    capability,
    answer,
    status="answered",
    source="verified_financial_evidence",
    details=None,
    assumptions=None
):

    details = details or {}

    educational = (
        capability == "general_financial_guidance"
    )

    visualization = None
    ai_context = []

    if status == "answered":

        visualization = build_visualization(
            capability,
            details
        )

        ai_context = build_ai_context(
            capability,
            details,
            evidence
        )

    return {
        "status": status,
        "module": "FinSight AI Copilot",
        "response_version": "2.0",
        "question": question,
        "user_id": evidence["user_id"],
        "month": evidence["month"],
        "currency": "INR",
        "dataset_origin": "Original",
        "capability": capability,
        "answer": answer,
        "source": source,
        "generation_mode": "deterministic",
        "llm_used": False,
        "details": details,
        "assumptions": assumptions or [],
        "warnings": (
            []
            if educational
            else evidence["data_quality"]["warnings"]
        ),
        "evidence_validation": evidence["validation"],
        "suggested_questions": SUGGESTED_QUESTIONS,
        "follow_up_questions": get_follow_up_questions(
            capability,
            evidence
        ),
        "visualization": visualization,
        "ai_context": ai_context
    }


def clarification(
    evidence,
    question,
    capability,
    answer
):

    return create_response(
        evidence,
        question,
        capability,
        answer,
        status="clarification_required",
        source="none"
    )


# ==================================================
# 08 — Monthly Financial Summary
# ==================================================

def build_financial_summary(evidence):

    totals = evidence["financial_totals"]

    lines = [
        f"Financial overview for {evidence['user_id']} "
        f"— {evidence['month']}.",

        f"Recorded income: "
        f"{money(totals['recorded_income'])}.",

        f"Recorded expenses: "
        f"{money(totals['recorded_expenses'])}.",

        f"Savings-labeled outflows: "
        f"{money(totals['savings_labeled_outflows'])}.",

        f"Total recorded outflows: "
        f"{money(totals['recorded_outflows'])}.",

        f"Net recorded cash flow: "
        f"{money(totals['net_recorded_cashflow'])}."
    ]

    if totals["income_observed"]:

        net = totals["net_recorded_cashflow"]

        if net < 0:

            lines.append(
                "\nRecorded outflows exceeded recorded "
                f"income by {money(abs(net))}."
            )

        elif net > 0:

            lines.append(
                "\nRecorded income exceeded recorded "
                f"outflows by {money(net)}."
            )

    else:

        lines.append(
            "\nRecorded income is unavailable. "
            "Income-dependent cash flow cannot be calculated."
        )

    categories = evidence["expense_categories"]

    if categories:

        lines.append("\nTop recorded expense categories:")

        for index, item in enumerate(
            categories[:3],
            start=1
        ):

            lines.append(
                f"{index}. {item['category']}: "
                f"{money(item['amount'])} "
                f"({item['expense_share_pct']:.2f}%)."
            )

    flagged = evidence["data_quality"]["flagged_expenses"]

    if flagged:

        lines.append(
            f"\n{len(flagged)} expense transaction(s) "
            "require category review."
        )

    lines.append(
        "\nThese observations describe recorded activity, "
        "not a complete financial position."
    )

    return "\n".join(lines)


# ==================================================
# 09 — Financial Analytics
# ==================================================

def answer_financial_analytics(question, evidence):

    q = question.lower()

    totals = evidence["financial_totals"]

    categories = evidence["expense_categories"]

    transactions = evidence["expense_transactions"]

    matched = match_categories(q, evidence)

    flagged = evidence["data_quality"]["flagged_expenses"]

    flagged_ids = {
        item["record_id"] for item in flagged
    }

    if contains_any(q, [
        "bank balance",
        "account balance",
        "current balance"
    ]):

        return (
            "A verified bank balance cannot be calculated "
            "without opening balances and complete "
            "account activity.",
            {},
            "clarification_required"
        )

    if contains_any(q, [
        "cash flow",
        "cashflow",
        "income minus expenses",
        "income after expenses",
        "money left"
    ]):

        if not totals["income_observed"]:

            return (
                "Recorded income is unavailable. "
                "Income-dependent cash flow "
                "cannot be calculated.",
                totals,
                "answered"
            )

        return (
            f"Recorded income minus expenses was "
            f"{money(totals['recorded_difference'])}. "
            f"After including savings-labeled outflows, "
            f"net recorded cash flow was "
            f"{money(totals['net_recorded_cashflow'])}. "
            "This is not a verified bank balance.",
            totals,
            "answered"
        )

    if contains_any(q, [
        "largest transaction",
        "biggest transaction",
        "highest transaction",
        "largest expense transaction",
        "most expensive transaction"
    ]):

        candidates = [
            item for item in transactions
            if not matched or item["category"] in matched
        ]

        if not candidates:

            return (
                "No matching eligible expense transactions "
                "were recorded for this period.",
                {},
                "answered"
            )

        item = candidates[0]

        answer = (
            f"The largest matching recorded expense was "
            f"{money(item['amount'])} under "
            f"{item['category']} on {item['date']}. "
            f"Record ID: {item['record_id']}."
        )

        if item["record_id"] in flagged_ids:

            answer += (
                "\nThis transaction has a potential "
                "category inconsistency and requires review."
            )

        return answer, item, "answered"

    if contains_any(q, [
        "largest category",
        "biggest category",
        "highest spending category",
        "spend the most",
        "spent the most",
        "highest expense category"
    ]):

        if not categories:

            return (
                "No eligible expense categories were recorded.",
                {},
                "answered"
            )

        item = categories[0]

        answer = (
            f"The largest recorded spending category was "
            f"{item['category']} at "
            f"{money(item['amount'])}, representing "
            f"{item['expense_share_pct']:.2f}% "
            "of recorded expenses."
        )

        if any(
            row["category"] == item["category"]
            for row in flagged
        ):

            answer += (
                "\nThis category contains transactions "
                "requiring category review."
            )

        return answer, item, "answered"

    if contains_any(q, [
        "average expense",
        "average spending",
        "average transaction"
    ]):

        if matched:

            return (
                "Category-specific average expenses are "
                "not currently supported. Ask for the "
                "category total or transaction count.",
                {},
                "clarification_required"
            )

        value = totals["average_expense"]

        return (
            f"The average recorded expense transaction "
            f"was {money(value)}."
            if value is not None
            else "No eligible expenses were recorded.",
            {"average_expense": value},
            "answered"
        )

    if contains_any(q, [
        "how many transactions",
        "number of transactions",
        "transaction count"
    ]):

        if matched:

            count = sum(
                item["transactions"]
                for item in categories
                if item["category"] in matched
            )

            return (
                f"There were {count} recorded expense "
                f"transaction(s) across "
                f"{', '.join(matched)}.",
                {"transaction_count": count},
                "answered"
            )

        count = (
            totals["income_transactions"]
            + totals["expense_transactions"]
            + totals["transfer_transactions"]
        )

        return (
            f"There were {count} eligible recorded "
            f"transactions: "
            f"{totals['expense_transactions']} expenses, "
            f"{totals['income_transactions']} income "
            f"transactions and "
            f"{totals['transfer_transactions']} "
            "savings-labeled outflows.",
            totals,
            "answered"
        )

    if matched:

        if not contains_any(q, [
            "spend",
            "spent",
            "expense",
            "how much",
            "compare",
            "cost"
        ]):

            return (
                "Please specify what you want to know "
                "about the selected expense categories.",
                {},
                "clarification_required"
            )

        statements = []
        results = []

        category_map = {
            item["category"]: item
            for item in categories
        }

        for category in matched:

            item = category_map.get(category)

            if item is None:

                statements.append(
                    f"No eligible {category} expenses "
                    "were recorded for this period."
                )

                results.append({
                    "category": category,
                    "amount": 0.0,
                    "transactions": 0,
                    "expense_share_pct": 0.0
                })

                continue

            results.append(item)

            statements.append(
                f"Recorded {category} expenses were "
                f"{money(item['amount'])}, representing "
                f"{item['expense_share_pct']:.2f}% "
                f"of expenses across "
                f"{item['transactions']} transaction(s)."
            )

        return (
            "\n\n".join(statements),
            {"categories": results},
            "answered"
        )

    if "outflow" in q and not contains_any(q, [
        "saving",
        "transfer"
    ]):

        return (
            f"Total recorded outflows were "
            f"{money(totals['recorded_outflows'])}, "
            "including expenses and savings-labeled outflows.",
            totals,
            "answered"
        )

    if contains_any(q, [
        "saving",
        "transfer"
    ]):

        return (
            f"{money(totals['savings_labeled_outflows'])} "
            "was recorded as savings-labeled outflows. "
            "These are not verified savings or "
            "confirmed investment balances.",
            {
                "savings_labeled_outflows":
                    totals["savings_labeled_outflows"]
            },
            "answered"
        )

    if contains_any(q, [
        "income",
        "earn",
        "salary"
    ]):

        value = totals["recorded_income"]

        return (
            f"Recorded income was {money(value)}. "
            "This may not represent total actual income."
            if value is not None
            else "No eligible income was recorded. "
                 "Actual income is unknown.",
            {"recorded_income": value},
            "answered"
        )

    total_query = re.fullmatch(
        r"(?:what (?:are|were|is|was) my )?"
        r"(?:total expenses|total spending|monthly expenses)"
        r"(?: this month)?[?.!]?",
        q
    )

    general_spending_query = re.fullmatch(
        r"how much (?:did i spend|have i spent|was spent)"
        r"(?: in total| overall| this month)?[?.!]?",
        q
    )

    if total_query or general_spending_query:

        return (
            f"Total recorded expenses were "
            f"{money(totals['recorded_expenses'])}. "
            "Savings-labeled outflows are reported separately.",
            {
                "recorded_expenses":
                    totals["recorded_expenses"]
            },
            "answered"
        )

    return (
        "I could not identify a supported financial "
        "calculation. Please specify a recorded category "
        "or ask about total expenses, income, "
        "transaction counts or cash flow.",
        {},
        "clarification_required"
    )


# ==================================================
# 10 — Spending Optimizer
# ==================================================

def answer_optimizer(question, evidence):

    q = question.lower()

    expenses = evidence["financial_totals"][
        "recorded_expenses"
    ]

    percentages = extract_percentages(q)

    try:

        targets = extract_money_targets(q)

        months = extract_projection_months(q)

    except ValueError as error:

        return clarification(
            evidence,
            question,
            "spending_optimizer",
            str(error)
        )

    if (
        len(percentages) > 1
        or len(targets) > 1
        or (percentages and targets)
    ):

        return clarification(
            evidence,
            question,
            "spending_optimizer",
            "Please specify one monthly reduction target, "
            "either a percentage or a monetary amount."
        )

    if expenses <= 0:

        return create_response(
            evidence,
            question,
            "spending_optimizer",
            "No eligible expenses were recorded. "
            "A reduction scenario cannot be calculated.",
            status="unavailable"
        )

    matched = match_categories(q, evidence)

    if matched:

        return clarification(
            evidence,
            question,
            "spending_optimizer",
            "The optimizer targets total recorded expenses. "
            "For a category-specific reduction, try: "
            f"What if I reduce {matched[0].lower()} "
            "expenses by 20%?"
        )

    if percentages:

        percentage = percentages[0]

    elif targets:

        percentage = targets[0] / expenses * 100

    elif re.search(r"\d|%|₹", q):

        return clarification(
            evidence,
            question,
            "spending_optimizer",
            "Please provide a valid monthly reduction "
            "target, such as 10% or ₹5000."
        )

    else:

        percentage = 10.0

    if not 0 <= percentage <= 50:

        return clarification(
            evidence,
            question,
            "spending_optimizer",
            "The current optimizer supports targets "
            "between 0% and 50% of recorded expenses."
        )

    available = {
        item["category"]
        for item in evidence["expense_categories"]
    }

    flexible = sorted(
        available.intersection(
            DEFAULT_FLEXIBLE_CATEGORIES
        )
    )

    report = get_spending_optimizer_report(
        user_id=evidence["user_id"],
        month=evidence["month"],
        target_reduction_pct=percentage,
        max_category_reduction_pct=20,
        months=months,
        flexible_categories=flexible
    )

    result = report["optimization"]

    lines = [
        "Illustrative spending reduction plan "
        "based on the selected historical month.",

        f"Requested monthly reduction: "
        f"{money(result['target_reduction'])}.",

        f"Potential monthly reduction: "
        f"{money(result['monthly_reduction'])}.",

        f"Remaining target gap: "
        f"{money(result['target_gap'])}.",

        f"Potential reduction over {months} months: "
        f"{money(result['projected_reduction'])}.",

        f"Scenario status: "
        f"{result['feasibility_status']}."
    ]

    opportunities = [
        item for item in report["recommendations"]
        if item["proposed_reduction"] > 0
    ]

    if opportunities:

        lines.append("\nPotential reduction opportunities:")

        for item in opportunities:

            lines.append(
                f"- {item['category']}: "
                f"{money(item['proposed_reduction'])}."
            )

    lines.append(
        "\nIllustrative flexible categories: "
        + (", ".join(flexible) if flexible else "None")
        + "."
    )

    lines.append(
        "Protected and flagged transactions remain unchanged. "
        "These are hypothetical reductions, not guaranteed savings."
    )

    return create_response(
        evidence,
        question,
        "spending_optimizer",
        "\n".join(lines),
        source="spending_optimizer_engine",
        details=report,
        assumptions=[
            f"Target reduction: {percentage:.4f}%.",
            "Maximum eligible category reduction: 20%.",
            "Flexible categories are illustrative assumptions.",
            "The same spending pattern is assumed to repeat.",
            f"Projection period: {months} months."
        ]
    )


# ==================================================
# 11 — Financial Time Machine
# ==================================================

def answer_time_machine(question, evidence):

    q = question.lower()

    percentages = extract_percentages(q)

    matched = match_categories(q, evidence)

    available = {
        item["category"]
        for item in evidence["expense_categories"]
    }

    if (
        len(percentages) != 1
        or not 0 <= percentages[0] <= 50
        or len(matched) != 1
        or not contains_any(q, [
            "reduce",
            "cut",
            "decrease",
            "lower"
        ])
        or contains_any(q, [
            "income",
            "salary",
            "increase"
        ])
    ):

        return clarification(
            evidence,
            question,
            "financial_time_machine",
            "Specify one recorded expense category "
            "and one reduction percentage between "
            "0% and 50%. For example: What if I reduce "
            "food expenses by 20%?"
        )

    category = matched[0]

    if category not in available:

        return clarification(
            evidence,
            question,
            "financial_time_machine",
            f"No eligible {category} expenses were recorded "
            "for this period. Choose another category."
        )

    try:

        months = extract_projection_months(q)

    except ValueError as error:

        return clarification(
            evidence,
            question,
            "financial_time_machine",
            str(error)
        )

    percentage = percentages[0]

    report = simulate_historical_scenario(
        user_id=evidence["user_id"],
        month=evidence["month"],
        category_reductions={
            category: percentage
        },
        income_change=0,
        months=months
    )

    category_result = next(
        item
        for item in report["category_comparison"]
        if item["category"] == category
    )

    answer = (
        f"If recorded {category} expenses were reduced "
        f"by {percentage:g}%:\n\n"

        f"Original category expenses: "
        f"{money(category_result['baseline_amount'])}.\n"

        f"Simulated category expenses: "
        f"{money(category_result['scenario_amount'])}.\n"

        f"Monthly expense reduction: "
        f"{money(report['monthly_expense_reduction'])}.\n"

        f"Potential reduction over {months} months: "
        f"{money(report['total_expense_reduction'])}.\n\n"

        "This is a manual historical simulation, "
        "not a verified recommendation or forecast."
    )

    if category in {"Rent", "Health", "Uncategorized"}:

        answer += (
            "\nThe selected category may contain essential "
            "or unclassified expenses. This simulation "
            "does not establish that reducing them is safe."
        )

    return create_response(
        evidence,
        question,
        "financial_time_machine",
        answer,
        source="historical_scenario_engine",
        details=report,
        assumptions=[
            "Recorded income remains unchanged.",
            "Other expense categories remain unchanged.",
            f"Projection period: {months} months.",
            "The same adjustments are assumed to repeat.",
            "Manual reductions are not verified savings."
        ]
    )


# ==================================================
# 12 — Transaction Detective
# ==================================================

def answer_transaction_detective(question, evidence):

    report = get_transaction_detective_report(
        evidence["user_id"],
        evidence["month"]
    )

    queue = report["review_queue"]

    if not queue:

        answer = (
            "No transactions met the current "
            "category-review rules. This does not prove "
            "that all recorded categories are correct."
        )

    else:

        lines = [
            f"{len(queue)} transaction(s) require "
            "category confirmation."
        ]

        for item in queue:

            lines.append(
                f"\nRecord {item['record_id']}: "
                f"{money(item['amount'])} was recorded "
                f"under {item['original_category']}. "
                f"The description suggests "
                f"{item['suggested_category']}."
            )

        lines.append(
            "\nThese are rule-based category suggestions, "
            "not confirmed errors or fraud findings. "
            "Review them in Transaction Detective."
        )

        answer = "\n".join(lines)

    return create_response(
        evidence,
        question,
        "transaction_detective",
        answer,
        source="transaction_detective_engine",
        details=report
    )


# ==================================================
# 13 — Spending DNA
# ==================================================

def answer_spending_dna(question, evidence):

    try:

        report = predict_spending_dna(
            evidence["user_id"],
            evidence["month"]
        )

    except (ValueError, FileNotFoundError) as error:

        return create_response(
            evidence,
            question,
            "spending_dna",
            f"Spending DNA is unavailable: {error}",
            status="unavailable"
        )

    if report.get("status") != "success":

        return create_response(
            evidence,
            question,
            "spending_dna",
            "There is insufficient eligible spending data "
            "to assign a supported spending cluster.",
            status="unavailable",
            source="spending_dna_engine",
            details=report
        )

    largest_share = (
        report["largest_category_share"] * 100
    )

    answer = (
        f"Your Spending DNA: "
        f"{report['spending_pattern']}.\n\n"

        f"{report['description']}\n\n"

        f"Active spending categories: "
        f"{report['active_spending_categories']}.\n"

        f"Recorded expense transactions: "
        f"{report['expense_transactions']}.\n"

        f"Largest category share: "
        f"{largest_share:.2f}%.\n\n"

        "This pattern was identified using the trained "
        "KMeans spending segmentation model.\n\n"

        "The model provides exploratory segmentation, "
        "not a financial health score, credit-risk score "
        "or permanent personality assessment."
    )

    return create_response(
        evidence,
        question,
        "spending_dna",
        answer,
        source="spending_dna_engine",
        details=report
    )


# ==================================================
# 14 — General Financial Guidance
# ==================================================

def answer_general_guidance(question):

    q = question.lower()

    for topic, answer in GUIDANCE.items():

        if topic in q:
            return answer

    return None


# ==================================================
# 15 — Scope Validation
# ==================================================

def validate_scope(question, user_id, month):

    q = question.lower()

    users = re.findall(r"\bu\d+\b", q)

    if any(
        user.upper() != str(user_id).upper()
        for user in users
    ):
        return False

    months = re.findall(
        r"\b\d{4}-\d{2}\b",
        q
    )

    if any(
        item != month
        for item in months
    ):
        return False

    if contains_any(q, [
        "last month",
        "previous month",
        "last year",
        "previous year",
        "all users",
        "other users",
        "compare months",
        "year to date",
        "this year",
        "last week",
        "this week",
        "yesterday",
        "today"
    ]):
        return False

    month_names = [
        "january", "february", "march",
        "april", "may", "june",
        "july", "august", "september",
        "october", "november", "december"
    ]

    for index, name in enumerate(
        month_names,
        start=1
    ):

        pattern = (
            rf"\b(?:in|during|last|previous|for)"
            rf"\s+{name}\b"
        )

        if re.search(pattern, q):

            if index != int(month.split("-")[1]):
                return False

            if re.search(
                rf"\b(?:last|previous)\s+{name}\b",
                q
            ):
                return False

    years = re.findall(
        r"\b(?:in|during|for)\s+(20\d{2})\b",
        q
    )

    if any(
        year != month.split("-")[0]
        for year in years
    ):
        return False

    return True


# ==================================================
# 16 — Main Copilot Dispatcher
# ==================================================

def get_copilot_response(user_id, month, question):

    question = normalize_question(question)

    evidence = build_copilot_evidence(
        user_id,
        month
    )

    if not validate_scope(
        question,
        user_id,
        month
    ):

        return clarification(
            evidence,
            question,
            "scope_validation",
            "I can analyze one selected user and month "
            "at a time. Change the financial profile "
            "or analysis period to access another record set."
        )

    capability = classify_financial_question(question)

    if capability == "financial_summary":

        return create_response(
            evidence,
            question,
            capability,
            build_financial_summary(evidence),
            details={
                "financial_totals":
                    evidence["financial_totals"],
                "expense_categories":
                    evidence["expense_categories"]
            }
        )

    if capability == "financial_analytics":

        answer, details, status = (
            answer_financial_analytics(
                question,
                evidence
            )
        )

        return create_response(
            evidence,
            question,
            capability,
            answer,
            status=status,
            details=details
        )

    if capability == "spending_optimizer":

        return answer_optimizer(
            question,
            evidence
        )

    if capability == "financial_time_machine":

        return answer_time_machine(
            question,
            evidence
        )

    if capability == "transaction_detective":

        return answer_transaction_detective(
            question,
            evidence
        )

    if capability == "spending_dna":

        return answer_spending_dna(
            question,
            evidence
        )

    if capability == "financial_planning":

        return clarification(
            evidence,
            question,
            capability,
            "A reliable financial plan requires explicit "
            "income, expense and savings assumptions. "
            "Use Financial Time Machine to evaluate "
            "a personal financial scenario. Historical "
            "records alone cannot establish future finances."
        )

    if capability == "general_financial_guidance":

        guidance = answer_general_guidance(question)

        if guidance:

            return create_response(
                evidence,
                question,
                capability,
                guidance,
                source="built_in_financial_guidance"
            )

    return clarification(
        evidence,
        question,
        "unsupported",
        "I can help with recorded financial activity, "
        "spending patterns, transaction reviews, "
        "expense reduction plans, hypothetical scenarios "
        "and supported financial education topics. "
        "Please ask a more specific financial question."
    )