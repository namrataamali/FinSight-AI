
import { useEffect, useRef, useState } from "react";

import {
  ArrowLeft,
  ArrowUpRight,
  Sparkles,
  BrainCircuit,
  Utensils,
  Car,
  GraduationCap,
  HeartPulse,
  House,
  Zap,
  Clapperboard,
  Send,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  ChartPie,
  ChevronRight,
  MessageSquare,
} from "lucide-react";

import {
  ResponsiveContainer,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line
} from "recharts";

import {
  getUsers,
  getMonths,
  getFinancialSummary,
  getCopilotStatus,
  getCopilotSuggestions,
  sendCopilotMessage
} from "../services/api";

import residenceImage from "../assets/financial-residence.webp";

import "./AICopilot.css";


// =====================================================
// 01 — CONFIGURATION
// =====================================================

const COLORS = [
  "#DDBB83",
  "#A79BCB",
  "#78BCA8",
  "#779BC6",
  "#C98F86",
  "#B7C58C",
  "#C69D70",
  "#84929F"
];

const HOTSPOTS = [
  {
    category: "Rent",
    label: "Residence",
    icon: House,
    x: 24,
    y: 24
  },
  {
    category: "Education",
    label: "Learning",
    icon: GraduationCap,
    x: 72,
    y: 25
  },
  {
    category: "Food",
    label: "Kitchen",
    icon: Utensils,
    x: 19,
    y: 57
  },
  {
    category: "Entertainment",
    label: "Lifestyle",
    icon: Clapperboard,
    x: 48,
    y: 62
  },
  {
    category: "Travel",
    label: "Mobility",
    icon: Car,
    x: 82,
    y: 68
  },
  {
    category: "Utilities",
    label: "Utilities",
    icon: Zap,
    x: 49,
    y: 39
  },
  {
    category: "Health",
    label: "Wellness",
    icon: HeartPulse,
    x: 19,
    y: 85
  }
];

const DEFAULT_QUESTIONS = [
  "Summarize my financial month",
  "What is my highest spending category?",
  "What is my recorded cash flow?",
  "What is my spending personality?",
  "Are there any category inconsistencies?",
  "How can I reduce my expenses by 10%?",
  "What if I reduce food expenses by 20%?",
  "What is an emergency fund?"
];

// =====================================================
// 02 — HELPERS
// =====================================================

function isNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function money(value) {
  if (!isNumber(value)) return "Unavailable";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(value);
}

function monthLabel(value) {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) {
    return value || "Select month";
  }

  const date = new Date(`${value}-01T00:00:00`);

  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });
}

function normalizeUsers(data) {
  const items = Array.isArray(data)
    ? data
    : data?.users || [];

  return [...new Set(
    items
      .map((item) =>
        typeof item === "string"
          ? item
          : item?.user_id || item?.id
      )
      .filter(Boolean)
  )];
}

function normalizeMonths(data) {
  const items = Array.isArray(data)
    ? data
    : data?.months || [];

  return [...new Set(
    items
      .map((item) =>
        typeof item === "string"
          ? item
          : item?.month || item?.value
      )
      .filter(
        (item) =>
          typeof item === "string" &&
          /^\d{4}-\d{2}$/.test(item)
      )
  )].sort().reverse();
}

function normalizeCategories(summary) {
  const source = summary?.category_breakdown;

  if (Array.isArray(source)) {
    return source
      .filter(
        (item) =>
          item?.category &&
          isNumber(item.amount) &&
          item.amount >= 0
      )
      .map((item) => ({
        category: item.category,
        amount: item.amount
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  if (source && typeof source === "object") {
    return Object.entries(source)
      .map(([category, value]) => ({
        category,
        amount:
          typeof value === "number"
            ? value
            : value?.amount
      }))
      .filter(
        (item) =>
          isNumber(item.amount) &&
          item.amount >= 0
      )
      .sort((a, b) => b.amount - a.amount);
  }

  return [];
}

function formatMetric(metric) {
  if (!isNumber(metric?.value)) {
    return "Unavailable";
  }

  if (metric.unit === "INR") {
    return money(metric.value);
  }

  if (
    metric.unit === "%" ||
    metric.unit === "percent"
  ) {
    return `${metric.value.toFixed(1)}%`;
  }

  return `${metric.value.toLocaleString("en-IN")}${
    metric.unit ? ` ${metric.unit}` : ""
  }`;
}


// =====================================================
// 03 — FINANCIAL METRIC
// =====================================================

function FinancialMetric({
  label,
  value,
  tone = "neutral"
}) {
  return (
    <div className={`fc-financial-metric fc-${tone}`}>
      <span>{label}</span>
      <strong>{money(value)}</strong>
    </div>
  );
}


// =====================================================
// 04 — RESPONSE VISUALIZATION
// =====================================================

function ResponseVisualization({ response }) {
  const visualization = response?.visualization;

  if (!visualization) return null;

  const metrics = Array.isArray(visualization.metrics)
    ? visualization.metrics
    : [];

  const chart = visualization.chart;

  const data = Array.isArray(chart?.data)
    ? chart.data
    : [];

  const transactions = Array.isArray(
    visualization.transactions
  )
    ? visualization.transactions
    : [];

  const categoryData = data.filter(
    (item) =>
      item?.category && isNumber(item.amount)
  );

  const reductionData = data.filter(
    (item) =>
      item?.category &&
      isNumber(item.proposed_reduction)
  );

  const scenarioData = data.filter(
    (item) =>
      isNumber(item.month) &&
      isNumber(item.cumulative_expense_reduction)
  );

  return (
    <section className="fc-response-visualization">

      <div className="fc-section-label">
        <ChartPie size={15} />
        {visualization.title || "Financial Analysis"}
      </div>

      {metrics.length > 0 && (
        <div className="fc-response-metrics">
          {metrics.map((metric, index) => (
            <div
              className="fc-response-metric"
              key={`${metric.label}-${index}`}
            >
              <span>{metric.label}</span>
              <strong>{formatMetric(metric)}</strong>
            </div>
          ))}
        </div>
      )}

      {["category_bar", "radar"].includes(chart?.type) &&
        categoryData.length > 0 && (
          <div className="fc-response-chart">

            <div className="fc-chart-caption">
              Recorded category expenses
            </div>

            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={categoryData}>
                <CartesianGrid
                  stroke="#ffffff16"
                  vertical={false}
                />
                <XAxis
                  dataKey="category"
                  stroke="#77808b"
                  tick={{ fontSize: 12, fill: "#cbd0d7" }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={55}
                />
                <YAxis
                  stroke="#77808b"
                  tick={{ fontSize: 12, fill: "#cbd0d7" }}
                  width={55}
                />
                <Tooltip
                  cursor={{ fill: "#d7b77f", fillOpacity: 0.08, stroke: "#d7b77f", strokeOpacity: 0.25 }}
                  itemStyle={{ color: "#f2eee5" }}
                  labelStyle={{ color: "#e4c18a", fontWeight: 600 }}
                  formatter={(value) => money(value)}
                  contentStyle={{
                    background: "#191d23",
                    border: "1px solid #c9aa7855",
                    borderRadius: 12,
                    color: "#ffffff"
                  }}
                />
                <Bar
                  dataKey="amount"
                  name="Recorded expenses"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={false}
                >
                  {categoryData.map((item, index) => (
                    <Cell
                      key={item.category}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

      {chart?.type === "reduction_opportunities" &&
        reductionData.length > 0 && (
          <div className="fc-response-chart">

            <div className="fc-chart-caption">
              Proposed monthly expense reductions
            </div>

            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={reductionData}>
                <CartesianGrid
                  stroke="#ffffff16"
                  vertical={false}
                />
                <XAxis
                  dataKey="category"
                  stroke="#77808b"
                  tick={{ fontSize: 12, fill: "#cbd0d7" }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={55}
                />
                <YAxis
                  stroke="#77808b"
                  tick={{ fontSize: 12, fill: "#cbd0d7" }}
                  width={55}
                />
                <Tooltip
                  cursor={{ fill: "#d7b77f", fillOpacity: 0.08, stroke: "#d7b77f", strokeOpacity: 0.25 }}
                  itemStyle={{ color: "#f2eee5" }}
                  labelStyle={{ color: "#e4c18a", fontWeight: 600 }}
                  formatter={(value) => money(value)}
                  contentStyle={{
                    background: "#191d23",
                    border: "1px solid #c9aa7855",
                    borderRadius: 12
                  }}
                />
                <Bar
                  dataKey="proposed_reduction"
                  name="Proposed reduction"
                  fill="#78BCA8"
                  radius={[5, 5, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

      {chart?.type === "scenario_timeline" &&
        scenarioData.length > 0 && (
          <div className="fc-response-chart">

            <div className="fc-chart-caption">
              Hypothetical cumulative expense reduction
            </div>

            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={scenarioData}>
                <CartesianGrid stroke="#ffffff16" />
                <XAxis
                  dataKey="month"
                  stroke="#77808b"
                  tick={{ fontSize: 12, fill: "#cbd0d7" }}
                />
                <YAxis
                  stroke="#77808b"
                  tick={{ fontSize: 12, fill: "#cbd0d7" }}
                  width={60}
                />
                <Tooltip
                  cursor={{ stroke: "#d7b77f", strokeOpacity: 0.45 }}
                  itemStyle={{ color: "#f2eee5" }}
                  labelStyle={{ color: "#e4c18a", fontWeight: 600 }}
                  formatter={(value) => money(value)}
                  labelFormatter={(value) => `Month ${value}`}
                  contentStyle={{
                    background: "#191d23",
                    border: "1px solid #c9aa7855",
                    borderRadius: 12
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="cumulative_expense_reduction"
                  name="Expense reduction"
                  stroke="#DDBB83"
                  strokeWidth={3}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

      {transactions.length > 0 && (
        <div className="fc-review-list">
          {transactions.map((item, index) => (
            <div
              className="fc-review-item"
              key={item.record_id || index}
            >
              <div>
                <strong>
                  {item.original_category} →{" "}
                  {item.suggested_category}
                </strong>

                <small>
                  {item.record_id} ·{" "}
                  {item.review_status || "Review required"}
                </small>
              </div>

              <strong>{money(item.amount)}</strong>
            </div>
          ))}
        </div>
      )}

    </section>
  );
}


// =====================================================
// 05 — ASSISTANT RESPONSE
// =====================================================

function AssistantResponse({ response }) {
  const warnings = Array.isArray(response?.warnings)
    ? response.warnings
    : [];

  const assumptions = Array.isArray(response?.assumptions)
    ? response.assumptions
    : [];

  const validation =
    response?.evidence_validation &&
    typeof response.evidence_validation === "object"
      ? Object.entries(response.evidence_validation)
      : [];

  return (
    <article className="fc-assistant-response">

      <div className="fc-assistant-identity">
        <div className="fc-assistant-avatar">
          <Sparkles size={17} />
        </div>

        <div>
          <strong>FinSight Intelligence</strong>
          <small>
            {response.llm_used
              ? "Financial engine + local AI"
              : "Financial intelligence engine"}
          </small>
        </div>
      </div>

      <div className="fc-answer">
        {response.answer || "No answer returned."}
      </div>

      {response.grounded_insight && (
        <div className="fc-grounded-insight">
          <Sparkles size={17} />

          <div>
            <strong>Intelligence insight</strong>
            <p>{response.grounded_insight}</p>
          </div>
        </div>
      )}

      <ResponseVisualization response={response} />

      {response.conversation?.context_used && (
        <div className="fc-context-note">
          <MessageSquare size={14} />
          Previous conversation context applied.
        </div>
      )}

      {response.ai_metadata?.fallback_reason && (
        <div className="fc-warning">
          <AlertCircle size={15} />
          <span>
            {response.ai_metadata.fallback_reason}
            {" "}The financial engine remains available.
          </span>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="fc-response-warnings">
          <strong>Important data limitations</strong>

          {warnings.map((warning, index) => (
            <p key={index}>{warning}</p>
          ))}
        </div>
      )}

      <details className="fc-evidence">
        <summary>Evidence & transparency</summary>

        <div className="fc-evidence-content">
          <p>
            Source:{" "}
            {response.source || "Not specified"}
          </p>

          <p>
            Generation mode:{" "}
            {response.generation_mode || "Not specified"}
          </p>

          <p>
            Dataset:{" "}
            {response.dataset_origin || "Not specified"}
          </p>

          {response.resolved_question && (
            <p>
              Interpreted question:{" "}
              {response.resolved_question}
            </p>
          )}

          {assumptions.map((item, index) => (
            <p key={index}>Assumption: {item}</p>
          ))}

          {validation.map(([key, value]) => (
            <div className="fc-validation-row" key={key}>
              <span>{key.replaceAll("_", " ")}</span>

              <strong>
                {value === true
                  ? "Passed"
                  : value === false
                  ? "Failed"
                  : String(value)}
              </strong>
            </div>
          ))}
        </div>
      </details>

    </article>
  );
}


// =====================================================
// 06 — MAIN COPILOT
// =====================================================

function FinancialOrbit({ groups, canAsk, onAsk }) {
  const [selected, setSelected] = useState(0);
  const active = groups[selected] || groups[0];
  const icons = [House, ChartPie, BrainCircuit, RotateCcw, ShieldCheck, Zap, GraduationCap];
  if (!active) return null;
  return (
    <div className="fc-orbit-layout">
      <div className="fc-orbit-stage" aria-label="Financial topics">
        <div className="fc-orbit-ring" aria-hidden="true" />
        <div className="fc-orbit-core"><BrainCircuit size={30}/><strong>FinSight AI</strong><small>Knowledge Hub</small></div>
        {groups.map((group, index) => {
          const angle = index * 2 * Math.PI / groups.length - Math.PI / 2;
          const Icon = icons[index % icons.length];
          return <button type="button" key={group.id || index}
            className={`fc-orbit-node ${active === group ? "is-active" : ""}`}
            style={{left: `${50 + 36 * Math.cos(angle)}%`, top: `${50 + 36 * Math.sin(angle)}%`}}
            aria-pressed={active === group} onClick={() => setSelected(index)}>
            <Icon size={23}/><span>{group.title}</span>
          </button>;
        })}
      </div>
      <section className="fc-orbit-questions" aria-label="Selected topic questions">
        <small>SELECTED TOPIC</small><h3>{active.title}</h3><p>{active.description}</p>
        {(Array.isArray(active.questions) ? active.questions : []).map((item, index) => (
          <button type="button" key={`${item}-${index}`} disabled={!canAsk} onClick={() => onAsk(item)}>
            <span>{item}</span><ArrowUpRight size={17}/>
          </button>
        ))}
      </section>
    </div>
  );
}

export default function AICopilot({ onBack }) {

  const [users, setUsers] = useState([]);
  const [months, setMonths] = useState([]);

  const [userId, setUserId] = useState("U110");
  const [month, setMonth] = useState("");

  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [status, setStatus] = useState(null);
  const [suggestions, setSuggestions] = useState(
    DEFAULT_QUESTIONS
  );
  const [questionGroups, setQuestionGroups] = useState([]);

  const [useAI, setUseAI] = useState(false);
  const [question, setQuestion] = useState("");

  const [messages, setMessages] = useState([]);
  const [followups, setFollowups] = useState([]);

  const [busy, setBusy] = useState(false);
  const [setupError, setSetupError] = useState("");
  const [monthError, setMonthError] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [chatError, setChatError] = useState("");

  const [failedQuestion, setFailedQuestion] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  const contextRef = useRef(null);
  const requestRef = useRef(null);
  const busyRef = useRef(false);
  const scopeRef = useRef(0);
  const chatRef = useRef(null);

  const categories = normalizeCategories(summary);

  const modelReady =
    status?.ollama?.status === "ready" &&
    status?.ollama?.model_available === true;

  const canAsk = Boolean(userId && month && summary && !summaryLoading && !busy);

  const totalExpenses = summary?.recorded_expenses;

  const activeCategory = categories.find(
    (item) => item.category === selectedCategory
  );


// =====================================================
// 07 — LOAD USERS AND SUGGESTIONS
// =====================================================

  useEffect(() => {
    const controller = new AbortController();

    async function initialize() {
      try {
        const result = await getUsers({
          signal: controller.signal
        });

        if (controller.signal.aborted) return;

        const availableUsers = normalizeUsers(result);

        setUsers(availableUsers);

        setUserId((previous) =>
          availableUsers.includes(previous)
            ? previous
            : availableUsers[0] || ""
        );

        if (!availableUsers.length) {
          setSetupError("No financial profiles are available.");
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setSetupError(
            error.message || "Unable to load financial profiles."
          );
        }
      }
    }

    async function loadSuggestions() {
      try {
        const result = await getCopilotSuggestions({
          signal: controller.signal
        });

        if (controller.signal.aborted) return;

        const items =
          result?.primary_questions ||
          result?.suggested_questions ||
          result?.questions;

        if (Array.isArray(items) && items.length) {
          setSuggestions(
            items.filter(
              (item) => typeof item === "string"
            )
          );
        }

        if (Array.isArray(result?.question_groups)) {
          setQuestionGroups(result.question_groups);
        }
      } catch (error) {
        // Local default questions remain available.
      }
    }

    initialize();
    loadSuggestions();

    return () => controller.abort();
  }, []);


// =====================================================
// 08 — LOCAL MODEL STATUS
// =====================================================

  useEffect(() => {
    const controller = new AbortController();

    let checking = false;

    async function checkStatus() {
      if (checking) return;

      checking = true;

      try {
        const result = await getCopilotStatus({
          signal: controller.signal
        });

        if (!controller.signal.aborted) {
          setStatus(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setStatus(null);
        }
      } finally {
        checking = false;
      }
    }

    checkStatus();

    const interval = setInterval(checkStatus, 20000);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, []);


// =====================================================
// 09 — LOAD AVAILABLE MONTHS
// =====================================================

  useEffect(() => {
    const controller = new AbortController();

    setMonths([]);
    setMonth("");
    setMonthError("");

    if (!userId || !users.includes(userId)) {
      return () => controller.abort();
    }

    async function loadMonths() {
      try {
        const result = await getMonths(userId, {
          signal: controller.signal
        });

        if (controller.signal.aborted) return;

        const availableMonths = normalizeMonths(result);

        setMonths(availableMonths);

        setMonth(
          availableMonths.includes("2021-07")
            ? "2021-07"
            : availableMonths[0] || ""
        );

        if (!availableMonths.length) {
          setMonthError(
            "No recorded months are available for this profile."
          );
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setMonthError(
            error.message || "Unable to load months."
          );
        }
      }
    }

    loadMonths();

    return () => controller.abort();

  }, [userId, users]);


// =====================================================
// 10 — LOAD FINANCIAL SUMMARY
// =====================================================

  useEffect(() => {
    const controller = new AbortController();

    setSummary(null);
    setSummaryError("");
    setSummaryLoading(false);

    if (!userId || !month) {
      return () => controller.abort();
    }

    setSummaryLoading(true);

    async function loadSummary() {
      try {
        const result = await getFinancialSummary(
          userId,
          month,
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setSummary(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setSummaryError(
            error.message || "Unable to load financial data."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setSummaryLoading(false);
        }
      }
    }

    loadSummary();

    return () => controller.abort();

  }, [userId, month]);


// =====================================================
// 11 — CONVERSATION MANAGEMENT
// =====================================================

  function resetConversation() {
    scopeRef.current += 1;

    requestRef.current?.abort();
    requestRef.current = null;

    contextRef.current = null;
    busyRef.current = false;

    setMessages([]);
    setFollowups([]);
    setQuestion("");
    setChatError("");
    setFailedQuestion("");
    setSelectedCategory("");
    setBusy(false);
  }

  useEffect(() => {
    resetConversation();
  }, [userId, month]);

  useEffect(() => {
    return () => {
      scopeRef.current += 1;
      requestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop =
        chatRef.current.scrollHeight;
    }
  }, [messages, busy, chatError]);


// =====================================================
// 12 — SEND QUESTION
// =====================================================

  async function askQuestion(text, retry = false) {
    const cleanQuestion = String(text || "").trim();

    if (
      !cleanQuestion ||
      cleanQuestion.length > 1000 ||
      !userId ||
      !month ||
      !summary ||
      summaryLoading ||
      busyRef.current
    ) {
      return;
    }

    const controller = new AbortController();
    const currentScope = scopeRef.current;

    requestRef.current = controller;
    busyRef.current = true;

    setBusy(true);
    setQuestion("");
    setChatError("");
    setFailedQuestion("");
    setFollowups([]);

    if (!retry) setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: cleanQuestion
      }
    ]);

    try {
      const response = await sendCopilotMessage(
        userId,
        month,
        cleanQuestion,
        useAI,
        contextRef.current,
        { signal: controller.signal }
      );

      if (
        controller.signal.aborted ||
        currentScope !== scopeRef.current
      ) {
        return;
      }

      contextRef.current =
        response?.conversation?.context || null;

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          response
        }
      ]);

      setFollowups(
        Array.isArray(response?.follow_up_questions)
          ? response.follow_up_questions.filter(
              (item) => typeof item === "string"
            )
          : []
      );

    } catch (error) {
      if (
        !controller.signal.aborted &&
        currentScope === scopeRef.current
      ) {
        setChatError(
          error.message || "Unable to process your question."
        );

        setFailedQuestion(cleanQuestion);
      }
    } finally {
      if (currentScope === scopeRef.current) {
        busyRef.current = false;
        requestRef.current = null;
        setBusy(false);
      }
    }
  }


// =====================================================
// 13 — INTERACTIVE RESIDENCE
// =====================================================

  function exploreCategory(category) {
    if (!canAsk) return;

    setSelectedCategory(category);

    askQuestion(
      `How much did I spend on ${category.toLowerCase()}?`
    );
  }

  function categoryAmount(category) {
    if (!summary) return null;

    const item = categories.find(
      (entry) => entry.category === category
    );

    if (item) return item.amount;

    const categoryTotal = categories.reduce(
      (total, entry) => total + entry.amount,
      0
    );

    if (
      isNumber(totalExpenses) &&
      Math.abs(categoryTotal - totalExpenses) < 0.01
    ) {
      return 0;
    }

    return null;
  }


// =====================================================
// 14 — PREMIUM INTERFACE
// =====================================================

  return (
    <main className="fc-experience">

      {/* TOP NAVIGATION */}

      <header className="fc-topbar">

        <div className="fc-brand-group">
          <button
            type="button"
            className="fc-back-button"
            onClick={onBack}
            aria-label="Return to home"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="fc-brand-mark">
            <BrainCircuit size={23} />
          </div>

          <div>
             <div className="fc-brand-name">
               AI <span>Copilot</span>
             </div>        
          <div className="fc-brand-caption">
              PERSONAL FINANCIAL INTELLIGENCE
            </div>
          </div>
        </div>

        <div className="fc-system-status">
          <span
            className={`fc-status-dot ${
              modelReady ? "fc-online" : ""
            }`}
          />

          {modelReady
            ? "Local AI ready"
            : status
            ? "Financial engine available"
            : "Checking connection / unavailable"}
        </div>

      </header>


      {/* EXPERIENCE HEADING */}

      <section className="fc-page-heading">
        <div>
          <div className="fc-eyebrow">
            <Sparkles size={13} />
            THE INTELLIGENCE RESIDENCE
          </div>

          <h1>
            AI Financial
            <em> Assistant</em>
          </h1>

          <p>
            Explore your recorded financial activity through
            an interactive architectural experience.
          </p>
        </div>

        <div className="fc-scope-controls">

          <label>
            Financial profile
            <select
              value={userId}
              onChange={(event) => {
                resetConversation();
                setSummary(null);
                setMonth("");
                setUserId(event.target.value);
              }}
            >
              {!users.length && (
                <option value={userId}>
                  Loading profiles...
                </option>
              )}

              {users.map((user) => (
                <option key={user} value={user}>
                  {user}
                </option>
              ))}
            </select>
          </label>

          <label>
            Recorded period
            <select
              value={month}
              disabled={!months.length}
              onChange={(event) => {
                resetConversation();
                setSummary(null);
                setMonth(event.target.value);
              }}
            >
              {!months.length && (
                <option value="">Select period</option>
              )}

              {months.map((item) => (
                <option key={item} value={item}>
                  {monthLabel(item)}
                </option>
              ))}
            </select>
          </label>

        </div>
      </section>

      {(setupError || monthError || summaryError) && (
        <div className="fc-warning" role="alert">
          <AlertCircle size={17} />
          {[setupError, monthError, summaryError]
            .filter(Boolean)
            .join(" ")}
        </div>
      )}


          <section className="fc-monthly-panel">

            <div className="fc-section-label">
              MONTHLY OVERVIEW
            </div>

            <h2>{monthLabel(month)}</h2>
            <div className="fc-metric-grid">

            <FinancialMetric
              label="Recorded income"
              value={summary?.recorded_income}
              tone="positive"
            />

            <FinancialMetric
              label="Recorded expenses"
              value={summary?.recorded_expenses}
              tone="gold"
            />

            <FinancialMetric
              label="Net recorded cash flow"
              value={summary?.net_recorded_cashflow}
              tone={
                isNumber(summary?.net_recorded_cashflow)
                  ? summary.net_recorded_cashflow < 0
                    ? "negative"
                    : "positive"
                  : "neutral"
              }
            />

            <FinancialMetric
              label="Savings-labeled outflows"
              value={summary?.savings_labeled_outflows}
            />

            </div>
            <p className="fc-data-note">
              Recorded transactions may not represent your
              complete finances. Savings-labeled outflows
              are not verified savings.
            </p>

          </section>



      {/* MAIN WORKSPACE */}

      <div className="fc-workspace">

        {/* CENTRAL RESIDENCE */}

        <section className="fc-central">

          <div className="fc-residence-panel">

            <div className="fc-panel-heading">
              <div>
                <div className="fc-section-label">
                  INTERACTIVE RESIDENCE
                </div>

                <h2>Your financial world</h2>
              </div>

              <div className="fc-period-tag">
                {monthLabel(month)}
              </div>
            </div>

            <div className="fc-residence-scene">

              <img
                className="fc-residence-image"
                src={residenceImage}
                alt="Modern architectural residence with illuminated rooms representing financial expense categories"
              />

              <div className="fc-scene-overlay" />

              <div className="fc-scene-label">
                <span className="fc-scene-dot" />
                INTERACTIVE FINANCIAL MAP
              </div>

              {HOTSPOTS.map((hotspot) => {
                const Icon = hotspot.icon;
                const amount = categoryAmount(
                  hotspot.category
                );

                return (
                  <button
                    type="button"
                    key={hotspot.category}
                    className={`fc-hotspot ${
                      selectedCategory === hotspot.category
                        ? "fc-hotspot-active"
                        : ""
                    }`}
                    style={{
                      "--hotspot-x": `${hotspot.x}%`,
                      "--hotspot-y": `${hotspot.y}%`
                    }}
                    disabled={!canAsk || !summary}
                    onClick={() =>
                      exploreCategory(hotspot.category)
                    }
                    aria-label={`Explore ${hotspot.category}: ${money(amount)}`}
                  >
                    <div className="fc-hotspot-icon">
                      <Icon size={15} />
                    </div>

                    <div className="fc-hotspot-text">
                      <small>{hotspot.category}</small>
                      <strong>
                        {summaryLoading
                          ? "Loading..."
                          : money(amount)}
                      </strong>
                    </div>

                    <ArrowUpRight
                      className="fc-hotspot-arrow"
                      size={12}
                    />
                  </button>
                );
              })}

              <div className="fc-scene-footer">
                Select a financial hotspot to explore its data.
              </div>

            </div>

            <div className="fc-residence-caption">
              <span>
                <ShieldCheck size={14} />
                Recorded financial data
              </span>

              <span>
                Architectural illustration
              </span>
            </div>

            {activeCategory && (
              <div className="fc-category-focus">
                <div>
                  <small>SELECTED CATEGORY</small>
                  <h3>{activeCategory.category}</h3>
                </div>

                <strong>{money(activeCategory.amount)}</strong>
              </div>
            )}

          </div>

        </section>


        {/* RIGHT INTELLIGENCE PANEL */}

        <aside className="fc-right-panel">

          {/* AI CONVERSATION */}

          <section className="fc-chat-panel">

            <header className="fc-chat-header">

              <div className="fc-chat-brand">
                <div className="fc-assistant-avatar">
                  <BrainCircuit size={22} />
                </div>

                <div>
                  <h2>AI Financial Assistant</h2>
                  <small>
                    Local financial engine · Optional Ollama AI
                  </small>
                </div>
              </div>

              <div className="fc-chat-tools">
          <label className="fc-ai-toggle">
            <input
              type="checkbox"
              checked={useAI}
              onChange={(event) =>
                setUseAI(event.target.checked)
              }
            />

            <span className="fc-toggle-track" />

            <span>
              <strong>Local AI</strong>
              <small>
                {useAI
                  ? "AI-assisted insights"
                  : "Financial engine only"}
              </small>
            </span>
          </label>

              <button
                type="button"
                className="fc-reset-button"
                onClick={resetConversation}
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw size={17} />
              </button>
              </div>

            </header>

            <div
              className="fc-chat-messages"
              ref={chatRef}
              role="log"
              aria-live="polite"
            >

              {messages.length === 0 && (
                <div className="fc-chat-welcome">

                  <div className="fc-intelligence-orb">
                    <Sparkles size={30} />
                  </div>

                  <div className="fc-section-label">
                    YOUR INTELLIGENCE COMPANION
                  </div>

                  <h3>
                    What would you like to understand?
                  </h3>

                  <p>
                    Explore your expenses, spending patterns
                    and hypothetical financial scenarios.
                  </p>

                  <div className="fc-starter-questions">
                    {suggestions.slice(0, 4).map((item) => (
                      <button
                        type="button"
                        key={item}
                        disabled={!canAsk}
                        onClick={() => askQuestion(item)}
                      >
                        {item}
                        <ArrowUpRight size={13} />
                      </button>
                    ))}
                  </div>

                </div>
              )}

              {messages.map((message, index) => (
                <div
                  className={`fc-message fc-message-${message.role}`}
                  key={index}
                >
                  {message.role === "user" ? (
                    <div className="fc-user-bubble">
                      {message.text}
                    </div>
                  ) : (
                    <AssistantResponse
                      response={message.response}
                    />
                  )}
                </div>
              ))}

              {busy && (
                <div className="fc-thinking">
                  <div className="fc-thinking-dots">
                    <span />
                    <span />
                    <span />
                  </div>

                  <span>Analyzing financial evidence...</span>
                </div>
              )}

              {chatError && (
                <div className="fc-warning" role="alert">
                  <AlertCircle size={16} />

                  <div>
                    <p>{chatError}</p>

                    {failedQuestion && (
                      <button
                        type="button"
                        disabled={!canAsk}
                        onClick={() =>
                          askQuestion(failedQuestion, true)
                        }
                      >
                        Retry question
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>

            {followups.length > 0 && (
              <div className="fc-followups">
                <small>CONTINUE EXPLORING</small>

                {followups.map((item, index) => (
                  <button
                    type="button"
                    key={`${item}-${index}`}
                    disabled={!canAsk}
                    onClick={() => askQuestion(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            <form
              className="fc-composer"
              onSubmit={(event) => {
                event.preventDefault();
                askQuestion(question);
              }}
            >
              <input
                type="text"
                value={question}
                maxLength={1000}
                aria-label="Ask a financial question"
                placeholder="Ask about your finances..."
                onChange={(event) =>
                  setQuestion(event.target.value)
                }
              />

              <button
                type="submit"
                disabled={!canAsk || !question.trim()}
                aria-label="Send question"
              >
                <Send size={18} />
              </button>
            </form>

            <p className="fc-chat-disclaimer">
              Financial analysis and educational guidance.
              Not personalized investment advice.
            </p>

          </section>

        </aside>

      </div>


      {/* INTELLIGENCE EXPLORER */}

      <section className="fc-explorer-panel">

        <div className="fc-panel-heading">
          <div>
            <div className="fc-section-label">
              QUESTION LIBRARY
            </div>

            <h2>Explore more possibilities</h2>
          </div>

          <Sparkles size={23} />
        </div>

        <div className="fc-quick-actions">
          {suggestions.slice(4).map((item, index) => (
            <button
              type="button"
              key={`${item}-${index}`}
              disabled={!canAsk}
              onClick={() => askQuestion(item)}
            >
              <span>{item}</span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>

        {questionGroups.length > 0 && (
          <details className="fc-question-library">
            <summary>Explore the complete question library</summary>

            <FinancialOrbit groups={questionGroups} canAsk={canAsk} onAsk={askQuestion} />
          </details>
        )}

      </section>


      {/* FOOTER */}

      <footer className="fc-footer">
        <span>
          FinSight AI — Personal Financial Intelligence Platform
        </span>

        <span>
          Local processing · Evidence-based analysis
        </span>
      </footer>

    </main>
  );
}
