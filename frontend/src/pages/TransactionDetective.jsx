
import { useEffect, useState } from "react";

import { motion } from "motion/react";

import {
  ArrowLeft,
  ArrowRight,
  ScanSearch,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock3,
  Database,
  FileSearch,
  Wallet,
  RefreshCw,
  UserRound,
  CalendarDays,
  LoaderCircle,
  Info,
  RotateCcw,
  Fingerprint,
  Layers,
  House, Car, Utensils, Clapperboard, GraduationCap, HeartPulse, Zap, FolderOpen, Receipt,
} from "lucide-react";

import {
  getUsers,
  getMonths,
  getTransactionDetective,
  submitTransactionReview,
} from "../services/api";

import "./TransactionDetective.css";
import reviewArtwork from "../assets/transaction-review.webp";


// ==================================================
// FORMATTING UTILITIES
// ==================================================

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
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
    year: "numeric",
  });
}


function formatChange(value) {
  if (value > 0) return `+${formatMoney(value)}`;

  if (value < 0) return `-${formatMoney(Math.abs(value))}`;

  return formatMoney(0);
}


// ==================================================
// METRIC CARD
// ==================================================

const categoryArt = { Rent:[House,"#a6b6ce"], Food:[Utensils,"#e7a07c"], Travel:[Car,"#82c8b3"], Entertainment:[Clapperboard,"#c3a5e8"], Education:[GraduationCap,"#91b7ed"], Health:[HeartPulse,"#e49caf"], Utilities:[Zap,"#e6bd71"] };
function CategoryArt({category}) {
  const [Icon,color] = categoryArt[category] || [Receipt,"#c9aa78"];
  return <span className="td-category-art" style={{color}}><Icon size={30} strokeWidth={1.7}/></span>;
}
function HighlightDescription({transaction}) {
  const value = transaction.description || "No description";
  const words = (transaction.matched_keywords || []).filter(Boolean).sort((a,b)=>b.length-a.length);
  const lower = value.toLowerCase();
  const parts = [];
  let i = 0;
  while(i < value.length) {
    const match = words.find(w=>lower.startsWith(w.toLowerCase(),i));
    if(match) { parts.push(<mark key={i}>{value.slice(i,i+match.length)}</mark>); i+=match.length; }
    else { parts.push(value[i]); i++; }
  }
  return <>{parts}</>;
}

function EvidenceCard({
  transaction,
  decision,
  onDecision,
  disabled,
}) {
  const status = decision || "pending";

  return (
    <motion.article
      layout
      className={`td-evidence-card td-evidence-${status}`}
    >
      <div className="td-paper"><div className="td-evidence-top">
        <div className="td-evidence-id">
          <Fingerprint size={19} />

          <div>
            <span>Transaction record</span>
            <strong>{transaction.record_id}</strong>
          </div>
        </div>

        <span className={`td-status td-status-${status}`}>
          {status === "accept" ? (
            <CheckCircle2 size={15} />
          ) : status === "reject" ? (
            <XCircle size={15} />
          ) : (
            <Clock3 size={15} />
          )}

          {status === "accept"
            ? "Suggestion selected"
            : status === "reject"
            ? "Original selected"
            : "Needs review"}
        </span>
      </div>

      <div className="td-evidence-amount">
        {formatMoney(transaction.amount)}
      </div>

      <div className="td-evidence-date">
        <CalendarDays size={14} />
        {transaction.date || "Date unavailable"}
      </div>

      <div className="td-description">
        <span>Description</span>
        <p><HighlightDescription transaction={transaction}/></p>
      </div>

      </div>
      <div className="td-decision-pane"><h3 className="td-question">Where does this transaction belong?</h3>
      <div className="td-category-transition">
        <div className="td-original-category"><CategoryArt category={transaction.original_category}/>
          <span>Recorded category</span>
          <strong>{transaction.original_category}</strong>
        </div>

        <ArrowRight size={23} />

        <div className="td-suggested-category"><CategoryArt category={transaction.suggested_category}/>
          <span>Suggested category</span>
          <strong>{transaction.suggested_category}</strong>
        </div>
      </div>

      <div className="td-evidence-reason">
        <FileSearch size={19} />

        <div>
          <strong>Why was this flagged?</strong>
          <p>{transaction.reason}</p>
        </div>
      </div>

      <div className="td-decision-actions">
        <button
          type="button"
          className={`td-accept-button ${
            status === "accept" ? "td-selected" : ""
          }`}
          aria-pressed={status === "accept"}
          disabled={disabled}
          onClick={() =>
            onDecision(transaction.record_id, "accept")
          }
        >
          <CheckCircle2 size={18} />
          Move to {transaction.suggested_category}
        </button>

        <button
          type="button"
          className={`td-reject-button ${
            status === "reject" ? "td-selected" : ""
          }`}
          aria-pressed={status === "reject"}
          disabled={disabled}
          onClick={() =>
            onDecision(transaction.record_id, "reject")
          }
        >
          <XCircle size={18} />
          Keep {transaction.original_category}
        </button>
      </div>

      {status !== "pending" && (
        <button
          type="button"
          className="td-clear-decision"
          disabled={disabled}
          onClick={() =>
            onDecision(transaction.record_id, "pending")
          }
        >
          <RotateCcw size={13} />
          Clear selection
        </button>
      )}
      </div>
    </motion.article>
  );
}


function ReviewInbox({ queue, decisions, onDecision, disabled }) {
  const [active, setActive] = useState(0);
  const index = Math.min(active, queue.length - 1);
  const transaction = queue[index];
  if (!transaction) return null;
  const selected = queue.filter(item => decisions[item.record_id]).length;
  return <div className="td-inbox">
    <aside className="td-inbox-list">
      <h3>Review queue</h3>
      <p>{selected} of {queue.length} decisions selected</p>
      <progress max={queue.length} value={selected} aria-label="Review progress" />
      {queue.map((item, i) => <button type="button" key={item.record_id}
        disabled={disabled} aria-current={i === index ? "true" : undefined}
        className={i === index ? "td-inbox-active" : ""} onClick={() => setActive(i)}>
        <div className="td-folder-label"><CategoryArt category={item.original_category}/><strong>{item.original_category} · {formatMoney(item.amount)}</strong></div>
        <span>{item.record_id} · {decisions[item.record_id] === "accept" ? "Accept" : decisions[item.record_id] === "reject" ? "Keep original" : "Needs review"}</span>
      </button>)}
    </aside>
    <div className="td-inbox-detail">
      <div className="td-inbox-nav">
        <button type="button" disabled={disabled || index === 0} onClick={() => setActive(index - 1)}><ArrowLeft size={16}/> Previous</button>
        <span>Transaction {index + 1} of {queue.length}</span>
        <button type="button" disabled={disabled || index === queue.length - 1} onClick={() => setActive(index + 1)}>Next <ArrowRight size={16}/></button>
      </div>
      <EvidenceCard key={transaction.record_id} transaction={transaction} decision={decisions[transaction.record_id]} onDecision={(id, value) => { onDecision(id, value); if(value !== "pending" && index < queue.length - 1) setActive(index + 1); }} disabled={disabled}/>
    </div>
  </div>;
}

// ==================================================
// SPENDING COMPARISON
// ==================================================

function SpendingComparison({report, decisions, preview}) {
  const spending = report.corrected_spending;
  const categories = spending.category_comparison || [];
  const [showExample, setShowExample] = useState(false);
  const example = showExample && report.review_queue.length > 0;
  const routes = report.review_queue.filter(x => example || decisions[x.record_id] === "accept");
  const delta = new Map();
  const cents = value => Math.round(Number(value || 0) * 100);
  routes.forEach(x => {
    const amount = cents(x.amount);
    delta.set(x.original_category, (delta.get(x.original_category) || 0) - amount);
    delta.set(x.suggested_category, (delta.get(x.suggested_category) || 0) + amount);
  });
  const names = [...new Set([...categories.map(x => x.category), ...delta.keys()])];
  const rows = names.map(category => {
    const original = cents(categories.find(x => x.category === category)?.original_amount);
    return {category, original, revised: original + (delta.get(category) || 0)};
  });
  const affected = rows.filter(x => delta.has(x.category));
  const total = routes.reduce((sum,x) => sum + cents(x.amount), 0);
  const reconciled = spending.validation.expense_totals_unchanged && rows.every(x => x.revised >= 0) && rows.reduce((s,x)=>s+x.original,0) === rows.reduce((s,x)=>s+x.revised,0);
  const hypothetical = example || preview;
  return <section className="td-panel td-impact td-statement">
    <div className="td-panel-heading"><div><h2>Spending reconstruction</h2><p>{example ? "Illustrative scenario: all suggestions accepted." : preview ? "Selection preview — not applied yet." : "Applied review results."}</p></div><Layers size={26}/></div>
    <div className="td-map-switch"><button type="button" aria-pressed={!showExample} onClick={()=>setShowExample(false)}>Your review</button><button type="button" aria-pressed={showExample} onClick={()=>setShowExample(true)} disabled={!report.review_queue.length}>Explore all suggestions</button></div>
    <div className="td-statement-total"><span>{hypothetical ? "Expenses to be reclassified" : "Expenses reclassified"}</span><strong>{formatMoney(total/100)}</strong><small>{routes.length} transactions · {affected.length} affected categories</small></div>
    {affected.length ? <div className="td-statement-columns">
      <div className="td-statement-original"><h3>Original allocation</h3>{affected.map(x=><div className="td-statement-row" key={x.category}><CategoryArt category={x.category}/><div><span>{x.category}</span><strong>{formatMoney(x.original/100)}</strong></div></div>)}</div>
      <div className="td-statement-revised"><h3>{hypothetical ? "Projected allocation" : "Revised allocation"}</h3>{affected.filter(x=>x.revised>x.original).map(x=><div className="td-statement-feature" key={x.category}><CategoryArt category={x.category}/><span>{x.category}</span><strong>{formatMoney(x.revised/100)}</strong></div>)}{affected.filter(x=>x.revised<=x.original).map(x=><div className="td-statement-residual" key={x.category}><span>{x.category}</span><b>{formatMoney(x.revised/100)}</b></div>)}</div>
    </div> : <div className="td-statement-empty"><ShieldCheck size={30}/><h3>No categories changed</h3><p>{report.review_queue.length ? "Explore all suggestions to preview an alternative allocation." : "No category suggestions are available for this month."}</p></div>}
    <div className="td-statement-footer"><ShieldCheck size={23}/><div><strong>{reconciled ? "Total expenses unchanged" : "Reconciliation requires attention"}</strong><p>Reclassification only — not savings.</p></div><b>{formatMoney(spending.total_corrected_expenses)}</b></div>
    <details className="td-disclosure"><summary>View {hypothetical ? "projected" : "applied"} category totals</summary><div className="td-table-scroll"><table className="td-impact-table"><thead><tr><th>Category</th><th>Original</th><th>{hypothetical ? "Projected" : "Reviewed"}</th><th>Change</th></tr></thead><tbody>{rows.map(x=><tr key={x.category}><td>{x.category}</td><td>{formatMoney(x.original/100)}</td><td>{formatMoney(x.revised/100)}</td><td>{formatChange((x.revised-x.original)/100)}</td></tr>)}</tbody></table></div></details>
  </section>;
}

function DataQualityAudit({ audit }) {
  const checks = Object.entries(audit.description_checks || {});
  const selected = Number(audit.selected_records || 0);
  const eligible = Number(audit.eligible_records || 0);
  const pct = selected > 0 ? Math.min(100, Math.max(0, eligible / selected * 100)) : 0;
  const types = [["Income", audit.income_records, "#82c8b3"], ["Expenses", audit.expense_records, "#c9aa78"], ["Savings-labeled", audit.savings_labeled_records, "#c3a5e8"]];
  const labels = {NO_DESCRIPTION:"Missing descriptions", UNVERIFIABLE:"Unable to verify category", AMBIGUOUS:"Ambiguous descriptions", KEYWORD_AGREEMENT:"Description agrees with category", POTENTIAL_CATEGORY_MISMATCH:"Potential category mismatch"};
  const colors = {NO_DESCRIPTION:"#e6bd71", UNVERIFIABLE:"#91b7ed", AMBIGUOUS:"#e7a07c", KEYWORD_AGREEMENT:"#82c8b3", POTENTIAL_CATEGORY_MISMATCH:"#c3a5e8"};
  return <section className="td-panel td-quality-overview">
    <div className="td-panel-heading"><div><h2>Record quality overview</h2><p>Which records were included, and what can their descriptions tell us?</p></div><Database size={25}/></div>
    <div className="td-quality-layout">
      <div className="td-quality-coverage"><div className="td-quality-ring" style={{"--coverage":`${pct}%`}}><div><strong>{eligible}/{selected}</strong><span>Eligible records</span></div></div>
      <div className="td-quality-types"><h3>Records included</h3>{types.map(([label,value,color])=><div key={label}><i style={{background:color}}/><span>{label}</span><b>{value ?? "—"}</b></div>)}<div className="td-quality-stack" aria-label="Record composition">{types.map(([label,value,color])=><span key={label} title={`${label}: ${value}`} style={{background:color,flexGrow:Math.max(0,Number(value)||0)}}/>)}</div><p>Eligibility is not a measure of accuracy.</p></div></div>
      <div className="td-quality-descriptions"><h3>Expense description quality</h3>{checks.filter(([,value])=>Number(value)>0).map(([label,value])=><div className="td-quality-line" key={label} style={{"--quality-color":colors[label.toUpperCase()]||"#c9aa78"}}><FileSearch size={22}/><div><span>{labels[label.toUpperCase()]||label.replaceAll("_"," ")}</span><div className="td-quality-track"><i style={{width:`${audit.expense_records>0?Math.min(100,Number(value)/audit.expense_records*100):0}%`}}/></div></div><b>{value}</b></div>)}<p>Based on {audit.expense_records} expense records. Missing descriptions do not necessarily mean incorrect transactions.</p></div>
    </div>
    <div className="td-quality-note"><Info size={18}/> {audit.excluded_records} excluded records · {audit.uncategorized_expenses} uncategorized expenses</div>
    <details className="td-quality-details"><summary>Technical record details</summary><p>Financial eligibility: {audit.financial_eligibility_pct}%</p>{checks.map(([label,value])=><div className="td-check-row" key={label}><span>{labels[label.toUpperCase()]||label.replaceAll("_"," ")}</span><strong>{value}</strong></div>)}</details>
      {(audit.warnings || []).length > 0 && <div className="td-checkup"><h3>Financial record checkup</h3><div className="td-checkup-grid">{audit.warnings.map((warning,index)=>{
        const w=warning.toLowerCase();
        const [Icon,title,color]=w.includes("income")?[Wallet,"Income coverage","#e6bd71"]:w.includes("savings")?[Layers,"Savings records","#82c8b3"]:w.includes("inconsistenc")?[ScanSearch,"Category accuracy","#c3a5e8"]:w.includes("description")?[FileSearch,"Transaction details","#91b7ed"]:[Info,"Record observation","#c9aa78"];
        return <article key={index} style={{"--check-color":color}}><Icon size={36}/><h4>{title}</h4><p>{warning}</p></article>;
      })}</div></div>}
  </section>;
}


// ==================================================
// MAIN TRANSACTION DETECTIVE PAGE
// ==================================================

export default function TransactionDetective({
  onBack,
}) {
  const [users, setUsers] = useState([]);
  const [months, setMonths] = useState([]);

  const [userId, setUserId] = useState("");
  const [month, setMonth] = useState("");

  const [report, setReport] = useState(null);
  const [decisions, setDecisions] = useState({});
  const [appliedDecisions, setAppliedDecisions] =
    useState({});

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMonths, setLoadingMonths] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);


  // ------------------------------------------------
  // LOAD USERS
  // ------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      setLoadingUsers(true);
      setError("");

      try {
        const data = await getUsers({
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const availableUsers = data.users || [];

        setUsers(availableUsers);

        setUserId((current) =>
          availableUsers.includes(current)
            ? current
            : availableUsers.includes("U110")
            ? "U110"
            : availableUsers[0] || ""
        );
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingUsers(false);
        }
      }
    }

    loadUsers();

    return () => controller.abort();
  }, []);


  // ------------------------------------------------
  // LOAD AVAILABLE MONTHS
  // ------------------------------------------------

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    async function loadMonths() {
      setLoadingMonths(true);
      setLoadingReport(false);

      setMonths([]);
      setMonth("");
      setReport(null);
      setDecisions({});
      setAppliedDecisions({});
      setMessage("");
      setError("");

      try {
        const data = await getMonths(userId, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const availableMonths = data.months || [];

        setMonths(availableMonths);

        setMonth(
          userId === "U110" &&
            availableMonths.includes("2021-07")
            ? "2021-07"
            : availableMonths[0] || ""
        );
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
  }, [userId]);


  // ------------------------------------------------
  // LOAD INVESTIGATION REPORT
  // ------------------------------------------------

  useEffect(() => {
    if (!userId || !month || loadingMonths) return;

    const controller = new AbortController();

    async function loadReport() {
      setLoadingReport(true);
      setReport(null);
      setDecisions({});
      setAppliedDecisions({});
      setError("");
      setMessage("");

      try {
        const data = await getTransactionDetective(
          userId,
          month,
          { signal: controller.signal }
        );

        if (!controller.signal.aborted) {
          setReport(data);
        }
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
  }, [userId, month, loadingMonths, refresh]);


  // ------------------------------------------------
  // REVIEW DECISION HANDLER
  // ------------------------------------------------

  function handleDecision(recordId, decision) {
    setMessage("");
    setError("");

    setDecisions((previous) => {
      const updated = { ...previous };

      if (decision === "pending") {
        delete updated[recordId];
      } else {
        updated[recordId] = decision;
      }

      return updated;
    });
  }


  // ------------------------------------------------
  // APPLY REVIEW DECISIONS
  // ------------------------------------------------

  async function applyReview() {
    if (!report || submitting) return;

    setSubmitting(true);
    setError("");
    setMessage("");

    const submittedDecisions = { ...decisions };

    try {
      const updatedReport =
        await submitTransactionReview(
          userId,
          month,
          submittedDecisions
        );

      setReport(updatedReport);
      setAppliedDecisions(submittedDecisions);

      setMessage(
        "Review applied successfully. " +
        "Original transaction records remain unchanged."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }


  // ------------------------------------------------
  // RESET REVIEW
  // ------------------------------------------------

  function resetReview() {
    if (submitting) return;

    setDecisions({});
    setAppliedDecisions({});
    setReport(null);
    setMessage("");
    setError("");

    setRefresh((previous) => previous + 1);
  }


  // ------------------------------------------------
  // DERIVED UI STATE
  // ------------------------------------------------

  const currentReport =
    report &&
    report.user_id === userId &&
    report.month === month
      ? report
      : null;

  const isLoading =
    loadingUsers || loadingMonths || loadingReport;

  const selectedCount = Object.keys(decisions).length;

  const hasUnappliedChanges =
    new Set([
      ...Object.keys(decisions),
      ...Object.keys(appliedDecisions),
    ]).size > 0 &&
    [...new Set([
      ...Object.keys(decisions),
      ...Object.keys(appliedDecisions),
    ])].some(
      (key) => decisions[key] !== appliedDecisions[key]
    );

  const selectedAccepts = Object.values(decisions)
    .filter((value) => value === "accept").length;

  const selectedRejects = Object.values(decisions)
    .filter((value) => value === "reject").length;


  // ------------------------------------------------
  // PAGE INTERFACE
  // ------------------------------------------------

  return (
    <motion.main
      className="money-universe-page td-page"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >
      <header className="universe-header">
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
            Transaction <span>Review</span>
          </h1>

          <p>
            Find possible category mistakes and review the evidence.
          </p>
        </div>
      </header>


      {/* INVESTIGATION BANNER */}

      <section className="td-hero">
        <div className="td-hero-content">
          

          <h2>
            Look closer.
            Spend with clarity.
          </h2>

          <p>
            Find possible category mismatches, examine the evidence and choose where each expense belongs.
          </p>

          <div className="td-hero-tags">
            <span>
              <ScanSearch size={15} />
              Description-based checks
            </span>

            <span>
              <ShieldCheck size={15} />
              You make the final decision
            </span>
          </div>
        </div>

        <figure className="td-review-art"><img src={reviewArtwork} alt="Illustrative investigation desk with receipts and a magnifying glass"/><figcaption>Illustrative artwork</figcaption></figure>
      </section>


      {/* FILTERS */}

      <div className="universe-filter-bar">
        <div className="universe-filter">
          <label htmlFor="td-user">
            <UserRound size={15} />
            Financial profile
          </label>

          <select
            id="td-user"
            value={userId}
            disabled={loadingUsers || submitting}
            onChange={(event) => {
              setReport(null);
              setMonth("");
              setMonths([]);
              setDecisions({});
              setAppliedDecisions({});
              setUserId(event.target.value);
            }}
          >
            {!userId && (
              <option value="">
                Select profile
              </option>
            )}

            {users.map((user) => (
              <option value={user} key={user}>
                {user}
              </option>
            ))}
          </select>
        </div>

        <div className="universe-filter">
          <label htmlFor="td-month">
            <CalendarDays size={15} />
            Month
          </label>

          <select
            id="td-month"
            value={month}
            disabled={
              loadingMonths ||
              !months.length ||
              submitting
            }
            onChange={(event) => {
              setReport(null);
              setDecisions({});
              setAppliedDecisions({});
              setMonth(event.target.value);
            }}
          >
            {!month && (
              <option value="">
                Select month
              </option>
            )}

            {months.map((item) => (
              <option key={item} value={item}>
                {formatMonth(item)}
              </option>
            ))}
          </select>
        </div>

        <div className="universe-data-status">
          <ShieldCheck size={19} />

          <div>
            <strong>Original records</strong>
            <span>Temporary review only</span>
          </div>
        </div>

        <button
          type="button"
          className="refresh-button"
          disabled={isLoading || submitting || !month}
          onClick={resetReview}
          title="Reload original report"
          aria-label="Reload original report"
        >
          <RefreshCw size={19} />
        </button>
      </div>


      {/* LOADING AND ERRORS */}

      {isLoading && (
        <div className="universe-loading">
          <LoaderCircle
            size={32}
            className="td-spinner"
          />

          <h3>Investigating financial records...</h3>

          <p>
            Analyzing transaction descriptions
            and financial data quality.
          </p>
        </div>
      )}

      {error && (
        <div className="universe-error" role="alert">
          <AlertTriangle size={24} />
          <p>{error}</p>
        </div>
      )}

      {!isLoading &&
        !error &&
        !currentReport && (
          <div className="td-empty">
            Select an available profile and month
            to begin an investigation.
          </div>
        )}


      {/* INVESTIGATION RESULTS */}

      {!isLoading && currentReport && (
        <>
          <div className="td-case-summary"><ScanSearch size={28}/><div><strong>{currentReport.review_summary.total_flagged} transactions flagged for review</strong><span>{currentReport.review_summary.pending} awaiting applied decisions · {currentReport.review_summary.accepted} corrections applied</span></div><div><span>Flagged value</span><strong>{formatMoney(currentReport.review_summary.total_amount_requiring_review)}</strong></div></div>

          {/* EVIDENCE REVIEW QUEUE */}

          <section className="td-panel td-review-panel">
            <div className="td-panel-heading">
              <div>
                

                <h2>Investigation desk</h2>

                <p>
                  Examine each suggestion before
                  accepting or rejecting it.
                </p>
              </div>

              <FileSearch size={27} />
            </div>

            {currentReport.review_queue.length === 0 ? (
              <div className="td-empty">
                <ShieldCheck size={38} />

                <h3>No review candidates found</h3>

                <p>
                  No transactions matched the current
                  category review rules. This does not
                  guarantee that every category is correct.
                </p>
              </div>
            ) : (
              <>
                <ReviewInbox key={`${userId}-${month}-${refresh}`} queue={currentReport.review_queue} decisions={decisions} onDecision={handleDecision} disabled={submitting}/>

                <div className="td-review-toolbar">
                  <div className="td-review-counts">
                    <span>
                      <CheckCircle2 size={17} />
                      {selectedAccepts} suggestions selected
                    </span>

                    <span>
                      <XCircle size={17} />
                      {selectedRejects} originals retained
                    </span>

                    <span>
                      <Clock3 size={17} />
                      {
                        currentReport.review_queue.length -
                        selectedCount
                      } unselected
                    </span>
                  </div>

                  <div className="td-toolbar-actions">
                    <button
                      type="button"
                      className="td-reset-button"
                      disabled={submitting}
                      onClick={resetReview}
                    >
                      <RotateCcw size={17} />
                      Reset review
                    </button>

                    <button
                      type="button"
                      className="td-apply-button"
                      disabled={
                        submitting ||
                        !hasUnappliedChanges
                      }
                      onClick={applyReview}
                    >
                      {submitting ? (
                        <LoaderCircle
                          size={18}
                          className="td-spinner"
                        />
                      ) : (
                        <ShieldCheck size={18} />
                      )}

                      {submitting
                        ? "Applying review..."
                        : "Apply review decisions"}
                    </button>
                  </div>
                </div>

                {hasUnappliedChanges && (
                  <div className="td-pending-message">
                    <Info size={17} />

                    Your selections have not been applied
                    yet. Apply review decisions to update
                    the spending comparison.
                  </div>
                )}

                {message && (
                  <div
                    className="td-success-message"
                    role="status"
                  >
                    <CheckCircle2 size={19} />
                    {message}
                  </div>
                )}
              </>
            )}
          </section>


          {/* SPENDING COMPARISON AND AUDIT */}

          <div className="td-analysis-grid">
            <SpendingComparison
              decisions={decisions} preview={hasUnappliedChanges}
              report={currentReport}
            />

            <details className="td-disclosure"><summary>Explore financial data quality</summary><DataQualityAudit audit={currentReport.audit}/></details>
          </div>


          {/* VALIDATION PANEL */}

          <details className="td-panel td-validation-panel td-disclosure"><summary><ShieldCheck size={22}/> {(() => {const checks=[currentReport.validation.original_data_only,currentReport.validation.synthetic_subdivisions_excluded,currentReport.validation.decisions_reconcile,currentReport.validation.expense_totals_unchanged,currentReport.validation.corrections_are_temporary,currentReport.audit.validation.record_counts_reconcile,currentReport.audit.validation.description_checks_reconcile];const passed=checks.filter(x=>x===true).length;return `${passed} of ${checks.length} integrity checks passed${passed===checks.length ? "" : " — requires attention"}`;})()} <span>View details</span></summary>
            <div className="td-validation-grid">
              {[
                [
                  "Original data only",
                  currentReport.validation.original_data_only,
                ],
                [
                  "Synthetic subdivisions excluded",
                  currentReport.validation
                    .synthetic_subdivisions_excluded,
                ],
                [
                  "Review decisions reconciled",
                  currentReport.validation.decisions_reconcile,
                ],
                [
                  "Expense totals unchanged",
                  currentReport.validation
                    .expense_totals_unchanged,
                ],
                [
                  "Temporary corrections",
                  currentReport.validation
                    .corrections_are_temporary,
                ],
                [
                  "Record counts reconciled",
                  currentReport.audit.validation
                    .record_counts_reconcile,
                ],
                [
                  "Description checks reconciled",
                  currentReport.audit.validation
                    .description_checks_reconcile,
                ],
              ].map(([label, passed]) => (
                <div
                  className="td-validation-item"
                  key={label}
                >
                  {passed ? (
                    <ShieldCheck
                      size={22}
                      className="td-valid-icon"
                    />
                  ) : (
                    <AlertTriangle
                      size={22}
                      className="td-invalid-icon"
                    />
                  )}

                  <div>
                    <strong>{label}</strong>

                    <span>
                      {passed
                        ? "Passed"
                        : "Requires attention"}
                    </span>
                  </div>
                </div>
              ))}
            </div>

          </details>
          <div className="financial-disclaimer"><Info size={20}/><p>Suggestions are based on descriptions, not verified corrections or evidence of fraud. Missing descriptions do not establish errors. Reviews are temporary; original records remain unchanged.</p></div>

        </>
      )}
    </motion.main>
  );
}
