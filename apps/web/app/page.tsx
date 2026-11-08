'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Rocket,
  BrainCircuit,
  UserCheck,
  ShieldAlert,
  PieChart,
  Layers,
  ArrowRight,
  Sparkles,
  Flame,
  CheckCircle2,
  Terminal,
  Code2,
  Clock,
  DollarSign,
  Search,
  ExternalLink,
  ChevronRight,
  TrendingDown,
  RefreshCw,
  GitCommit,
  Check,
  Key
} from 'lucide-react';
import NodeGraphCanvas from './components/NodeGraphCanvas';
import OverviewDonutCard from './components/OverviewDonutCard';
import MetricSparklineTile from './components/MetricSparklineTile';

export default function ConsulHomePage() {
  const [activeMode, setActiveMode] = useState<'FOUNDER' | 'ACCELERATOR'>('FOUNDER');
  const [selectedArchetype, setSelectedArchetype] = useState('B2B');
  const [interactiveGoal, setInteractiveGoal] = useState(
    'Scale to 100 enterprise B2B pilots while maintaining Burn Multiple < 1.3x and hedging 25% FX shock'
  );
  const [isSimulating, setIsSimulating] = useState(false);
  const [simStepCount, setSimStepCount] = useState(4);
  const [dagViewMode, setDagViewMode] = useState<'CANVAS' | 'CARDS'>('CANVAS');

  const ARCHETYPES = [
    {
      id: 'B2B',
      label: 'B2B Enterprise SaaS',
      goal: 'Scale to 100 enterprise B2B pilots while maintaining Burn Multiple < 1.3x and hedging 25% FX shock',
      headcount: 12,
      burnSavings: 48000,
      dagSteps: [
        { role: 'Chief Customer Officer', skill: 'customer-discovery.md', deliverable: 'Mom Test Audit: Flagged 2 polite-lie customer interviews' },
        { role: 'General Counsel', skill: 'regulatory-counsel.md', deliverable: 'Delaware C-Corp Flip & AfCFTA Protocol' },
        { role: 'Chief Financial Officer', skill: 'cfo-treasury.md', deliverable: 'Stress-tested 25% FX devaluation: Mandated $10k USDC reserve buffer' },
        { role: 'Head of Capital Markets', skill: 'venture-fundraiser.md', deliverable: 'Post-Money SAFE cap table modeled with MFN covenants' },
      ],
    },
    {
      id: 'HEALTH',
      label: 'HealthTech & BioTech',
      goal: 'Clear hospital Value Analysis Committee (VAC) review, execute BAA compliance, and validate IRB pilot',
      headcount: 14,
      burnSavings: 54000,
      dagSteps: [
        { role: 'Chief Customer Officer', skill: 'customer-discovery.md', deliverable: 'Interviewed 3 Outpatient Clinic Directors: Verified $8,400/mo no-show cost' },
        { role: 'General Counsel', skill: 'regulatory-counsel.md', deliverable: 'Audited HIPAA Business Associate Agreement (BAA) and data residency' },
        { role: 'Chief Financial Officer', skill: 'cfo-treasury.md', deliverable: 'Modeled hospital procurement 9-month cash runway cliff before VAC budget release' },
        { role: 'Head of Growth', skill: 'growth-marketer.md', deliverable: 'Designed low-friction wedge pilot for independent clinics to bypass 6-month enterprise RFP' },
      ],
    },
    {
      id: 'CLIMATE',
      label: 'ClimateTech & Hardware',
      goal: 'Reach Bill-of-Materials cost parity, pass CE/FCC certification, and disburse milestone grant stipends',
      headcount: 11,
      burnSavings: 42000,
      dagSteps: [
        { role: 'Chief Impact Officer', skill: 'decent-work-auditor.md', deliverable: 'Audited 18 solar microgrid maintenance contracts for UN SDG 8 fair wages' },
        { role: 'Chief Financial Officer', skill: 'cfo-treasury.md', deliverable: 'Stress-tested battery cell import tariffs and 30% currency devaluation shock' },
        { role: 'General Counsel', skill: 'regulatory-counsel.md', deliverable: 'Verified central bank regulatory sandbox eligibility for distributed energy payments' },
        { role: 'Milestone Escrow', skill: 'decent-work-auditor.md', deliverable: 'Triggered dual-signature HMAC release for technician stipends via M-Pesa B2C' },
      ],
    },
  ];

  const currentArchetypeData = ARCHETYPES.find(a => a.id === selectedArchetype) || ARCHETYPES[0];

  const handleSelectArchetype = (archetypeId: string) => {
    setSelectedArchetype(archetypeId);
    const arch = ARCHETYPES.find(a => a.id === archetypeId);
    if (arch) {
      setInteractiveGoal(arch.goal);
      triggerStaggeredDag();
    }
  };

  const triggerStaggeredDag = () => {
    setIsSimulating(true);
    setSimStepCount(1);
    setTimeout(() => setSimStepCount(2), 150);
    setTimeout(() => setSimStepCount(3), 300);
    setTimeout(() => {
      setSimStepCount(4);
      setIsSimulating(false);
    }, 450);
  };

  const handleSimulate = () => {
    triggerStaggeredDag();
  };

  return (
    <div className="space-y-16 py-4">
      {/* Top Banner: Garry Tan "Own Your Intelligence" Thesis */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-950/40 via-slate-900 to-indigo-950/40 border border-cyan-800/40 text-xs">
        <div className="flex items-center gap-2 text-cyan-300">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>
            <strong>Garry Tan's YC Keynote Thesis:</strong> &ldquo;Own Your Intelligence&rdquo; — A Workforce Made of Markdown in Git.
          </span>
        </div>
        <Link
          href="/dashboard/workforce"
          className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 transition"
        >
          <span>Inspect Markdown Roles</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Hero Section */}
      <section className="space-y-6 max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700/80 text-slate-300 text-xs font-mono font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>v1.0.0 Sovereign Operating System · Offline Deterministic Core</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-[1.1]">
          {activeMode === 'FOUNDER' ? (
            <>
              Run a 15-Person Startup <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                As a Company of One.
              </span>
            </>
          ) : (
            <>
              Supervise 50 Cohort Startups <br className="hidden sm:inline" />
              <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
                With Venture Covenants.
              </span>
            </>
          )}
        </h1>

        <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          {activeMode === 'FOUNDER'
            ? 'Consul pairs solo founders with an Agentic Co-Founder and a Workforce Made of Markdown in git. Zero rented SaaS silos. Built-in runway shock defense, Delaware flips, and milestone escrow.'
            : 'Automate accelerator batch operations: 100-point rubric application scoring, continuous cash runway alerts, FX devaluation stress-tests, and cryptographic dual-signature milestone disbursal.'}
        </p>

        {/* Mode Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveMode('FOUNDER')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMode === 'FOUNDER'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Founder Mode (Company of One)
          </button>
          <button
            onClick={() => setActiveMode('ACCELERATOR')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMode === 'ACCELERATOR'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BrainCircuit className="w-4 h-4" /> Accelerator Mode (Cohort OS)
          </button>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {activeMode === 'FOUNDER' ? (
            <>
              <Link
                href="/dashboard/cofounder"
                className="px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 font-bold text-white text-sm shadow-lg shadow-cyan-900/40 transition flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" /> Enter Co-Founder Office
              </Link>
              <Link
                href="/dashboard/workforce"
                className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-bold text-slate-200 text-sm transition flex items-center gap-2"
              >
                <BrainCircuit className="w-4 h-4 text-indigo-400" /> Inspect Markdown Workforce
              </Link>
              <Link
                href="/dashboard/integrations"
                className="px-5 py-3 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 text-slate-400 hover:text-white text-sm font-semibold transition flex items-center gap-1.5"
              >
                <Layers className="w-4 h-4" /> Rails Hub
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/dashboard/applications"
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-white text-sm shadow-lg shadow-indigo-900/40 transition flex items-center gap-2"
              >
                <Layers className="w-4 h-4" /> Admissions & Scoring
              </Link>
              <Link
                href="/dashboard/portfolio"
                className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-bold text-slate-200 text-sm transition flex items-center gap-2"
              >
                <BrainCircuit className="w-4 h-4 text-indigo-400" /> Cohort Runway Analytics
              </Link>
              <Link
                href="/dashboard/vault"
                className="px-5 py-3 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 text-slate-400 hover:text-white text-sm font-semibold transition flex items-center gap-1.5"
              >
                <Key className="w-4 h-4" /> Dual-Sig Vault
              </Link>
            </>
          )}
        </div>

        {/* Keyboard shortcut hint */}
        <div className="text-xs text-slate-500 font-mono">
          Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">⌘K</kbd> anywhere to open the Universal Command Palette
        </div>
      </section>

      {/* Sovereign Executive Intelligence Row (Matching Al Raihan & Efferd Samples 1 & 4) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Donut Progress Ring (5 cols) */}
        <div className="lg:col-span-5">
          <OverviewDonutCard
            title="Sovereign Capital & Retention"
            totalPercent="+27.4%"
            totalLabel="Capital Efficiency"
            breakdown={[
              { label: 'ARR Expansion', percentage: 48, delta: '+12.5%', color: '#22d3ee', dotBg: 'bg-cyan-400' },
              { label: 'Founder Equity', percentage: 32, delta: '+3.4%', color: '#818cf8', dotBg: 'bg-indigo-400' },
              { label: 'Unused Runway', percentage: 20, delta: '+6.2%', color: '#34d399', dotBg: 'bg-emerald-400' },
            ]}
          />
        </div>

        {/* 2x Metric Sparkline Tiles & Today's Cadence Card (7 cols) */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <MetricSparklineTile
            iconEmoji="📊"
            label="Net Monthly Burn Reduction"
            value="-$48,000 / mo"
            subtitle="Autonomous Markdown Workforce"
            theme="emerald"
          />
          <MetricSparklineTile
            iconEmoji="⚖️"
            label="Cap Table Dilution Shield"
            value="100% Uncapped SAFE"
            subtitle="Zero MFN / Subordination risk"
            theme="gold"
          />

          {/* Today's Cadence Squircle Card (Sample 1 Purple Card) */}
          <div className="sm:col-span-2 obsidian-card rounded-2xl p-5 border border-purple-500/30 bg-purple-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-purple-900/40 shrink-0">
                ⚡
              </div>
              <div>
                <div className="text-xs uppercase font-mono font-bold text-purple-400 tracking-wider">
                  Today's Execution Cadence
                </div>
                <div className="text-base font-extrabold text-white mt-0.5">
                  1,250 Orchestrated Tasks / Week
                </div>
                <div className="text-[11px] text-slate-400 flex items-center gap-3 mt-1">
                  <span>● 2 Discovery Calls</span>
                  <span>● 83(b) Postmarked</span>
                  <span>● AfCFTA Sandbox Active</span>
                </div>
              </div>
            </div>

            <Link
              href="/dashboard/cofounder"
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition shadow-md shadow-purple-900/30 shrink-0"
            >
              Open Office →
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Terminal Sandbox: Evil Martians High-Density Pattern */}
      <section className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white">
              Autonomous Resolver & Chief of Staff Execution Sandbox
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <GitCommit className="w-3.5 h-3.5 text-indigo-400" /> git:apps/api/src/skills
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-800 text-emerald-400 font-semibold">
              Live Simulation Mode
            </span>
          </div>
        </div>

        {/* Preset Archetype Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase font-mono text-slate-400">Select Archetype:</span>
          {ARCHETYPES.map((arch) => (
            <button
              key={arch.id}
              onClick={() => handleSelectArchetype(arch.id)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                selectedArchetype === arch.id
                  ? 'bg-cyan-600 text-white font-bold border border-cyan-400 shadow-sm'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
              }`}
            >
              {arch.label}
            </button>
          ))}
        </div>

        {/* Interactive Goal Form */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Target Strategic Objective
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={interactiveGoal}
              onChange={(e) => setInteractiveGoal(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-3 text-sm text-white focus:outline-none font-mono"
            />
            <button
              onClick={handleSimulate}
              disabled={isSimulating}
              className="px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 font-bold text-white text-xs transition flex items-center justify-center gap-2 disabled:opacity-50 shrink-0 shadow-lg shadow-cyan-900/30"
            >
              {isSimulating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Resolving DAG...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Decompose & Execute
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Resolver Output Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Metric 1 */}
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <div className="text-xs text-slate-400">
              {activeMode === 'FOUNDER' ? 'Equivalent Team Leverage' : 'Cohort Health Index'}
            </div>
            <div className="text-2xl font-black text-cyan-400">
              {activeMode === 'FOUNDER' ? `${currentArchetypeData.headcount} FTEs` : '88 / 100'}
            </div>
            <div className="text-[11px] text-slate-500">
              {activeMode === 'FOUNDER' ? 'Autonomous execution across 4 executive domains' : '42 Batch Startups audited & verified'}
            </div>
          </div>

          {/* Metric 2 */}
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <div className="text-xs text-slate-400">
              {activeMode === 'FOUNDER' ? 'Estimated Burn Reduction' : 'Covenant Release Gate'}
            </div>
            <div className="text-2xl font-black text-emerald-400">
              {activeMode === 'FOUNDER' ? `$${currentArchetypeData.burnSavings.toLocaleString()}/mo` : '100% Dual-Sig'}
            </div>
            <div className="text-[11px] text-slate-500">
              {activeMode === 'FOUNDER' ? 'Replaces outsourced legal, CFO & research burn' : 'Cryptographic HMAC dual-signature active'}
            </div>
          </div>

          {/* Metric 3 */}
          <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-1">
            <div className="text-xs text-slate-400">Audit & Validation Speed</div>
            <div className="text-2xl font-black text-purple-400">
              52ms
            </div>
            <div className="text-[11px] text-slate-500">Sub-second local deterministic evaluation</div>
          </div>
        </div>

        {/* Generated DAG Task List & Visual Canvas (Samples 2 & 3) */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Orchestrated Execution DAG (Workforce Made of Markdown)
            </div>
            <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px] font-mono">
              <button
                onClick={() => setDagViewMode('CANVAS')}
                className={`px-2.5 py-1 rounded transition ${
                  dagViewMode === 'CANVAS'
                    ? 'bg-cyan-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ● Interactive Canvas (Samples 2 & 3)
              </button>
              <button
                onClick={() => setDagViewMode('CARDS')}
                className={`px-2.5 py-1 rounded transition ${
                  dagViewMode === 'CARDS'
                    ? 'bg-cyan-600 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Compact Cards
              </button>
            </div>
          </div>

          {dagViewMode === 'CANVAS' ? (
            <NodeGraphCanvas />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentArchetypeData.dagSteps.slice(0, simStepCount).map((step: any, idx: number) => (
                <div key={idx} className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-1.5 text-xs animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-300">{step.role}</span>
                    <span className="font-mono text-[10px] text-slate-500 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                      {step.skill}
                    </span>
                  </div>
                  <div className="text-slate-300 font-medium">{step.deliverable}</div>
                  <div className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold">
                    <Check className="w-3 h-3" /> Directives loaded from git repository
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3 Pillars Showcase */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Pillar 1 */}
        <div className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 space-y-4 transition">
          <div className="w-12 h-12 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Agentic Co-Founder Office</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              No sycophancy. 4 dynamic personas (Adversarial Red-Team, Technical CTO, GTM Lead, Product COO) that stress-test proposals, enforce 48-hour falsification tests, and run daily standups.
            </p>
          </div>
          <Link
            href="/dashboard/cofounder"
            className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition"
          >
            <span>Open Co-Founder Console</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Pillar 2 */}
        <div className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 space-y-4 transition">
          <div className="w-12 h-12 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Workforce Made of Markdown</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              6 institutional roles stored as versioned Markdown files in git. Inspect, edit, and audit the operating principles behind your customer discovery, financial modeling, and legal flips.
            </p>
          </div>
          <Link
            href="/dashboard/workforce"
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition"
          >
            <span>Inspect Markdown Roles</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Pillar 3 */}
        <div className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 space-y-4 transition">
          <div className="w-12 h-12 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Venture Covenants & Vault</h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Cryptographic dual-signature HMAC consensus gates, post-money SAFE cap table modelers, Bessemer burn multiples, and automated 25% FX currency shock devaluation stress-tests.
            </p>
          </div>
          <Link
            href="/dashboard/vault"
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition"
          >
            <span>Review Approval Vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Production Rails Section */}
      <section className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/30 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
            <Layers className="w-4 h-4" /> Real-World Banking & Messenger Rails
          </div>
          <h3 className="text-xl font-bold text-white">
            Pre-Wired for Mercury, Safaricom M-Pesa, Linear, and Telegram
          </h3>
          <p className="text-xs text-slate-400 max-w-xl">
            Zero mock dependencies required. Connect real banking APIs, disburse living wage milestone stipends directly to mobile phones, and receive morning audio standups on Telegram.
          </p>
        </div>
        <Link
          href="/dashboard/integrations"
          className="whitespace-nowrap px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-white text-xs transition flex items-center gap-2 shadow-lg shadow-indigo-900/40"
        >
          <span>Explore 11 Pre-Wired Rails</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    </div>
  );
}
