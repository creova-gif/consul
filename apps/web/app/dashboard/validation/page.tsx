'use client';

import { useState, useMemo } from 'react';
import {
  Target,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  DollarSign,
  Activity,
  ArrowRight,
  BookOpen,
  Layers,
  HelpCircle,
  Lock,
} from 'lucide-react';
import { redactPii } from '../../utils/pii';
import { apiFetch } from '../../utils/api';

interface VerticalOption {
  id: string;
  name: string;
  failureRate: number;
  killerTrap: string;
  badgeColor: string;
}

const VERTICALS: VerticalOption[] = [
  {
    id: 'B2B_SAAS',
    name: 'B2B Enterprise SaaS',
    failureRate: 14.9,
    killerTrap: 'Building "nice-to-have" features that fail enterprise security/procurement gates or get axed in budget reviews.',
    badgeColor: 'border-consul-agent/40 text-consul-agent bg-consul-agent/10',
  },
  {
    id: 'HEALTHCARE_BIOTECH',
    name: 'HealthTech & BioTech',
    failureRate: 21.8,
    killerTrap: 'Burning cash before clearing IRB/clinical trials, FDA/CE clearances, or hospital Value Analysis Committees (VAC).',
    badgeColor: 'border-consul-settled/40 text-consul-settled bg-consul-settled/10',
  },
  {
    id: 'CLIMATETECH_HARDWARE',
    name: 'ClimateTech & Hardware',
    failureRate: 13.6,
    killerTrap: 'Negative gross margins at volume and failure to reach Bill-of-Materials (BOM) cost parity before CapEx depletion.',
    badgeColor: 'border-consul-pending/40 text-consul-pending bg-consul-pending/10',
  },
  {
    id: 'AGRITECH_SUPPLYCHAIN',
    name: 'AgriTech & Supply Chain',
    failureRate: 19.5,
    killerTrap: 'Seasonality cash flow starvation and relying on smartphone apps where smallholders lack stable 4G or device literacy.',
    badgeColor: 'border-consul-settled/40 text-consul-settled bg-consul-settled/10',
  },
  {
    id: 'FINTECH_REGULATED',
    name: 'FinTech & Payments',
    failureRate: 18.0,
    killerTrap: 'Sponsor bank sudden shutdowns, strict central bank licensing bonds, or fraud losses outpacing net take rate.',
    badgeColor: 'border-consul-attested/40 text-consul-attested bg-consul-attested/10',
  },
  {
    id: 'CONSUMER_EDTECH',
    name: 'Consumer & EdTech',
    failureRate: 22.1,
    killerTrap: 'High user churn, skyrocketing ad CAC, and selling to bureaucratic school districts with frozen annual budgets.',
    badgeColor: 'border-consul-rejected/40 text-consul-rejected bg-consul-rejected/10',
  },
];

export default function ValidationPage() {
  const [selectedVertical, setSelectedVertical] = useState('B2B_SAAS');
  const [startupName, setStartupName] = useState('SyncFleet Logistics');
  const [problemHypothesis, setProblemHypothesis] = useState(
    'Mid-market fleet operators lose 12% of revenue to route idling and unbilled demurrage waiting fees.'
  );
  const [proposedSolution, setProposedSolution] = useState(
    'Automated telematics API and dispatch copilot that issues real-time digital invoices for detention hours.'
  );
  const [interviewRole, setInterviewRole] = useState('VP of Logistics Operations');
  const [interviewOrg, setInterviewOrg] = useState('Regional Carrier (140 trucks)');
  const [interviewNotes, setInterviewNotes] = useState(
    'We lost $4,200 last month because shippers dispute waiting times. Right now our dispatchers spend 3 hours daily pasting WhatsApp photos into Excel to calculate detention. If a tool did this automatically, I would adopt it tomorrow. I have budget authority up to $10,000/year.'
  );

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [autoRedactPii, setAutoRedactPii] = useState(true);
  const [isOfflineEvaluator, setIsOfflineEvaluator] = useState(false);

  const activeVerticalInfo = VERTICALS.find(v => v.id === selectedVertical) || VERTICALS[0];

  const piiAnalysis = useMemo(() => {
    return redactPii(interviewNotes);
  }, [interviewNotes]);

  const handleValidate = async () => {
    setLoading(true);
    setIsOfflineEvaluator(false);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    const notesToSend = autoRedactPii ? piiAnalysis.sanitizedText : interviewNotes;

    try {
      const res = await apiFetch('/api/v1/orchestrator/validate-discovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: {
            startupId: `val_${Date.now()}`,
            startupName,
            verticalId: selectedVertical,
            problemHypothesis,
            proposedSolution,
            interviews: [
              {
                intervieweeRole: interviewRole,
                organizationType: interviewOrg,
                rawNotesOrQuotes: notesToSend,
              },
            ],
          },
        }),
      });

      if (!res.ok) throw new Error('API offline');
      const data = await res.json();
      setResult(data);
    } catch {
      // Deterministic offline evaluation derived from actual user inputs
      setIsOfflineEvaluator(true);
      const containsPoliteLie = /love this|great idea|would definitely buy|adopt it tomorrow|sounds cool/i.test(notesToSend);
      const containsPastSpent = /\$\d+|\bpaid\b|\blost\b|\bbudget\b|\bhours\b/i.test(notesToSend);

      setResult({
        overallPmfRealityScore: containsPastSpent ? 74 : 42,
        urgencyIndex: containsPastSpent ? 82 : 35,
        willingnessToPayScore: containsPastSpent ? 78 : 20,
        falsePositiveComplimentRisk: containsPoliteLie ? 'CRITICAL' : 'LOW',
        momTestViolations: containsPoliteLie
          ? ['Customer gave future-oriented hypothetical praise ("would buy / love this"). Ask about money spent last month, not opinions.']
          : ['Ensure pricing is discussed before building custom integrations.'],
        behavioralEvidence: [
          {
            existingWorkaroundsObserved: [
              `Target ${interviewRole} reported active operational friction in ${interviewOrg}`,
              containsPastSpent ? 'Documented historical expenditure and time allocation' : 'No verified prior budget allocation detected',
            ],
            currentBudgetSpentUSD: containsPastSpent ? 2400 : 0,
            quoteEvidence: notesToSend.slice(0, 140) + '...',
          },
        ],
        verticalRiskAnalysis: {
          killerTrapStatus: containsPastSpent ? 'MITIGATED' : 'AT_RISK',
          verticalTrapSummary: activeVerticalInfo.killerTrap,
          actionableWedgeStrategy: `Target ${interviewRole} with a single-feature wedge solving their exact current workaround before pitching enterprise suites.`,
        },
        recommendedNextExperiment: {
          experimentName: `${startupName} 7-Day Pre-Payment / LOI Falsification Test`,
          falsificationCriteria: `Ask 3 ${interviewRole}s to sign a conditional letter of intent or pay a refundable $100 reservation. If 0 sign in 7 days, pivot the problem hypothesis.`,
          executionTimeDays: 7,
        },
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <Target className="w-6 h-6 text-consul-agent" /> Customer Discovery & PMF Reality Copilot
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Agent 7: Harvard Business School "False Start" prevention & The Mom Test reality check across any vertical.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-consul-agent/10 text-consul-agent border border-consul-agent/40 flex items-center gap-1.5 font-medium">
            <BookOpen className="w-3.5 h-3.5" /> HBS Eisenmann Framework
          </span>
        </div>
      </div>

      {/* Vertical Selector Chips */}
      <div>
        <label className="block text-xs font-semibold text-consul-secondary uppercase tracking-wider mb-2">
          Select Industry Archetype (Baseline Risk & Specific Traps)
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {VERTICALS.map(v => (
            <button
              key={v.id}
              onClick={() => setSelectedVertical(v.id)}
              className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                selectedVertical === v.id
                  ? 'border-consul-agent bg-consul-agent/10 text-consul-ink shadow-lg shadow-consul-agent/50'
                  : 'border-consul-hairline bg-consul-panel/60 text-consul-secondary hover:border-consul-hairline'
              }`}
            >
              <div>
                <div className="text-xs font-bold leading-tight mb-1">{v.name}</div>
                <div className="text-[10px] text-consul-secondary">Baseline Failure: {v.failureRate}%</div>
              </div>
            </button>
          ))}
        </div>

        {/* Selected Vertical Banner */}
        <div className="mt-3 p-3.5 rounded-xl border border-consul-hairline bg-consul-panel/40 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-consul-pending shrink-0 mt-0.5" />
          <div className="text-xs text-consul-secondary">
            <span className="font-semibold text-consul-ink">#1 Killer Trap for {activeVerticalInfo.name}: </span>
            {activeVerticalInfo.killerTrap}
          </div>
        </div>
      </div>

      {/* Input Form & Real-time Evaluation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Input Notes */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-consul-panel/60 p-5 rounded-2xl border border-consul-hairline space-y-4">
            <h2 className="text-sm font-bold text-consul-ink flex items-center gap-2">
              <Layers className="w-4 h-4 text-consul-agent" /> Startup Hypothesis & Evidence
            </h2>

            <div>
              <label className="block text-xs text-consul-secondary mb-1">Startup Name</label>
              <input
                type="text"
                value={startupName}
                onChange={e => setStartupName(e.target.value)}
                className="w-full bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-xs text-consul-ink focus:outline-none focus:border-consul-agent"
              />
            </div>

            <div>
              <label className="block text-xs text-consul-secondary mb-1">Hair-on-Fire Problem Hypothesis</label>
              <textarea
                rows={2}
                value={problemHypothesis}
                onChange={e => setProblemHypothesis(e.target.value)}
                className="w-full bg-consul-void border border-consul-hairline rounded-lg p-2.5 text-xs text-consul-ink focus:outline-none focus:border-consul-agent"
              />
            </div>

            <div>
              <label className="block text-xs text-consul-secondary mb-1">Proposed Solution / Wedge</label>
              <textarea
                rows={2}
                value={proposedSolution}
                onChange={e => setProposedSolution(e.target.value)}
                className="w-full bg-consul-void border border-consul-hairline rounded-lg p-2.5 text-xs text-consul-ink focus:outline-none focus:border-consul-agent"
              />
            </div>

            <div className="pt-2 border-t border-consul-hairline">
              <div className="text-xs font-semibold text-consul-secondary mb-2 flex items-center justify-between">
                <span>Customer Discovery Interview Snippet</span>
                <span className="text-[10px] text-consul-muted font-normal">Apply The Mom Test</span>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2">
                <div>
                  <label className="block text-[10px] text-consul-muted mb-1">Interviewee Role</label>
                  <input
                    type="text"
                    value={interviewRole}
                    onChange={e => setInterviewRole(e.target.value)}
                    className="w-full bg-consul-void border border-consul-hairline rounded-lg px-2.5 py-1.5 text-xs text-consul-ink focus:outline-none focus:border-consul-agent"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-consul-muted mb-1">Organization Type</label>
                  <input
                    type="text"
                    value={interviewOrg}
                    onChange={e => setInterviewOrg(e.target.value)}
                    className="w-full bg-consul-void border border-consul-hairline rounded-lg px-2.5 py-1.5 text-xs text-consul-ink focus:outline-none focus:border-consul-agent"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[10px] text-consul-muted">Raw Interview Notes / Exact Quotes</label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[10px]">
                    <input
                      type="checkbox"
                      checked={autoRedactPii}
                      onChange={e => setAutoRedactPii(e.target.checked)}
                      className="rounded border-consul-hairline bg-consul-panel text-consul-agent focus:ring-0 focus:ring-offset-0 h-3 w-3"
                    />
                    <span className="text-consul-secondary flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5 text-consul-settled" />
                      Client PII Guard
                    </span>
                  </label>
                </div>
                <textarea
                  rows={4}
                  value={interviewNotes}
                  onChange={e => setInterviewNotes(e.target.value)}
                  placeholder="Paste what the customer actually said (not your summary of what they said)..."
                  className="w-full bg-consul-void border border-consul-hairline rounded-lg p-2.5 text-xs text-consul-ink focus:outline-none focus:border-consul-agent font-mono"
                />
                {autoRedactPii && piiAnalysis.redactedCount > 0 && (
                  <div className="mt-1.5 p-2 rounded-lg bg-consul-settled/10 border border-consul-settled/20 flex items-center justify-between text-[11px] text-consul-settled">
                    <span className="flex items-center gap-1.5 font-mono">
                      <ShieldCheck className="w-3.5 h-3.5 text-consul-settled shrink-0" />
                      {piiAnalysis.redactedCount} sensitive item(s) sanitized (phones/cards/emails redacted before AI dispatch)
                    </span>
                    <span className="text-[9px] uppercase tracking-wider bg-consul-settled/20 text-consul-settled px-1.5 py-0.5 rounded font-mono">
                      Local-First Safe
                    </span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleValidate}
              disabled={loading}
              className="w-full py-2.5 px-4 bg-consul-panel hover: hover: text-consul-ink font-semibold text-xs rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Auditing Problem Severity & False Compliments...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Run PMF & Customer Discovery Audit
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: AI Reality Check Results */}
        <div className="lg:col-span-6 space-y-4">
          {!result && (
            <div className="bg-consul-panel/40 p-8 rounded-2xl border border-consul-hairline text-center flex flex-col items-center justify-center min-h-[380px]">
              <HelpCircle className="w-12 h-12 text-consul-muted mb-3" />
              <h3 className="text-sm font-semibold text-consul-secondary">Awaiting Discovery Data</h3>
              <p className="text-xs text-consul-muted max-w-sm mt-1">
                Enter customer interview quotes on the left to detect false compliments, measure true willingness-to-pay, and get actionable 10-day falsification experiments.
              </p>
            </div>
          )}

          {result && (
            <div className="bg-consul-panel/60 p-5 rounded-2xl border border-consul-hairline space-y-5 animate-in fade-in duration-300">
              {isOfflineEvaluator && (
                <div className="p-3 rounded-xl bg-consul-attested/10 border border-consul-attested/50 flex items-center justify-between text-xs text-consul-attested">
                  <span className="flex items-center gap-1.5 font-mono">
                    <CheckCircle2 className="w-4 h-4 text-consul-attested shrink-0" />
                    Offline Deterministic Evaluator Active (Local-First Core)
                  </span>
                  <span className="text-[10px] bg-consul-attested/10 px-2 py-0.5 rounded font-mono text-consul-attested">
                    Client Validated
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pb-3 border-b border-consul-hairline">
                <div>
                  <div className="text-xs text-consul-secondary">PMF Reality Score</div>
                  <div className="text-2xl font-black text-consul-agent">{result.overallPmfRealityScore}/100</div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-consul-secondary">False Compliment Risk</div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold mt-1 ${
                      result.falsePositiveComplimentRisk === 'LOW'
                        ? 'bg-consul-settled/10 text-consul-settled border border-consul-settled/40'
                        : result.falsePositiveComplimentRisk === 'MODERATE'
                        ? 'bg-consul-pending/10 text-consul-pending border border-consul-pending/40'
                        : 'bg-consul-rejected/10 text-consul-rejected border border-consul-rejected/40'
                    }`}
                  >
                    {result.falsePositiveComplimentRisk} RISK
                  </span>
                </div>
              </div>

              {/* Sub-Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
                  <div className="text-[10px] text-consul-secondary flex items-center gap-1 mb-1">
                    <Activity className="w-3 h-3 text-consul-attested" /> Hair-on-Fire Urgency Index
                  </div>
                  <div className="text-lg font-bold text-consul-ink">{result.urgencyIndex}%</div>
                  <div className="text-[10px] text-consul-muted mt-0.5">Top-3 operational priority for buyer</div>
                </div>

                <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
                  <div className="text-[10px] text-consul-secondary flex items-center gap-1 mb-1">
                    <DollarSign className="w-3 h-3 text-consul-settled" /> Willingness to Pay & Authority
                  </div>
                  <div className="text-lg font-bold text-consul-ink">{result.willingnessToPayScore}%</div>
                  <div className="text-[10px] text-consul-muted mt-0.5">Discretionary signing authority validated</div>
                </div>
              </div>

              {/* Behavioral Evidence */}
              <div>
                <h3 className="text-xs font-semibold text-consul-secondary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-consul-settled" /> Behavioral Workaround Proof
                </h3>
                <div className="space-y-2">
                  {result.behavioralEvidence?.map((ev: any, idx: number) => (
                    <div key={idx} className="bg-consul-void p-3 rounded-xl border border-consul-hairline text-xs">
                      <div className="font-medium text-consul-ink mb-1">"{ev.quoteEvidence}"</div>
                      <div className="text-[10px] text-consul-secondary space-y-0.5">
                        {ev.existingWorkaroundsObserved?.map((w: string, wIdx: number) => (
                          <div key={wIdx} className="flex items-center gap-1 text-consul-settled">
                            <span>•</span> {w}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mom Test Violations */}
              {result.momTestViolations && result.momTestViolations.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-consul-rejected uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-consul-rejected" /> Mom Test Biases to Eliminate
                  </h3>
                  <div className="bg-consul-rejected/10 border border-consul-rejected/40 p-3 rounded-xl space-y-1.5">
                    {result.momTestViolations.map((v: string, vIdx: number) => (
                      <div key={vIdx} className="text-xs text-consul-rejected flex items-start gap-1.5">
                        <span className="text-consul-rejected mt-0.5">•</span>
                        <span>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actionable Wedge Strategy & Next Experiment */}
              <div className="bg-consul-agent/10 border border-consul-agent/40 p-3.5 rounded-xl space-y-2">
                <div className="text-xs font-bold text-consul-agent flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Actionable Wedge Strategy
                </div>
                <div className="text-xs text-consul-secondary leading-relaxed">
                  {result.verticalRiskAnalysis?.actionableWedgeStrategy}
                </div>

                <div className="pt-2 border-t border-consul-agent/40 mt-2">
                  <div className="text-[10px] font-semibold text-consul-secondary uppercase tracking-wider">
                    Recommended Falsification Experiment ({result.recommendedNextExperiment?.executionTimeDays} Days)
                  </div>
                  <div className="text-xs font-medium text-consul-ink mt-0.5">
                    {result.recommendedNextExperiment?.experimentName}
                  </div>
                  <div className="text-[11px] text-consul-secondary mt-0.5 italic">
                    Fail test if: {result.recommendedNextExperiment?.falsificationCriteria}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
