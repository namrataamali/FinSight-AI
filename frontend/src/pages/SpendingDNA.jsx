import FinancialSelector from "../components/FinancialSelector";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

import {
  ArrowLeft, House, Utensils, Car, HeartPulse, GraduationCap, Zap, Clapperboard, Database, Network, Users, Lightbulb,
  Fingerprint,
  Wallet,
  Layers,
  Activity,
  Target,
  UserRound,
  CalendarDays,
  BrainCircuit,
  ShieldCheck,
  Info,
  LoaderCircle,
  RefreshCw,
  ScanLine,
} from "lucide-react";

import {
  getUsers,
  getMonths,
  getSpendingDNA,
} from "../services/api";

import "./SpendingDNA.css";


// --------------------------------------------------
// 1. Configuration
// --------------------------------------------------

const COLORS = [
  "#A78BFA",
  "#5EEAD4",
  "#60A5FA",
  "#FDBA74",
  "#F472B6",
  "#86EFAC",
  "#FDE68A",
  "#67E8F9",
  "#C4B5FD",
];

const CLUSTER_COLORS = {
  0: "#A78BFA",
  1: "#FDBA74",
  2: "#5EEAD4",
};

function formatMoney(value) {
  if (value == null) return "Not recorded";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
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
    year: "numeric",
  });
}


// --------------------------------------------------
// 2. Financial fingerprint visualization
// --------------------------------------------------

const categoryColors = {Entertainment:'#c3a5e8',Travel:'#82c8b3',Utilities:'#e6bd71',Education:'#91b7ed',Food:'#e7a07c',Rent:'#a6b6ce',Health:'#e49caf'};
const mosaicIcons={Rent:House,Food:Utensils,Travel:Car,Health:HeartPulse,Education:GraduationCap,Utilities:Zap,Entertainment:Clapperboard};
function FinancialFingerprint({categories}) {
  const [selected,setSelected]=useState(null);
  const palette={Entertainment:'#c3a5e8',Travel:'#82c8b3',Utilities:'#e6bd71',Education:'#91b7ed',Food:'#e7a07c',Rent:'#a6b6ce',Health:'#e49caf'};
  const items=categories.filter(c=>Number(c.amount)>0);
  const total=items.reduce((a,c)=>a+Number(c.amount),0);
  const active=items.find(c=>c.category===selected)||items[0];
  const color=c=>palette[c.category]||'#c9aa78';
  const share=c=>total?Number(c.amount)/total*100:0;
  return <section className="dna-fingerprint-panel solar-panel">
    <h2>Your spending orbit</h2><p>Explore the categories surrounding your recorded expenses.</p>
    {active ? <><svg className="solar-map" viewBox="0 0 760 480" aria-label="Spending planets sized by recorded expense share">
      <defs>{items.map((c,i)=><radialGradient key={c.category} id={'solarPlanet'+i} cx="28%" cy="24%" r="80%"><stop offset="0%" stopColor="#fff"/><stop offset="25%" stopColor={color(c)}/><stop offset="100%" stopColor={color(c)} stopOpacity=".28"/></radialGradient>)}</defs>
      {[90,145,200].map(r=><ellipse key={r} cx="380" cy="240" rx={r*1.42} ry={r*.82} fill="none" stroke="#c9aa78" strokeOpacity=".22" strokeDasharray="3 7"/>)}
      <circle cx="380" cy="240" r="77" fill="#24282c" stroke="#c9aa78" strokeWidth="1.5"/>
      <text x="380" y="236" textAnchor="middle" fill="#f2eee5" fontSize="20">{formatMoney(total)}</text><text x="380" y="259" textAnchor="middle" fill="#c9aa78" fontSize="12">Recorded expenses</text>
      {items.map((c,i)=>{const a=i/items.length*Math.PI*2-Math.PI/2;const x=380+Math.cos(a)*280,y=240+Math.sin(a)*164;const r=Math.sqrt(share(c))*5.2;return <g key={c.category} role="button" tabIndex={0} aria-label={`${c.category}: ${share(c).toFixed(2)} percent`} aria-pressed={active.category===c.category} onClick={()=>setSelected(c.category)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(c.category);}}} className="solar-planet"><circle cx={x} cy={y} r={Math.max(r+5,20)} fill="transparent" stroke={color(c)} strokeWidth={active.category===c.category?2:0}/><circle cx={x} cy={y} r={r} fill={'url(#solarPlanet'+i+')'} stroke={color(c)}/><text x={x} y={y+r+17} textAnchor="middle" fill={color(c)} fontSize="13">{c.category}</text><text x={x} y={y+r+33} textAnchor="middle" fill="#f2eee5" fontSize="12">{share(c).toFixed(2)}%</text></g>})}
    </svg><p className="solar-caption">Planet area represents expense share. Orbit positions are illustrative.</p>
    <div className="solar-buttons">{items.map(c=><button type="button" key={c.category} aria-pressed={active.category===c.category} onClick={()=>setSelected(c.category)} style={{'--planet':color(c)}}>{c.category} · {share(c).toFixed(2)}%</button>)}</div>
    <div className="solar-insight" style={{'--planet':color(active)}} aria-live="polite"><div><h3>{active.category}</h3><p>Approximately ₹{share(active).toFixed(1)} of every ₹100 in recorded expenses went to this category.</p></div><strong>{formatMoney(active.amount)}</strong></div></>:<p>No recorded expenses for this period.</p>}
  </section>;
}

function BehaviorCard({
  label,
  value,
  description,
  icon: Icon,
  color,
}) {

  return (
    <motion.div
      className="financial-metric-card"
      style={{ "--metric-color": color }}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
    >

      <div className="metric-top">
        <span>{label}</span>

        <div className="metric-icon">
          <Icon size={20} />
        </div>
      </div>

      <h2>{value}</h2>

      <p>{description}</p>

    </motion.div>
  );
}


// --------------------------------------------------
// 4. Main Spending DNA page
// --------------------------------------------------

export default function SpendingDNA({ onBack }) {

  const [users, setUsers] = useState([]);
  const [months, setMonths] = useState([]);

  const [userId, setUserId] = useState("");
  const [month, setMonth] = useState("");

  const [report, setReport] = useState(null);

  const [loadingUsers, setLoadingUsers] =
    useState(true);

  const [loadingMonths, setLoadingMonths] =
    useState(false);

  const [loadingReport, setLoadingReport] =
    useState(false);

  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);


  // Load available users
  useEffect(() => {

    const controller = new AbortController();

    setLoadingUsers(true);
    setError("");

    getUsers({ signal: controller.signal })

      .then((data) => {

        if (controller.signal.aborted) return;

        setUsers(data.users);

        setUserId((previous) =>
          data.users.includes(previous)
            ? previous
            : data.users.includes("U110")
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

  }, [refresh]);


  // Load months for selected user
  useEffect(() => {

    if (!userId) return;

    const controller = new AbortController();

    setLoadingMonths(true);
    setLoadingReport(false);
    setMonths([]);
    setMonth("");
    setReport(null);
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

  }, [userId, refresh]);


  // Generate actual model prediction
  useEffect(() => {

    if (!userId || !month || loadingMonths) {
      return;
    }

    const controller = new AbortController();

    setLoadingReport(true);
    setReport(null);
    setError("");

    getSpendingDNA(userId, month, {
      signal: controller.signal,
    })

      .then((data) => {
        if (!controller.signal.aborted) {
          setReport(data);
        }
      })

      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      })

      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingReport(false);
        }
      });

    return () => controller.abort();

  }, [userId, month, loadingMonths]);


  const loading =
    loadingUsers ||
    loadingMonths ||
    loadingReport;

  const currentReport =
    report?.user_id === userId &&
    report?.month === month
      ? report
      : null;

  const successful =
    currentReport?.status === "success";

  const accent =
    CLUSTER_COLORS[currentReport?.cluster_id]
    || "#A78BFA";

  const modelInfo =
    currentReport?.model_information;

  const validation =
    modelInfo?.validation;


  return (
    <motion.main
      className="money-universe-page spending-dna-page"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >

      {/* Page header */}

      <header className="universe-header">

        <button
          type="button"
          className="back-button"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
          Back to Home
        </button>

        <div className="universe-heading">

          <span className="section-kicker">
            
          </span>

          <h1>
            Spending <span>Insights</span>
          </h1>

          <p>
            Discover the patterns hidden inside
            your recorded financial behavior.
          </p>

        </div>

      </header>


      {/* User and month filters */}

      <details className="dna-compact-scope">
        <summary>
          <span className="dna-compact-values"><UserRound size={17}/><span>{userId ? `Profile ${userId}` : 'Select profile'}</span><CalendarDays size={17}/><span>{formatMonth(month) || 'Select month'}</span></span>
          <span className="dna-compact-change">Change <span aria-hidden="true">⌄</span></span>
        </summary>
        <div className="dna-compact-content">
          <FinancialSelector users={users} months={months} userId={userId} month={month} loadingUsers={loadingUsers} loadingMonths={loadingMonths} onUserChange={e=>{setLoadingMonths(true);setReport(null);setMonths([]);setMonth("");setUserId(e.target.value);}} onMonthChange={e=>{setReport(null);setLoadingReport(true);setMonth(e.target.value);}} />
        </div>
      </details>
      <div className="dna-scope-note"><span><ShieldCheck size={16}/> Original records · K-Means analysis</span><button type="button" disabled={loading} onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={16}/> Refresh</button></div>

      {/* Loading and error states */}

      {loading && (
        <div className="universe-loading">
          <LoaderCircle
            size={35}
            className="dna-spinner"
          />

          <h3>Understanding your spending habits</h3>

          <p>
            Analyzing recorded expenses using
            our trained clustering model.
          </p>
        </div>
      )}

      {error && !loading && (
        <div className="universe-error">
          <Info size={24} />
          <h3>Unable to generate analysis</h3>
          <p>{error}</p>

          <button
            type="button"
            className="back-button"
            onClick={() => setRefresh((value) => value + 1)}
          >
            Try Again
          </button>
        </div>
      )}


      {/* Analysis results */}

      {!loading && !error && currentReport && (

        <>

          {/* Spending identity */}

          <motion.section
            className="dna-identity-panel"
            style={{ "--dna-accent": accent }}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
          >

            <div className="dna-identity-icon">
              <Fingerprint size={85} strokeWidth={1.2} />
            </div>

            <div className="dna-identity-content">

              <span className="section-kicker">
                Your monthly spending pattern
              </span>

              <h2>
                {successful
                  ? currentReport.spending_pattern
                  : "Insufficient Spending Data"}
              </h2>

              <p>{currentReport.description}</p>

              <div className="dna-identity-tags">

                <span>
                  {successful
                    ? "Closest model group"
                    : "Not classified"}
                </span>

                <span>{userId}</span>

                <span>{formatMonth(month)}</span>

              </div>

            </div>

            <div className="dna-identity-decoration">
              <ScanLine size={100} strokeWidth={0.6} />
            </div>

          </motion.section>


          {/* Behavioral metrics */}

          <div className="financial-metrics-grid">

            <BehaviorCard
              label="Recorded Expenses"
              value={formatMoney(
                currentReport.recorded_expenses
              )}
              description={`${currentReport.expense_transactions} expense transactions`}
              icon={Wallet}
              color="#5EEAD4"
            />

            <BehaviorCard
              label="Active Categories"
              value={
                currentReport.active_spending_categories
              }
              description="Categories with recorded spending"
              icon={Layers}
              color="#A78BFA"
            />

            <BehaviorCard
              label="Spending concentration"
              value={
                currentReport.recorded_expenses > 0
                  ? currentReport.spending_concentration.toFixed(2)
                  : "N/A"
              }
              description="Closer to 1 means spending is more concentrated"
              icon={Activity}
              color="#60A5FA"
            />

            <BehaviorCard
              label="Largest Category Share"
              value={
                currentReport.recorded_expenses > 0
                  ? `${(
                      currentReport.largest_category_share
                      * 100
                    ).toFixed(2)}%`
                  : "N/A"
              }
              description="Share of the dominant spending category"
              icon={Target}
              color="#FDBA74"
            />

          </div>


          {/* Financial fingerprint */}

          {currentReport.category_breakdown.length > 0 && (

            <FinancialFingerprint key={`${userId}-${month}`} categories={currentReport.category_breakdown}/>
          )}

          {/* Cluster comparison */}

          {successful && (

            <section className="dna-cluster-panel">

              <div className="dna-panel-heading">

                <div>

                  <span className="section-kicker">
                    
                  </span>

                  <h2>Compare spending patterns</h2>

                </div>

                <BrainCircuit size={27} />

              </div>

              <p className="dna-muted">
                The model assigns the monthly spending
                pattern to the nearest trained cluster
                center. Smaller distances indicate
                greater proximity.
              </p>

              <div className="dna-cluster-grid">

                {currentReport.cluster_distances.map(
                  (item) => (

                    <div
                      key={item.cluster_id}
                      className={
                        item.selected
                          ? "dna-cluster-card selected"
                          : "dna-cluster-card"
                      }
                      style={{
                        "--dna-accent":
                          CLUSTER_COLORS[item.cluster_id],
                      }}
                    >

                      <div className="dna-cluster-top">

                        <span>
                          Pattern {item.cluster_id + 1}
                        </span>

                        {item.selected && (
                          <span className="dna-match-label">
                            Closest match
                          </span>
                        )}

                      </div>

                      <Fingerprint size={35} />

                      <h3>{item.name}</h3>

                      <strong>
                        {item.distance.toFixed(4)}
                      </strong>

                      <small>
                        Distance to cluster center
                      </small>

                    </div>
                  )
                )}

              </div>

              <p className="dna-muted">
                Cluster distances are not confidence
                percentages or probabilities.
              </p>

            </section>
          )}


          <section className="dna-friendly"><h2>Know your insights better</h2><div className="dna-friendly-grid">
          {[[CalendarDays,'#82c8b3','Your habits can change','This analysis reflects the selected month, not your permanent financial personality.'],[Wallet,'#91b7ed','Based on available records','Some actual financial activity may not be included.'],[Lightbulb,'#e6bd71','Guidance, not a judgment','Spending groups overlap. These insights are exploratory, not a financial health or credit-risk score.']].map(([Icon,color,title,body])=><article key={title} style={{'--tile':color}}><Icon size={26}/><h3>{title}</h3><p>{body}</p></article>)}
          </div></section>
          {/* Model transparency */}

          {modelInfo && (

            <section className="dna-method"><h2>Behind your insights</h2><p>How FinSight discovers patterns in recorded spending.</p><div className="dna-friendly-grid">{[[Database,'#82c8b3',validation?.train_observations,'Training observations'],[Network,'#c3a5e8',modelInfo.number_of_clusters,'Spending groups'],[Users,'#91b7ed',validation?.train_users!=null&&validation?.test_users!=null?validation.train_users+validation.test_users:null,'Training and testing users']].map(([Icon,color,value,label])=><article key={label} style={{'--tile':color}}><Icon size={27}/><strong>{value?.toLocaleString('en-IN')??'Not available'}</strong><p>{label}</p></article>)}</div><div className="dna-journey"><span><Database/> Financial records</span><span aria-hidden="true">→</span><span><BrainCircuit/> Pattern analysis</span><span aria-hidden="true">→</span><span><Lightbulb/> Your insights</span></div><details className="dna-transparency-panel"><summary>Explore technical details and validation</summary>

              <div className="dna-panel-heading">

                <div>

                  <span className="section-kicker">
                    
                  </span>

                  <h2>Model Transparency</h2>

                </div>

                <ShieldCheck size={26} />

              </div>

              <div className="dna-report">
<div className="dna-report-top">{[['Algorithm',modelInfo.algorithm+' · '+modelInfo.number_of_clusters+' groups','#c3a5e8'],['Observations',validation?.train_observations+validation?.test_observations,'#82c8b3'],['Financial profiles',validation?.train_users+validation?.test_users,'#91b7ed']].map(([label,value,color])=><article key={label} style={{'--tone':color}}><span>{label}</span><strong>{typeof value==='number'&&!Number.isFinite(value)?'Not available':value}</strong><small>{label==='Observations'?modelInfo.training_source+' data':label==='Financial profiles'?'Training and testing users':'Spending pattern analysis'}</small></article>)}</div>
<h3>Training and testing distribution</h3>
<div className="dna-split-label"><span>Training · {validation?.train_observations} observations</span><span>Testing · {validation?.test_observations} observations</span></div>
<div className="dna-split"><i style={{flex:validation?.train_observations||0}}/><i style={{flex:validation?.test_observations||0}}/></div>
<div className="dna-split-label"><span>{validation?.train_users} training users</span><span>{validation?.test_users} testing users</span></div>
<h3>Understanding model reliability</h3>
<div style={{display:'grid',gap:12,margin:'16px 0 24px'}}>
  <div style={{display:'flex',alignItems:'flex-start',gap:14,padding:18,borderRadius:12,background:'#82c8b310'}}>
    <ShieldCheck size={24} color="#82c8b3" style={{flexShrink:0}}/>
    <div><strong style={{color:'#82c8b3'}}>Pattern consistency</strong><p style={{margin:'6px 0 0',color:'#a4a8b0',lineHeight:1.7}}>We check whether different model initializations produce similar spending groups. This measures consistency, not prediction accuracy.</p></div>
  </div>
  <div style={{display:'flex',alignItems:'flex-start',gap:14,padding:18,borderRadius:12,background:'#e6bd7110'}}>
    <Info size={24} color="#e6bd71" style={{flexShrink:0}}/>
    <div><strong style={{color:'#e6bd71'}}>Flexible spending patterns</strong><p style={{margin:'6px 0 0',color:'#a4a8b0',lineHeight:1.7}}>Spending groups can overlap. Your habits may not fit perfectly into one group.</p></div>
  </div>
  <details style={{padding:16,border:'1px solid #ffffff18',borderRadius:12}}><summary style={{cursor:'pointer',color:'#c9aa78'}}>View technical scores</summary>
    <div style={{display:'grid',gap:12,marginTop:16}}>{[['Training silhouette',validation?.train_silhouette],['Testing silhouette',validation?.test_silhouette],['Initialization ARI',validation?.initialization_mean_ari]].map(([label,value])=><div key={label} style={{display:'flex',justifyContent:'space-between',gap:12,color:'#a4a8b0'}}><span>{label}</span><strong style={{color:'#f2eee5'}}>{Number.isFinite(value)?value.toFixed(4):'N/A'}</strong></div>)}</div>
  </details>
</div><h3>Data integrity checks</h3></div>
<div className="dna-validation-list">

                {Object.entries(
                  currentReport.validation || {}
                ).map(([key, value]) => (

                  <div key={key}>

                    <span>
                      {key.replaceAll("_", " ")}
                    </span>

                    <strong
                      style={{
                        color:
                          value === false
                            ? "#FCA5A5"
                            : "#5EEAD4",
                      }}
                    >
                      {typeof value === "boolean"
                        ? value ? "Passed" : "Failed"
                        : value}
                    </strong>

                  </div>

                ))}

              </div>

              <div className="dna-limitations">

                <Info size={22} />

                <div>

                  <h3>Understanding this analysis</h3>

                  <p>
                    The silhouette scores indicate
                    relatively weak cluster separation.
                    Interpret these clusters as exploratory
                    spending patterns.
                  </p>

                  <ul>
                    {(modelInfo.limitations || []).map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  {currentReport.interpretation_note && (
                    <p>
                      {currentReport.interpretation_note}
                    </p>
                  )}

                </div>

              </div>

            </details></section>
          )}

        </>
      )}

    </motion.main>
  );
}
