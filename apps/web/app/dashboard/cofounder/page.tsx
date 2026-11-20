'use client';

import React, { useState } from 'react';
import { 
  UserCheck, 
  ShieldAlert, 
  TrendingUp, 
  Code2, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Target, 
  Flame, 
  HelpCircle,
  ArrowRight,
  RefreshCw,
  GitCommit,
  BrainCircuit
} from 'lucide-react';
import IndexedFeedCard, { FeedItem } from '../../components/IndexedFeedCard';
import { apiFetch } from '../../utils/api';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export default function CofounderDashboardPage() {
  const [selectedPersona, setSelectedPersona] = useState<'ADVERSARIAL_CHALLENGER' | 'TECHNICAL_CTO' | 'COMMERCIAL_GTM' | 'PRODUCT_COO'>('ADVERSARIAL_CHALLENGER');
  const [activeTab, setActiveTab] = useState<'RED_TEAM' | 'STANDUP' | 'DECISION_LOG'>('RED_TEAM');
  const [apiError, setApiError] = useState<string | null>(null);
  
  // Red Team proposal form
  const [proposalTitle, setProposalTitle] = useState('Build automated self-serve billing & CRM sync before manual pilot launch');
  const [proposalDescription, setProposalDescription] = useState('Spend 4 weeks building automated Stripe billing and Hubspot bidirectional synchronization to handle anticipated enterprise onboarding.');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<any>({
    evaluationId: 'eval_demo_101',
    persona: 'ADVERSARIAL_CHALLENGER',
    personaTitle: 'Adversarial Challenger & Co-Founder',
    proposalTitle: 'Build automated self-serve billing & CRM sync before manual pilot launch',
    verdict: 'CONDITIONAL_APPROVAL',
    executiveSummary: 'This proposal solves genuine operational friction, but the current plan risks premature engineering before validating customer willingness to pay. We should strip 60% of the planned feature scope and run a 48-hour concierge falsification test first.',
    adversarialRedFlags: [
      'Premature Optimization: Building automated self-serve workflows before manual concierge delivery proves customer retention.',
      'Runway Dilution: Estimated 3 weeks of solo engineering burns $4,500 of opportunity cost without guaranteed pipeline expansion.',
      'False Positive Feedback Risk: Over-indexing on spoken praise rather than prepaid pilot commitments or deposit receipts.'
    ],
    strategicAlignmentScore: 82,
    feasibilityRiskScore: 38,
    tradeOffAnalysis: {
      whatWeGain: [
        'Immediate clarity on whether enterprise operators actually care about the workflow bridge.',
        'Preserves 85% of engineering runway by leveraging existing APIs instead of building custom backend rails.'
      ],
      whatWeSacrifice: [
        'Polished UI polish in the first week (must accept manual spreadsheet/concierge backend workarounds).'
      ]
    },
    recommended48HourFalsificationTest: 'Offer the solution manually to 5 target prospects. Require a signed non-binding Letter of Intent (LOI) or a $250 refundable deposit before committing a single line of backend database code.',
    benchmarkStandardsCited: [
      'AgentArch Enterprise Alignment Benchmark (Multi-agent state consistency)',
      'SWE-bench Verified Architectural Rigor (Zero unnecessary code debt)',
      'Rob Fitzpatrick "The Mom Test" (Falsification over polite validation)'
    ]
  });

  // Standup state
  const [yesterdayShipped, setYesterdayShipped] = useState('Shipped manual CSV import for consignment notes');
  const [todayFocus, setTodayFocus] = useState('Redesign landing page footer; Set up social media calendar; Call 2 target shippers');
  const [activeBlockers, setActiveBlockers] = useState('Waiting on payment gateway webhook sandbox credentials');
  const [isSyncingStandup, setIsSyncingStandup] = useState(false);
  const [standupResult, setStandupResult] = useState<any>({
    syncId: 'sync_demo_202',
    timestamp: new Date().toISOString(),
    cofounderTone: 'Direct, focused, uncompromising on the North Star metric.',
    northStarDriftDetected: true,
    driftWarningMessage: 'Warning: 2 out of 3 tasks on today\'s schedule are non-essential administrative vanity tasks that do not impact Weekly Active Shippers.',
    unforgivingFeedback: 'Good job shipping the CSV importer yesterday. However, today’s plan lists redesigning footers and social calendars. As your co-founder, I am killing those. We have 8.5 months of runway left. The ONLY thing that matters today is getting 2 customer discovery calls completed.',
    singularPriorityForToday: 'Conduct 2 customer discovery interviews focused strictly on their manual demurrage reconciliation pain point.',
    suggestedDelegations: [
      {
        role: 'Head of Growth (Markdown Skill)',
        action: 'Automate cold outbound sequence to 20 logistics directors while you focus on live customer interviews.'
      },
      {
        role: 'General Counsel (Markdown Skill)',
        action: 'Audit Delaware C-Corp bylaws asynchronously in the background.'
      }
    ]
  });

  // Immutable Decision Log (ADRs)
  const decisionLog = [
    {
      id: 'ADR-001',
      date: '2026-10-25',
      title: 'Adopt Sovereign Markdown Workforce over Proprietary SaaS Agent APIs',
      status: 'ACCEPTED',
      context: 'YC "Own Your Intelligence" benchmark requires founders to own their operational intelligence in version-controlled git repositories rather than renting black-box SaaS.',
      decision: 'Store all 6 core operational roles (CCO, CFO, GC, Head of Growth, Head of Capital Markets, Impact Auditor) as versioned .md files in the founder repository.',
      consequences: 'Zero vendor lock-in, fully inspectable prompts, enables offline simulation, requires local orchestrator maintenance.'
    },
    {
      id: 'ADR-002',
      date: '2026-10-28',
      title: 'Cryptographic Dual-Signature Covenant Gate for Milestone Capital Release',
      status: 'ACCEPTED',
      context: 'Venture covenants require strict dual-party verification before releasing grant tranches or SAFE capital reserves.',
      decision: 'Implement HMAC-SHA256 signature vault requiring dual key-pair verification (Founder + Lead Partner/Auditor) before triggering M-Pesa or wire disbursements.',
      consequences: 'Eliminates unauthorized treasury drain; introduces an asynchronous human-in-the-loop cryptographic signing step.'
    },
    {
      id: 'ADR-003',
      date: '2026-10-30',
      title: 'Embed Adversarial Red-Teaming in Co-Founder Decision Loops',
      status: 'ACCEPTED',
      context: 'Solo founders suffer from confirmation bias and premature scaling without a challenging co-founder.',
      decision: 'Mandate Reflexion self-critique loops on all feature/strategic proposals with automated 48-hour falsification experiments.',
      consequences: 'Stops premature engineering waste; forces founders to validate willingness to pay before writing production code.'
    }
  ];

  const handleEvaluate = async () => {
    setIsEvaluating(true);
    setApiError(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/cofounder/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona: selectedPersona,
          proposalTitle,
          proposalDescription,
          companyContext: {
            name: 'TalentGrid East Africa',
            stage: 'Seed',
            vertical: 'CONSUMER_EDTECH',
            mrrUSD: 4800,
            runwayMonths: 8.5,
            northStarMetric: 'Verified Paid Placements / Month',
            currentNorthStarValue: '12 placements'
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        setEvalResult(data);
      } else {
        setApiError(`Evaluation failed — Consul API returned HTTP ${res.status}.`);
      }
    } catch {
      setApiError(`Could not reach the Consul API at ${apiUrl}. Is the orchestrator running?`);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleStandup = async () => {
    setIsSyncingStandup(true);
    setApiError(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/cofounder/standup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          persona: selectedPersona,
          companyContext: {
            name: 'TalentGrid East Africa',
            stage: 'Seed',
            vertical: 'CONSUMER_EDTECH',
            mrrUSD: 4800,
            runwayMonths: 8.5,
            northStarMetric: 'Verified Paid Placements / Month',
            currentNorthStarValue: '12 placements'
          },
          yesterdayShipped: [yesterdayShipped],
          todayFocus: todayFocus.split(';').map(s => s.trim()),
          activeBlockers: [activeBlockers]
        })
      });
      if (res.ok) {
        const data = await res.json();
        setStandupResult(data);
      } else {
        setApiError(`Standup sync failed — Consul API returned HTTP ${res.status}.`);
      }
    } catch {
      setApiError(`Could not reach the Consul API at ${apiUrl}. Is the orchestrator running?`);
    } finally {
      setIsSyncingStandup(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-consul-hairline pb-6">
        <div>
          <div className="flex items-center gap-2 text-consul-attested text-sm font-semibold tracking-wide uppercase">
            <UserCheck className="w-4 h-4" />
            Agentic Co-Founder · Equal Equity AI Partner
          </div>
          <h1 className="text-3xl font-extrabold text-consul-ink mt-1">
            Co-Founder Office & Adversarial Red-Team
          </h1>
          <p className="text-consul-secondary text-sm mt-1 max-w-2xl">
            Solves the solo-founder blindspot. Replaces sycophantic chatbots with a brutal, unvarnished partner who challenges assumptions, kills vanity tasks, and protects your runway.
          </p>
        </div>

        {/* Live Company Context Telemetry Pill */}
        <div className="flex items-center gap-3 bg-consul-panel border border-consul-hairline rounded-xl p-3 text-xs">
          <div>
            <div className="text-consul-secondary">Runway</div>
            <div className="font-bold text-consul-settled flex items-center gap-1">
              <Clock className="w-3 h-3" /> 8.5 mos
            </div>
          </div>
          <div className="h-6 w-px bg-consul-raised" />
          <div>
            <div className="text-consul-secondary">MRR</div>
            <div className="font-bold text-consul-ink">$4,800</div>
          </div>
          <div className="h-6 w-px bg-consul-raised" />
          <div>
            <div className="text-consul-secondary">North Star</div>
            <div className="font-bold text-consul-attested flex items-center gap-1">
              <Target className="w-3 h-3" /> 12 Paid Placements/mo
            </div>
          </div>
        </div>
      </div>

      {/* Benchmark Compliance Standards Banner */}
      <div className="bg-consul-attested/10 border border-consul-attested/40 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-consul-attested">
          <BrainCircuit className="w-4 h-4 text-consul-attested" />
          <span className="font-semibold">Evaluated against Frontier Agentic Benchmarks:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-consul-attested/10 border border-consul-attested/50 text-consul-attested">
            AgentArch (Multi-Agent Alignment)
          </span>
          <span className="px-2.5 py-1 rounded bg-consul-attested/10 border border-consul-attested/50 text-consul-attested">
            Reflexion (Self-Critique Loops)
          </span>
          <span className="px-2.5 py-1 rounded bg-consul-attested/10 border border-consul-attested/50 text-consul-attested">
            SWE-bench (Zero-Debt Architecture)
          </span>
          <span className="px-2.5 py-1 rounded bg-consul-attested/10 border border-consul-attested/50 text-consul-attested">
            MemoryBench (Epistemic ADRs)
          </span>
        </div>
      </div>

      {/* Persona Switcher Selector */}
      <div className="bg-consul-panel border border-consul-hairline rounded-xl p-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-consul-secondary mb-3">
          Select Active Co-Founder Persona
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => setSelectedPersona('ADVERSARIAL_CHALLENGER')}
            className={`p-3.5 rounded-lg border text-left transition flex flex-col justify-between ${
              selectedPersona === 'ADVERSARIAL_CHALLENGER'
                ? 'bg-consul-rejected/10 border-consul-rejected/80 text-consul-rejected shadow-lg shadow-consul-rejected/20'
                : 'bg-consul-raised/50 border-consul-hairline text-consul-secondary hover:border-consul-hairline'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-consul-ink flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-consul-rejected" /> Adversarial Challenger
              </span>
              {selectedPersona === 'ADVERSARIAL_CHALLENGER' && (
                <span className="h-2 w-2 rounded-full bg-consul-rejected" />
              )}
            </div>
            <p className="text-xs text-consul-secondary">
              Red-teams every idea, attacks premature scaling, and enforces 48-hour falsification tests.
            </p>
          </button>

          <button
            onClick={() => setSelectedPersona('TECHNICAL_CTO')}
            className={`p-3.5 rounded-lg border text-left transition flex flex-col justify-between ${
              selectedPersona === 'TECHNICAL_CTO'
                ? 'bg-consul-agent/10 border-consul-agent/80 text-consul-agent shadow-lg shadow-consul-agent/20'
                : 'bg-consul-raised/50 border-consul-hairline text-consul-secondary hover:border-consul-hairline'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-consul-ink flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-consul-agent" /> Technical CTO
              </span>
              {selectedPersona === 'TECHNICAL_CTO' && (
                <span className="h-2 w-2 rounded-full bg-consul-agent" />
              )}
            </div>
            <p className="text-xs text-consul-secondary">
              Audits technical debt, prevents over-engineering, and maintains SWE-bench architecture rigor.
            </p>
          </button>

          <button
            onClick={() => setSelectedPersona('COMMERCIAL_GTM')}
            className={`p-3.5 rounded-lg border text-left transition flex flex-col justify-between ${
              selectedPersona === 'COMMERCIAL_GTM'
                ? 'bg-consul-settled/10 border-consul-settled/80 text-consul-settled shadow-lg shadow-consul-settled/20'
                : 'bg-consul-raised/50 border-consul-hairline text-consul-secondary hover:border-consul-hairline'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-consul-ink flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-consul-settled" /> Commercial GTM Lead
              </span>
              {selectedPersona === 'COMMERCIAL_GTM' && (
                <span className="h-2 w-2 rounded-full bg-consul-settled" />
              )}
            </div>
            <p className="text-xs text-consul-secondary">
              Optimizes CAC, outbound pipeline velocity, pricing experiments, and conversion metrics.
            </p>
          </button>

          <button
            onClick={() => setSelectedPersona('PRODUCT_COO')}
            className={`p-3.5 rounded-lg border text-left transition flex flex-col justify-between ${
              selectedPersona === 'PRODUCT_COO'
                ? 'bg-consul-pending/10 border-consul-pending/80 text-consul-pending shadow-lg shadow-consul-pending/20'
                : 'bg-consul-raised/50 border-consul-hairline text-consul-secondary hover:border-consul-hairline'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-consul-ink flex items-center gap-1.5">
                <Target className="w-4 h-4 text-consul-pending" /> Product & Ops COO
              </span>
              {selectedPersona === 'PRODUCT_COO' && (
                <span className="h-2 w-2 rounded-full bg-consul-pending" />
              )}
            </div>
            <p className="text-xs text-consul-secondary">
              RICE prioritization, milestone pacing, sprint governance, and operational unblocking.
            </p>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-consul-hairline gap-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('RED_TEAM')}
          className={`pb-3 transition flex items-center gap-2 ${
            activeTab === 'RED_TEAM'
              ? 'text-consul-attested border-b-2 border-consul-attested'
              : 'text-consul-secondary hover:text-consul-ink'
          }`}
        >
          <ShieldAlert className="w-4 h-4" /> Adversarial Red-Team Console
        </button>
        <button
          onClick={() => setActiveTab('STANDUP')}
          className={`pb-3 transition flex items-center gap-2 ${
            activeTab === 'STANDUP'
              ? 'text-consul-attested border-b-2 border-consul-attested'
              : 'text-consul-secondary hover:text-consul-ink'
          }`}
        >
          <Clock className="w-4 h-4" /> Asynchronous Standup & Heartbeat
        </button>
        <button
          onClick={() => setActiveTab('DECISION_LOG')}
          className={`pb-3 transition flex items-center gap-2 ${
            activeTab === 'DECISION_LOG'
              ? 'text-consul-attested border-b-2 border-consul-attested'
              : 'text-consul-secondary hover:text-consul-ink'
          }`}
        >
          <FileText className="w-4 h-4" /> Immutable Decision Log (ADRs)
        </button>
      </div>

      {/* Tab 1: Adversarial Red-Team Console */}
      {activeTab === 'RED_TEAM' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form */}
          <div className="lg:col-span-5 space-y-5 bg-consul-panel border border-consul-hairline rounded-xl p-5">
            <div>
              <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-consul-attested" /> Pitch Your Proposal
              </h2>
              <p className="text-xs text-consul-secondary mt-1">
                Your Co-Founder will stress-test this proposal for confirmation bias, engineering bloat, and runway risk.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-consul-secondary mb-1">
                  Proposal Title
                </label>
                <input
                  type="text"
                  value={proposalTitle}
                  onChange={(e) => setProposalTitle(e.target.value)}
                  className="w-full bg-consul-raised border border-consul-hairline rounded-lg px-3 py-2 text-consul-ink focus:outline-none focus:border-consul-attested text-sm"
                  placeholder="e.g. Build mobile app before web launch"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-consul-secondary mb-1">
                  Detailed Scope & Rationale
                </label>
                <textarea
                  rows={4}
                  value={proposalDescription}
                  onChange={(e) => setProposalDescription(e.target.value)}
                  className="w-full bg-consul-raised border border-consul-hairline rounded-lg px-3 py-2 text-consul-ink focus:outline-none focus:border-consul-attested text-sm"
                  placeholder="Explain what you plan to build, time required, and why you believe users need it..."
                />
              </div>

              <button
                onClick={handleEvaluate}
                disabled={isEvaluating}
                className="w-full py-2.5 rounded-lg bg-consul-attested hover:bg-consul-attested font-bold text-consul-ink transition flex items-center justify-center gap-2 disabled:opacity-50 text-sm shadow-lg shadow-consul-attested/30"
              >
                {isEvaluating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Stress-Testing Proposal...
                  </>
                ) : (
                  <>
                    <Flame className="w-4 h-4" /> Run Adversarial Red-Team Critique
                  </>
                )}
              </button>

              {apiError && (
                <p className="text-[11px] text-consul-rejected bg-consul-rejected/10 border border-consul-rejected/40 rounded-lg px-3 py-2">
                  {apiError}
                </p>
              )}
            </div>
          </div>

          {/* Right Evaluation Result */}
          <div className="lg:col-span-7 space-y-6">
            {evalResult && (
              <div className="bg-consul-panel border border-consul-hairline rounded-xl p-6 space-y-6">
                {/* Header & Verdict */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-consul-hairline pb-4">
                  <div>
                    <span className="text-xs text-consul-secondary uppercase tracking-wider font-semibold">
                      {evalResult.personaTitle}
                    </span>
                    <h3 className="text-xl font-bold text-consul-ink mt-0.5">
                      {evalResult.proposalTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      evalResult.verdict === 'GREENLIGHT'
                        ? 'bg-consul-settled/10 border-consul-settled text-consul-settled'
                        : evalResult.verdict === 'CONDITIONAL_APPROVAL'
                        ? 'bg-consul-pending/10 border-consul-pending text-consul-pending'
                        : 'bg-consul-rejected/10 border-consul-rejected text-consul-rejected'
                    }`}>
                      Verdict: {evalResult.verdict.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {/* Score Meters */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-consul-raised/40 border border-consul-hairline rounded-lg p-3">
                    <div className="text-xs text-consul-secondary">Strategic Alignment</div>
                    <div className="text-2xl font-black text-consul-attested mt-1">
                      {evalResult.strategicAlignmentScore}<span className="text-sm font-normal text-consul-secondary">/100</span>
                    </div>
                  </div>
                  <div className="bg-consul-raised/40 border border-consul-hairline rounded-lg p-3">
                    <div className="text-xs text-consul-secondary">Feasibility & Runway Risk</div>
                    <div className="text-2xl font-black text-consul-pending mt-1">
                      {evalResult.feasibilityRiskScore}<span className="text-sm font-normal text-consul-secondary">/100 (Low)</span>
                    </div>
                  </div>
                </div>

                {/* Executive Summary */}
                <div className="bg-consul-raised/60 border border-consul-hairline rounded-xl p-4 text-sm text-consul-ink leading-relaxed">
                  <span className="font-bold text-consul-ink">Co-Founder Critique: </span>
                  {evalResult.executiveSummary}
                </div>

                {/* Adversarial Red Flags */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-consul-rejected flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> Adversarial Red Flags Detected
                  </h4>
                  <div className="space-y-2">
                    {evalResult.adversarialRedFlags.map((flag: string, idx: number) => (
                      <div key={idx} className="bg-consul-rejected/10 border border-consul-rejected/40 rounded-lg p-3 text-xs text-consul-rejected flex items-start gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-consul-rejected mt-1 shrink-0" />
                        <span>{flag}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 48-Hour Falsification Test */}
                <div className="bg-consul-panel border border-consul-attested/40 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-consul-attested uppercase tracking-wider">
                    <CheckCircle2 className="w-4 h-4 text-consul-attested" />
                    Mandatory 48-Hour Falsification Test (Run Before Writing Code)
                  </div>
                  <p className="text-sm text-consul-ink font-medium leading-relaxed">
                    "{evalResult.recommended48HourFalsificationTest}"
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Asynchronous Standup & Heartbeat */}
      {activeTab === 'STANDUP' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Standup Input Form */}
          <div className="lg:col-span-5 space-y-5 bg-consul-panel border border-consul-hairline rounded-xl p-5">
            <div>
              <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
                <Clock className="w-4 h-4 text-consul-attested" /> Daily Morning Sync
              </h2>
              <p className="text-xs text-consul-secondary mt-1">
                Log what you shipped and what you plan to do today. Your Co-Founder will cut the fluff and keep you on the North Star.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-consul-secondary mb-1">
                  What did you ship yesterday?
                </label>
                <input
                  type="text"
                  value={yesterdayShipped}
                  onChange={(e) => setYesterdayShipped(e.target.value)}
                  className="w-full bg-consul-raised border border-consul-hairline rounded-lg px-3 py-2 text-consul-ink focus:outline-none focus:border-consul-attested text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-consul-secondary mb-1">
                  Today's Planned Focus (semicolon separated)
                </label>
                <textarea
                  rows={3}
                  value={todayFocus}
                  onChange={(e) => setTodayFocus(e.target.value)}
                  className="w-full bg-consul-raised border border-consul-hairline rounded-lg px-3 py-2 text-consul-ink focus:outline-none focus:border-consul-attested text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-consul-secondary mb-1">
                  Active Blockers
                </label>
                <input
                  type="text"
                  value={activeBlockers}
                  onChange={(e) => setActiveBlockers(e.target.value)}
                  className="w-full bg-consul-raised border border-consul-hairline rounded-lg px-3 py-2 text-consul-ink focus:outline-none focus:border-consul-attested text-sm"
                />
              </div>

              <button
                onClick={handleStandup}
                disabled={isSyncingStandup}
                className="w-full py-2.5 rounded-lg bg-consul-attested hover:bg-consul-attested font-bold text-consul-ink transition flex items-center justify-center gap-2 disabled:opacity-50 text-sm shadow-lg shadow-consul-attested/30"
              >
                {isSyncingStandup ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Reviewing Standup...
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" /> Submit Standup & Get Feedback
                  </>
                )}
              </button>

              {apiError && (
                <p className="text-[11px] text-consul-rejected bg-consul-rejected/10 border border-consul-rejected/40 rounded-lg px-3 py-2">
                  {apiError}
                </p>
              )}
            </div>
          </div>

          {/* Standup Review Output */}
          <div className="lg:col-span-7 space-y-6">
            {standupResult && (
              <div className="bg-consul-panel border border-consul-hairline rounded-xl p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-consul-hairline pb-4">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-consul-attested" />
                    <span className="font-bold text-consul-ink">Co-Founder Daily Review</span>
                  </div>
                  <span className="text-xs text-consul-secondary">
                    {new Date(standupResult.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Priority Drift Warning Banner */}
                {standupResult.northStarDriftDetected && (
                  <div className="bg-consul-pending/10 border border-consul-pending/60 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-consul-pending shrink-0 mt-0.5" />
                    <div className="text-xs text-consul-pending">
                      <div className="font-bold text-consul-pending text-sm">North Star Drift Detected</div>
                      {standupResult.driftWarningMessage}
                    </div>
                  </div>
                )}

                {/* Unforgiving Feedback */}
                <div className="bg-consul-raised/60 border border-consul-hairline rounded-xl p-4 text-sm text-consul-ink leading-relaxed">
                  <div className="text-xs uppercase font-bold text-consul-secondary mb-1">Co-Founder Direct Feedback</div>
                  <p>"{standupResult.unforgivingFeedback}"</p>
                </div>

                {/* Singular Focus for Today */}
                <div className="bg-consul-attested/10 border border-consul-attested/40 rounded-xl p-4 space-y-1">
                  <div className="text-xs font-bold text-consul-attested uppercase tracking-wider flex items-center gap-1.5">
                    <Target className="w-4 h-4" /> Your #1 Singular Metric Focus For Today
                  </div>
                  <div className="text-base font-extrabold text-consul-ink">
                    {standupResult.singularPriorityForToday}
                  </div>
                </div>

                {/* Delegations to Markdown Workforce */}
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-consul-secondary">
                    Auto-Delegated to Markdown Workforce
                  </div>
                  <div className="space-y-2">
                    {standupResult.suggestedDelegations.map((del: any, idx: number) => (
                      <div key={idx} className="bg-consul-raised/40 border border-consul-hairline rounded-lg p-3 text-xs flex items-center justify-between">
                        <div className="font-semibold text-consul-agent">{del.role}</div>
                        <div className="text-consul-secondary text-right max-w-xs">{del.action}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Priority Queue (Sample 1 Indexed Feed Format) */}
          <div className="lg:col-span-12 space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-consul-secondary flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-consul-attested" />
                  Active Founder Priority Triage (Sample 1 Indexed Flow)
                </h3>
                <p className="text-xs text-consul-secondary">
                  Ranked by opportunity cost and impact on weekly retention metric
                </p>
              </div>
              <span className="text-xs font-mono text-consul-attested bg-consul-attested/10 border border-consul-attested/40 px-2.5 py-1 rounded-full">
                4 Active Tasks
              </span>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: 'pf-1',
                  index: '01',
                  title: 'Conduct 2 Customer Discovery Calls on Demurrage Reconciliation Pain',
                  category: 'The Mom Test',
                  duration: '45 min',
                  author: { name: 'Mario', role: 'Red-Team Co-Founder', avatar: '🔥', isOnline: true },
                  metrics: { label1: 'North Star Focus', label2: 'High Leverage' },
                  status: 'IN_PROGRESS' as const,
                  actionText: 'Open Script',
                },
                {
                  id: 'pf-2',
                  index: '02',
                  title: 'Verify IRS Section 83(b) Election Filing Postmarked to Austin IRS Center',
                  category: 'Legal Governance',
                  duration: '10 min',
                  author: { name: 'Kate', role: 'Compliance Agent', avatar: '⚖️', isOnline: true },
                  metrics: { label1: '28 Days Remaining', label2: 'Zero Tax Penalty' },
                  status: 'PENDING' as const,
                  actionText: 'Review Letter',
                },
                {
                  id: 'pf-3',
                  index: '03',
                  title: 'Audit AfCFTA Data Residency Sandbox Cryptographic Hash',
                  category: 'Cross-Border',
                  duration: '15 min',
                  author: { name: 'Sarah', role: 'AfCFTA Sandbox Copilot', avatar: '🛡️', isOnline: true },
                  metrics: { label1: 'SDG 8 Jobs Verified', label2: 'HMAC Consensus' },
                  status: 'RESOLVED' as const,
                  actionText: 'View Proof',
                },
                {
                  id: 'pf-4',
                  index: '04',
                  title: 'Kill Landing Page Footer Redesign (Vanity Drift Prevention)',
                  category: 'Runway Defense',
                  duration: '2 min',
                  author: { name: 'Paul', role: 'Fractional CFO', avatar: '📊', isOnline: false },
                  metrics: { label1: 'Saves 3 Days Burn', label2: 'Zero ARR Risk' },
                  status: 'RESOLVED' as const,
                  actionText: 'Archived',
                },
              ].map((feedItem) => (
                <IndexedFeedCard key={feedItem.id} item={feedItem} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Immutable Decision Log (ADRs) */}
      {activeTab === 'DECISION_LOG' && (
        <div className="space-y-4">
          <div className="bg-consul-panel border border-consul-hairline rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
                <FileText className="w-4 h-4 text-consul-attested" /> Architectural & Strategic Decision Records (ADRs)
              </h2>
              <p className="text-xs text-consul-secondary mt-1">
                Persistent company memory stored in git markdown. Ensures you never forget why a trade-off was made or repeat failed experiments.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-consul-secondary">
              <GitCommit className="w-4 h-4 text-consul-agent" /> Stored in /skills & repo root
            </div>
          </div>

          <div className="space-y-4">
            {decisionLog.map((adr) => (
              <div key={adr.id} className="bg-consul-panel border border-consul-hairline rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-consul-hairline pb-3">
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded bg-consul-attested/10 border border-consul-attested/40 text-consul-attested font-mono text-xs font-bold">
                      {adr.id}
                    </span>
                    <h3 className="font-bold text-consul-ink text-base">
                      {adr.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-consul-secondary">
                    <span>{adr.date}</span>
                    <span className="px-2 py-0.5 rounded bg-consul-settled/10 border border-consul-settled/60 text-consul-settled font-semibold text-xs">
                      {adr.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="bg-consul-raised/40 p-3 rounded-lg border border-consul-hairline space-y-1">
                    <div className="font-bold text-consul-secondary uppercase tracking-wider text-[10px]">Context & Pain Point</div>
                    <div className="text-consul-secondary leading-relaxed">{adr.context}</div>
                  </div>
                  <div className="bg-consul-raised/40 p-3 rounded-lg border border-consul-hairline space-y-1">
                    <div className="font-bold text-consul-attested uppercase tracking-wider text-[10px]">Decision Taken</div>
                    <div className="text-consul-ink leading-relaxed">{adr.decision}</div>
                  </div>
                  <div className="bg-consul-raised/40 p-3 rounded-lg border border-consul-hairline space-y-1">
                    <div className="font-bold text-consul-pending uppercase tracking-wider text-[10px]">Consequences & Trade-Offs</div>
                    <div className="text-consul-secondary leading-relaxed">{adr.consequences}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
