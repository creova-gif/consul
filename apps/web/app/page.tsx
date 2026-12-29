'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BrainCircuit,
  UserCheck,
  ShieldAlert,
  Layers,
  ArrowRight,
  Sparkles,
  Terminal,
  RefreshCw,
  GitCommit,
  Check
} from 'lucide-react';
import NodeGraphCanvas from './components/NodeGraphCanvas';
import Button from './components/cds/Button';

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

export default function ConsulHomePage() {
  const [activeMode, setActiveMode] = useState<'FOUNDER' | 'ACCELERATOR'>('FOUNDER');
  const [selectedArchetype, setSelectedArchetype] = useState('B2B');
  const [interactiveGoal, setInteractiveGoal] = useState(ARCHETYPES[0].goal);
  const [goalDirty, setGoalDirty] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simStepCount, setSimStepCount] = useState(4);
  const [dagViewMode, setDagViewMode] = useState<'CANVAS' | 'CARDS'>('CANVAS');
  const [dagRunSignal, setDagRunSignal] = useState(0);

  // Audience choice persists across navigation (kit: mode is a first-class control).
  useEffect(() => {
    const stored = window.localStorage.getItem('consul-audience');
    if (stored === 'FOUNDER' || stored === 'ACCELERATOR') setActiveMode(stored);
  }, []);
  useEffect(() => {
    window.localStorage.setItem('consul-audience', activeMode);
  }, [activeMode]);

  const currentArchetypeData = ARCHETYPES.find(a => a.id === selectedArchetype) || ARCHETYPES[0];

  const handleSelectArchetype = (archetypeId: string) => {
    setSelectedArchetype(archetypeId);
    const arch = ARCHETYPES.find(a => a.id === archetypeId);
    if (arch) {
      // Presets seed the goal only while the field is untouched — never destroy user input.
      if (!goalDirty) setInteractiveGoal(arch.goal);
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
    setDagRunSignal((s) => s + 1);
  };

  return (
    <div className="space-y-16 py-4">
      {/* Hero Section — Paper kit board 07: eyebrow / display / proof / action CTAs */}
      <section className="space-y-6 max-w-4xl mx-auto text-center">
        <div className="text-[11px] font-mono tracking-[0.14em] uppercase text-consul-attested">
          Self-hosted · SQLite · Your keys
        </div>

        <h1 className="text-5xl sm:text-[56px] font-display font-bold text-consul-ink leading-[1.02] tracking-[-0.02em]">
          {activeMode === 'FOUNDER' ? (
            <>
              Own your <br className="hidden sm:inline" />
              intelligence.
            </>
          ) : (
            <>
              Supervise 50 Cohort Startups <br className="hidden sm:inline" />
              <span className="text-consul-secondary">
                With Venture Covenants.
              </span>
            </>
          )}
        </h1>

        <p className="text-consul-secondary text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          {activeMode === 'FOUNDER'
            ? 'A sovereign operating system for solo founders. A markdown workforce, a dual-signature vault, and a decision ledger that cites its own evidence — running on your machine, not someone\u2019s roadmap.'
            : 'Automate accelerator batch operations: 100-point rubric application scoring, continuous cash runway alerts, FX devaluation stress-tests, and cryptographic dual-signature milestone disbursement.'}
        </p>

        {/* Audience switch — founder vs cohort operator. Sits above the CTAs
            because it changes what those CTAs mean. */}
        <div
          role="group"
          aria-label="Audience"
          className="inline-flex p-1 rounded-xl bg-consul-panel border border-consul-hairline text-xs font-semibold"
        >
          <button
            onClick={() => setActiveMode('FOUNDER')}
            aria-pressed={activeMode === 'FOUNDER'}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMode === 'FOUNDER'
                ? 'bg-consul-raised text-consul-ink shadow-md'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Founder Mode (Company of One)
          </button>
          <button
            onClick={() => setActiveMode('ACCELERATOR')}
            aria-pressed={activeMode === 'ACCELERATOR'}
            className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
              activeMode === 'ACCELERATOR'
                ? 'bg-consul-raised text-consul-ink shadow-md'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            <BrainCircuit className="w-4 h-4" /> Accelerator Mode (Cohort OS)
          </button>
        </div>

        {/* Primary Action Buttons — action, not promise (kit board 07) */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {activeMode === 'FOUNDER' ? (
            <>
              <Button variant="primary" size="lg"
                href="/dashboard/cofounder"

              >
                Run the ledger
              </Button>
              <Button variant="secondary" size="lg"
                href="https://github.com/creova-gif/consul"
                target="_blank"
                rel="noreferrer"
              >
                Read the source
              </Button>
            </>
          ) : (
            <>
              <Button variant="primary" size="lg"
                href="/dashboard/applications"

              >
                Admissions & Scoring
              </Button>
              <Button variant="secondary" size="lg" href="/dashboard/portfolio">
                Cohort Runway Analytics
              </Button>
              <Button variant="secondary" size="lg" href="/dashboard/vault">
                Dual-Sig Vault
              </Button>
            </>
          )}
        </div>

        {/* Keyboard shortcut hint — CommandPalette is mounted in MarketingChrome */}
        <div className="text-xs text-consul-muted font-mono">
          Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-consul-raised border border-consul-hairline text-consul-secondary">⌘K</kbd> anywhere to open the command palette
        </div>
      </section>

      {/* Proof strip — kit board 07: mono figures, Instrument labels, mechanism not metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-5xl mx-auto">
        <div className="bg-consul-panel border border-consul-hairline rounded-xl p-4 flex flex-col gap-1">
          <span className="font-mono text-sm text-consul-ink">2 OF 2</span>
          <span className="text-xs text-consul-secondary">signatures to settle a consequential action</span>
        </div>
        <div className="bg-consul-panel border border-consul-hairline rounded-xl p-4 flex flex-col gap-1">
          <span className="font-mono text-sm text-consul-ink">0</span>
          <span className="text-xs text-consul-secondary">plaintext provider keys stored — AES-256-GCM at rest</span>
        </div>
        <div className="bg-consul-panel border border-consul-hairline rounded-xl p-4 flex flex-col gap-1">
          <span className="font-mono text-sm text-consul-ink">5</span>
          <span className="text-xs text-consul-secondary">model providers via bring-your-own-key — no platform meter</span>
        </div>
      </section>

      {/* Interactive Terminal Sandbox — labeled simulation, real DAG resolver path */}
      <section className="bg-consul-panel/90 border border-consul-hairline rounded-2xl p-6 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-consul-hairline pb-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-consul-agent" />
            <h2 className="text-base font-bold text-consul-ink">
              Resolver & Chief of Staff Execution Sandbox
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono text-consul-secondary">
            <span className="flex items-center gap-1">
              <GitCommit className="w-3.5 h-3.5 text-consul-agent" /> git:apps/api/src/skills
            </span>
            <span className="cds-tag cds-tag--simulated">SIMULATED · sandbox</span>
          </div>
        </div>

        {/* Preset Archetype Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] uppercase font-mono text-consul-secondary">Select Archetype:</span>
          {ARCHETYPES.map((arch) => (
            <button
              key={arch.id}
              onClick={() => handleSelectArchetype(arch.id)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                selectedArchetype === arch.id
                  ? 'bg-consul-raised text-consul-ink font-bold border border-consul-muted shadow-sm'
                  : 'bg-consul-void hover:bg-consul-raised text-consul-secondary border border-consul-hairline'
              }`}
            >
              {arch.label}
            </button>
          ))}
        </div>

        {/* Interactive Goal Form */}
        <div className="space-y-3">
          <label
            htmlFor="consul-goal-input"
            className="block text-xs font-semibold font-mono uppercase tracking-wider text-consul-secondary"
          >
            Target Strategic Objective
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="consul-goal-input"
              type="text"
              value={interactiveGoal}
              onChange={(e) => { setInteractiveGoal(e.target.value); setGoalDirty(true); }}
              className="flex-1 bg-consul-void border border-consul-hairline focus:border-consul-attested rounded-xl px-4 py-3 text-sm text-consul-ink focus:outline-none font-mono"
            />
            <Button variant="primary" size="lg"
              onClick={handleSimulate}
              disabled={isSimulating}
              className="shrink-0"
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
            </Button>
          </div>
        </div>

        {/* Live Resolver Output Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Metric 1 */}
          <div className="border-t-2 border-consul-hairline pt-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-consul-secondary">
                {activeMode === 'FOUNDER' ? 'Equivalent Team Leverage' : 'Cohort Health Index'}
              </div>
              <span className="cds-tag cds-tag--simulated">SIMULATED</span>
            </div>
            <div className="text-2xl font-black font-mono text-consul-ink">
              {activeMode === 'FOUNDER' ? `${currentArchetypeData.headcount} FTEs` : '88 / 100'}
            </div>
            <div className="text-[12px] text-consul-muted">
              {activeMode === 'FOUNDER' ? 'Signed execution across 4 executive domains' : '42 Batch Startups audited & verified'}
            </div>
          </div>

          {/* Metric 2 */}
          <div className="border-t-2 border-consul-hairline pt-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-consul-secondary">
                {activeMode === 'FOUNDER' ? 'Estimated Burn Reduction' : 'Covenant Release Gate'}
              </div>
              <span className="cds-tag cds-tag--simulated">SIMULATED</span>
            </div>
            <div className="text-2xl font-black font-mono text-consul-ink">
              {activeMode === 'FOUNDER' ? `$${currentArchetypeData.burnSavings.toLocaleString()}/mo` : '100% Dual-Sig'}
            </div>
            <div className="text-[12px] text-consul-muted">
              {activeMode === 'FOUNDER' ? 'Replaces outsourced legal, CFO & research burn' : 'Cryptographic HMAC dual-signature active'}
            </div>
          </div>

          {/* Metric 3 */}
          <div className="border-t-2 border-consul-hairline pt-3 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs text-consul-secondary">Audit & Validation Speed</div>
              <span className="cds-tag cds-tag--simulated">SIMULATED</span>
            </div>
            <div className="text-2xl font-black font-mono text-consul-ink">
              52ms
            </div>
            <div className="text-[12px] text-consul-muted">Sub-second local deterministic evaluation</div>
          </div>
        </div>

        {/* Generated DAG Task List & Visual Canvas */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs font-bold font-mono uppercase tracking-wider text-consul-secondary">
              Orchestrated Execution DAG (Workforce Made of Markdown)
            </div>
            <div className="flex items-center gap-1.5 bg-consul-void p-1 rounded-lg border border-consul-hairline text-[12px] font-mono">
              <button
                onClick={() => setDagViewMode('CANVAS')}
                className={`px-2.5 py-1 rounded transition ${
                  dagViewMode === 'CANVAS'
                    ? 'bg-consul-raised text-consul-ink font-bold'
                    : 'text-consul-secondary hover:text-consul-ink'
                }`}
              >
                Interactive Canvas
              </button>
              <button
                onClick={() => setDagViewMode('CARDS')}
                className={`px-2.5 py-1 rounded transition ${
                  dagViewMode === 'CARDS'
                    ? 'bg-consul-raised text-consul-ink font-bold'
                    : 'text-consul-secondary hover:text-consul-ink'
                }`}
              >
                Compact Cards
              </button>
            </div>
          </div>

          {dagViewMode === 'CANVAS' ? (
            <NodeGraphCanvas
              steps={currentArchetypeData.dagSteps}
              goal={interactiveGoal}
              runSignal={dagRunSignal}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentArchetypeData.dagSteps.slice(0, simStepCount).map((step, idx: number) => (
                <div key={idx} className="bg-consul-void/60 border border-consul-hairline rounded-xl p-3.5 space-y-1.5 text-xs animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-consul-agent">{step.role}</span>
                    <span className="font-mono text-[12px] text-consul-muted bg-consul-panel px-2 py-0.5 rounded border border-consul-hairline">
                      {step.skill}
                    </span>
                  </div>
                  <div className="text-consul-secondary font-medium">{step.deliverable}</div>
                  <div className="text-[12px] text-consul-muted flex items-center gap-1 font-semibold">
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
        <div className="bg-consul-panel border border-consul-hairline hover:border-consul-muted rounded-2xl p-6 space-y-4 transition">
          <div className="flex items-center gap-3">
            <UserCheck className="w-5 h-5 text-consul-agent shrink-0" />
            <h3 className="text-lg font-bold text-consul-ink">Agentic Co-Founder Office</h3>
          </div>
          <p className="text-xs text-consul-secondary mt-1 leading-relaxed">
            No sycophancy. 4 dynamic personas (Adversarial Red-Team, Technical CTO, GTM Lead, Product COO) that stress-test proposals, enforce 48-hour falsification tests, and run daily standups.
          </p>
          <Link
            href="/dashboard/cofounder"
            className="text-xs font-bold text-consul-secondary hover:text-consul-ink flex items-center gap-1 transition"
          >
            <span>Open Co-Founder Console</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Pillar 2 */}
        <div className="bg-consul-panel border border-consul-hairline hover:border-consul-muted rounded-2xl p-6 space-y-4 transition">
          <div className="flex items-center gap-3">
            <BrainCircuit className="w-5 h-5 text-consul-agent shrink-0" />
            <h3 className="text-lg font-bold text-consul-ink">Workforce Made of Markdown</h3>
          </div>
          <p className="text-xs text-consul-secondary mt-1 leading-relaxed">
            6 institutional roles stored as versioned Markdown files in git. Inspect, edit, and audit the operating principles behind your customer discovery, financial modeling, and legal flips.
          </p>
          <Link
            href="/dashboard/workforce"
            className="text-xs font-bold text-consul-secondary hover:text-consul-ink flex items-center gap-1 transition"
          >
            <span>Inspect Markdown Roles</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Pillar 3 */}
        <div className="bg-consul-panel border border-consul-hairline hover:border-consul-muted rounded-2xl p-6 space-y-4 transition">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 text-consul-secondary shrink-0" />
            <h3 className="text-lg font-bold text-consul-ink">Venture Covenants & Vault</h3>
          </div>
          <p className="text-xs text-consul-secondary mt-1 leading-relaxed">
            Cryptographic dual-signature HMAC consensus gates, post-money SAFE cap table modelers (the standard YC investment contract), Bessemer burn multiples, and automated 25% FX currency shock devaluation stress-tests.
          </p>
          <Link
            href="/dashboard/vault"
            className="text-xs font-bold text-consul-ink hover:text-consul-secondary flex items-center gap-1 transition"
          >
            <span>Review Approval Vault</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Open integrations — only rails that actually exist today */}
      <section className="bg-consul-panel border border-consul-hairline rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-consul-secondary text-xs font-bold font-mono uppercase tracking-wider">
            <Layers className="w-4 h-4" /> Open integrations
          </div>
          <h3 className="text-xl font-bold text-consul-ink">
            Stripe billing sync, WhatsApp webhook, and BYOK model providers
          </h3>
          <p className="text-xs text-consul-secondary max-w-xl">
            Consul is open source. Connectors live in <code className="font-mono">apps/api/src/integrations/</code> — community contributions welcome.
          </p>
        </div>
        <Button variant="primary" size="lg"
          href="/dashboard/integrations"
          
        >
          <span>View integrations</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </section>
    </div>
  );
}
