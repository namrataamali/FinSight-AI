import re
from copy import deepcopy

from backend.copilot_engine import (
    normalize_question
)

from backend.ollama_engine import (
    get_ai_copilot_response
)


# ==================================================
# 01 — Configuration
# ==================================================

CONVERSATION_VERSION = "1.0"

SUPPORTED_CATEGORIES = {
    "Food",
    "Travel",
    "Entertainment",
    "Utilities",
    "Education",
    "Rent",
    "Health",
    "Uncategorized"
}

NUMBER_WORDS = {
    "one": 1,
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5,
    "six": 6,
    "seven": 7,
    "eight": 8,
    "nine": 9,
    "ten": 10,
    "eleven": 11,
    "twelve": 12
}


# ==================================================
# 02 — Conversation Context
# ==================================================

def create_conversation_context(user_id, month):

    return {
        "version": CONVERSATION_VERSION,
        "user_id": str(user_id),
        "month": str(month),
        "last_capability": None,
        "last_question": None,
        "last_category": None,
        "last_percentage": None,
        "last_projection_months": None,
        "turn_count": 0
    }


def validate_conversation_context(
    context,
    user_id,
    month
):

    fresh = create_conversation_context(
        user_id,
        month
    )

    if not isinstance(context, dict):
        return fresh

    if context.get("version") != CONVERSATION_VERSION:
        return fresh

    if context.get("user_id") != str(user_id):
        return fresh

    if context.get("month") != str(month):
        return fresh

    result = deepcopy(fresh)

    capability = context.get("last_capability")

    allowed_capabilities = {
        "financial_summary",
        "financial_analytics",
        "spending_dna",
        "transaction_detective",
        "spending_optimizer",
        "financial_time_machine",
        "general_financial_guidance"
    }

    if capability in allowed_capabilities:
        result["last_capability"] = capability

    category = context.get("last_category")

    if category in SUPPORTED_CATEGORIES:
        result["last_category"] = category

    percentage = context.get("last_percentage")

    if (
        type(percentage) in (int, float)
        and 0 <= percentage <= 50
    ):
        result["last_percentage"] = percentage

    months = context.get("last_projection_months")

    if type(months) is int and 1 <= months <= 60:
        result["last_projection_months"] = months

    question = context.get("last_question")

    if isinstance(question, str):
        result["last_question"] = question[:1000]

    count = context.get("turn_count", 0)

    if type(count) is int and 0 <= count <= 100000:
        result["turn_count"] = count

    return result


# ==================================================
# 03 — Natural Language Normalization
# ==================================================

def normalize_number_words(question):

    result = question

    for word, number in NUMBER_WORDS.items():

        result = re.sub(
            rf"\b{word}\s+(months?|years?|percent)\b",
            lambda match: f"{number} {match.group(1)}",
            result,
            flags=re.IGNORECASE
        )

    return result


def extract_categories(question):

    matched = []

    for category in sorted(SUPPORTED_CATEGORIES):

        if re.search(
            rf"\b{re.escape(category.lower())}\b",
            question.lower()
        ):
            matched.append(category)

    return matched


def extract_percentages(question):

    matches = re.findall(
        r"(?<![\w.,])([+-]?\d+(?:\.\d+)?)"
        r"\s*(?:%|percent\b)",
        question.lower()
    )

    return [float(value) for value in matches]


def extract_duration(question):

    matches = re.findall(
        r"\b(\d+)\s*(months?|years?)\b",
        question.lower()
    )

    if len(matches) != 1:
        return None

    value, unit = matches[0]

    months = int(value)

    if unit.startswith("year"):
        months *= 12

    return months


# ==================================================
# 04 — Contextual Question Resolution
# ==================================================

def resolve_contextual_question(
    question,
    context
):

    original = normalize_question(question)

    normalized = normalize_number_words(
        original
    )

    q = normalized.lower()

    previous_category = context.get(
        "last_category"
    )

    previous_capability = context.get(
        "last_capability"
    )

    previous_percentage = context.get(
        "last_percentage"
    )

    previous_months = context.get(
        "last_projection_months"
    )

    categories = extract_categories(q)

    percentages = extract_percentages(q)

    duration = extract_duration(q)

    result = {
        "original_question": original,
        "resolved_question": normalized,
        "context_used": False,
        "resolution_type": "standalone",
        "clarification": None
    }

    # ----------------------------------------------
    # Category follow-up
    # Example: What about travel?
    # ----------------------------------------------

    category_followup = re.fullmatch(
        r"(?:and|what about|how about)\s+"
        r"([a-z]+)[?.!]?",
        q
    )

    if category_followup and len(categories) == 1:

        if previous_capability == "financial_analytics":

            category = categories[0]

            result["resolved_question"] = (
                f"How much did I spend on "
                f"{category.lower()}?"
            )

            result["context_used"] = True

            result["resolution_type"] = (
                "category_followup"
            )

            return result

        if (
            previous_capability == "financial_time_machine"
            and previous_percentage is not None
            and previous_months is not None
        ):

            category = categories[0]

            result["resolved_question"] = (
                f"What if I reduce {category.lower()} "
                f"expenses by {previous_percentage:g}% "
                f"for {previous_months} months?"
            )

            result["context_used"] = True

            result["resolution_type"] = (
                "scenario_category_update"
            )

            return result

    # ----------------------------------------------
    # Pronoun-based reduction
    # Example: What if I reduce that by 20%?
    # ----------------------------------------------

    reference = re.fullmatch(
        r"(?:what if i|if i|can i|could i)\s+"
        r"(?:reduce|cut|lower|decrease)\s+"
        r"(?:that|it|this|those expenses)\s+by\s+"
        r"[+-]?\d+(?:\.\d+)?\s*(?:%|percent)"
        r"(?:\s+(?:for|over)\s+\d+\s*"
        r"(?:months?|years?))?[?.!]?",
        q
    )

    if reference:

        if (
            previous_category is None
            or len(percentages) != 1
        ):

            result["clarification"] = (
                "Which expense category would you "
                "like to reduce?"
            )

            return result

        percentage = percentages[0]

        months = duration if duration is not None else 12

        result["resolved_question"] = (
            f"What if I reduce "
            f"{previous_category.lower()} expenses "
            f"by {percentage:g}% for {months} months?"
        )

        result["context_used"] = True

        result["resolution_type"] = (
            "category_reference"
        )

        return result

    # ----------------------------------------------
    # Projection period update
    # Example: And for six months?
    # ----------------------------------------------

    duration_followup = re.fullmatch(
        r"(?:(?:and\s+)?(?:for|over)\s+|(?:what about|how about)\s+(?:(?:for|over)\s+)?)"
        r"\d+\s*(?:months?|years?)[?.!]?",
        q
    )

    if duration_followup:

        if (
            previous_capability != "financial_time_machine"
            or previous_category is None
            or previous_percentage is None
            or duration is None
        ):

            result["clarification"] = (
                "Please specify the expense scenario "
                "you want to project over that period."
            )

            return result

        result["resolved_question"] = (
            f"What if I reduce "
            f"{previous_category.lower()} expenses "
            f"by {previous_percentage:g}% "
            f"for {duration} months?"
        )

        result["context_used"] = True

        result["resolution_type"] = (
            "projection_period_update"
        )

        return result

    # ----------------------------------------------
    # Percentage update
    # Example: Make it 30% instead.
    # ----------------------------------------------

    percentage_followup = re.fullmatch(
        r"(?:make it|change it to|try|"
        r"what about|how about)\s+"
        r"[+-]?\d+(?:\.\d+)?\s*(?:%|percent)"
        r"(?:\s+instead)?[?.!]?",
        q
    )

    if percentage_followup:

        if (
            previous_capability != "financial_time_machine"
            or previous_category is None
            or previous_months is None
            or len(percentages) != 1
        ):

            result["clarification"] = (
                "Please specify which expense scenario "
                "you want to adjust."
            )

            return result

        result["resolved_question"] = (
            f"What if I reduce "
            f"{previous_category.lower()} expenses "
            f"by {percentages[0]:g}% "
            f"for {previous_months} months?"
        )

        result["context_used"] = True

        result["resolution_type"] = (
            "percentage_update"
        )

        return result

    return result


# ==================================================
# 05 — Context Update
# ==================================================

def update_conversation_context(
    context,
    response,
    resolved_question
):

    updated = deepcopy(context)

    updated["turn_count"] += 1

    if response.get("status") != "answered":

        # Do not replace valid context with
        # an unsuccessful financial calculation.

        return updated

    capability = response.get("capability")

    details = response.get("details") or {}

    updated["last_capability"] = capability

    updated["last_question"] = resolved_question

    updated["last_category"] = None

    updated["last_percentage"] = None

    updated["last_projection_months"] = None

    # ----------------------------------------------
    # Financial Analytics
    # ----------------------------------------------

    if capability == "financial_analytics":

        categories = details.get(
            "categories",
            []
        )

        if len(categories) == 1:

            category = categories[0].get(
                "category"
            )

            if (
                category in SUPPORTED_CATEGORIES
                and categories[0].get("transactions", 0) > 0
            ):

                updated["last_category"] = category

        elif not categories:

            category = details.get("category")

            if category in SUPPORTED_CATEGORIES:

                updated["last_category"] = category

    # ----------------------------------------------
    # Financial Time Machine
    # ----------------------------------------------

    elif capability == "financial_time_machine":

        categories = extract_categories(
            resolved_question
        )

        if len(categories) == 1:

            category = categories[0]

            matching = [

                item

                for item in details.get(
                    "category_comparison",
                    []
                )

                if item.get("category") == category
            ]

            if len(matching) == 1:

                updated["last_category"] = category

                updated["last_percentage"] = (
                    matching[0]["reduction_pct"]
                )

                updated["last_projection_months"] = (
                    details["months"]
                )

    return updated


# ==================================================
# 06 — Main Conversation Dispatcher
# ==================================================

def get_conversation_response(
    user_id,
    month,
    question,
    use_ai=False,
    context=None
):

    if not isinstance(use_ai, bool):

        raise ValueError(
            "use_ai must be a boolean."
        )

    current_context = validate_conversation_context(
        context,
        user_id,
        month
    )

    resolution = resolve_contextual_question(
        question,
        current_context
    )

    original_question = resolution[
        "original_question"
    ]

    resolved_question = resolution[
        "resolved_question"
    ]

    clarification = resolution[
        "clarification"
    ]

    if clarification:

        # Obtain the standard response structure
        # without invoking the local model.

        response = get_ai_copilot_response(
            user_id,
            month,
            original_question,
            False
        )

        response["status"] = "clarification_required"

        response["capability"] = "conversation_context"

        response["answer"] = clarification

        response["source"] = "conversation_engine"

        response["details"] = {}

        response["assumptions"] = []

        response["visualization"] = None

        response["ai_context"] = []

        response["grounded_insight"] = None

        response["ai_explanation"] = None

        response["ai_metadata"]["requested"] = use_ai

        response["ai_metadata"]["status"] = (
            "skipped" if use_ai else "disabled"
        )

        response["ai_metadata"]["approved_insights"] = 0

        response["ai_metadata"]["fallback_reason"] = (
            "Conversation clarification required."
            if use_ai else None
        )

    else:

        response = get_ai_copilot_response(
            user_id,
            month,
            resolved_question,
            use_ai
        )

    updated_context = update_conversation_context(
        current_context,
        response,
        resolved_question
    )

    response["question"] = original_question

    response["resolved_question"] = resolved_question

    response["conversation"] = {
        "version": CONVERSATION_VERSION,
        "context_used": resolution["context_used"],
        "resolution_type": resolution["resolution_type"],
        "turn_number": updated_context["turn_count"],
        "context": updated_context
    }

    return response