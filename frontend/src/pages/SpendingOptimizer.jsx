import reductionArt from "../assets/spending-reduction.webp";
import plannerHero from "../assets/spending-planner.webp";
import { useEffect, useState, useRef } from "react";

import { motion } from "motion/react";

import {
  ArrowLeft,
  Sparkles,
  Target,
  ShieldCheck,
  TrendingDown,
  CalendarDays,
  Wallet,
  LockKeyhole,
  SlidersHorizontal,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  LoaderCircle,
  ArrowRight,
  Activity, House, Utensils, Car, Clapperboard, GraduationCap, HeartPulse, Zap
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

import {
  getUsers,
  getMonths,
  getSpendingOptimizer,
  optimizeSpending
} from "../services/api";

import "./SpendingOptimizer.css";


// ==================================================
// 01 — Formatting Utilities
// ==================================================

function money(value) {

  if (value === null || value === undefined) {
    return "Not available";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(Number(value)) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(value);
}


function compactMoney(value) {

  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(value);
}


function formatMonth(value) {

  if (!value) return "";

  const [year, month] = value.split("-");

  return new Date(
    Number(year),
    Number(month) - 1,
    1
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric"
  });
}


// ==================================================
// 02 — Metric Component
// ==================================================

function OptimizerMetric({
  icon: Icon,
  label,
  value,
  description,
  color
}) {

  return (

    <motion.div
      className="so-metric"
      style={{ "--so-accent": color }}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
    >

      <div className="so-metric-icon">
        <Icon size={21} />
      </div>

      <span className="so-metric-label">
        {label}
      </span>

      <strong>{value}</strong>

      <small>{description}</small>

    </motion.div>
  );
}


// ==================================================
// 03 — Slider Component
// ==================================================

function OptimizerSlider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  description,
  onChange,
  disabled
}) {

  return <div className="so-number-setting"><label><span>{label}</span><small>{description}</small></label><div className="so-number-field"><input type="number" aria-label={label} min={min} max={max} step={step} value={value} disabled={disabled} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n)) onChange(Math.min(max,Math.max(min,n)));}}/><span>{suffix}</span></div></div>;
}

// ==================================================
// 04 — Optimization Achievement
// ==================================================

function PlannerArt({variant="plan"}) {
 return <svg className={`so-flat-art so-flat-${variant}`} viewBox="0 0 260 132" aria-hidden="true" focusable="false">
 {variant === "plan" ? <><rect x="38" y="19" width="120" height="96" rx="10" fill="#343e49"/><rect x="48" y="10" width="120" height="96" rx="10" fill="#d9cbb3"/><rect x="62" y="24" width="39" height="8" rx="4" fill="#7d715e"/>{[43,64,85].map((y,i)=><g key={y}><rect x="62" y={y} width="13" height="13" rx="3" fill={i===2?"#a99ac5":"#578c79"}/><path d={`M65 ${y+6}l3 3 5 -6`} stroke="#f2eee5" strokeWidth="2" fill="none"/><rect x="84" y={y+3} width={i===1?48:61} height="6" rx="3" fill="#a89a83"/></g>)}<g transform="rotate(12 182 73)"><rect x="151" y="39" width="68" height="76" rx="10" fill="#7ba99a"/><rect x="162" y="50" width="46" height="20" rx="4" fill="#203d35"/>{[78,91].map(y=><g key={y}>{[162,178,194].map(x=><rect key={x} x={x} y={y} width="11" height="8" rx="2" fill="#dce9df"/>)}</g>)}</g></> : <><rect x="36" y="35" width="100" height="78" rx="12" fill="#b4a080"/><rect x="47" y="22" width="79" height="67" rx="6" fill="#e5dac5"/><path d="M60 38h50M60 49h38M60 60h45" stroke="#9c8c72" strokeWidth="5" strokeLinecap="round"/><rect x="36" y="68" width="100" height="45" rx="9" fill="#b4a080"/><rect x="111" y="78" width="31" height="20" rx="5" fill="#75644b"/><circle cx="123" cy="88" r="3" fill="#e5dac5"/><rect x="157" y="38" width="68" height="75" rx="12" fill="#527f70"/><path d="M191 49l20 8v18c0 15-20 25-20 25s-20-10-20-25V57z" fill="#a9cbbb"/><path d="M181 74l7 7 13-15" fill="none" stroke="#31594a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></>}
 </svg>;
}

function WalletPicture({proposed}) {
 const id=proposed?"wallet-proposed":"wallet-current";
 return <svg viewBox="0 0 200 125" aria-hidden="true"><defs><linearGradient id={id} x2="0.8" y2="1"><stop stopColor={proposed?"#477c6c":"#8e7655"}/><stop offset=".55" stopColor={proposed?"#24483e":"#54432f"}/><stop offset="1" stopColor={proposed?"#152c26":"#30271d"}/></linearGradient></defs><ellipse cx="100" cy="111" rx="73" ry="8" fill="#000" opacity=".32"/><g transform="rotate(-6 100 65)"><rect x="42" y="13" width="109" height="70" rx="8" fill="#d8c7a6"/><rect x="49" y="22" width="95" height="9" rx="3" fill="#746a58"/><rect x="28" y="39" width="143" height="67" rx="12" fill="#101514"/><rect x="25" y="34" width="143" height="67" rx="12" fill={`url(#${id})`} stroke="#c9aa78" strokeOpacity=".45"/><rect x="32" y="41" width="129" height="53" rx="8" fill="none" stroke="#e6d7ba" strokeOpacity=".38" strokeDasharray="2 3"/><rect x="133" y="56" width="44" height="25" rx="6" fill={`url(#${id})`} stroke="#c9aa78" strokeOpacity=".55"/><circle cx="147" cy="68" r="5" fill="#c9aa78"/><circle cx="146" cy="67" r="2" fill="#f3dfb5"/></g></svg>;
}
function AchievementRing({report}) {
 const o=report.optimization,b=report.baseline;
 const rate=b.recorded_expenses>0?100*o.monthly_reduction/b.recorded_expenses:0;
 return <div className="so-transform so-wallet-transform">
 <div className="so-wallet-pair"><div><span>Current spending</span><WalletPicture/><strong>{money(b.recorded_expenses)}</strong></div><div><span>Proposed spending</span><WalletPicture proposed/><strong>{money(o.scenario_expenses)}</strong></div></div>
 <div className="so-transform-saving"><TrendingDown size={24}/><div><span>Potential monthly reduction</span><strong>{money(o.monthly_reduction)}</strong><span>{rate.toFixed(2)}% of recorded expenses</span></div></div>
 <div className="so-transform-facts"><div><span>Target coverage</span><strong>{o.target_reduction>0?`${o.target_achievement_pct.toFixed(2)}%`:"No target"}</strong></div><div><span>{report.settings.months}-month potential reduction</span><strong>{money(o.projected_reduction)}</strong></div></div>
 <p className="so-transform-note">{o.target_gap>0?`${money(o.target_gap)} of your requested reduction remains unmet.`:"No remaining reduction gap under these settings."} Protected and flagged expenses are excluded.</p>
 <details className="so-detail"><summary>Plan constraints and assumptions</summary><p>Requested: {money(o.target_reduction)} · Maximum capacity: {money(o.maximum_possible_reduction)}. Projection assumes repeated monthly spending.</p></details>
 <img className="so-reduction-art" src={reductionArt} alt="" aria-hidden="true" decoding="async" />
 </div>;
}

const categoryArt = {Rent:[House,"#a6b6ce"],Food:[Utensils,"#e7a07c"],Travel:[Car,"#82c8b3"],Entertainment:[Clapperboard,"#c3a5e8"],Education:[GraduationCap,"#91b7ed"],Health:[HeartPulse,"#e49caf"],Utilities:[Zap,"#e6bd71"]};
function CategoryIcon({category}) {
  const [Icon,color] = categoryArt[category] || [Wallet,"#c9aa78"];
  return <span className="so-category-art" style={{color}}><Icon size={23} strokeWidth={1.6}/></span>;
}
function CategoryPicture({category}) {
 const color=(categoryArt[category]||[Wallet,"#c9aa78"])[1];
 const shapes={
 Entertainment:<><rect x="24" y="34" width="72" height="45" rx="5" fill="#605477"/><path d="M22 32l70-18 5 17-70 18z" fill={color}/><path d="M37 29l12 11m10-17 12 11m10-17 12 11" stroke="#605477" strokeWidth="5"/><path d="M53 48l20 12-20 12z" fill="#eee5fa"/></>,
 Travel:<><path d="M18 55l14-25h51l17 25v20H18z" fill={color}/><path d="M39 35h36l11 20H29z" fill="#304e4b"/><circle cx="35" cy="75" r="10" fill="#34404a"/><circle cx="84" cy="75" r="10" fill="#34404a"/></>,
 Utilities:<><circle cx="60" cy="40" r="27" fill={color}/><path d="M48 60h24v15H48z" fill="#9b8155"/><rect x="51" y="78" width="18" height="6" rx="3" fill={color}/><path d="M60 22l-10 20h12l-5 17 16-25H61z" fill="#fff1ce"/></>,
 Education:<><path d="M18 39l42-20 42 20-42 20z" fill={color}/><path d="M34 49v23q26 20 52 0V49L60 62z" fill="#4e7199"/><path d="M99 42v29" stroke={color} strokeWidth="4"/></>,
 Food:<><path d="M23 43h74L87 82H33z" fill={color}/><path d="M40 43q0-33 20-33t20 33" fill="none" stroke="#a87c63" strokeWidth="5"/><circle cx="44" cy="37" r="13" fill="#83ad83"/><circle cx="73" cy="35" r="15" fill="#d7b66e"/><path d="M43 56v15m17-15v15m17-15v15" stroke="#a87c63" strokeWidth="4"/></>,
 Rent:<><path d="M30 43h60v40H30z" fill={color}/><path d="M18 45l42-32 42 32z" fill="#697d96"/><rect x="53" y="58" width="17" height="25" fill="#4d6077"/><rect x="35" y="51" width="12" height="12" fill="#e7edf4"/></>,
 Health:<><rect x="22" y="24" width="76" height="58" rx="12" fill={color}/><path d="M47 24v-9h26v9" fill="none" stroke={color} strokeWidth="6"/><path d="M55 37h10v12h12v10H65v12H55V59H43V49h12z" fill="#fff0f3"/></>};
 return <svg viewBox="0 0 120 96" aria-hidden="true" className="so-picture"><ellipse cx="60" cy="87" rx="44" ry="5" fill="#000" opacity=".14"/>{shapes[category]||<rect x="25" y="25" width="70" height="50" rx="10" fill={color}/>}</svg>;
}
function SpendingGallery({items}) {
  const [selected,setSelected]=useState(null);
  const rail=useRef(null);
  const ordered=[...items].sort((a,b)=>b.recorded_amount-a.recorded_amount);
  const total=ordered.reduce((sum,item)=>sum+item.recorded_amount,0);
  const active=ordered.find(item=>item.category===selected)||ordered[0];
  const move=(direction)=>rail.current?.scrollBy({left:direction*320,behavior:"smooth"});
  return <div className="so-gallery">
    <div className="so-gallery-header"><div><span>Recorded spending</span><strong>{money(total)}</strong></div><div className="so-gallery-arrows"><button type="button" aria-label="Scroll categories left" onClick={()=>move(-1)}>‹</button><button type="button" aria-label="Scroll categories right" onClick={()=>move(1)}>›</button></div></div>
    <div className="so-gallery-rail" ref={rail} aria-label="Spending categories">
      {ordered.map(item=>{const [Icon,color]=categoryArt[item.category]||[Wallet,"#c9aa78"];return <button type="button" key={item.category} className="so-gallery-item" style={{"--gallery-accent":color}} aria-pressed={active?.category===item.category} onClick={()=>setSelected(item.category)}>
        <span className="so-gallery-stage"><span className="so-gallery-object"><Icon size={54} strokeWidth={1.35}/></span><span className="so-gallery-plinth"/></span>
        <span className="so-gallery-name">{item.category}</span><strong>{money(item.recorded_amount)}</strong><small>{total>0?(100*item.recorded_amount/total).toFixed(1):"0"}% of recorded spending</small>
        {item.proposed_reduction>0&&<span className="so-gallery-reduction">Potential reduction {money(item.proposed_reduction)}</span>}
      </button>})}
    </div>
    {active&&<div className="so-gallery-inspector" aria-live="polite"><div className="so-gallery-description"><span>Selected category</span><h3>{active.category}</h3><small>{String(active.status).toLowerCase().replaceAll('_',' ')}</small><p>{active.reason}</p></div><div className="so-gallery-figures"><div><span>Recorded</span><strong>{money(active.recorded_amount)}</strong></div><div><span>Proposed</span><strong>{money(active.scenario_amount)}</strong></div><div><span>Potential reduction</span><strong>{money(active.proposed_reduction)}</strong></div><details><summary>Calculation details</summary><p>Eligible: {money(active.eligible_amount)} · Protected: {money(active.protected_amount)} · Flagged: {money(active.flagged_amount)} · Reduction: {active.reduction_pct}%</p></details></div></div>}
    <p className="so-gallery-note">Select a category to inspect its plan. Use the arrows to browse.</p>
  </div>;
}

// ==================================================
// 06 — Main Spending Optimizer
// ==================================================

export default function SpendingOptimizer({
  onBack
}) {

  const [users, setUsers] = useState([]);
  const [months, setMonths] = useState([]);

  const [userId, setUserId] = useState("U110");
  const [month, setMonth] = useState("");

  const [report, setReport] = useState(null);
  const [defaultReport, setDefaultReport] =
    useState(null);

  const [target, setTarget] = useState(10);
  const [categoryLimit, setCategoryLimit] =
    useState(20);

  const [projectionMonths, setProjectionMonths] =
    useState(12);

  const [flexible, setFlexible] = useState([]);
  const [protectedCategories, setProtectedCategories] =
    useState([]);

  const [loadingUsers, setLoadingUsers] =
    useState(true);

  const [loadingMonths, setLoadingMonths] =
    useState(true);

  const [loadingReport, setLoadingReport] =
    useState(false);

  const [optimizing, setOptimizing] =
    useState(false);

  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  const optimizationRequest = useRef(null);


  // ------------------------------------------------
  // Cancel active optimization when leaving the page
  // ------------------------------------------------

  useEffect(() => {

    return () => {
      optimizationRequest.current?.abort();
    };

  }, []);


  // ------------------------------------------------
  // Load available users
  // ------------------------------------------------

  useEffect(() => {

    const controller = new AbortController();

    async function loadUsers() {

      setLoadingUsers(true);
      setError("");

      try {

        const data = await getUsers({
          signal: controller.signal
        });

        if (controller.signal.aborted) return;

        setUsers(data.users);

        setUserId(previous =>
          data.users.includes(previous)
            ? previous
            : data.users[0] || ""
        );

        if (!data.users.length) {
          setLoadingMonths(false);
          setError("No eligible users are available.");
        }

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(err.message);
          setLoadingMonths(false);
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoadingUsers(false);
        }
      }
    }

    loadUsers();

    return () => controller.abort();

  }, [retry]);


  // ------------------------------------------------
  // Load available months
  // ------------------------------------------------

  useEffect(() => {

    if (!userId) return;

    const controller = new AbortController();

    async function loadMonths() {

      setLoadingMonths(true);
      setMonth("");
      setMonths([]);
      setReport(null);
      setDefaultReport(null);
      setError("");

      try {

        const data = await getMonths(userId, {
          signal: controller.signal
        });

        if (controller.signal.aborted) return;

        setMonths(data.months);

        const preferredMonth =
          userId === "U110" &&
          data.months.includes("2021-07")
            ? "2021-07"
            : data.months[0] || "";

        setMonth(preferredMonth);

        if (!data.months.length) {
          setError("No eligible months found.");
        }

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(err.message);
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoadingMonths(false);
        }
      }
    }

    loadMonths();

    return () => controller.abort();

  }, [userId, retry]);


  // ------------------------------------------------
  // Load default optimizer report
  // ------------------------------------------------

  useEffect(() => {

    if (!userId || !month) return;

    const controller = new AbortController();

    async function loadReport() {

      setLoadingReport(true);
      setReport(null);
      setDefaultReport(null);
      setError("");

      try {

        const data = await getSpendingOptimizer(
          userId,
          month,
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        setReport(data);
        setDefaultReport(data);

        setTarget(
          data.settings.target_reduction_pct
        );

        setCategoryLimit(
          data.settings.max_category_reduction_pct
        );

        setProjectionMonths(
          data.settings.months
        );

        setFlexible(
          data.settings.flexible_categories
        );

        setProtectedCategories(
          data.settings.protected_categories
        );

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(err.message);
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoadingReport(false);
        }
      }
    }

    loadReport();

    return () => controller.abort();

  }, [userId, month, retry]);


  // ------------------------------------------------
  // Category controls
  // ------------------------------------------------

  const alwaysProtected =
    report?.settings.always_protected_categories || [];

  const availableCategories =
    report?.settings.available_categories || [];

  function changeCategory(category, mode) {

    if (alwaysProtected.includes(category)) return;

    setFlexible(previous => {

      const updated = previous.filter(
        item => item !== category
      );

      return mode === "flexible"
        ? [...updated, category]
        : updated;
    });

    setProtectedCategories(previous => {

      const updated = previous.filter(
        item => item !== category
      );

      return mode === "protected"
        ? [...updated, category]
        : updated;
    });
  }


  // ------------------------------------------------
  // Detect unapplied changes
  // ------------------------------------------------

  function sameCategories(first, second) {

    return JSON.stringify([...first].sort()) ===
      JSON.stringify([...second].sort());
  }

  const hasChanges = report && (

    target !== report.settings.target_reduction_pct ||

    categoryLimit !==
      report.settings.max_category_reduction_pct ||

    projectionMonths !== report.settings.months ||

    !sameCategories(
      flexible,
      report.settings.flexible_categories
    ) ||

    !sameCategories(
      protectedCategories,
      report.settings.protected_categories
    )
  );


  // ------------------------------------------------
  // Execute optimization
  // ------------------------------------------------

  async function runOptimization() {

    if (!report || optimizing) return;

    const controller = new AbortController();

    optimizationRequest.current?.abort();
    optimizationRequest.current = controller;

    setOptimizing(true);
    setError("");

    try {

      const result = await optimizeSpending({

        user_id: userId,
        month,

        target_reduction_pct: target,

        max_category_reduction_pct:
          categoryLimit,

        months: projectionMonths,

        flexible_categories: flexible,

        protected_categories: protectedCategories

      }, {
        signal: controller.signal
      });

      if (!controller.signal.aborted) {

        setReport(result);

        setFlexible(
          result.settings.flexible_categories
        );

        setProtectedCategories(
          result.settings.protected_categories
        );
      }

    } catch (err) {

      if (!controller.signal.aborted) {
        setError(err.message);
      }

    } finally {

      if (!controller.signal.aborted) {
        setOptimizing(false);
      }
    }
  }


  // ------------------------------------------------
  // Reset to original settings
  // ------------------------------------------------

  function resetOptimizer() {

    if (!defaultReport || optimizing) return;

    setReport(defaultReport);

    setTarget(
      defaultReport.settings.target_reduction_pct
    );

    setCategoryLimit(
      defaultReport.settings.max_category_reduction_pct
    );

    setProjectionMonths(
      defaultReport.settings.months
    );

    setFlexible(
      defaultReport.settings.flexible_categories
    );

    setProtectedCategories(
      defaultReport.settings.protected_categories
    );

    setError("");
  }


  const busy =
    loadingUsers ||
    loadingMonths ||
    loadingReport ||
    optimizing;

  const baseline = report?.baseline;
  const optimization = report?.optimization;


  // ==================================================
  // 07 — Application Interface
  // ==================================================

  return (

    <motion.main
      className="so-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >

      {/* Header */}

      <header className="so-header">

        <button
          className="so-back-button"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Back to home
        </button>

        <div className="so-header-content">

          <div>

            <h1>
              Smart Spending <span>Planner</span>
            </h1>

            <p>
              Set your financial target. Protect what
              matters. Explore achievable spending
              reductions using your recorded data.
            </p>

          </div>
          <img className="so-hero-art" src={plannerHero} alt="" />
        </div>

      </header>


      {/* User and Month Selection */}

      <section className="so-filter-bar">

        <label>

          <span>Select profile</span>

          <select
            value={userId}
            disabled={busy}
            onChange={event =>
              setUserId(event.target.value)
            }
          >

            {users.map(user => (
              <option key={user} value={user}>
                {user}
              </option>
            ))}

          </select>

        </label>

        <label>

          <span>Select month</span>

          <select
            value={month}
            disabled={busy}
            onChange={event =>
              setMonth(event.target.value)
            }
          >

            {months.map(item => (
              <option key={item} value={item}>
                {formatMonth(item)}
              </option>
            ))}

          </select>

        </label>

      </section>


      {/* Error Handling */}

      {error && (

        <div className="so-error" role="alert">

          <AlertTriangle size={20} />

          <span>{error}</span>

          <button
            disabled={busy}
            onClick={() =>
              setRetry(previous => previous + 1)
            }
          >
            Reload
          </button>

        </div>
      )}


      {/* Loading */}

      {(loadingUsers ||
        loadingMonths ||
        loadingReport) && (

        <div className="so-loading">

          <LoaderCircle
            className="so-spinner"
            size={32}
          />

          <p>Analyzing financial records...</p>

        </div>
      )}


      {report &&
        !loadingMonths &&
        !loadingReport && (

        <>

          {/* Build your spending plan */}

          <section className="so-workspace">

            <div className="so-panel so-controls">

              <div className="so-panel-heading">

                <SlidersHorizontal size={23} />

                <div>
                  <h2>Build your spending plan</h2>
                  <p>Define your financial constraints.</p>
                </div>

              </div>

              <OptimizerSlider
                label="Target expense reduction"
                value={target}
                min={0}
                max={50}
                suffix="%"
                disabled={optimizing}
                onChange={setTarget}
                description="Desired reduction across recorded monthly expenses."
              />

              <OptimizerSlider
                label="Category reduction limit"
                value={categoryLimit}
                min={0}
                max={50}
                suffix="%"
                disabled={optimizing}
                onChange={setCategoryLimit}
                description="Maximum reduction allowed from each eligible category."
              />

              <OptimizerSlider
                label="Planning horizon"
                value={projectionMonths}
                min={1}
                max={60}
                suffix=" months"
                disabled={optimizing}
                onChange={setProjectionMonths}
                description="Duration of the hypothetical spending scenario."
              />


              {/* Spending preferences */}

              <div className="so-category-controls">

                <h3>Spending preferences</h3>

                <p>
                  Only categories marked Flexible
                  can contribute to spending reductions.
                </p>

                {availableCategories.length === 0 && (
                  <p>No expense categories available.</p>
                )}

                {availableCategories.map(category => {

                  const locked =
                    alwaysProtected.includes(category);

                  const mode = locked ||
                    protectedCategories.includes(category)
                      ? "protected"
                      : flexible.includes(category)
                        ? "flexible"
                        : "unchanged";

                  return (

                    <div
                      className={`so-category-control so-mode-${mode}`}
                      key={category}
                    >

                      <span>

                        {locked && (
                          <LockKeyhole size={15} />
                        )}

                        <CategoryIcon category={category}/>{category}

                      </span>

                      <div className="so-permissions" role="group" aria-label={`${category} permission`}>
                        {locked ? <span className="so-locked">Protected</span> : ["unchanged","flexible","protected"].map(option=><button type="button" key={option} aria-pressed={mode===option} disabled={optimizing} onClick={()=>changeCategory(category,option)}>{option}</button>)}
                      </div>

                    </div>
                  );
                })}

              </div>


              <div className="so-actions">

                <button
                  className="so-primary-button"
                  disabled={optimizing}
                  onClick={runOptimization}
                >

                  {optimizing
                    ? <LoaderCircle
                        className="so-spinner"
                        size={19}
                      />
                    : <Sparkles size={19} />
                  }

                  {optimizing
                    ? "Optimizing..."
                    : "Calculate plan"}

                </button>

                <button
                  className="so-reset-button"
                  disabled={optimizing}
                  onClick={resetOptimizer}
                >
                  <RotateCcw size={18} />
                  Reset
                </button>

              </div>

              {hasChanges && (

                <div className="so-pending-notice">

                  <AlertTriangle size={16} />

                  Settings changed. Run optimization
                  to update the displayed results.

                </div>
              )}

            </div>


            {/* Target Achievement */}

            <div className="so-panel">

              <div className="so-panel-heading">

                <Target size={23} />

                <div>
                  <h2>Spending transformation</h2>
                  <p>Your calculated plan, within your selected limits.</p>
                </div>

              </div>

              <AchievementRing report={report} />



            </div>

          </section>


          {/* Financial Impact */}

          <section className="so-panel so-impact-compact">

            <div className="so-panel-heading">

              <Activity size={23} />

              <div>
                <h2>Financial impact</h2>
                <p>
                  Recorded position versus
                  hypothetical optimized position.
                </p>
              </div>

            </div>

            <details className="so-detail"><summary>View financial calculations</summary><div className="so-impact-table-wrapper">

              <table className="so-impact-table">

                <thead>

                  <tr>
                    <th>Financial Indicator</th>
                    <th>Recorded</th>
                    <th>Optimized</th>
                  </tr>

                </thead>

                <tbody>

                  {[
                    [
                      "Recorded income",
                      baseline.recorded_income,
                      baseline.recorded_income
                    ],
                    [
                      "Monthly expenses",
                      baseline.recorded_expenses,
                      optimization.scenario_expenses
                    ],
                    [
                      "Savings-labeled outflows",
                      baseline.savings_labeled_outflows,
                      baseline.savings_labeled_outflows
                    ],
                    [
                      "Total recorded outflows",
                      baseline.total_recorded_outflows,
                      optimization.scenario_total_outflows
                    ],
                    [
                      "Income minus expenses",
                      baseline.recorded_difference,
                      optimization.scenario_recorded_difference
                    ],
                    [
                      "Net recorded cash flow",
                      baseline.net_recorded_cashflow,
                      optimization.scenario_net_recorded_cashflow
                    ]
                  ].map(([label, before, after]) => (

                    <tr key={label}>

                      <td>{label}</td>
                      <td>{money(before)}</td>
                      <td>{money(after)}</td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div></details>

            {!baseline.income_observed && (

              <div className="so-pending-notice">

                <AlertTriangle size={17} />

                Income is not observed for this period.
                Income-dependent results are unavailable.

              </div>
            )}

          </section>


          {/* Category Recommendations */}

          <section className="so-panel">

            <div className="so-panel-heading">

              <Sparkles size={23} />

              <div>

                <h2>Interactive spending gallery</h2>

                <p>
                  See exactly which expenses your plan changes or preserves.
                </p>

              </div>

            </div>

            {report.recommendations.length > 0 ? (

              <SpendingGallery key={`${userId}-${month}`} items={report.recommendations}/>

            ) : (

              <p className="so-empty-state">
                No recorded expenses are available
                for optimization in this period.
              </p>
            )}

          </section>





          {/* Compact plan reliability */}
          <section className="so-panel so-reliability-mini">
            <div className="so-reliability-top">
              <h2><ShieldCheck size={20}/> Plan reliability</h2>
              <span>{Object.values(report.validation).filter(Boolean).length}/{Object.keys(report.validation).length} internal checks passed</span>
            </div>
            <div className="so-reliability-stats">
              <span>{report.data_quality.eligible_records}/{report.data_quality.selected_records} eligible records</span>
              <span>{report.data_quality.flagged_transactions} flagged transactions · {money(report.data_quality.flagged_amount)}</span>
            </div>
            <details className="so-reliability-details">
              <summary>Data limitations &amp; validation details</summary>
              <div className="so-validation-grid">
                {Object.entries(report.validation).map(([key, passed]) => (
                  <div className="so-validation-item" key={key}>
                    {passed ? <CheckCircle2 size={17}/> : <AlertTriangle size={17}/>}
                    <span>{key.replaceAll("_", " ")} — {passed ? "Passed" : "Needs attention"}</span>
                  </div>
                ))}
              </div>
              <ul>{report.data_quality.warnings.map((warning,index) => <li key={index}>{warning}</li>)}</ul>
              <p>{report.interpretation_note}</p>
            </details>
            <p className="so-reliability-note">Hypothetical plan — not guaranteed savings. See details for assumptions and limitations.</p>
          </section>

        </>
      )}

    </motion.main>
  );
}