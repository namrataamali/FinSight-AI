const API_BASE = (
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");


// ==================================================
// 01 - Central API Request Handler
// ==================================================

async function request(endpoint, options = {}) {

  const response = await fetch(
    `${API_BASE}${endpoint}`,
    {
      ...options,

      headers: {
        Accept: "application/json",
        ...options.headers
      }
    }
  );

  if (!response.ok) {

    const error = await response.json().catch(
      () => ({})
    );

    let message = `API request failed: ${response.status}`;

    if (typeof error.detail === "string") {

      message = error.detail;

    } else if (Array.isArray(error.detail)) {

      message = error.detail.map(item => {

        const field = item.loc?.slice(1).join(".");

        return field
          ? `${field}: ${item.msg}`
          : item.msg;

      }).join("; ");
    }

    throw new Error(message);
  }

  return response.json();
}


// ==================================================
// 02 - System & Dataset
// ==================================================

export function getHealth(options = {}) {

  return request("/api/health", options);
}


export function getDatasetInfo(options = {}) {

  return request("/api/dataset", options);
}


// ==================================================
// 03 - Money Universe
// ==================================================

export function getUsers(options = {}) {

  return request("/api/users", options);
}


export function getMonths(userId, options = {}) {

  return request(
    `/api/users/${encodeURIComponent(userId)}/months`,
    options
  );
}


export function getFinancialSummary(
  userId,
  month,
  options = {}
) {

  return request(
    `/api/finance/${encodeURIComponent(userId)}/${encodeURIComponent(month)}`,
    options
  );
}


// ==================================================
// 04 - Spending DNA
// ==================================================

export function getSpendingDNA(
  userId,
  month,
  options = {}
) {

  return request(
    `/api/spending-dna/${encodeURIComponent(userId)}/${encodeURIComponent(month)}`,
    options
  );
}


// ==================================================
// 05 - Financial Time Machine
// ==================================================

export function simulatePersonalScenario(
  scenario,
  options = {}
) {

  return request(
    "/api/time-machine/personal",
    {
      ...options,

      method: "POST",

      headers: {
        ...options.headers,
        "Content-Type": "application/json"
      },

      body: JSON.stringify(scenario)
    }
  );
}


export function simulateHistoricalScenario(
  scenario,
  options = {}
) {

  return request(
    "/api/time-machine/historical",
    {
      ...options,

      method: "POST",

      headers: {
        ...options.headers,
        "Content-Type": "application/json"
      },

      body: JSON.stringify(scenario)
    }
  );
}


// ==================================================
// 06 - Transaction Detective
// ==================================================

export function getTransactionDetective(
  userId,
  month,
  options = {}
) {

  return request(
    `/api/transaction-detective/${encodeURIComponent(userId)}/${encodeURIComponent(month)}`,
    options
  );
}


export function submitTransactionReview(
  userId,
  month,
  decisions,
  options = {}
) {

  return request(
    "/api/transaction-detective/review",
    {
      ...options,

      method: "POST",

      headers: {
        ...options.headers,
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        user_id: userId,
        month,
        decisions
      })
    }
  );
}


// ==================================================
// 07 - Spending Optimizer
// ==================================================

export function getSpendingOptimizer(
  userId,
  month,
  options = {}
) {

  return request(
    `/api/spending-optimizer/${encodeURIComponent(userId)}/${encodeURIComponent(month)}`,
    options
  );
}


export function optimizeSpending(
  scenario,
  options = {}
) {

  return request(
    "/api/spending-optimizer/optimize",
    {
      ...options,

      method: "POST",

      headers: {
        ...options.headers,
        "Content-Type": "application/json"
      },

      body: JSON.stringify(scenario)
    }
  );
}


// ==================================================
// 08 - AI Copilot
// ==================================================

export function getCopilotStatus(options = {}) {

  return request(
    "/api/copilot/status",
    options
  );
}


export function getCopilotSuggestions(options = {}) {

  return request(
    "/api/copilot/suggestions",
    options
  );
}


export function sendCopilotMessage(
  userId,
  month,
  question,
  useAI = false,
  context = null,
  options = {}
) {

  return request(
    "/api/copilot/chat",
    {
      ...options,

      method: "POST",

      headers: {
        ...options.headers,
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        user_id: userId,
        month,
        question,
        use_ai: useAI,
        context
      })
    }
  );
}