import json
import time
import urllib.request
import urllib.error

from backend.copilot_engine import get_copilot_response


# ==================================================
# 01 — Ollama Configuration
# ==================================================

OLLAMA_BASE_URL = "http://127.0.0.1:11434"

OLLAMA_MODEL = "qwen2.5:3b"

REQUEST_TIMEOUT = 90

MAX_CONTEXT = 2048

MAX_OUTPUT_TOKENS = 80

MODEL_THREADS = 2

MODEL_KEEP_ALIVE = 0


# ==================================================
# 02 — Ollama HTTP Client
# ==================================================

def ollama_request(
    endpoint,
    payload=None,
    timeout=5
):

    url = f"{OLLAMA_BASE_URL}{endpoint}"

    if payload is None:

        request = urllib.request.Request(
            url,
            method="GET"
        )

    else:

        request = urllib.request.Request(
            url,
            data=json.dumps(
                payload,
                ensure_ascii=False,
                allow_nan=False
            ).encode("utf-8"),
            headers={
                "Content-Type": "application/json"
            },
            method="POST"
        )

    with urllib.request.urlopen(
        request,
        timeout=timeout
    ) as response:

        return json.loads(
            response.read().decode("utf-8")
        )


# ==================================================
# 03 — Local Model Health
# ==================================================

def get_ollama_status():

    try:

        result = ollama_request(
            "/api/tags",
            timeout=3
        )

        models = [
            item.get("name", "")
            for item in result.get("models", [])
        ]

        available = OLLAMA_MODEL in models

        return {
            "server_online": True,
            "model_available": available,
            "model": OLLAMA_MODEL,
            "available_models": models,
            "status": (
                "ready"
                if available
                else "model_unavailable"
            ),
            "execution": "local",
            "engine_version": "2.0"
        }

    except (
        OSError,
        ValueError,
        TypeError,
        AttributeError,
        urllib.error.URLError
    ):

        return {
            "server_online": False,
            "model_available": False,
            "model": OLLAMA_MODEL,
            "available_models": [],
            "status": "offline",
            "execution": "local",
            "engine_version": "2.0"
        }


# ==================================================
# 04 — Financial Education Insights
# ==================================================

EDUCATIONAL_INSIGHTS = {

    "emergency fund": [

        "Keeping emergency money separate from everyday "
        "spending can make it easier to preserve for "
        "unexpected essential expenses.",

        "An emergency fund provides a financial buffer "
        "when unexpected costs or interruptions to "
        "income occur.",

        "Accessibility matters because emergency funds "
        "may be needed without advance notice."
    ],

    "compound interest": [

        "Compounding allows accumulated interest to "
        "contribute to future interest calculations.",

        "The effect of compounding depends on the "
        "interest rate, time period and compounding frequency."
    ],

    "inflation": [

        "When prices rise, an unchanged amount of "
        "money generally purchases fewer goods and services.",

        "Inflation is important when comparing "
        "purchasing power across different periods."
    ],

    "budget": [

        "A useful budget distinguishes essential "
        "obligations from spending that may be adjustable.",

        "Reliable budgeting depends on understanding "
        "both income and financial commitments."
    ],

    "diversification": [

        "Diversification reduces dependence on a "
        "single source of financial risk.",

        "Diversification can reduce concentration risk "
        "without eliminating all potential losses."
    ],

    "financial literacy": [

        "Financial literacy supports informed decisions "
        "about everyday money management.",

        "Understanding financial risks and obligations "
        "is an important part of financial literacy."
    ],

    "50/30/20": [

        "Budgeting frameworks provide a starting point "
        "rather than a rule that suits every household.",

        "Actual budget allocations depend on income, "
        "essential obligations and financial circumstances."
    ]
}


# ==================================================
# 05 — Grounded Insight Construction
# ==================================================

def build_grounded_insights(response):

    if response.get("status") != "answered":
        return []

    capability = response.get("capability")

    details = response.get("details") or {}

    facts = response.get("ai_context") or []

    insights = []

    # ----------------------------------------------
    # Monthly Financial Summary
    # ----------------------------------------------

    if capability == "financial_summary":

        totals = details.get(
            "financial_totals",
            {}
        )

        net = totals.get(
            "net_recorded_cashflow"
        )

        if net is None:

            insights.append(
                "A complete cash flow assessment requires "
                "income information that is unavailable "
                "in the selected records."
            )

        elif net < 0:

            insights.append(
                "Recorded outflows exceeded recorded "
                "income. Reviewing the completeness of "
                "income records and spending categories "
                "would provide additional context."
            )

        elif net > 0:

            insights.append(
                "Recorded income exceeded recorded "
                "outflows, although this difference does "
                "not establish an actual bank balance."
            )

        else:

            insights.append(
                "Recorded income and outflows were "
                "equal during the selected period."
            )

        if any(
            "category inconsistencies" in fact.lower()
            for fact in facts
        ):

            insights.append(
                "Reviewing potential category "
                "inconsistencies could improve the "
                "interpretation of spending patterns."
            )

    # ----------------------------------------------
    # Financial Analytics
    # ----------------------------------------------

    elif capability == "financial_analytics":

        if "categories" in details:

            insights.append(
                "Category totals describe eligible "
                "recorded expenses rather than every "
                "possible expense in the selected period."
            )

        elif "net_recorded_cashflow" in details:

            net = details.get(
                "net_recorded_cashflow"
            )

            if net is None:

                insights.append(
                    "Missing income information prevents "
                    "a complete recorded cash flow calculation."
                )

            elif net < 0:

                insights.append(
                    "The recorded cash flow is negative. "
                    "Incomplete income records mean this "
                    "cannot establish the actual financial position."
                )

            elif net > 0:

                insights.append(
                    "The recorded cash flow is positive, "
                    "but it should not be interpreted as "
                    "a verified savings or bank balance."
                )

            else:

                insights.append(
                    "Recorded income and recorded "
                    "outflows are balanced for this period."
                )

        elif "recorded_income" in details:

            if details["recorded_income"] is None:

                insights.append(
                    "Missing recorded income should "
                    "not be interpreted as an absence "
                    "of actual income."
                )

            else:

                insights.append(
                    "Recorded income may represent "
                    "only part of the actual income "
                    "received during the selected period."
                )

        elif "savings_labeled_outflows" in details:

            insights.append(
                "A transaction labeled as savings "
                "does not independently verify that "
                "money remains in a savings account."
            )

        elif "recorded_expenses" in details:

            insights.append(
                "Recorded expenses exclude separately "
                "identified savings-labeled outflows."
            )

        elif "record_id" in details:

            if "requires review" in response[
                "answer"
            ].lower():

                insights.append(
                    "The recorded category requires "
                    "confirmation before the transaction "
                    "can be interpreted confidently."
                )

            else:

                insights.append(
                    "The largest recorded expense "
                    "identifies a transaction within "
                    "the selected historical period."
                )

        elif "expense_share_pct" in details:

            insights.append(
                "Category concentration is based on "
                "recorded expense labels, which may "
                "require further confirmation."
            )

    # ----------------------------------------------
    # Spending DNA
    # ----------------------------------------------

    elif capability == "spending_dna":

        pattern = details.get(
            "spending_pattern"
        )

        if pattern == "Diversified Spending":

            insights.append(
                "Recorded spending is distributed "
                "across several categories rather "
                "than strongly concentrated in a "
                "single category."
            )

        elif pattern == "Rent-Dominated Spending":

            insights.append(
                "Rent has a prominent role in the "
                "recorded spending pattern. This does "
                "not establish whether the expense "
                "is affordable."
            )

        elif pattern == "Mixed-Category Spending":

            insights.append(
                "The recorded spending pattern "
                "reflects a mixture of expense categories."
            )

        insights.append(
            "Spending clusters describe statistical "
            "patterns in recorded activity, not "
            "financial health or permanent personality."
        )

    # ----------------------------------------------
    # Spending Optimizer
    # ----------------------------------------------

    elif capability == "spending_optimizer":

        result = details.get(
            "optimization",
            {}
        )

        gap = result.get(
            "target_gap",
            0
        )

        target = result.get(
            "target_reduction",
            0
        )

        if gap > 0:

            insights.append(
                "The requested reduction exceeds "
                "what the selected scenario permits. "
                "The remaining gap reflects the "
                "current optimization constraints."
            )

        elif target > 0:

            insights.append(
                "The requested target fits within "
                "the simulated constraints, although "
                "actual savings are not established."
            )

        else:

            insights.append(
                "No reduction was requested in "
                "the current scenario."
            )

        insights.append(
            "Protected and flagged transactions "
            "remain unchanged in this illustrative plan."
        )

    # ----------------------------------------------
    # Financial Time Machine
    # ----------------------------------------------

    elif capability == "financial_time_machine":

        insights.append(
            "The projection illustrates how repeated "
            "expense adjustments could change "
            "recorded outflows over time."
        )

        insights.append(
            "The scenario assumes unchanged income "
            "and repeated spending adjustments. "
            "It does not establish future savings."
        )

        protected_categories = {
            "Rent",
            "Health",
            "Uncategorized"
        }

        if any(
            item.get("category") in protected_categories
            and item.get("reduction_amount", 0) > 0
            for item in details.get(
                "category_comparison",
                []
            )
        ):

            insights = [
                "The selected category may contain "
                "essential expenses. The simulation "
                "does not establish that reducing "
                "these expenses is safe."
            ]

    # ----------------------------------------------
    # Transaction Detective
    # ----------------------------------------------

    elif capability == "transaction_detective":

        if details.get("review_queue"):

            insights.append(
                "Category review helps distinguish "
                "recorded labels from descriptions "
                "that suggest a different purpose."
            )

            insights.append(
                "A potential category inconsistency "
                "requires confirmation and should "
                "not be interpreted as confirmed fraud."
            )

        else:

            insights.append(
                "The absence of flagged transactions "
                "means the current rules found no "
                "matching inconsistencies, not that "
                "all categories are verified."
            )

    # ----------------------------------------------
    # General Financial Education
    # ----------------------------------------------

    elif capability == "general_financial_guidance":

        question = response.get(
            "question",
            ""
        ).lower()

        for topic, options in (
            EDUCATIONAL_INSIGHTS.items()
        ):

            if topic in question:

                insights.extend(options)

                break

    return list(
        dict.fromkeys(insights)
    )


# ==================================================
# 06 — AI Selection Instructions
# ==================================================

SYSTEM_PROMPT = """
You are the local explanation selection model
for FinSight AI.

The Python financial engines are authoritative.

You will receive a financial capability and
a list of approved explanation options.

Select the option that provides the clearest,
most useful interpretation.

Rules:

- Select exactly one supplied option.
- Never calculate financial figures.
- Never generate additional financial claims.
- Never change the approved explanation.
- Never introduce financial recommendations.
- Return only the requested JSON object.
"""


# ==================================================
# 07 — Structured Model Payload
# ==================================================

def build_explanation_payload(
    response,
    insights
):

    options = [

        {
            "id": index,
            "explanation": insight
        }

        for index, insight in enumerate(
            insights,
            start=1
        )
    ]

    context = {
        "capability": response["capability"],
        "approved_options": options
    }

    schema = {
        "type": "object",
        "properties": {
            "selected_id": {
                "type": "integer",
                "enum": list(
                    range(
                        1,
                        len(insights) + 1
                    )
                )
            }
        },
        "required": [
            "selected_id"
        ],
        "additionalProperties": False
    }

    return {
        "model": OLLAMA_MODEL,
        "stream": False,
        "keep_alive": MODEL_KEEP_ALIVE,
        "format": schema,
        "messages": [
            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": json.dumps(
                    context,
                    ensure_ascii=False
                )
            }
        ],
        "options": {
            "temperature": 0,
            "num_ctx": MAX_CONTEXT,
            "num_predict": MAX_OUTPUT_TOKENS,
            "num_thread": MODEL_THREADS
        }
    }


# ==================================================
# 08 — Structured Output Validation
# ==================================================

def validate_model_selection(
    content,
    insights
):

    if not isinstance(content, str):

        return (
            False,
            None,
            "Invalid model response format."
        )

    try:

        result = json.loads(
            content.strip()
        )

    except (
        ValueError,
        TypeError
    ):

        return (
            False,
            None,
            "Model returned invalid JSON."
        )

    if not isinstance(result, dict):

        return (
            False,
            None,
            "Expected a JSON object."
        )

    if set(result.keys()) != {
        "selected_id"
    }:

        return (
            False,
            None,
            "Unexpected model response fields."
        )

    selected_id = result["selected_id"]

    if (
        isinstance(selected_id, bool)
        or not isinstance(selected_id, int)
    ):

        return (
            False,
            None,
            "Invalid explanation identifier."
        )

    if not 1 <= selected_id <= len(insights):

        return (
            False,
            None,
            "Model selected an unavailable explanation."
        )

    return (
        True,
        insights[selected_id - 1],
        None
    )


# ==================================================
# 09 — Local AI Inference
# ==================================================

def generate_ai_explanation(
    response,
    insights
):

    started = time.perf_counter()

    try:

        payload = build_explanation_payload(
            response,
            insights
        )

        result = ollama_request(
            "/api/chat",
            payload=payload,
            timeout=REQUEST_TIMEOUT
        )

        latency = round(
            time.perf_counter() - started,
            2
        )

        if not result.get("done", False):

            return {
                "status": "rejected",
                "explanation": None,
                "reason": "Incomplete model response.",
                "latency_seconds": latency
            }

        if result.get("done_reason") == "length":

            return {
                "status": "rejected",
                "explanation": None,
                "reason": "Model output was truncated.",
                "latency_seconds": latency
            }

        content = result.get(
            "message",
            {}
        ).get(
            "content",
            ""
        )

        valid, explanation, reason = (
            validate_model_selection(
                content,
                insights
            )
        )

        return {
            "status": (
                "accepted"
                if valid
                else "rejected"
            ),
            "explanation": explanation,
            "reason": reason,
            "latency_seconds": latency
        }

    except (
        OSError,
        ValueError,
        TypeError,
        AttributeError,
        urllib.error.URLError
    ):

        return {
            "status": "unavailable",
            "explanation": None,
            "reason": (
                "The local model could not complete "
                "the explanation request."
            ),
            "latency_seconds": round(
                time.perf_counter() - started,
                2
            )
        }


# ==================================================
# 10 — Main AI Copilot Dispatcher
# ==================================================

def get_ai_copilot_response(
    user_id,
    month,
    question,
    use_ai=False
):

    if not isinstance(use_ai, bool):

        raise ValueError(
            "use_ai must be a boolean."
        )

    response = get_copilot_response(
        user_id,
        month,
        question
    )

    response["ai_explanation"] = None

    response["grounded_insight"] = None

    response["ai_metadata"] = {
        "requested": use_ai,
        "attempted": False,
        "model": OLLAMA_MODEL,
        "engine_version": "2.0",
        "execution": "local",
        "strategy": "constrained_insight_selection",
        "status": "disabled",
        "latency_seconds": None,
        "fallback_reason": None,
        "approved_insights": 0,
        "validation": "not_attempted"
    }

    metadata = response["ai_metadata"]

    if response["status"] != "answered":

        if use_ai:

            metadata["status"] = "skipped"

            metadata["fallback_reason"] = (
                "A supported financial answer is required."
            )

        return response

    insights = build_grounded_insights(
        response
    )

    metadata["approved_insights"] = len(
        insights
    )

    if insights:

        response["grounded_insight"] = insights[0]

    if not use_ai:

        return response

    if not insights:

        metadata["status"] = "skipped"

        metadata["fallback_reason"] = (
            "No additional grounded insight "
            "is available for this question."
        )

        return response

    if len(insights) == 1:

        metadata["status"] = "skipped"

        metadata["fallback_reason"] = (
            "A single grounded insight is available. "
            "Model selection is unnecessary."
        )

        return response

    health = get_ollama_status()

    if not health["model_available"]:

        metadata["status"] = "fallback"

        metadata["fallback_reason"] = (
            "The local Ollama model is unavailable."
        )

        return response

    metadata["attempted"] = True

    result = generate_ai_explanation(
        response,
        insights
    )

    metadata["latency_seconds"] = result[
        "latency_seconds"
    ]

    if result["status"] == "accepted":

        response["ai_explanation"] = result[
            "explanation"
        ]

        response["grounded_insight"] = result[
            "explanation"
        ]

        response["llm_used"] = True

        response["generation_mode"] = (
            "deterministic_with_llm_selected_insight"
        )

        metadata["status"] = "accepted"

        metadata["validation"] = "passed"

    else:

        metadata["status"] = "fallback"

        metadata["validation"] = (
            "failed"
            if result["status"] == "rejected"
            else "unavailable"
        )

        metadata["fallback_reason"] = result[
            "reason"
        ]

    return response