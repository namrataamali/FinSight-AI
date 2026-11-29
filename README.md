\# FinSight AI — Personal Financial Intelligence Platform



An interactive financial analytics platform that transforms transaction records into spending insights, behavioral analysis, financial simulations and evidence-grounded financial assistance.



!\[FinSight AI](screenshots/01-home.png)



\## Project Overview



FinSight AI combines data analytics, machine learning, financial modeling and optional local generative AI within a unified financial intelligence platform.



The platform helps users understand spending patterns, identify potential transaction inconsistencies, explore alternative financial scenarios and make informed spending decisions.



\## Key Features



| Module | Functionality |

|---|---|

| Spending Overview | Interactive expense analysis and category-level insights |

| Spending Insights | K-Means clustering and spending behavior analysis |

| Financial Future Planner | Historical simulations and personalized budget scenarios |

| Transaction Review | Evidence-based category mismatch detection |

| Smart Spending Planner | Constraint-based expense reduction planning |

| AI Financial Assistant | Context-aware financial questions and optional local LLM assistance |



\## Platform Preview



\### 01 — Financial Workspace



!\[Financial Workspace](screenshots/02-financial-workspace.png)



\### 02 — Spending Overview



Explore financial activity through an interactive spending map, category breakdowns and transaction-level analysis.



!\[Spending Overview](screenshots/03-spending-overview.png)



\### 03 — Spending Insights



Identify monthly spending patterns using K-Means clustering, category concentration and behavioral features.



!\[Spending Insights](screenshots/05-spending-insights.png)



\### 04 — Financial Future Planner



Simulate changes in expenses and income to explore hypothetical financial outcomes across different planning horizons.



!\[Financial Future Planner](screenshots/06-future-planner.png)



\### 05 — Transaction Review



Identify potential inconsistencies between transaction descriptions and recorded categories. Users can review, accept or reject suggested corrections without modifying the original dataset.



!\[Transaction Review](screenshots/07-transaction-review.png)



\### 06 — Smart Spending Planner



Build customized expense reduction scenarios using spending preferences, protected categories, reduction limits and financial targets.



!\[Smart Spending Planner](screenshots/08-smart-spending-planner.png)



\### 07 — AI Financial Assistant



Ask financial questions, explore spending insights and perform contextual follow-up analysis through a deterministic financial engine with optional local Ollama integration.



!\[AI Financial Assistant](screenshots/09-ai-copilot.png)



\## Dataset \& Data Provenance



\*\*Source:\*\* \[BudgetWise Personal Finance Dataset](https://www.kaggle.com/datasets/mohammedarfathr/budgetwise-personal-finance-dataset)



\*\*Creator:\*\* Mohammed Arfath R



\*\*License:\*\* \[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)



| Dataset characteristic | Value |

|---|---:|

| Original source records | 15,000 |

| Additional synthetic records | 35,000 |

| Total master dataset records | 50,000 |

| Total user profiles | 350 |

| Dataset attributes | 39 |



The original source dataset is synthetic and intentionally contains data quality challenges. Additional synthetic records were generated to expand the dataset for analytical experimentation.



The application's financial analysis uses original source records to avoid double-counting synthetic subdivisions.



\## Data Processing Pipeline



\- Multi-format date standardization

\- Amount parsing and currency validation

\- Missing value analysis

\- Transaction category standardization

\- Duplicate and identifier conflict handling

\- Financial eligibility validation

\- Synthetic data expansion

\- Feature engineering and analytical aggregation



\## Machine Learning



\### Spending Behavior Segmentation



K-Means clustering identifies spending patterns using 11 engineered behavioral features.



| Evaluation metric | Result |

|---|---:|

| Clusters | 3 |

| Monthly observations | 2,813 |

| Training observations | 2,246 |

| Testing observations | 567 |

| Test silhouette score | 0.2508 |

| Mean stability ARI | 0.9996 |



The clustering demonstrates high measured stability but relatively modest cluster separation. Spending groups are descriptive patterns rather than permanent financial personality classifications.



\### Forecasting Experiment



An exploratory forecasting model was developed during experimentation

