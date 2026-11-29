import { motion } from "motion/react";

import {
  ArrowRight,
  ArrowUpRight,
  ChartPie,
  Fingerprint,
  ChartNoAxesCombined,
  ScanSearch,
  SlidersHorizontal,
  BrainCircuit,
  Wallet,
  Layers
} from "lucide-react";

import "./Home.css";

const modules = [
  {
    id: "money-universe",
    title: "Spending Overview",
    description:
      "See where your money goes and understand your income and expenses.",
    icon: ChartPie,
    visual: "analytics",
    action: "View my spending"
  },
  {
    id: "spending-dna",
    title: "Spending Insights",
    description:
      "Discover your spending habits and understand how you manage your money.",
    icon: Fingerprint,
    visual: "fingerprint",
    action: "Discover my habits"
  },
  {
    id: "time-machine",
    title: "Financial Future Planner",
    description:
      "Explore how changes in your spending today could improve your finances tomorrow.",
    icon: ChartNoAxesCombined,
    visual: "simulation",
    action: "Explore your future"
  },
  {
    id: "transaction-detective",
    title: "Transaction Review",
    description:
      "Find possible errors in your transactions and review your financial records.",
    icon: ScanSearch,
    visual: "detective",
    action: "Review my transactions"
  },
  {
    id: "spending-optimizer",
    title: "Smart Spending Planner",
    description:
      "Find ways to reduce unnecessary expenses while protecting your essential needs.",
    icon: SlidersHorizontal,
    visual: "optimizer",
    action: "Plan my spending"
  },
  {
    id: "ai-copilot",
    title: "AI Financial Assistant",
    description:
      "Ask questions about your money and get answers based on your financial data.",
    icon: BrainCircuit,
    visual: "copilot",
    action: "Ask a question"
  }
];

function FinancialScene() {
  return (
    <div className="fs-scene" aria-hidden="true">

      <div className="fs-scene-floor" />

      <div className="fs-platform fs-platform-bottom" />
      <div className="fs-platform fs-platform-top" />

      <div className="fs-scene-orbit fs-orbit-one" />
      <div className="fs-scene-orbit fs-orbit-two" />

      <div className="fs-financial-core">
        <div className="fs-core-ring">
          <div className="fs-core-center">
            <ChartPie size={48} strokeWidth={1.3} />
          </div>
        </div>
      </div>

      <div className="fs-floating-panel fs-spending-panel">

        <div className="fs-panel-heading">
          <ChartPie size={17} />
          <span>Spending composition</span>
        </div>

        <div className="fs-mini-donut" />

        <div className="fs-panel-lines">
          <i />
          <i />
          <i />
        </div>

      </div>

      <div className="fs-floating-panel fs-scenario-panel">

        <div className="fs-panel-heading">
          <ChartNoAxesCombined size={17} />
          <span>Scenario analysis</span>
        </div>

        <svg viewBox="0 0 220 100">
          <path
            d="M0 25 H220 M0 50 H220 M0 75 H220"
            stroke="#ffffff12"
            fill="none"
          />

          <path
            d="M5 83 L40 68 L75 72 L110 44 L145 50 L180 25 L215 10"
            stroke="#d9b77a"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <path
            d="M5 83 L40 80 L75 70 L110 73 L145 62 L180 58 L215 46"
            stroke="#79aa94"
            strokeWidth="2"
            strokeDasharray="5 5"
            fill="none"
          />
        </svg>

      </div>

      <div className="fs-floating-panel fs-wallet-panel">
        <Wallet size={25} strokeWidth={1.4} />
        <div>
          <strong>Financial overview</strong>
          <span>Income and expenses</span>
        </div>
      </div>

      <div className="fs-floating-panel fs-ai-panel">
        <BrainCircuit size={25} strokeWidth={1.4} />
        <div>
          <strong>AI-assisted insights</strong>
          <span>Grounded in your data</span>
        </div>
      </div>

      <span className="fs-scene-caption">
        Illustrative financial visualization
      </span>

    </div>
  );
}

function ModuleVisual({ module }) { const Icon = module.icon; return (<div className={'fs-module-visual fs-visual-'+module.visual} aria-hidden='true'><div className='fs-visual-grid'/><div className='fs-object-base'/><div className='fs-object-shadow'/><div className='fs-sculpture'>{module.visual === 'analytics' && <div className='fs-donut-object'/>}{module.visual === 'fingerprint' && <svg viewBox='0 0 140 150' className='fs-dna-object'>{Array.from({length:13},(_,i)=><line key={i} x1={70+34*Math.sin(i*Math.PI/6)} x2={70-34*Math.sin(i*Math.PI/6)} y1={15+i*10} y2={15+i*10} stroke='#8294a8' strokeWidth='3'/>)}<path d='M70 15 C115 35 115 55 70 75 S25 115 70 135' fill='none' stroke='#d4dee9' strokeWidth='8' strokeLinecap='round'/><path d='M70 15 C25 35 25 55 70 75 S115 115 70 135' fill='none' stroke='#64788f' strokeWidth='8' strokeLinecap='round'/></svg>}{module.visual === 'simulation' && <div className='fs-portal-object'><div className='fs-portal-ring'/><div className='fs-portal-ring'/><div className='fs-portal-center'><Icon size={45} strokeWidth={1.5}/></div></div>}{module.visual === 'detective' && <div className='fs-detective-object'><div className='fs-document-object'><i/><i/><i/><i/></div><div className='fs-lens-object'/></div>}{module.visual === 'optimizer' && <div className='fs-bars-object'><i/><i/><i/><i/></div>}{module.visual === 'copilot' && <div className='fs-intelligence-object'><div className='fs-intelligence-ring'/><div className='fs-intelligence-ring'/><div className='fs-intelligence-core'><Icon size={44} strokeWidth={1.4}/></div>{Array.from({length:6},(_,i)=><i key={i} style={{'--node-angle':(i*60)+'deg'}}/>)}</div>}</div></div>); }

export default function Home({ navigateTo }) {
  return (
    <motion.main
      className="fs-home"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >

      <section className="fs-hero">

        <div className="fs-hero-content">

          <div className="fs-product-label">
            <Layers size={16} />
            Personal financial intelligence
          </div>

          <h1>
            Know your money.
            <span>Shape your future.</span>
          </h1>

          <p>
            Understand where your money goes, discover your spending habits and make confident decisions about your financial future.
          </p>

          <div className="fs-hero-actions">

            <button
              type="button"
              className="fs-primary-button"
              onClick={() => navigateTo("money-universe")}
            >
              Explore your finances
              <ArrowRight size={18} />
            </button>

            <button
              type="button"
              className="fs-secondary-button"
              onClick={() => navigateTo("ai-copilot")}
            >
              <BrainCircuit size={19} />
              Ask AI Financial Assistant
            </button>

          </div>

          

        </div>

        <FinancialScene />

      </section>

      <section className="fs-workspace">

        <div className="fs-section-heading">
          <div>
            <h2>Your financial workspace</h2>
            <p>
              Understand your money today. Make smarter decisions for tomorrow.
            </p>
          </div>
        </div>

        <div className="fs-modules-grid">

          {modules.map((module) => (

            <button
              type="button"
              className="fs-module-card"
              key={module.id}
              onClick={() => navigateTo(module.id)}
            >

              <ModuleVisual module={module} />

              <div className="fs-module-content">

                <h3>{module.title}</h3>

                <p>{module.description}</p>

                <div className="fs-module-action">
                  <span>{module.action}</span>
                  <ArrowUpRight size={17} />
                </div>

              </div>

            </button>

          ))}

        </div>

      </section>

      <section className='fs-how'><div className='fs-how-heading'><h2>How FinSight works</h2><p>From everyday transactions to smarter financial decisions.</p></div><div className='fs-how-grid'><article className='fs-how-step'><div className='fs-how-icon'><Wallet size={36} strokeWidth={1.4}/></div><h3>Explore your finances</h3><p>Select a financial profile and month to explore income, expenses and transactions.</p></article><article className='fs-how-step'><div className='fs-how-icon'><ChartNoAxesCombined size={36} strokeWidth={1.4}/></div><h3>Discover insights</h3><p>Understand spending habits, uncover patterns and identify possible transaction errors.</p></article><article className='fs-how-step'><div className='fs-how-icon'><BrainCircuit size={36} strokeWidth={1.4}/></div><h3>Plan your next move</h3><p>Explore future scenarios, find ways to reduce expenses and get insights based on your financial data.</p></article></div></section>

    </motion.main>
  );
}