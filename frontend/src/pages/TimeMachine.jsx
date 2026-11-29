import futureUtilities from "../assets/future-utilities.webp";
import futureAsset0 from "../assets/future-0.webp";
import futureAsset1 from "../assets/future-1.webp";
import futureAsset2 from "../assets/future-2.webp";
import futureAsset3 from "../assets/future-3.webp";
import futureAsset4 from "../assets/future-4.webp";
import futureAsset5 from "../assets/future-5.webp";
import futureAsset6 from "../assets/future-6.webp";
import futureAsset7 from "../assets/future-7.webp";
import futureAsset8 from "../assets/future-8.webp";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  History,
  Wallet,
  CalendarDays,
  UserRound,
  Clock,
  SlidersHorizontal,
  RotateCcw,
  Play,
  Info,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import {
  getUsers,
  getMonths,
  getFinancialSummary,
  simulatePersonalScenario,
  simulateHistoricalScenario,
} from "../services/api";

import "./TimeMachine.css";


// --------------------------------------------------
// 1. Configuration and formatting
// --------------------------------------------------

const PERSONAL_DEFAULTS = {
  monthly_income: 60000,
  fixed_expenses: 22000,
  essential_variable_expenses: 12000,
  discretionary_spending: 8000,
  savings_target_pct: 20,
  income_change: 5000,
  fixed_expense_change: 2000,
  essential_expense_change: -1000,
  discretionary_change: -2000,
  months: 12,
};

const BASELINE_FIELDS = [
  ["monthly_income", "Monthly income"],
  ["fixed_expenses", "Fixed expenses"],
  ["essential_variable_expenses", "Essential expenses"],
  ["discretionary_spending", "Discretionary spending"],
];

const CHANGE_FIELDS = [
  ["income_change", "Monthly income change"],
  ["fixed_expense_change", "Fixed expense change"],
  ["essential_expense_change", "Essential expense change"],
  ["discretionary_change", "Discretionary spending change"],
];

function money(value) {
  if (value === null || value === undefined) {
    return "Not recorded";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function signedMoney(value) {
  if (value === null || value === undefined) {
    return "Not available";
  }

  return `${value > 0 ? "+" : ""}${money(value)}`;
}

function monthLabel(value) {
  if (!value) return "";

  const [year, month] = value.split("-").map(Number);

  return new Date(year, month - 1, 1)
    .toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
}


// --------------------------------------------------
// 2. Reusable components
// --------------------------------------------------

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = "any",
  prefix = "₹",
}) {
  return (
    <label className="tm-number-field">
      <span>{label}</span>

      <div className="tm-number-input">
        <span>{prefix}</span>

        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          required
          onChange={(event) =>
            onChange(
              event.target.value === ""
                ? ""
                : Number(event.target.value)
            )
          }
        />
      </div>
    </label>
  );
}

function RangeField({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  suffix = "%",
}) {
  return (
    <label className="tm-range-field">
      <div className="tm-range-heading">
        <span>{label}</span>
        <strong>{value}{suffix}</strong>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) =>
          onChange(Number(event.target.value))
        }
      />

      <div className="tm-range-limits">
        <span>{min}{suffix}</span>
        <span>{max}{suffix}</span>
      </div>
    </label>
  );
}

const futureArt = {'landscape':futureAsset0,'Utilities':futureUtilities,'Entertainment':futureAsset1,'Travel':futureAsset2,'Food':futureAsset3,'Rent':futureAsset4,'Education':futureAsset5,'Health':futureAsset6,'original':futureAsset7,'adjusted':futureAsset8};

function FuturePaths({ baseline, scenario, months, historical = false }) {
  const valid = Number.isFinite(baseline) && Number.isFinite(scenario);
  const difference = valid ? (historical ? baseline - scenario : scenario - baseline) : null;
  return <section className="tm-paths" aria-label="Live scenario comparison">
    <h3>Your financial future</h3><p>Illustrative paths · estimated monthly {historical ? "expenses" : "income minus expenses"}</p>
    
    <div className="tm-path-values"><div><img className="future-coins" src={futureArt.original} alt=""/><span>Original plan</span><strong>{valid ? money(baseline) : "Not available"}</strong></div><div><img className="future-coins" src={futureArt.adjusted} alt=""/><span>Adjusted plan</span><strong>{valid ? money(scenario) : "Not available"}</strong></div></div>
    <div className="tm-path-impact" style={{color: difference == null ? '#a4a8b0' : difference >= 0 ? '#82c8b3' : '#efa49c'}} aria-live="polite"><span>Estimated {months}-month {historical ? "expense reduction" : "capacity change"}</span><strong>{difference == null ? "Not available" : signedMoney(difference * months)}</strong></div>
    <p className="studio-insight"><strong>Key insight</strong><br/>{valid ? `Your monthly ${historical ? "expense reduction" : "capacity change"} is ${signedMoney(difference)}.` : "Enter valid amounts to compare plans."}</p>
  </section>;
}

// --------------------------------------------------
// 3. Financial comparison
// --------------------------------------------------

function ComparisonTable({ result }) {

  const historical =
    result.mode === "historical_simulation";

  const fields = historical
    ? [
        ["recorded_income", "Income"],
        ["recorded_expenses", "Ordinary expenses"],
        ["savings_labeled_outflows", "Savings-labeled outflows"],
        ["total_outflows", "Total outflows"],
        ["recorded_difference", "Income minus expenses"],
        ["net_recorded_cashflow", "Net recorded cash flow"],
      ]
    : [
        ["income", "Monthly income"],
        ["fixed_expenses", "Fixed expenses"],
        ["essential_expenses", "Essential expenses"],
        ["discretionary_spending", "Discretionary spending"],
        ["total_spending", "Total spending"],
        ["net_capacity", "Net capacity"],
        ["desired_savings", "Desired savings"],
        ["affordable_savings", "Affordable savings"],
        ["remaining_after_savings", "Remaining after savings"],
      ];

  return (
    <section className="tm-panel">

      <div className="tm-panel-heading">
        <div>
          
          <h2>Monthly amounts</h2>
        </div>
        <ArrowRight size={23} />
      </div>

      <div className="transaction-table-wrapper">

        <table className="transaction-table tm-table">

          <thead>
            <tr>
              <th>Financial metric</th>
              <th>Original</th>
              <th>Adjusted</th>
              <th>Change</th>
            </tr>
          </thead>

          <tbody>
            {fields.map(([key, label]) => {

              const before = result.baseline[key];
              const after = result.scenario[key];

              const difference =
                before == null || after == null
                  ? null
                  : Math.round((after - before) * 100) / 100;

              return (
                <tr key={key}>
                  <td>{label}</td>
                  <td>{money(before)}</td>
                  <td>{money(after)}</td>
                  <td style={{color: difference == null || difference === 0 ? '#a4a8b0' : ['recorded_expenses','fixed_expenses','essential_expenses','discretionary_spending','total_spending'].includes(key) ? (difference < 0 ? '#82c8b3' : '#efa49c') : ['income','recorded_income','net_capacity','recorded_difference','net_recorded_cashflow','remaining_after_savings'].includes(key) ? (difference > 0 ? '#82c8b3' : '#efa49c') : '#f2eee5'}}>{signedMoney(difference)}</td>
                </tr>
              );
            })}
          </tbody>

        </table>
      </div>

    </section>
  );
}


// --------------------------------------------------
// 4. Interactive timeline
// --------------------------------------------------

function ScenarioTimeline({ result }) {

  const historical =
    result.mode === "historical_simulation";

  const baselineKey = historical
    ? "baseline_cumulative_expenses"
    : "baseline_capacity";

  const scenarioKey = historical
    ? "scenario_cumulative_expenses"
    : "scenario_capacity";

  const chartData = result.timeline.map((item) => ({
    month: item.month,
    baseline: item[baselineKey],
    scenario: item[scenarioKey],
  }));

  return (
    <section className="tm-panel">

      <div className="tm-panel-heading">

        <div>
          

          <h2>
            {historical
              ? "Cumulative spending"
              : "Cumulative financial capacity"}
          </h2>
        </div>

        <Clock size={24} />

      </div>

      <p className="tm-muted">
        Comparison over {result.months} months,
        assuming the same monthly conditions repeat.
      </p>

      <div className="tm-chart">

        <ResponsiveContainer width="100%" height={340}>

          <AreaChart
            data={chartData}
            margin={{
              top: 15,
              right: 20,
              left: 15,
              bottom: 10,
            }}
          >

            <defs>

              <linearGradient
                id="tmBaseline"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#c9aa78"
                  stopOpacity={0.25}
                />
                <stop
                  offset="100%"
                  stopColor="#c9aa78"
                  stopOpacity={0.01}
                />
              </linearGradient>

              <linearGradient
                id="tmScenario"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#82c8b3"
                  stopOpacity={0.4}
                />
                <stop
                  offset="100%"
                  stopColor="#82c8b3"
                  stopOpacity={0.01}
                />
              </linearGradient>

            </defs>

            <CartesianGrid
              stroke="#FFFFFF12"
              strokeDasharray="4 5"
            />

            <XAxis
              dataKey="month"
              stroke="#94A3B8"
              tick={{ fontSize: 11 }}
              tickFormatter={(value) => `M${value}`}
            />

            <YAxis
              stroke="#94A3B8"
              tick={{ fontSize: 11 }}
              width={75}
              tickFormatter={(value) =>
                new Intl.NumberFormat("en-IN", {
                  notation: "compact",
                  maximumFractionDigits: 1,
                }).format(value)
              }
            />

            <Tooltip
              formatter={(value) => money(value)}
              labelFormatter={(value) => `Month ${value}`}
              contentStyle={{
                background: "#111827",
                border: "1px solid #334155",
                borderRadius: 12,
                color: "#F8FAFC",
              }}
              labelStyle={{ color: "#F8FAFC" }}
            />

            <Legend />

            <Area
              type="linear"
              dataKey="baseline"
              name="Original plan"
              stroke="#c9aa78"
              strokeWidth={2}
              strokeDasharray="5 5"
              fill="url(#tmBaseline)"
              isAnimationActive={false}
            />

            <Area
              type="linear"
              dataKey="scenario"
              name="Adjusted plan"
              stroke="#82c8b3"
              strokeWidth={3}
              fill="url(#tmScenario)"
              isAnimationActive={false}
            />

          </AreaChart>

        </ResponsiveContainer>

      </div>

    </section>
  );
}


// --------------------------------------------------
// 5. Simulation results
// --------------------------------------------------

function SimulationResults({ result }) {

  const historical =
    result.mode === "historical_simulation";

  return (
    <motion.div
      className="tm-results"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >

      <div className="tm-results-heading">

        <div>
          
          <h2>Your simulated financial outcome</h2>
        </div>

        <span className="tm-success">
          <ShieldCheck size={16} />
          Scenario calculated
        </span>

      </div>

      <section className="tm-panel tm-milestones">
        <h2>Financial milestones</h2>
        <p className="tm-muted">{historical ? "Estimated cumulative expense reduction" : "Estimated additional financial capacity"}</p>
        <div className="tm-milestone-grid">
          {[...new Set([1,2,3,4].map(n => Math.ceil(result.months*n/4)))].map((month) => {
            const row = result.timeline.find(item => item.month === month);
            const before = row?.[historical ? "baseline_cumulative_expenses" : "baseline_capacity"];
            const after = row?.[historical ? "scenario_cumulative_expenses" : "scenario_capacity"];
            const delta = Number.isFinite(before) && Number.isFinite(after) ? (historical ? before-after : after-before) : null;
            return <div className="tm-milestone" key={month} style={{color:delta==null?'#a4a8b0':delta<0?'#efa49c':'#82c8b3'}}>
              <span>{month} {month===1?'month':'months'}</span>
              <svg viewBox="0 0 80 80" aria-hidden="true">{Array.from({length:Math.max(1,Math.round(month/result.months*8))},(_,i)=><g key={i}><rect x="16" y={66-i*7} width="48" height="7" rx="3" fill="#9e783f"/><ellipse cx="40" cy={66-i*7} rx="24" ry="5" fill="#d9b777" stroke="#f4dba8"/></g>)}</svg>
              <strong>{signedMoney(delta)}</strong>
            </div>;
          })}
        </div>
      </section>
      {!historical && <section className="tm-panel tm-outcome-note"><h2>Savings target assessment</h2><p>{result.scenario.remaining_after_savings < 0 ? "The adjusted budget has a shortfall." : result.scenario.affordable_savings >= result.scenario.desired_savings ? "The adjusted budget can accommodate your savings target." : "The adjusted budget cannot fully meet your savings target."}</p><span>Affordable monthly savings: {money(result.scenario.affordable_savings)} · Remaining after affordable savings: {money(result.scenario.remaining_after_savings)}</span></section>}

      <ScenarioTimeline result={result} />

      <details className="tm-detail"><summary>Explore detailed financial comparison</summary><ComparisonTable result={result} /></details>

      {historical && (

        <details className="tm-detail"><summary>Explore category calculations</summary><section className="tm-panel">

          <div className="tm-panel-heading">

            <div>
              
              <h2>Spending transformation</h2>
            </div>

            <SlidersHorizontal size={22} />

          </div>

          <div className="tm-category-results">

            {result.category_comparison.map((item) => (

              <div
                className="tm-category-result"
                key={item.category}
              >

                <div className="tm-category-result-heading">
                  <strong>{item.category}</strong>
                  <span>{item.reduction_pct}% reduction</span>
                </div>

                <div className="tm-comparison-bars">

                  <div className="tm-baseline-bar">
                    <span />
                  </div>

                  <div className="tm-scenario-bar">

                    <span
                      style={{
                        width: `${
                          item.baseline_amount > 0
                            ? item.scenario_amount /
                              item.baseline_amount * 100
                            : 0
                        }%`,
                      }}
                    />

                  </div>

                </div>

                <div className="tm-category-values">

                  <span>
                    Before: {money(item.baseline_amount)}
                  </span>

                  <span>
                    After: {money(item.scenario_amount)}
                  </span>

                </div>

              </div>

            ))}

          </div>

        </section></details>

      )}



    </motion.div>
  );
}


// --------------------------------------------------
// 6. Plan from recorded spending
// --------------------------------------------------

function HistoricalSimulator() {

  const [users, setUsers] = useState([]);
  const [months, setMonths] = useState([]);

  const [userId, setUserId] = useState("");
  const [month, setMonth] = useState("");

  const [summary, setSummary] = useState(null);

  const [reductions, setReductions] = useState({});
  const [incomeChange, setIncomeChange] = useState(0);
  const [horizon, setHorizon] = useState(12);

  const [result, setResult] = useState(null);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMonths, setLoadingMonths] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");


  // Load users

  useEffect(() => {

    const controller = new AbortController();

    getUsers({ signal: controller.signal })
      .then((data) => {

        if (controller.signal.aborted) return;

        setUsers(data.users);

        setUserId(
          data.users.includes("U110")
            ? "U110"
            : data.users[0] || ""
        );

      })
      .catch((err) => {

        if (!controller.signal.aborted) {
          setError(err.message);
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoadingUsers(false);
        }

      });

    return () => controller.abort();

  }, []);


  // Load available months

  useEffect(() => {

    if (!userId) return;

    const controller = new AbortController();

    setLoadingMonths(true);
    setLoadingSummary(false);
    setMonths([]);
    setMonth("");
    setSummary(null);
    setResult(null);
    setError("");

    getMonths(userId, {
      signal: controller.signal,
    })
      .then((data) => {

        if (controller.signal.aborted) return;

        setMonths(data.months);

        setMonth(
          userId === "U110" &&
          data.months.includes("2021-07")
            ? "2021-07"
            : data.months[0] || ""
        );

      })
      .catch((err) => {

        if (!controller.signal.aborted) {
          setError(err.message);
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoadingMonths(false);
        }

      });

    return () => controller.abort();

  }, [userId]);


  // Load financial baseline

  useEffect(() => {

    if (!userId || !month) return;

    const controller = new AbortController();

    setLoadingSummary(true);
    setSummary(null);
    setResult(null);
    setError("");

    getFinancialSummary(userId, month, {
      signal: controller.signal,
    })
      .then((data) => {

        if (controller.signal.aborted) return;

        setSummary(data);

        const initialReductions = {};

        data.category_breakdown.forEach((item) => {
          initialReductions[item.category] = 0;
        });

        if (
          userId === "U110" &&
          month === "2021-07" &&
          Object.hasOwn(initialReductions, "Entertainment")
        ) {
          initialReductions.Entertainment = 15;
        }

        setReductions(initialReductions);
        setIncomeChange(0);
        setHorizon(12);

      })
      .catch((err) => {

        if (!controller.signal.aborted) {
          setError(err.message);
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoadingSummary(false);
        }

      });

    return () => controller.abort();

  }, [userId, month]);


  const currentSummary =
    summary?.user_id === userId &&
    summary?.month === month
      ? summary
      : null;

  const loading =
    loadingUsers ||
    loadingMonths ||
    loadingSummary;


  function resetScenario() {

    const resetValues = {};

    currentSummary?.category_breakdown.forEach(
      (item) => {
        resetValues[item.category] = 0;
      }
    );

    setReductions(resetValues);
    setIncomeChange(0);
    setHorizon(12);
    setResult(null);
    setError("");

  }


  async function runSimulation(event) {

    event.preventDefault();

    if (!currentSummary || running) return;

    setRunning(true);
    setError("");
    setResult(null);

    try {

      if (
        incomeChange === "" ||
        !Number.isFinite(incomeChange)
      ) {
        throw new Error("Enter a valid income adjustment.");
      }

      const data = await simulateHistoricalScenario({
        user_id: userId,
        month,
        category_reductions: reductions,
        income_change: incomeChange,
        months: horizon,
      });

      setResult(data);

    } catch (err) {

      setError(err.message);

    } finally {

      setRunning(false);

    }

  }


  const estimatedReduction =
    currentSummary?.category_breakdown.reduce(
      (total, item) =>
        total +
        Math.round(
          item.amount *
          (reductions[item.category] || 0)
        ) / 100,
      0
    ) || 0;


  return (
    <>

      <form onSubmit={runSimulation}>

        <fieldset
          disabled={running}
          className="tm-fieldset"
        >

          <section className="tm-panel studio-records">

            <div className="tm-panel-heading">

              <div>
                
                <h2>Choose your financial records</h2>
              </div>

              <History size={24} />

            </div>

            <div className="studio-filter"><div className="tm-filter-grid">

              <label className="universe-filter">

                <span>
                  <UserRound size={16} />
                  User profile
                </span>

                <select
                  value={userId}
                  disabled={loadingUsers}
                  onChange={(event) => {

                    setMonth("");
                    setMonths([]);
                    setSummary(null);
                    setResult(null);
                    setUserId(event.target.value);

                  }}
                >

                  {users.map((user) => (
                    <option key={user} value={user}>
                      {user}
                    </option>
                  ))}

                </select>

              </label>

              <label className="universe-filter">

                <span>
                  <CalendarDays size={16} />
                  Historical month
                </span>

                <select
                  value={month}
                  disabled={loadingMonths || !months.length}
                  onChange={(event) => {

                    setSummary(null);
                    setResult(null);
                    setMonth(event.target.value);

                  }}
                >

                  {months.map((item) => (
                    <option key={item} value={item}>
                      {monthLabel(item)}
                    </option>
                  ))}

                </select>

              </label>

            </div></div>

            {currentSummary && (

              <div className="tm-baseline-grid">

                <div>
                  <span>Recorded income</span>
                  <strong>
                    {money(currentSummary.recorded_income)}
                  </strong>
                </div>

                <div>
                  <span>Recorded expenses</span>
                  <strong>
                    {money(currentSummary.recorded_expenses)}
                  </strong>
                </div>

                <div>
                  <span>Net recorded cash flow</span>
                  <strong>
                    {money(currentSummary.net_recorded_cashflow)}
                  </strong>
                </div>

              </div>

            )}

          </section>


          {loading && (

            <div className="universe-loading">

              <LoaderCircle
                className="tm-spinner"
                size={30}
              />

              Loading historical financial data...

            </div>

          )}


          {!loading && currentSummary && (

            <div className="tm-workspace">

              <section className="tm-panel">

                <div className="tm-panel-heading">

                  <div>
                    
                    <h2>Shape your spending</h2>
                  </div>

                  <SlidersHorizontal size={23} />

                </div>

                <p className="tm-muted">
                  Adjust recorded category expenses
                  to explore hypothetical alternatives.
                </p>

                <div className="tm-category-controls">

                  {currentSummary.category_breakdown.map(
                    (item) => (

                      <div
                        className="tm-category-control studio-category" key={item.category} style={{'--category':({Entertainment:'#c3a5e8',Travel:'#82c8b3',Utilities:'#e6bd71',Education:'#91b7ed',Food:'#e7a07c',Rent:'#a6b6ce',Health:'#e49caf'})[item.category] || '#c9aa78'}}>

                        <div className="future-category-art" aria-hidden="true">{futureArt[item.category] ? <img src={futureArt[item.category]} alt=""/> : <Wallet size={38}/>}</div><RangeField
                          label={item.category}
                          value={reductions[item.category] || 0}
                          onChange={(value) => {

                            setReductions((previous) => ({
                              ...previous,
                              [item.category]: value,
                            }));

                            setResult(null);
                            setError("");

                          }}
                        />

                        <div className="tm-category-values">

                          <span>
                            Original: {money(item.amount)}
                          </span>

                          <span>
                            Adjusted: {money(item.amount - 
                                Math.round(
                                  item.amount *
                                  (reductions[item.category] || 0)
                                ) / 100
                              )
                            }
                          </span>

                        </div>

                      </div>

                    )
                  )}

                  {!currentSummary.category_breakdown.length && (

                    <p className="tm-muted">
                      No ordinary expense categories
                      were recorded for this month.
                    </p>

                  )}

                </div>

              </section>


              <section className="tm-panel tm-control-panel">

                <div className="tm-panel-heading">

                  <div>
                    
                    <h2>Plan your scenario</h2>
                  </div>

                  <Clock size={24} />

                </div>

                {currentSummary.income_observed ? (

                  <NumberField
                    label="Monthly income change"
                    value={incomeChange}
                    min={-currentSummary.recorded_income}
                    onChange={(value) => {
                      setIncomeChange(value);
                      setResult(null);
                      setError("");
                    }}
                  />

                ) : (

                  <div className="tm-disclaimer">
                    <Info size={18} />
                    Income adjustments are unavailable
                    because no income was recorded.
                  </div>

                )}

                <RangeField
                  label="Planning duration"
                  value={horizon}
                  min={1}
                  max={60}
                  suffix=" months"
                  onChange={(value) => {
                    setHorizon(value);
                    setResult(null);
                    setError("");
                  }}
                />

                

                <div className="studio-duration">{[3,6,12,36,60].map(m=><button type="button" key={m} aria-pressed={horizon===m} onClick={()=>{setHorizon(m);setResult(null);setError("");}}>{m<12?`${m}M`:`${m/12}Y`}</button>)}</div><FuturePaths baseline={currentSummary.recorded_expenses} scenario={currentSummary.recorded_expenses - estimatedReduction} months={horizon} historical />

                <button
                  type="submit"
                  className="tm-run-button"
                  disabled={running}
                >

                  {running
                    ? <LoaderCircle className="tm-spinner" size={20} />
                    : <Play size={19} />
                  }

                  {running
                    ? "Simulating..."
                    : "Compare financial paths"
                  }

                </button>

                <button
                  type="button"
                  className="tm-reset-button"
                  onClick={resetScenario}
                >
                  <RotateCcw size={17} />
                  Reset adjustments
                </button>

                <div className="tm-disclaimer">
                  <ShieldCheck size={18} />
                  Original transactions remain unchanged.
                </div>

              </section>

            </div>

          )}

        </fieldset>

      </form>

      {error && (

        <div className="universe-error">
          <Info size={22} />
          {error}
        </div>

      )}

      {result && <SimulationResults result={result} />}

    </>
  );

}


// --------------------------------------------------
// 7. Build your own budget
// --------------------------------------------------

function PersonalPlanningLab() {

  const [form, setForm] = useState({
    ...PERSONAL_DEFAULTS,
  });

  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");


  function updateField(key, value) {

    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setResult(null);
    setError("");

  }


  function resetForm() {

    setForm({ ...PERSONAL_DEFAULTS });
    setResult(null);
    setError("");

  }


  async function runSimulation(event) {

    event.preventDefault();

    if (running) return;

    setRunning(true);
    setError("");
    setResult(null);

    try {

      if (
        Object.values(form).some(
          (value) =>
            value === "" ||
            !Number.isFinite(value)
        )
      ) {
        throw new Error(
          "Please enter valid values in every field."
        );
      }

      const data = await simulatePersonalScenario(form);

      setResult(data);

    } catch (err) {

      setError(err.message);

    } finally {

      setRunning(false);

    }

  }


  const validPreview = Object.values(form).every(
    (value) => value !== "" && Number.isFinite(value)
  );

  const baselineCapacity =
    Number(form.monthly_income) -
    Number(form.fixed_expenses) -
    Number(form.essential_variable_expenses) -
    Number(form.discretionary_spending);

  const monthlyImprovement =
    Number(form.income_change) -
    Number(form.fixed_expense_change) -
    Number(form.essential_expense_change) -
    Number(form.discretionary_change);


  return (
    <>

      <form onSubmit={runSimulation}>

        <fieldset
          className="tm-fieldset"
          disabled={running}
        >

          <div className="tm-workspace tm-personal-workspace">

            <section className="tm-panel">

              <div className="tm-panel-heading">

                <div>
                  
                  <h2>Your monthly budget</h2>
                </div>

                <Wallet size={23} />

              </div>

              <div className="tm-form-grid">

                {BASELINE_FIELDS.map(([key, label], index) => (

                  <div className="tm-budget-input-card" key={key}><div className="tm-budget-art">{index===0 ? <Wallet size={36}/> : <img alt="" src={[null,futureAsset4,futureAsset3,futureAsset1][index]}/>}</div><NumberField
                    label={label}
                    value={form[key]}
                    min={key === "monthly_income" ? 0.01 : 0}
                    onChange={(value) =>
                      updateField(key, value)
                    }
                  /></div>

                ))}

              </div>

              <RangeField
                label="Savings target"
                value={form.savings_target_pct}
                onChange={(value) =>
                  updateField("savings_target_pct", value)
                }
              />

              <div className="tm-budget-chart">
  <h3>Monthly budget distribution</h3>
  {validPreview && form.monthly_income > 0 && BASELINE_FIELDS.slice(1).every(([key]) => form[key] >= 0) ? <>
    <div className="tm-budget-distribution"><div className="tm-budget-ring" style={{background: `conic-gradient(#c9aa78 0% ${100*form.fixed_expenses/Math.max(form.monthly_income,form.monthly_income-baselineCapacity)}%, #91b7ed 0% ${100*(form.fixed_expenses+form.essential_variable_expenses)/Math.max(form.monthly_income,form.monthly_income-baselineCapacity)}%, #c3a5e8 0% ${100*(form.monthly_income-baselineCapacity)/Math.max(form.monthly_income,form.monthly_income-baselineCapacity)}%, #82c8b3 0% 100%)`}}><div><small>Monthly income</small><strong>{money(form.monthly_income)}</strong></div></div>
    <div className="tm-budget-legend-group">{[["Fixed expenses",form.fixed_expenses,"#c9aa78"],["Essential expenses",form.essential_variable_expenses,"#91b7ed"],["Discretionary",form.discretionary_spending,"#c3a5e8"],[baselineCapacity<0?"Budget shortfall":"Available capacity",Math.abs(baselineCapacity),baselineCapacity<0?"#efa49c":"#82c8b3"]].map(([label,value,color])=><div className="tm-budget-legend" key={label}><i style={{background:color}}/><span>{label}</span><strong>{money(value)}</strong></div>)}
    </div></div><div className="tm-budget-target"><div className="tm-savings-progress"><span>Savings target coverage</span><strong>{form.savings_target_pct===0?"No target set":`${Math.round(100*Math.min(1,Math.max(0,baselineCapacity)/(form.monthly_income*form.savings_target_pct/100)))}% affordable`}</strong><div><i style={{width:`${form.savings_target_pct===0?0:100*Math.min(1,Math.max(0,baselineCapacity)/(form.monthly_income*form.savings_target_pct/100))}%`}}/></div></div><div>Target amount <strong>{money(form.monthly_income*form.savings_target_pct/100)}</strong></div><div>Affordable savings <strong>{money(Math.min(Math.max(0,baselineCapacity),form.monthly_income*form.savings_target_pct/100))}</strong></div><div>Capacity after target <strong>{money(baselineCapacity-form.monthly_income*form.savings_target_pct/100)}</strong></div></div>
    {baselineCapacity<0 && <p className="tm-muted">Expenses exceed income; chart proportions use total expenses.</p>}
  </> : <p>Enter valid budget amounts to see your breakdown.</p>}
</div>

            </section>


            <section className="tm-panel">

              <div className="tm-panel-heading">

                <div>
                  
                  <h2>Scenario adjustments</h2>
                </div>

                <Sparkles size={23} />

              </div>

              <p className="tm-muted">
                Enter changes in rupees, not percentages. Positive amounts increase a value.
                Negative amounts reduce it.
              </p>

              <div className="tm-form-grid">

                {CHANGE_FIELDS.map(([key, label]) => (

                  <NumberField
                    key={key}
                    label={label}
                    value={form[key]}
                    onChange={(value) =>
                      updateField(key, value)
                    }
                  />

                ))}

              </div>

              <RangeField
                label="Planning duration"
                value={form.months}
                min={1}
                max={60}
                suffix=" months"
                onChange={(value) =>
                  updateField("months", value)
                }
              />

              <div className="tm-personal-presets">{[[3,"3M"],[6,"6M"],[12,"1Y"],[36,"3Y"],[60,"5Y"]].map(([n,label])=><button type="button" key={n} aria-pressed={form.months===n} onClick={()=>updateField("months",n)}>{label}</button>)}</div>


              <section className="tm-budget-comparison">
<h3>How your budget changes</h3>
{validPreview && BASELINE_FIELDS.every(([key])=>form[key]>=0) && form.monthly_income>0 && [form.monthly_income+form.income_change,form.fixed_expenses+form.fixed_expense_change,form.essential_variable_expenses+form.essential_expense_change,form.discretionary_spending+form.discretionary_change].every(v=>v>=0) ? (()=>{
const rows=[["Monthly income",form.monthly_income,form.monthly_income+form.income_change],["Fixed expenses",form.fixed_expenses,form.fixed_expenses+form.fixed_expense_change],["Essential expenses",form.essential_variable_expenses,form.essential_variable_expenses+form.essential_expense_change],["Discretionary",form.discretionary_spending,form.discretionary_spending+form.discretionary_change]];
const max=Math.max(1,...rows.flatMap(r=>r.slice(1)));
return <><div className="tm-budget-key"><span>Original</span><span>Adjusted</span></div>{rows.map(([label,before,after])=><div className="tm-budget-compare-row" key={label}><div className="tm-budget-row-title"><strong>{label}</strong><span style={{color: after===before ? '#a4a8b0' : (label==='Monthly income' ? after>before : after<before) ? '#82c8b3' : '#efa49c'}}>{before===0 ? (after===0 ? '0%' : 'New amount') : `${after>before?'+':''}${((after-before)/before*100).toFixed(1)}%`}</span></div>{[before,after].map((v,i)=><div className={'tm-budget-bar bar-'+i} key={i}><div><i style={{width:`${100*v/max}%`}}/></div><span>{money(v)}</span></div>)}</div>)}</>;
})() : <p className="tm-muted">Enter valid non-negative original and adjusted budget amounts.</p>}
</section></section>

          </div>

        <section className="tm-panel tm-personal-future"><FuturePaths baseline={validPreview ? baselineCapacity : null} scenario={validPreview ? baselineCapacity + monthlyImprovement : null} months={form.months} />

              <button
                type="submit"
                className="tm-run-button"
                disabled={running}
              >

                {running
                  ? <LoaderCircle className="tm-spinner" size={20} />
                  : <Play size={19} />
                }

                {running
                  ? "Simulating..."
                  : "Compare financial paths"
                }

              </button>

              <button
                type="button"
                className="tm-reset-button"
                onClick={resetForm}
              >
                <RotateCcw size={17} />
                Restore example budget
              </button>

            </section>
</fieldset>

      </form>

      {error && (

        <div className="universe-error">
          <Info size={22} />
          {error}
        </div>

      )}

      {result && <SimulationResults result={result} />}

    </>
  );

}


// --------------------------------------------------
// 8. Main Time Machine page
// --------------------------------------------------

export default function TimeMachine({ onBack }) {

  const [mode, setMode] = useState("historical");

  return (

    <motion.main
      className="money-universe-page time-machine-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >

      <div className="universe-header studio-header">

        <button
          type="button"
          className="back-button"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Back to workspace
        </button>

        <div className="universe-heading">

          

          <h1>
            Financial <span>Future Planner</span>
          </h1>

          <p>
            Explore possible financial outcomes.
            Change the assumptions, compare outcomes,
            and understand the potential impact of
            your decisions.
          </p>

        </div>

      </div>


      <div className="studio-top">
      {/* Simulation mode selection */}

      <div className="tm-mode-grid">

        <button
          type="button"
          className={
            mode === "historical"
              ? "tm-mode-card active"
              : "tm-mode-card"
          }
          aria-pressed={mode === "historical"}
          onClick={() => setMode("historical")}
        >

          <History size={27} />

          <div>

            

            <h3>Plan from recorded spending</h3>

            <p>
              Explore alternative outcomes using
              recorded transaction data.
            </p>

          </div>

          <ArrowRight size={20} />

        </button>


        <button
          type="button"
          className={
            mode === "personal"
              ? "tm-mode-card active"
              : "tm-mode-card"
          }
          aria-pressed={mode === "personal"}
          onClick={() => setMode("personal")}
        >

          <Wallet size={27} />

          <div>

            

            <h3>Build your own budget</h3>

            <p>
              Build a custom budget and simulate
              changes to income and expenses.
            </p>

          </div>

          <ArrowRight size={20} />

        </button>

      </div>


      <div className="tm-hero-art"><img src={futureArt.landscape} alt="Illustrative branching financial paths"/></div></div>
      {mode === "historical"
        ? <HistoricalSimulator />
        : <PersonalPlanningLab />
      }


      <div className="tm-disclaimer tm-page-disclaimer">

        <Info size={20} />

        <p>
          <strong>Understanding your financial projections</strong><br/>
          These projections illustrate possible outcomes under repeated monthly assumptions. Recorded data may be incomplete. Savings-labeled outflows are not verified savings. Results do not guarantee savings, future income, investment returns or bank balances.
        </p>

      </div>

    </motion.main>

  );

}
