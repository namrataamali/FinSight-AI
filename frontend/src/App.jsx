
import { useEffect, useState, lazy, Suspense } from "react";

import { motion, AnimatePresence } from "motion/react";

import {
  ArrowUpRight,
  Orbit,
  Sparkles,
  Wallet,
  Fingerprint,
  ScanSearch,
  BrainCircuit,
  LockKeyhole
} from "lucide-react";

import { getHealth } from "./services/api";

const MoneyUniverse = lazy(() => import("./pages/MoneyUniverse"));
const SpendingDNA = lazy(() => import("./pages/SpendingDNA"));
const TimeMachine = lazy(() => import("./pages/TimeMachine"));
const TransactionDetective = lazy(() => import("./pages/TransactionDetective"));
const SpendingOptimizer = lazy(() => import("./pages/SpendingOptimizer"));
const AICopilot = lazy(() => import("./pages/AICopilot"));

import Home from "./pages/Home";
import "./App.css";


// ==================================================
// 01 — FinSight AI Modules
// ==================================================

const modules = [

  {
    number: "01",
    id: "money-universe",
    title: "Money Universe",
    description:
      "Explore your financial world through interactive spending orbits and financial insights.",
    icon: Orbit,
    available: true
  },

  {
    number: "02",
    id: "spending-dna",
    title: "Spending DNA",
    description:
      "Discover patterns hidden inside your spending behavior through machine learning.",
    icon: Fingerprint,
    available: true
  },

  {
    number: "03",
    id: "time-machine",
    title: "Financial Time Machine",
    description:
      "Explore how hypothetical decisions could change your financial outcomes.",
    icon: Wallet,
    available: true
  },

  {
    number: "04",
    id: "transaction-detective",
    title: "Transaction Detective",
    description:
      "Investigate transaction inconsistencies and review financial data quality.",
    icon: ScanSearch,
    available: true
  },

  {
    number: "05",
    id: "spending-optimizer",
    title: "Spending Optimizer",
    description:
      "Set financial targets, protect essential expenses and discover achievable spending reductions.",
    icon: Sparkles,
    available: true
  },

  {
    number: "06",
    id: "ai-copilot",
    title: "FinSight AI Copilot",
    description:
      "Ask financial questions and discover insights grounded in your recorded data.",
    icon: BrainCircuit,
    available: true
  }

];


// ==================================================
// 02 — Main Application
// ==================================================

export default function App() {

  const [activePage, setActivePage] =
    useState("home");

  const [backendStatus, setBackendStatus] =
    useState("connecting");


  // ------------------------------------------------
  // Backend Health Monitoring
  // ------------------------------------------------

  useEffect(() => {

    const controller = new AbortController();

    async function checkBackend() {

      try {

        const data = await getHealth({
          signal: controller.signal
        });

        if (!controller.signal.aborted) {

          setBackendStatus(
            data.backend === "running"
              ? "online"
              : "offline"
          );

        }

      } catch {

        if (!controller.signal.aborted) {
          setBackendStatus("offline");
        }

      }

    }

    checkBackend();

    const interval = setInterval(
      checkBackend,
      15000
    );

    return () => {

      controller.abort();

      clearInterval(interval);

    };

  }, []);


  // ------------------------------------------------
  // Navigation
  // ------------------------------------------------

  function navigateTo(page) {

    setActivePage(page);

    window.scrollTo({
      top: 0,
      behavior: "instant"
    });

  }


  const statusText = {

    connecting: "CONNECTING",

    online: "BACKEND ONLINE",

    offline: "BACKEND OFFLINE"

  };


  const statusColor = {

    connecting: "#FDE68A",

    online: "#7BF4CA",

    offline: "#FCA5A5"

  };


  // ==================================================
  // 03 — Application Interface
  // ==================================================

  return (

    <div className="app-shell">

      {/* Navigation Bar */}

      <nav className='fs-navbar'><button className='fs-brand' onClick={() => navigateTo('home')}>FinSight <span>AI</span></button><div className='fs-nav-links'><button aria-current={activePage === 'home' ? 'page' : undefined} onClick={() => navigateTo('home')}>Home</button><button aria-current={! ['home', 'ai-copilot'].includes(activePage) ? 'page' : undefined} onClick={() => navigateTo('money-universe')}>Analytics</button><button aria-current={activePage === 'ai-copilot' ? 'page' : undefined} onClick={() => navigateTo('ai-copilot')}>AI Assistant</button></div></nav>{backendStatus === 'offline' && <div className='fs-offline' role='status'>Financial services are temporarily unavailable.</div>}


      <Suspense fallback={<div role="status" style={{padding:80,textAlign:"center",color:"#d8bf94"}}>Loading financial workspace...</div>}><AnimatePresence mode="wait">

        {/* =========================================
            HOME PAGE
        ========================================= */}

        {activePage === "home" && (
          <Home key="home" navigateTo={navigateTo} />

        )}


        {/* =========================================
            MODULE 01 — MONEY UNIVERSE
        ========================================= */}

        {activePage === "money-universe" && (

          <MoneyUniverse
            key="money-universe"
            onBack={() => navigateTo("home")}
          />

        )}


        {/* =========================================
            MODULE 02 — SPENDING DNA
        ========================================= */}

        {activePage === "spending-dna" && (

          <SpendingDNA
            key="spending-dna"
            onBack={() => navigateTo("home")}
          />

        )}


        {/* =========================================
            MODULE 03 — FINANCIAL TIME MACHINE
        ========================================= */}

        {activePage === "time-machine" && (

          <TimeMachine
            key="time-machine"
            onBack={() => navigateTo("home")}
          />

        )}


        {/* =========================================
            MODULE 04 — TRANSACTION DETECTIVE
        ========================================= */}

        {activePage === "transaction-detective" && (

          <TransactionDetective
            key="transaction-detective"
            onBack={() => navigateTo("home")}
          />

        )}


        {/* =========================================
            MODULE 05 — SPENDING OPTIMIZER
        ========================================= */}

        {activePage === "spending-optimizer" && (

          <SpendingOptimizer
            key="spending-optimizer"
            onBack={() => navigateTo("home")}
          />

        )}


        {/* =========================================
            MODULE 06 — FINSIGHT AI COPILOT
        ========================================= */}

        {activePage === "ai-copilot" && (

          <AICopilot
            key="ai-copilot"
            onBack={() => navigateTo("home")}
          />

        )}

      </AnimatePresence></Suspense>


      {/* Footer */}

      <footer className='fs-footer'><span>FinSight AI</span><span>&copy; 2026 FinSight AI</span></footer>

    </div>

  );

}
