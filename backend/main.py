import os
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field, ConfigDict

from backend.data_engine import get_dataset_info

from backend.financial_engine import (
    get_available_users,
    get_available_months,
    monthly_financial_breakdown
)

from backend.spending_dna_engine import (
    predict_spending_dna
)

from backend.time_machine_engine import (
    financial_time_machine_v2,
    simulate_historical_scenario
)

from backend.transaction_detective_engine import (
    get_transaction_detective_report
)

from backend.spending_optimizer_engine import (
    get_spending_optimizer_report
)

from backend.copilot_engine import (
    SUGGESTED_QUESTIONS
)

from backend.ollama_engine import (
    get_ollama_status
)

from backend.conversation_engine import (
    get_conversation_response
)


# ==================================================
# 01 — Application Configuration
# ==================================================

app = FastAPI(
    title="FinSight AI",
    description=(
        "Personal Financial Intelligence Platform "
        "powered by Analytics, Machine Learning "
        "and Local Generative AI."
    ),
    version="2.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys([
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        *[origin.strip().rstrip("/") for origin in os.getenv("CORS_ORIGINS", "").split(",") if origin.strip()]
    ])),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==================================================
# 02 — Request Validation Models
# ==================================================

class PersonalScenarioRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        allow_inf_nan=False
    )

    monthly_income: float = Field(gt=0)

    fixed_expenses: float = Field(ge=0)

    essential_variable_expenses: float = Field(ge=0)

    discretionary_spending: float = Field(ge=0)

    savings_target_pct: float = Field(
        default=20,
        ge=0,
        le=100
    )

    income_change: float = 0

    fixed_expense_change: float = 0

    essential_expense_change: float = 0

    discretionary_change: float = 0

    months: int = Field(
        default=12,
        ge=1,
        le=60
    )


class HistoricalScenarioRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        allow_inf_nan=False
    )

    user_id: str = Field(min_length=1)

    month: str = Field(
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$"
    )

    category_reductions: dict[str, float] = Field(
        default_factory=dict
    )

    income_change: float = 0

    months: int = Field(
        default=12,
        ge=1,
        le=60
    )


class TransactionReviewRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True
    )

    user_id: str = Field(min_length=1)

    month: str = Field(
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$"
    )

    decisions: dict[
        str,
        Literal["accept", "reject"]
    ] = Field(default_factory=dict)


class SpendingOptimizerRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        allow_inf_nan=False
    )

    user_id: str = Field(min_length=1)

    month: str = Field(
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$"
    )

    target_reduction_pct: float = Field(
        default=10,
        ge=0,
        le=50
    )

    max_category_reduction_pct: float = Field(
        default=20,
        ge=0,
        le=50
    )

    months: int = Field(
        default=12,
        ge=1,
        le=60
    )

    flexible_categories: list[str] | None = None

    protected_categories: list[str] | None = None


# ==================================================
# 03 — Copilot Conversation Request Models
# ==================================================

class ConversationContext(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        allow_inf_nan=False
    )

    version: Literal["1.0"] = "1.0"

    user_id: str = Field(
        min_length=1,
        max_length=50
    )

    month: str = Field(
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$"
    )

    last_capability: Literal[
        "financial_summary",
        "financial_analytics",
        "spending_dna",
        "transaction_detective",
        "spending_optimizer",
        "financial_time_machine",
        "general_financial_guidance"
    ] | None = None

    last_question: str | None = Field(
        default=None,
        max_length=1000
    )

    last_category: Literal[
        "Food",
        "Travel",
        "Entertainment",
        "Utilities",
        "Education",
        "Rent",
        "Health",
        "Uncategorized"
    ] | None = None

    last_percentage: float | None = Field(
        default=None,
        ge=0,
        le=50
    )

    last_projection_months: int | None = Field(
        default=None,
        ge=1,
        le=60
    )

    turn_count: int = Field(
        default=0,
        ge=0,
        le=100000
    )


class CopilotChatRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        allow_inf_nan=False
    )

    user_id: str = Field(
        min_length=1,
        max_length=50
    )

    month: str = Field(
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$"
    )

    question: str = Field(
        min_length=1,
        max_length=1000
    )

    use_ai: bool = False

    context: ConversationContext | None = None


# ==================================================
# 04 — System Endpoints
# ==================================================

@app.get("/", tags=["System"])
def home():

    return {
        "application": "FinSight AI",
        "status": "online",
        "version": "2.0.0"
    }


@app.get("/api/health", tags=["System"])
def health_check():

    return {
        "backend": "running",
        "framework": "FastAPI",
        "version": "2.0.0",
        "copilot_enabled": True
    }


# ==================================================
# 05 — Dataset Intelligence
# ==================================================

@app.get("/api/dataset", tags=["Dataset"])
def dataset_information():

    return get_dataset_info()


@app.get(
    "/api/users",
    tags=["Financial Intelligence"]
)
def available_users():

    users = get_available_users()

    return {
        "total_users": len(users),
        "dataset_origin": "Original",
        "users": users
    }


@app.get(
    "/api/users/{user_id}/months",
    tags=["Financial Intelligence"]
)
def available_months(user_id: str):

    months = get_available_months(user_id)

    if not months:

        raise HTTPException(
            status_code=404,
            detail=(
                "No eligible months found "
                "for this user."
            )
        )

    return {
        "user_id": user_id,
        "total_months": len(months),
        "months": months
    }


# ==================================================
# 06 — Module 01: Money Universe
# ==================================================

@app.get(
    "/api/finance/{user_id}/{month}",
    tags=["Money Universe"]
)
def financial_summary(
    user_id: str,
    month: str
):

    try:

        return monthly_financial_breakdown(
            user_id,
            month
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error


# ==================================================
# 07 — Module 02: Spending DNA
# ==================================================

@app.get(
    "/api/spending-dna/{user_id}/{month}",
    tags=["Spending DNA"]
)
def spending_dna(
    user_id: str,
    month: str
):

    try:

        return predict_spending_dna(
            user_id,
            month
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    except FileNotFoundError as error:

        raise HTTPException(
            status_code=503,
            detail="Spending DNA model is unavailable."
        ) from error


# ==================================================
# 08 — Module 03: Financial Time Machine
# ==================================================

@app.post(
    "/api/time-machine/personal",
    tags=["Financial Time Machine"]
)
def personal_scenario(
    request: PersonalScenarioRequest
):

    try:

        return financial_time_machine_v2(
            **request.model_dump()
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error


@app.post(
    "/api/time-machine/historical",
    tags=["Financial Time Machine"]
)
def historical_scenario(
    request: HistoricalScenarioRequest
):

    try:

        return simulate_historical_scenario(
            **request.model_dump()
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error


# ==================================================
# 09 — Module 04: Transaction Detective
# ==================================================

@app.get(
    "/api/transaction-detective/{user_id}/{month}",
    tags=["Transaction Detective"]
)
def transaction_detective(
    user_id: str,
    month: str
):

    try:

        return get_transaction_detective_report(
            user_id=user_id,
            month=month
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error


@app.post(
    "/api/transaction-detective/review",
    tags=["Transaction Detective"]
)
def transaction_review(
    request: TransactionReviewRequest
):

    try:

        return get_transaction_detective_report(
            user_id=request.user_id,
            month=request.month,
            decisions=request.decisions
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error


# ==================================================
# 10 — Module 05: Spending Optimizer
# ==================================================

@app.get(
    "/api/spending-optimizer/{user_id}/{month}",
    tags=["Spending Optimizer"]
)
def spending_optimizer(
    user_id: str,
    month: str
):

    try:

        return get_spending_optimizer_report(
            user_id=user_id,
            month=month
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error


@app.post(
    "/api/spending-optimizer/optimize",
    tags=["Spending Optimizer"]
)
def optimize_spending(
    request: SpendingOptimizerRequest
):

    try:

        return get_spending_optimizer_report(
            **request.model_dump()
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error


# ==================================================
# 11 — Module 06: AI Copilot
# ==================================================

@app.get(
    "/api/copilot/status",
    tags=["AI Copilot"]
)
def copilot_status():

    model_status = get_ollama_status()

    return {
        "module": "FinSight AI Copilot",
        "status": "available",
        "financial_engine": "ready",
        "conversation_engine": "available",
        "execution": "local",
        "ai_optional": True,
        "deterministic_fallback": True,
        "ai_strategy": "constrained_insight_selection",
        "ollama": model_status,
        "capabilities": [
            "financial_summary",
            "financial_analytics",
            "spending_dna",
            "transaction_detective",
            "spending_optimizer",
            "financial_time_machine",
            "general_financial_guidance",
            "contextual_followups"
        ]
    }


@app.get(
    "/api/copilot/suggestions",
    tags=["AI Copilot"]
)
def copilot_suggestions():

    return {
        "module": "FinSight AI Copilot",
        "total_questions": len(SUGGESTED_QUESTIONS),
        "suggested_questions": SUGGESTED_QUESTIONS,
        "question_groups": [

            {
                "id": "financial_overview",
                "title": "Financial Overview",
                "description": (
                    "Understand your recorded "
                    "financial activity."
                ),
                "questions": [
                    "Summarize my financial month",
                    "Where did my money go?",
                    "What is my recorded cash flow?"
                ]
            },

            {
                "id": "spending_analytics",
                "title": "Spending Analytics",
                "description": (
                    "Explore your expense categories "
                    "and transactions."
                ),
                "questions": [
                    "What was my largest transaction?",
                    "How much did I spend on food?",
                    "Where did I spend the most?"
                ]
            },

            {
                "id": "spending_dna",
                "title": "Spending DNA",
                "description": (
                    "Explore your recorded "
                    "spending pattern."
                ),
                "questions": [
                    "What is my spending personality?"
                ]
            },

            {
                "id": "time_machine",
                "title": "Financial Time Machine",
                "description": (
                    "Explore hypothetical "
                    "financial scenarios."
                ),
                "questions": [
                    "What if I reduce food expenses by 20%?",
                    "What if I reduce travel expenses by 30%?"
                ]
            },

            {
                "id": "transaction_detective",
                "title": "Transaction Detective",
                "description": (
                    "Investigate potential "
                    "category inconsistencies."
                ),
                "questions": [
                    "Are there any category inconsistencies?"
                ]
            },

            {
                "id": "spending_optimizer",
                "title": "Spending Optimizer",
                "description": (
                    "Explore potential "
                    "expense reduction opportunities."
                ),
                "questions": [
                    "How can I reduce my expenses by 10%?",
                    "How can I save ₹5000 next month?"
                ]
            },

            {
                "id": "financial_education",
                "title": "Financial Education",
                "description": (
                    "Understand essential "
                    "financial concepts."
                ),
                "questions": [
                    "What is an emergency fund?",
                    "What is compound interest?",
                    "What is diversification?",
                    "What is inflation?"
                ]
            }
        ]
    }


@app.post(
    "/api/copilot/chat",
    tags=["AI Copilot"]
)
def copilot_chat(
    request: CopilotChatRequest
):

    try:

        question = request.question.strip()

        if not question:

            raise ValueError(
                "Question cannot be empty."
            )

        available_periods = get_available_months(
            request.user_id
        )

        if not available_periods:

            raise HTTPException(
                status_code=404,
                detail="Financial profile not found."
            )

        if request.month not in available_periods:

            raise HTTPException(
                status_code=404,
                detail=(
                    "The selected month is unavailable "
                    "for this financial profile."
                )
            )

        context = (

            request.context.model_dump()

            if request.context is not None

            else None
        )

        response = get_conversation_response(
            user_id=request.user_id,
            month=request.month,
            question=question,
            use_ai=request.use_ai,
            context=context
        )

        return response

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        ) from error

    except FileNotFoundError as error:

        raise HTTPException(
            status_code=503,
            detail=(
                "A required financial resource "
                "is currently unavailable."
            )
        ) from error