import FinancialSelector from "../components/FinancialSelector";
import { useEffect, useState } from "react";
import { motion } from "motion/react";

import {
  ArrowLeft, House, Car, Utensils, Clapperboard, GraduationCap, HeartPulse, Zap,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Layers,
  Activity,
  CalendarDays,
  UserRound,
  ShieldCheck,
  Info,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getUsers,
  getMonths,
  getFinancialSummary,
} from "../services/api";

import "./SpendingOverview.css";
import city from "../assets/spending-city.webp";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";


// ============================================
// CURRENCY FORMATTER
// ============================================

function formatMoney(value) {
  if (value === null || value === undefined) {
    return "Not recorded";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}


// ============================================
// MONTH FORMATTER
// ============================================

function formatMonth(month) {
  if (!month) return "";

  const [year, monthNumber] = month.split("-");

  return new Date(
    Number(year),
    Number(monthNumber) - 1,
    1
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}


// ============================================
// FINANCIAL METRIC CARD
// ============================================

function MetricCard({
  label,
  value,
  icon: Icon,
  description,
  color,
  index = 0,
}) {
  return (
    <motion.article
      className="financial-metric-card"
      style={{ "--metric-color": color }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: index * 0.07,
      }}
      whileHover={{ y: -5 }}
    >
      <div className="metric-top">
        <span>{label}</span>

        <div className="metric-icon">
          <Icon size={19} />
        </div>
      </div>

      <h3>{value}</h3>

      <p>{description}</p>
    </motion.article>
  );
}


// ============================================
// MAIN MONEY UNIVERSE PAGE
// ============================================

const ledgerColors = {Entertainment:'#c3a5e8',Travel:'#82c8b3',Utilities:'#e6bd71',Education:'#91b7ed',Food:'#e7a07c',Rent:'#a6b6ce',Health:'#e49caf'};
function FinancialLedger({summary,categories,icons,month,userId}) {
  const [tab,setTab]=useState('Expenses');
  const [query,setQuery]=useState('');
  const [sort,setSort]=useState('amount');
  const records=[...(summary.top_expenses||[])].filter(t=>`${t.record_id} ${t.category_clean} ${t.date_clean}`.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sort==='date'?String(b.date_clean).localeCompare(String(a.date_clean)):b.amount_numeric-a.amount_numeric);
  const exportCSV=()=>{
    const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    const csv=[['Record ID','Date','Category','Amount'],...records.map(t=>[t.record_id,t.date_clean,t.category_clean,t.amount_numeric])].map(r=>r.map(quote).join(',')).join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=`top-expenses-${userId}-${month}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const passed=summary.validation?.category_totals_reconcile;
  return <details className="fledger"><summary><span><Layers size={23}/> Financial Ledger</span><small>Explore detailed financial records</small></summary>
    <div className="fledger-body"><p>{formatMonth(month)} · Profile {userId}</p>
    <div className="fledger-metrics">{[['Total outflows',summary.total_recorded_outflows,'#e5bd7e',ArrowUpRight],['Net recorded cash flow',summary.net_recorded_cashflow,summary.net_recorded_cashflow==null?'#a6b6ce':summary.net_recorded_cashflow<0?'#efa49c':'#82c8b3',Wallet],['Average expense',summary.average_expense,'#a5b9e8',Activity]].map(([label,value,color,Icon])=><div key={label} style={{'--accent':color}}><Icon size={22}/><span>{label}</span><strong>{formatMoney(value)}</strong></div>)}</div>
    <div className="fledger-tabs" aria-label="Ledger view">{['Expenses','Categories','Data quality'].map(t=><button type="button" key={t} aria-pressed={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {tab==='Expenses'&&<><div className="fledger-tools"><input aria-label="Search top expenses" placeholder="Search category, date or record ID" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Sort expenses" value={sort} onChange={e=>setSort(e.target.value)}><option value="amount">Highest amount</option><option value="date">Latest date</option></select><button type="button" disabled={!records.length} onClick={exportCSV}>Download CSV</button></div><p>Top recorded expenses · {records.length} shown (not full transaction history)</p>{records.map(t=>{const Icon=icons[t.category_clean]||Layers;return <div className="fledger-row" key={t.record_id} style={{'--accent':ledgerColors[t.category_clean]||'#a6b6ce'}}><div className="fledger-icon"><Icon size={21}/></div><div><strong>{t.category_clean}</strong><small>{t.record_id}</small></div><small>{t.date_clean}</small><b>{formatMoney(t.amount_numeric)}</b></div>})}{!records.length&&<p>No matching expenses.</p>}</>}
    {tab==='Categories'&&<>
      {categories.length===1 && <p className="fledger-category-note"><Info size={18}/> {categories[0].category} accounts for all recorded expenses in this period. Other categories have no recorded expenses.</p>}
      {!categories.length && <p className="fledger-category-note"><Info size={18}/> No expenses were recorded for this period.</p>}
      {[...categories, ...Object.keys(ledgerColors).filter(name=>!categories.some(c=>c.category===name)).map(category=>({category,amount:null,percentage:null}))].map(t=>{
        const Icon=icons[t.category]||Layers;
        const missing=t.amount==null;
        return <div className={'fledger-row'+(missing?' fledger-unrecorded':'')} key={t.category} style={{'--accent':missing?'#a4a8b0':ledgerColors[t.category]||'#a6b6ce'}}>
          <div className="fledger-icon"><Icon size={21}/></div>
          <div><strong>{t.category}</strong><div className="fledger-track"><i style={{width:(missing?0:Math.max(0,Math.min(100,t.percentage)))+'%'}}/></div></div>
          <small>{missing?'—':t.percentage+'%'}</small><b>{missing?'No records':formatMoney(t.amount)}</b>
        </div>;
      })}
      <p>Unrecorded categories do not establish zero actual spending.</p>
    </>}
    {tab==='Data quality'&&<div className="fledger-quality"><h3 style={{color:passed?'#82c8b3':'#e6bd71'}}><ShieldCheck size={22}/> {passed?'Category reconciliation passed':'Category reconciliation requires review'}</h3>{[['Dataset',summary.dataset_origin],['Currency',summary.currency],['Eligible records',summary.total_eligible_records]].map(([k,v])=><div key={k}><span>{k}</span><strong>{v??'Not recorded'}</strong></div>)}</div>}
    </div></details>;
}

export default function MoneyUniverse({ onBack }) {
  const [selected, setSelected] = useState("");
  const [users, setUsers] = useState([]);
  const [months, setMonths] = useState([]);

  const [userId, setUserId] = useState("");
  const [month, setMonth] = useState("");

  const [summary, setSummary] = useState(null);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMonths, setLoadingMonths] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);


  // ==========================================
  // LOAD AVAILABLE USERS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    setLoadingUsers(true);
    setError("");

    getUsers({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;

        const availableUsers = data.users || [];

        setUsers(availableUsers);

        setUserId((previous) =>
          availableUsers.includes(previous)
            ? previous
            : availableUsers.includes("U110")
              ? "U110"
              : availableUsers[0] || ""
        );

        if (!availableUsers.length) {
          setError("No eligible users were found.");
        }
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
  }, [refresh]);


  // ==========================================
  // LOAD MONTHS FOR SELECTED USER
  // ==========================================

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    setLoadingMonths(true);
    setError("");
    setMonths([]);
    setMonth("");
    setSummary(null);

    getMonths(userId, {
      signal: controller.signal,
    })
      .then((data) => {
        if (controller.signal.aborted) return;

        const availableMonths = data.months || [];

        setMonths(availableMonths);

        setMonth(
          userId === "U110" &&
          availableMonths.includes("2021-07")
            ? "2021-07"
            : availableMonths[0] || ""
        );

        if (!availableMonths.length) {
          setError("No eligible months were found.");
        }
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
  }, [userId, refresh]);


  // ==========================================
  // LOAD MONTHLY FINANCIAL SUMMARY
  // ==========================================

  useEffect(() => {
    if (!userId || !month || loadingMonths) return;

    const controller = new AbortController();

    setLoadingSummary(true);
    setSummary(null);
    setError("");

    getFinancialSummary(userId, month, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setSummary(data);
        }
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
  }, [userId, month, loadingMonths, refresh]);


  // ==========================================
  // FILTER HANDLERS
  // ==========================================

  function handleUserChange(event) {
    setLoadingMonths(true);
    setSummary(null);
    setMonths([]);
    setMonth("");
    setUserId(event.target.value);
  }

  function handleMonthChange(event) {
    setSummary(null);
    setLoadingSummary(true);
    setMonth(event.target.value);
  }

  const loading =
    loadingUsers || loadingMonths || loadingSummary;

  const currentSummary =
    summary?.user_id === userId &&
    summary?.month === month
      ? summary
      : null;


  const categories = currentSummary?.category_breakdown || [];
  const active = categories.find(c => c.category === selected) || categories[0];
  const locations = {Rent:[27,30], Entertainment:[62,25], Travel:[87,40], Utilities:[17,64], Food:[38,76], Education:[65,76], Health:[88,65]};
  const colors = ["#c9aa78", "#347d68", "#8196a5", "#9987ae", "#ad785b", "#777e8a", "#b7b4a2"];
  const icons = {Rent:House, Travel:Car, Food:Utensils, Entertainment:Clapperboard, Education:GraduationCap, Health:HeartPulse, Utilities:Zap};
  const scale = Math.max(1, currentSummary?.recorded_income || 0, currentSummary?.recorded_expenses || 0);
  const diff = currentSummary?.recorded_difference;
  return <main className="fso-page">
    <header className="fso-header"><div><button className="fso-back" onClick={onBack}><ArrowLeft size={17}/> Back to Home</button><h1>Spending Overview</h1><p>Explore where your money goes and what it means for you.</p></div>
    </header><FinancialSelector users={users} months={months} userId={userId} month={month} onUserChange={handleUserChange} onMonthChange={handleMonthChange} loadingUsers={loadingUsers} loadingMonths={loadingMonths}/>
    {loading && <p role="status">Loading financial activityΓÇª</p>}
    {!loading && error && <div role="alert"><p>{error}</p><button className="fso-back" onClick={()=>setRefresh(v=>v+1)}>Try again</button></div>}
    {!loading && !error && currentSummary && <>
      <section className="fso-world-grid"><div><div className="fso-city"><img src={city} alt="Miniature city representing everyday spending categories"/>{categories.filter(c=>locations[c.category]).map(c=><button key={c.category} className={'fso-hotspot '+(active?.category===c.category?'active':'')} style={{'--x':locations[c.category][0]+'%','--y':locations[c.category][1]+'%'}} aria-pressed={active?.category===c.category} onClick={()=>setSelected(c.category)}>{(() => {const Icon=icons[c.category]; return Icon ? <Icon size={16}/> : null;})()}{c.category}</button>)}</div><p style={{textAlign:'center'}}>Choose a location to explore your spending.</p><div className="fso-category-buttons">{categories.map(c=><button key={c.category} className={active?.category===c.category?'active':''} aria-pressed={active?.category===c.category} onClick={()=>setSelected(c.category)}>{c.category}</button>)}</div></div>
      <article className="fso-panel fso-insight"><h2><Activity size={20}/> Your month at a glance</h2><h3>{diff == null?'Income information is unavailable.':diff<0?'Your recorded expenses exceeded your recorded income.':diff>0?'Your recorded income exceeded your recorded expenses.':'Your recorded income and expenses were equal.'}</h3>{active?<div className="fso-selected" aria-live="polite"><h2>{active.category}</h2><span className="fso-small">Selected spending category</span><div className="fso-amount">{formatMoney(active.amount)}</div><div className="fso-track"><div className="fso-fill" style={{width:Math.max(0,Math.min(100,active.percentage))+'%'}}/></div><p>{active.percentage}% of recorded expenses.</p></div>:<p>No recorded expenses for this period.</p>}</article></section>
      <section className="fso-snapshot">
      <article className="fso-panel fsnap-panel">
        <div className="fsnap-heading"><h2>Your financial balance</h2><Wallet size={23}/></div>
        <p>Understand the relationship between income and expenses.</p>
        <div className="fsnap-metrics">
          <div><ArrowDownLeft size={23}/><span>Recorded income</span><strong>{formatMoney(currentSummary.recorded_income)}</strong></div>
          <div><ArrowUpRight size={23}/><span>Recorded expenses</span><strong>{formatMoney(currentSummary.recorded_expenses)}</strong></div>
        </div>
        <svg className="fsnap-flow" viewBox="0 0 340 145" role="img" aria-label="Relative recorded income and expenses">
          <defs><linearGradient id="fsnap-in"><stop stopColor="#347d68" stopOpacity=".3"/><stop offset="1" stopColor="#8ed5b9"/></linearGradient><linearGradient id="fsnap-out"><stop stopColor="#c9aa78"/><stop offset="1" stopColor="#c9aa78" stopOpacity=".3"/></linearGradient></defs>
          {[[currentSummary.recorded_income,20,131,'fsnap-in'],[currentSummary.recorded_expenses,209,320,'fsnap-out']].map(([v,x1,x2,id])=>{const h=72*Math.max(0,v||0)/scale;return <path key={id} d={`M${x1} ${72-h/2} C${x1+45} ${72-h/2} ${x2-45} ${72-h/2} ${x2} ${72-h/2} L${x2} ${72+h/2} C${x2-45} ${72+h/2} ${x1+45} ${72+h/2} ${x1} ${72+h/2} Z`} fill={`url(#${id})`}/>})}
          <rect x="131" y="27" width="78" height="90" rx="14" fill="#20242a" stroke="#c9aa7866"/>
          <Wallet x="153" y="44" width="34" height="34" color="#d8bf94" strokeWidth={1.4}/>
          <text x="170" y="96" textAnchor="middle" fill="#f2eee5" fontSize="10">Money flow</text>
          <text x="20" y="132" fill="#a4a8b0" fontSize="11">Income</text><text x="320" y="132" textAnchor="end" fill="#a4a8b0" fontSize="11">Expenses</text>
        </svg>
        <div className="fsnap-balance"><span>Income minus expenses</span><strong className={diff==null?'':diff<0?'fso-negative':'fso-positive'}>{formatMoney(diff)}</strong><p>{diff==null?'Income information is unavailable.':currentSummary.recorded_income>0?`Recorded expenses were ${(currentSummary.recorded_expenses/currentSummary.recorded_income).toFixed(2)} times recorded income.`:diff<0?'Recorded expenses exceeded recorded income.':'Recorded income covered recorded expenses.'}</p></div>
        <p className="fsnap-foot">Excludes savings-labeled outflows of {formatMoney(currentSummary.savings_labeled_outflows)}.</p>
      </article>
      <article className="fso-panel fsnap-panel">
        <div className="fsnap-heading"><h2>Where your money goes</h2><Layers size={23}/></div>
        <p>Select a category to explore your spending.</p>
        {categories.length>0?<div className="fsnap-distribution">
          <div className="fsnap-ring"><div className="fsnap-center" aria-live="polite"><span>{active?.category}</span><strong>{formatMoney(active?.amount)}</strong><small>{active?.percentage}% of expenses</small></div><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="amount" nameKey="category" innerRadius="72%" outerRadius="94%" paddingAngle={2} stroke="none" isAnimationActive={false} onClick={(_,i)=>setSelected(categories[i].category)}>{categories.map((c,i)=><Cell key={c.category} fill={(ledgerColors[c.category]||'#a6b6ce')} opacity={active?.category===c.category?1:.45}/>)}</Pie></PieChart></ResponsiveContainer></div>
          <div className="fsnap-categories">{categories.map((c,i)=>{const Icon=icons[c.category]||Layers;const color=(ledgerColors[c.category]||'#a6b6ce');return <button type="button" key={c.category} aria-pressed={active?.category===c.category} onClick={()=>setSelected(c.category)}><Icon size={19} color={color}/><div><div className="fsnap-cat-label"><span>{c.category}</span><strong>{formatMoney(c.amount)}</strong></div><div className="fsnap-track"><i style={{width:Math.max(0,Math.min(100,c.percentage))+'%',background:color}}/></div></div><small>{c.percentage}%</small></button>})}</div>
        </div>:<p>No expenses recorded.</p>}
        <div className="fsnap-total"><span>Total recorded expenses</span><strong>{formatMoney(currentSummary.recorded_expenses)}</strong></div>
      </article></section>
      <FinancialLedger key={userId+month} summary={currentSummary} categories={categories} icons={icons} month={month} userId={userId}/>
      <div className="fso-note"><ShieldCheck size={19}/><div><strong>Understanding your financial insights</strong><p>Your insights are based on available financial records. Some transactions may not be included, so the amounts shown may differ from your actual savings, debt or bank balance. Savings-labeled transactions are not confirmed savings.</p></div></div>
    </>}
  </main>;
}
