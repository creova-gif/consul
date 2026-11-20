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
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-consul-panel border border-consul-attested/40 text-xs">
        <div className="flex items-center gap-2 text-consul-attested">
          <Sparkles className="w-4 h-4 text-consul-attested shrink-0" />
          <span>
            <strong>Garry Tan's YC Keynote Thesis:</strong> &ldquo;Own Your Intelligence&rdquo; — A Workforce Made of Markdown in Git.
          </span>
        </div>
        <Link
          href="/dashboard/workforce"
          className="text-consul-attested hover:text-consul-attested font-semibold flex items-center gap-1 transition"
        >
          <span>Inspect Markdown Roles</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Hero Section */}
      <section className="space-y-6 max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-consul-panel border border-consul-hairline text-consul-secondary text-xs font-mono font-medium">
          <span className="w-2 h-2 rounded-full bg-consul-settled animate-pulse" />
          <span>v1.0.0 Sovereign Operating System · Offline Deterministic Core</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-consul-ink tracking-tight leading-[1.1]">
          {activeMode === 'FOUNDER' ? (
            <>
              Run a 15-Person Startup <br className="hidden sm:inline" />
              <span className="bg-consul-panel bg-clip-text text-transparent">
                As a Company of One.
              </span>
            </>
          ) : (
            <>
              Supervise 50 Cohort Startups <br className="hidden sm:inline" />
              <span className="bg-consul-panel bg-clip-text text-transparent">
                With Venture Covenants.
              </span>
            </>
          )}
        </h1>

        <p className="text-consul-secondary text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          {activeMode === 'FOUNDER'
            ? 'Consul pairs solo founders with an Agentic Co-Founder and a Workforce Made of Markdown in git. Zero rented SaaS silos. Built-in runway shock defense, Delaware flips, and milestone escrow.'
            : 'Automate accelerator batch operations: 100-point rubric application scoring, continuous cash runway alerts, FX devaluation stress-tests, and cryptographic dual-signature milestone disbursal.'}
        </p>

        {/* Mode Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-consul-panel border border-consul-hairline text-xs font-semibold">
          <button
            onClick={() => setActiveMode('FOUNDER')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMode === 'FOUNDER'
                ? 'bg-consul-attested text-consul-ink shadow-md'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Founder Mode (Company of One)
          </button>
          <button
            onClick={() => setActiveMode('ACCELERATOR')}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMode === 'ACCELERATOR'
                ? 'bg-consul-agent text-consul-ink shadow-md'
                : 'text-consul-secondary hover:text-consul-ink'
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
                className="px-6 py-3 rounded-xl bg-consul-attested hover:bg-consul-attested font-bold text-consul-ink text-sm shadow-lg shadow-consul-attested/40 transition flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" /> Enter Co-Founder Office
              </Link>
              <Link
                href="/dashboard/workforce"
                className="px-6 py-3 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline font-bold text-consul-ink text-sm transition flex items-center gap-2"
              >
                <BrainCircuit className="w-4 h-4 text-consul-agent" /> Inspect Markdown Workforce
              </Link>
              <Link
                href="/dashboard/integrations"
                className="px-5 py-3 rounded-xl bg-consul-panel/60 hover:bg-consul-raised/80 border border-consul-hairline text-consul-secondary hover:text-consul-ink text-sm font-semibold transition flex items-center gap-1.5"
              >
                <Layers className="w-4 h-4" /> Rails Hub
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/dashboard/applications"
                className="px-6 py-3 rounded-xl bg-consul-agent hover:bg-consul-agent font-bold text-consul-ink text-sm shadow-lg shadow-consul-agent/40 transition flex items-center gap-2"
              >
                <Layers className="w-4 h-4" /> Admissions & Scoring
              </Link>
              <Link
                href="/dashboard/portfolio"
                className="px-6 py-3 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline font-bold text-consul-ink text-sm transition flex items-center gap-2"
              >
                <BrainCircuit className="w-4 h-4 text-consul-agent" /> Cohort Runway Analytics
              </Link>
              <Link
                href="/dashboard/vault"
                className="px-5 py-3 rounded-xl bg-consul-panel/60 hover:bg-consul-raised/80 border border-consul-hairline text-consul-secondary hover:text-consul-ink text-sm font-semibold transition flex items-center gap-1.5"
              >
                <Key className="w-4 h-4" /> Dual-Sig Vault
              </Link>
            </>
          )}
        </div>

        {/* Keyboard shortcut hint */}
        <div className="text-xs text-consul-muted font-mono">
          Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-consul-raised border border-consul-hairline text-consul-secondary">⌘K</kbd> anywhere to open the Universal Command Palette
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
              { label: 'ARR Expansion', percentage: 48, delta: '+12.5%', color: '#22d3ee', dotBg: 'bg-consul-attested' },
              { label: 'Founder Equity', percentage: 32, delta: '+3.4%', color: '#818cf8', dotBg: 'bg-consul-agent' },
              { label: 'Unused Runway', percentage: 20, delta: '+6.2%', color: '#34d399', dotBg: 'bg-consul-settled' },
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
          <div className="sm:col-span-2 obsidian-card rounded-2xl p-5 border border-consul-agent/30 bg-consul-agent/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-consul-panel flex items-center justify-center text-consul-ink text-xl font-bold shadow-lg shadow-consul-agent/40 shrink-0">
                ⚡
              </div>
              <div>
                <div className="text-xs uppercase font-mono font-bold text-consul-agent tracking-wider">
                  Today's Execution Cadence
                </div>
                <div className="text-base font-extrabold text-consul-ink mt-0.5">
                  1,250 Orchestrated Tasks / Week
                </div>
                <div className="text-[11px] text-consul-secondary flex items-center gap-3 mt-1">
                  <span>● 2 Discovery Calls</span>
                  <span>● 83(b) Postmarked</span>
                  <span>● AfCFTA Sandbox Active</span>
                </div>
              </div>
            </div>

            <Link
              href="/dashboard/cofounder"
              className="px-4 py-2 rounded-xl bg-consul-agent hover:bg-consul-agent text-consul-ink font-bold text-xs transition shadow-md shadow-consul-agent/30 shrink-0"
            >
              Open Office →
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Terminal Sandbox: Evil Martians High-Density Pattern */}
      <section className="bg-consul-panel/90 border border-consul-hairline rounded-2xl p-6 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-consul-hairline pb-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-consul-attested" />
            <h2 className="text-base font-bold text-consul-ink">
              Autonomous Resolver & Chief of Staff Execution Sandbox
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono text-consul-secondary">
            <span className="flex items-center gap-1">
              <GitCommit className="w-3.5 h-3.5 text-consul-agent" /> git:apps/api/src/skills
            </span>
            <span className="px-2 py-0.5 rounded bg-consul-settled/10 border border-consul-settled/40 text-consul-settled font-semibold">
              Live Simulation Mode
            </span>
          </div>
        </div>

        {/* Preset Archetype Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] uppercase font-mono text-consul-secondary">Select Archetype:</span>
          {ARCHETYPES.map((arch) => (
            <button
              key={arch.id}
              onClick={() => handleSelectArchetype(arch.id)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                selectedArchetype === arch.id
                  ? 'bg-consul-attested text-consul-ink font-bold border border-consul-attested shadow-sm'
                  : 'bg-consul-void hover:bg-consul-raised text-consul-secondary border border-consul-hairline'
              }`}
            >
              {arch.label}
            </button>
          ))}
        </div>

        {/* Interactive Goal Form */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-consul-secondary">
            Target Strategic Objective
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={interactiveGoal}
              onChange={(e) => setInteractiveGoal(e.target.value)}
              className="flex-1 bg-consul-void border border-consul-hairline focus:border-consul-attested rounded-xl px-4 py-3 text-sm text-consul-ink focus:outline-none font-mono"
            />
            <button
              onClick={handleSimulate}
              disabled={isSimulating}
              className="px-5 py-3 rounded-xl bg-consul-attested hover:bg-consul-attested font-bold text-consul-ink text-xs transition flex items-center justify-center gap-2 disabled:opacity-50 shrink-0 shadow-lg shadow-consul-attested/30"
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
          <div className="bg-consul-void border border-consul-hairline rounded-xl p-4 space-y-1">
            <div className="text-xs text-consul-secondary">
              {activeMode === 'FOUNDER' ? 'Equivalent Team Leverage' : 'Cohort Health Index'}
            </div>
            <div className="text-2xl font-black text-consul-attested">
              {activeMode === 'FOUNDER' ? `${currentArchetypeData.headcount} FTEs` : '88 / 100'}
            </div>
            <div className="text-[11px] text-consul-muted">
              {activeMode === 'FOUNDER' ? 'Autonomous execution across 4 executive domains' : '42 Batch Startups audited & verified'}
            </div>
          </div>

          {/* Metric 2 */}
          <div className="bg-consul-void border border-consul-hairline rounded-xl p-4 space-y-1">
            <div className="text-xs text-consul-secondary">
              {activeMode === 'FOUNDER' ? 'Estimated Burn Reduction' : 'Covenant Release Gate'}
            </div>
            <div className="text-2xl font-black text-consul-settled">
              {activeMode === 'FOUNDER' ? `$${currentArchetypeData.burnSavings.toLocaleString()}/mo` : '100% Dual-Sig'}
            </div>
            <div className="text-[11px] text-consul-muted">
              {activeMode === 'FOUNDER' ? 'Replaces outsourced legal, CFO & research burn' : 'Cryptographic HMAC dual-signature active'}
            </div>
          </div>

          {/* Metric 3 */}
          <div className="bg-consul-void border border-consul-hairline rounded-xl p-4 space-y-1">
            <div className="text-xs text-consul-secondary">Audit & Validation Speed</div>
            <div className="text-2xl font-black text-consul-agent">
              52ms
            </div>
            <div className="text-[11px] text-consul-muted">Sub-second local deterministic evaluation</div>
          </div>
        </div>

        {/* Generated DAG Task List & Visual Canvas (Samples 2 & 3) */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-consul-secondary">
              Orchestrated Execution DAG (Workforce Made of Markdown)
            </div>
            <div className="flex items-center gap-1.5 bg-consul-void p-1 rounded-lg border border-consul-hairline text-[11px] font-mono">
              <button
                onClick={() => setDagViewMode('CANVAS')}
                className={`px-2.5 py-1 rounded transition ${
                  dagViewMode === 'CANVAS'
                    ? 'bg-consul-attested text-consul-ink font-bold'
                    : 'text-consul-secondary hover:text-consul-ink'
                }`}
              >
                ● Interactive Canvas (Samples 2 & 3)
              </button>
              <button
                onClick={() => setDagViewMode('CARDS')}
                className={`px-2.5 py-1 rounded transition ${
                  dagViewMode === 'CARDS'
                    ? 'bg-consul-attested text-consul-ink font-bold'
                    : 'text-consul-secondary hover:text-consul-ink'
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
                <div key={idx} className="bg-consul-void border border-consul-hairline rounded-xl p-3.5 space-y-1.5 text-xs animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-consul-agent">{step.role}</span>
                    <span className="font-mono text-[10px] text-consul-muted bg-consul-panel px-2 py-0.5 rounded border border-consul-hairline">
                      {step.skill}
                    </span>
                  </div>
                  <div className="text-consul-secondary font-medium">{step.deliverable}</div>
                  <div className="text-[10px] text-consul-settled flex items-center gap-1 font-semibold">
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
        <div className="bg-consul-panel border border-consul-hairline hover:border-consul-hairline rounded-2xl p-6 space-y-4 transition">
          <div className="w-12 h-12 rounded-xl bg-consul-attested/20 border border-consul-attested/30 flex items-center justify-center text-consul-attested">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-consul-ink">Agentic Co-Founder Office</h3>
            <p className="text-xs text-consul-secondary mt-1 leading-relaxed">
              No sycophancy. 4 dynamic personas (Adversarial Red-Team, Technical CTO, GTM Lead, Product COO) that stress-test proposals, enforce 48-hour falsification tests, and run daily standups.
            </p>
          </div>
          <Link
            href="/dashboard/cofounder"
            className="text-xs font-bold text-consul-attested hover:text-consul-attested flex items-center gap-1 transition"
          >
            <span>Open Co-Founder Console</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Pillar 2 */}
        <div className="bg-consul-panel border border-consul-hairline hover:border-consul-hairline rounded-2xl p-6 space-y-4 transition">
          <div className="w-12 h-12 rounded-xl bg-consul-agent/20 border border-consul-agent/30 flex items-center justify-center text-consul-agent">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-consul-ink">Workforce Made of Markdown</h3>
            <p className="text-xs text-consul-secondary mt-1 leading-relaxed">
              6 institutional roles stored as versioned Markdown files in git. Inspect, edit, and audit the operating principles behind your customer discovery, financial modeling, and legal flips.
            </p>
          </div>
          <Link
            href="/dashboard/workforce"
            className="text-xs font-bold text-consul-agent hover:text-consul-agent flex items-center gap-1 transition"
          >
            <span>Inspect Markdown Roles</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Pillar 3 */}
        <div className="bg-consul-panel border border-consul-hairline hover:border-consul-hairline rounded-2xl p-6 space-y-4 transition">
          <div className="w-12 h-12 rounded-xl bg-consul-settled/20 border border-consul-settled/30 flex items-center justify-center text-consul-settled">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-consul-ink">Venture Covenants & Vault</h3>
            <p className="text-xs text-consul-secondary mt-1 leading-relaxed">
              Cryptographic dual-signature HMAC consensus gates, post-money SAFE cap table modelers, Bessemer burn multiples, and automated 25% FX currency shock devaluation stress-tests.
            </p>
          </div>
          <Link
            href="/dashboard/vault"
            className="text-xs font-bold text-consul-settled hover:text-consul-settled flex items-center gap-1 transition"
          >
            <span>Review Approval Vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Production Rails Section */}
      <section className="bg-consul-panel border border-consul-hairline rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-consul-agent text-xs font-bold uppercase tracking-wider">
            <Layers className="w-4 h-4" /> Real-World Banking & Messenger Rails
          </div>
          <h3 className="text-xl font-bold text-consul-ink">
            Pre-Wired for Mercury, Safaricom M-Pesa, Linear, and Telegram
          </h3>
          <p className="text-xs text-consul-secondary max-w-xl">
            Zero mock dependencies required. Connect real banking APIs, disburse living wage milestone stipends directly to mobile phones, and receive morning audio standups on Telegram.
          </p>
        </div>
        <Link
          href="/dashboard/integrations"
          className="whitespace-nowrap px-5 py-3 rounded-xl bg-consul-agent hover:bg-consul-agent font-bold text-consul-ink text-xs transition flex items-center gap-2 shadow-lg shadow-consul-agent/40"
        >
          <span>Explore 11 Pre-Wired Rails</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    </div>
  );
}
