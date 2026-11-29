<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:071820,100:087F70&height=210&section=header&text=FinSight%20AI&fontSize=65&fontColor=ffffff&animation=fadeIn&desc=Personal%20Financial%20Intelligence%20Platform&descSize=17&descAlignY=75" alt="FinSight AI" width="100%" />

### Beyond tracking. Toward financial intelligence.

Transform transaction data into meaningful insights, spending strategies and informed financial decisions.

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-111111?style=for-the-badge&logo=threedotjs) ![Ollama](https://img.shields.io/badge/Ollama-111111?style=for-the-badge&logo=ollama)

[Explore the platform](#platform-showcase) · [Architecture](#system-architecture) · [Machine learning](#machine-learning) · [Run locally](#getting-started)

<img src="screenshots/01-home.png" alt="FinSight AI home screen" width="100%" />

</div>

---

## At a glance

| Master dataset | User profiles | Intelligence modules | Behavioral features |
| :---: | :---: | :---: | :---: |
| **50,000** records | **350** profiles | **6** modules | **11** features |

## The problem

Transaction histories explain where money went, but rarely help users understand their spending behavior, evaluate trade-offs or explore what might happen if their financial habits change.

**FinSight AI** brings descriptive analytics, behavioral segmentation, financial simulations, spending optimization and conversational assistance into one interactive workspace. It is a portfolio and research prototype, not a banking service or financial advisory product.

## Platform showcase

### 01 / Financial workspace

A unified entry point for selecting a financial profile and analysis period, with interactive visualization.

<img src="screenshots/02-financial-workspace.png" alt="Financial workspace" width="100%" />

### 02 / Spending Overview

Explore category-level expenditure, transaction activity and spending patterns through interactive financial visualizations.

<img src="screenshots/03-spending-overview.png" alt="Spending overview" width="100%" />

### 03 / Spending DNA

Understand monthly spending behavior through engineered financial features, category concentration and K-Means segmentation.

<img src="screenshots/05-spending-insights.png" alt="Spending insights" width="100%" />

### 04 / Financial Future Planner

Explore historical and personalized what-if scenarios by adjusting income and expenses. Simulations illustrate hypothetical outcomes rather than guaranteed predictions.

<img src="screenshots/06-future-planner.png" alt="Financial future planner" width="100%" />

### 05 / Transaction Detective

Review potential mismatches between transaction descriptions and recorded categories. Accept or reject suggested corrections without modifying the original dataset.

<img src="screenshots/07-transaction-review.png" alt="Transaction review" width="100%" />

### 06 / Smart Spending Planner

Explore expense reduction strategies using financial targets, spending preferences, protected categories and reduction limits.

<img src="screenshots/08-smart-spending-planner.png" alt="Smart spending planner" width="100%" />

### 07 / AI Financial Assistant

Ask contextual financial questions and explore follow-up insights using a deterministic financial engine with optional local LLM assistance through Ollama.

<img src="screenshots/09-ai-copilot.png" alt="AI financial assistant" width="100%" />

---

## System architecture

High-level logical view of the application components.

```mermaid
flowchart TD
    U[Financial workspace] --> F[React / Vite frontend]
    F --> A[FastAPI REST API]
    A --> B[Financial analytics]
    A --> C[Spending DNA]
    A --> D[Scenario simulation]
    A --> E[Transaction review]
    A --> G[Spending optimizer]
    A --> H[AI Copilot]
    B --> I[Data and model layer]
    C --> I
    D --> I
    E --> I
    G --> I
    H --> I
    H -. Optional .-> O[Local Ollama]
    I --> J[CSV datasets]
    I --> K[Joblib model artifacts]
```

## Data engineering

**Source:** [BudgetWise Personal Finance Dataset](https://www.kaggle.com/datasets/mohammedarfathr/budgetwise-personal-finance-dataset) by Mohammed Arfath R.

| Dataset characteristic | Value |
| --- | ---: |
| Original source records | 15,000 |
| Additional synthetic records | 35,000 |
| Master dataset records | 50,000 |
| User profiles | 350 |
| Attributes | 39 |

The source is described as synthetic and includes intentional data-quality challenges. Additional synthetic records expand the dataset for analytical experimentation. Financial analysis uses original source records to avoid double-counting synthetic subdivisions.

```mermaid
flowchart LR
    A[Raw records] --> B[Cleaning and validation]
    B --> C[Original cleaned data]
    C --> D[Financial analytics]
    C --> E[Synthetic expansion]
    E --> F[Master dataset]
    C --> G[Behavioral features]
```

Processing includes date standardization, amount parsing, currency validation, missing-value analysis, category normalization, duplicate and identifier conflict handling, financial eligibility validation, synthetic expansion and feature engineering.

Dataset attribution is retained here. Confirm the source's stated CC0 1.0 license and redistribution permissions before public release.

## Machine learning

### Spending behavior segmentation

K-Means clustering identifies descriptive monthly spending patterns using 11 engineered behavioral features.

| Evaluation measure | Result |
| --- | ---: |
| Clusters | 3 |
| Monthly observations | 2,813 |
| Training observations | 2,246 |
| Testing observations | 567 |
| Test silhouette score | 0.2508 |
| Mean stability ARI | 0.9996 |

**Interpretation:** High measured stability does not imply strong cluster separation. The silhouette score indicates modest separation; clusters describe observed behavior rather than permanent financial personality types.

### Forecasting research

An exploratory forecasting experiment compared statistical baselines with an ML approach using 697 test observations across 147 existing users in future calendar periods.

| Model | MAE | RMSE | WAPE |
| --- | ---: | ---: | ---: |
| Training Median | **8,071.65** | 13,026.23 | **63.34%** |
| 3-Month Median | 9,211.02 | 13,530.13 | 72.28% |
| Absolute Error ML | 8,171.63 | **13,000.93** | 64.12% |

The Training Median was selected as the primary baseline because it achieved the lowest test MAE. The experimental ML approach did not improve MAE, despite a slightly lower RMSE. Errors remain substantial, so this experiment should not be interpreted as reliable financial prediction.

[View evaluation artifact](models/forecast_evaluation.json)

## AI Copilot

The assistant combines contextual financial queries with deterministic calculations and optional Ollama integration. The frontend supplies the selected user, month, question, conversation context and AI preference to the backend. Local generative AI is optional rather than a requirement for every financial query.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Motion, Lucide |
| Visualization | Three.js, React Three Fiber, Drei, Recharts |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Data science | Pandas, NumPy, SciPy, Scikit-learn |
| Model artifacts | Joblib |
| Generative AI | Ollama (optional) |

## Getting started

Prerequisites: Python, Node.js and npm. Use versions compatible with the pinned dependencies in the repository. Ollama is optional.

```bash
git clone https://github.com/namrataamali/FinSight-AI.git
cd FinSight-AI
python -m pip install -r requirements.txt
```

**Terminal 1 — backend** (proposed launch command; verify locally):

```bash
python -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000
```

**Terminal 2 — frontend:**

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. The frontend defaults to `http://127.0.0.1:8000` for API requests. Set `VITE_API_URL` if using a different backend address.

Backend health endpoint: `http://127.0.0.1:8000/api/health`.

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/dataset` | Dataset information |
| GET | `/api/users` | Available profiles |
| GET | `/api/finance/{userId}/{month}` | Financial summary |
| GET | `/api/spending-dna/{userId}/{month}` | Behavioral analysis |
| POST | `/api/time-machine/personal` | Personal scenario |
| POST | `/api/time-machine/historical` | Historical scenario |
| POST | `/api/transaction-detective/review` | Review decisions |
| POST | `/api/spending-optimizer/optimize` | Spending optimization |
| POST | `/api/copilot/chat` | Contextual assistance |

## Repository structure

```text
FinSight-AI/
├── backend/                 # API and financial intelligence engines
├── frontend/                # React application and visualizations
├── data/                    # Original and synthetic datasets
├── models/                  # Model artifacts and evaluation
├── screenshots/             # Application showcase
├── 01_Data_Exploration.ipynb  # Data exploration
├── requirements.txt         # Python dependencies
└── README.md
```

## Limitations and responsible use

- Synthetic data does not necessarily represent real-world financial behavior.
- Recorded expenses may not capture a user's complete spending history.
- Clustering results are descriptive, with modest separation.
- Forecasting errors remain substantial; scenarios are hypothetical.
- Transaction review suggestions require human judgment.
- Generative AI responses may be imperfect and should be checked against financial evidence.
- This project is intended for educational and analytical exploration, not professional financial advice.

## Developer

**Namrata Mali** — Data Analytics, Machine Learning & Generative AI

[GitHub profile](https://github.com/namrataamali)

<div align="center">

**FinSight AI — Turning financial data into understanding.**

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:071820,100:087F70&height=100&section=footer" alt="" width="100%" />

</div>
