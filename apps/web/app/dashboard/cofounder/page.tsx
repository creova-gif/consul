'use client';

import React, { useState, useEffect } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export default function CofounderDashboardPage() {
  const [selectedPersona, setSelectedPersona] = useState<'ADVERSARIAL_CHALLENGER' | 'TECHNICAL_CTO' | 'COMMERCIAL_GTM' | 'PRODUCT_COO'>('ADVERSARIAL_CHALLENGER');
  const [activeTab, setActiveTab] = useState<'RED_TEAM' | 'STANDUP' | 'DECISION_LOG'>('RED_TEAM');
  const [apiError, setApiError] = useState<string | null>(null);
  
  // Red Team proposal form
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalDescription, setProposalDescription] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<any>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  // Standup state
  const [yesterdayShipped, setYesterdayShipped] = useState('');
  const [todayFocus, setTodayFocus] = useState('');
  const [activeBlockers, setActiveBlockers] = useState('');
  const [isSyncingStandup, setIsSyncingStandup] = useState(false);
  const [standupResult, setStandupResult] = useState<any>(null);

  // Immutable Decision Log (ADRs)
  const [decisionLog, setDecisionLog] = useState<any[]>([]);
  const [decisionsError, setDecisionsError] = useState<string | null>(null);

  // Real priority queue: vault actions awaiting signature
  const [pendingActions, setPendingActions] = useState<any[]>([]);
  const [pendingError, setPendingError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/orchestrator/cofounder/decisions')
      .then(async res => {
        if (!res.ok) throw new Error(`Decisions API ${res.status}`);
        const data = await res.json();
        if (alive) setDecisionLog(data.decisions || []);
      })
      .catch(err => alive && setDecisionsError(err.message || 'Failed to load decision log'));
    apiFetch('/api/v1/orchestrator/vault/pending')
      .then(async res => {
        if (!res.ok) throw new Error(`Vault API ${res.status}`);
        const data = await res.json();
        if (alive) setPendingActions(data.pendingActions || []);
      })
      .catch(err => alive && setPendingError(err.message || 'Failed to load pending approvals'));
    apiFetch('/api/v1/orgs')
      .then(async res => {
        if (!res.ok) return;
        const data = await res.json();
        const first = (data.orgs || [])[0];
        if (alive && first) setOrgId(first.id);
      })
      .catch(() => { /* org context is best-effort */ });
    return () => { alive = false; };
  }, []);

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
          orgId: orgId ?? undefined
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
          orgId: orgId ?? undefined,
          yesterdayShipped: [yesterdayShipped].filter(Boolean),
          todayFocus: todayFocus.split(';').map(s => s.trim()).filter(Boolean),
          activeBlockers: [activeBlockers].filter(Boolean)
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
          <div className="flex items-center gap-2 text-consul-agent text-sm font-semibold tracking-wide font-mono uppercase">
            <ConsulIcon name="user-check" className="w-4 h-4" />
            Agentic Co-Founder · Equal Equity AI Partner
          </div>
          <h1 className="text-3xl font-extrabold text-consul-ink mt-1">
            Co-Founder Office & Adversarial Red-Team
          </h1>
          <p className="text-consul-secondary text-sm mt-1 max-w-2xl">
            Solves the solo-founder blindspot. Replaces sycophantic chatbots with a brutal, unvarnished partner who challenges assumptions, kills vanity tasks, and protects your runway.
          </p>
        </div>

        {/* Org context — the co-founder reads your venture digest server-side */}
        <div className="flex items-center gap-3 bg-consul-panel border border-consul-hairline rounded-xl p-3 text-xs">
          <div className="text-consul-secondary">
            Evaluations are grounded in your org's venture intelligence digest
            {orgId ? ` (${orgId})` : ''}.
          </div>
        </div>
      </div>

      {/* Benchmark Compliance Standards Banner */}
      <div className="bg-consul-panel border border-consul-hairline rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-consul-agent">
          <ConsulIcon name="brain-circuit" className="w-4 h-4 text-consul-agent" />
          <span className="font-semibold">Evaluated against Frontier Agentic Benchmarks:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-consul-raised border border-consul-hairline text-consul-secondary">
            AgentArch (Multi-Agent Alignment)
          </span>
          <span className="px-2.5 py-1 rounded bg-consul-raised border border-consul-hairline text-consul-secondary">
            Reflexion (Self-Critique Loops)
          </span>
          <span className="px-2.5 py-1 rounded bg-consul-raised border border-consul-hairline text-consul-secondary">
            SWE-bench (Zero-Debt Architecture)
          </span>
          <span className="px-2.5 py-1 rounded bg-consul-raised border border-consul-hairline text-consul-secondary">
            MemoryBench (Epistemic ADRs)
          </span>
        </div>
      </div>

      {/* Persona Switcher Selector */}
      <div className="bg-consul-panel border border-consul-hairline rounded-xl p-4">
        <div className="text-xs font-semibold font-mono uppercase tracking-wider text-consul-secondary mb-3">
          Select Active Co-Founder Persona
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => setSelectedPersona('ADVERSARIAL_CHALLENGER')}
            className={`p-3.5 rounded-lg border text-left transition flex flex-col justify-between ${
              selectedPersona === 'ADVERSARIAL_CHALLENGER'
 ? 'bg-consul-rejected/10 border-consul-rejected/80 text-consul-rejected-text shadow-lg shadow-consul-rejected/20'
                : 'bg-consul-raised/50 border-consul-hairline text-consul-secondary hover:border-consul-hairline'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-consul-ink flex items-center gap-1.5">
                <ConsulIcon name="flame" className="w-4 h-4 text-consul-rejected-text" /> Adversarial Challenger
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
                <ConsulIcon name="code" className="w-4 h-4 text-consul-agent" /> Technical CTO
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
 ? 'bg-consul-settled/10 border-consul-settled/80 text-consul-settled-text shadow-lg shadow-consul-settled/20'
                : 'bg-consul-raised/50 border-consul-hairline text-consul-secondary hover:border-consul-hairline'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-consul-ink flex items-center gap-1.5">
                <ConsulIcon name="trending-up" className="w-4 h-4 text-consul-settled-text" /> Commercial GTM Lead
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
 ? 'bg-consul-pending/10 border-consul-pending/80 text-consul-pending-text shadow-lg shadow-consul-pending/20'
                : 'bg-consul-raised/50 border-consul-hairline text-consul-secondary hover:border-consul-hairline'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-consul-ink flex items-center gap-1.5">
                <ConsulIcon name="target" className="w-4 h-4 text-consul-pending-text" /> Product & Ops COO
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
      <div role="tablist" className="flex border-b border-consul-hairline gap-6 text-sm font-medium">
        <button
          role="tab"
          aria-selected={activeTab === 'RED_TEAM'}
          onClick={() => setActiveTab('RED_TEAM')}
          className={`pb-3 transition flex items-center gap-2 ${
            activeTab === 'RED_TEAM'
              ? 'text-consul-ink border-b-2 border-consul-ink'
              : 'text-consul-secondary hover:text-consul-ink'
          }`}
        >
          <ConsulIcon name="shield-alert" className="w-4 h-4" /> Adversarial Red-Team Console
        </button>
        <button
          role="tab"
          aria-selected={activeTab === 'STANDUP'}
          onClick={() => setActiveTab('STANDUP')}
          className={`pb-3 transition flex items-center gap-2 ${
            activeTab === 'STANDUP'
              ? 'text-consul-ink border-b-2 border-consul-ink'
              : 'text-consul-secondary hover:text-consul-ink'
          }`}
        >
          <ConsulIcon name="clock" className="w-4 h-4" /> Asynchronous Standup & Heartbeat
        </button>
        <button
          role="tab"
          aria-selected={activeTab === 'DECISION_LOG'}
          onClick={() => setActiveTab('DECISION_LOG')}
          className={`pb-3 transition flex items-center gap-2 ${
            activeTab === 'DECISION_LOG'
              ? 'text-consul-ink border-b-2 border-consul-ink'
              : 'text-consul-secondary hover:text-consul-ink'
          }`}
        >
          <ConsulIcon name="file-text" className="w-4 h-4" /> Immutable Decision Log (ADRs)
        </button>
      </div>

      {/* Tab 1: Adversarial Red-Team Console */}
      {activeTab === 'RED_TEAM' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Form */}
          <div className="lg:col-span-5 space-y-5 bg-consul-panel border border-consul-hairline rounded-xl p-5">
            <div>
              <h2 className="text-lg font-bold text-consul-ink flex items-center gap-2">
                <ConsulIcon name="sparkles" className="w-4 h-4 text-consul-agent" /> Pitch Your Proposal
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

              <Button variant="agent" size="md"
                onClick={handleEvaluate}
                disabled={isEvaluating}
                className="w-full"
              >
                {isEvaluating ? (
                  <>
                    <ConsulIcon name="refresh-cw" className="w-4 h-4 animate-spin" /> Stress-Testing Proposal...
                  </>
                ) : (
                  <>
                    <ConsulIcon name="flame" className="w-4 h-4" /> Run Adversarial Red-Team Critique
                  </>
                )}
              </Button>

              {apiError && (
                <p className="text-[12px] font-mono text-consul-rejected-text border border-consul-rejected/40 rounded-lg px-3 py-2">
                  {apiError}
                </p>
              )}
            </div>
          </div>

          {/* Right Evaluation Result */}
          <div className="lg:col-span-7 space-y-6">
            {!evalResult && (
              <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-xl p-10 text-center">
                <p className="text-sm text-consul-secondary">No evaluation yet — submit a proposal to run the co-founder red team.</p>
              </div>
            )}
            {evalResult && (
              <div className="bg-consul-panel border border-consul-hairline rounded-xl p-6 space-y-6">
                {/* Header & Verdict */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-consul-hairline pb-4">
                  <div>
                    <span className="text-xs text-consul-secondary font-mono uppercase tracking-wider font-semibold">
                      {evalResult.personaTitle}
                    </span>
                    <h3 className="text-xl font-bold text-consul-ink mt-0.5">
                      {evalResult.proposalTitle}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`cds-tag ${
                      evalResult.verdict === 'GREENLIGHT' ? 'cds-tag--settled'
                        : evalResult.verdict === 'CONDITIONAL_APPROVAL' ? 'cds-tag--pending'
                        : 'cds-tag--rejected'
                    }`}>
                      VERDICT · {evalResult.verdict.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                {/* Score Meters */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-consul-raised/40 border border-consul-hairline rounded-lg p-3">
                    <div className="text-xs text-consul-secondary">Strategic Alignment</div>
                    <div className="text-2xl font-black text-consul-ink mt-1">
                      {evalResult.strategicAlignmentScore}<span className="text-sm font-normal text-consul-secondary">/100</span>
                    </div>
                  </div>
                  <div className="bg-consul-raised/40 border border-consul-hairline rounded-lg p-3">
                    <div className="text-xs text-consul-secondary">Feasibility & Runway Risk</div>
                    <div className="text-2xl font-black text-consul-pending-text mt-1">
                      {evalResult.feasibilityRiskScore}<span className="text-sm font-normal text-consul-secondary">/100</span>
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
                  <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-consul-rejected-text flex items-center gap-1.5">
                    <ConsulIcon name="alert-triangle" className="w-3.5 h-3.5" /> Adversarial Red Flags Detected
                  </h4>
                  <div className="space-y-2">
                    {evalResult.adversarialRedFlags.map((flag: string, idx: number) => (
 <div key={idx} className="cds-tag cds-tag--rejected border rounded-lg p-3 text-xs flex items-start gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-consul-rejected mt-1 shrink-0" />
                        <span>{flag}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 48-Hour Falsification Test */}
                <div className="bg-consul-panel border border-consul-agent/40 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-consul-agent font-mono uppercase tracking-wider">
                    <ConsulIcon name="check-circle" className="w-4 h-4 text-consul-agent" />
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
                <ConsulIcon name="clock" className="w-4 h-4 text-consul-secondary" /> Daily Morning Sync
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

              <Button variant="agent" size="md"
                onClick={handleStandup}
                disabled={isSyncingStandup}
                className="w-full"
              >
                {isSyncingStandup ? (
                  <>
                    <ConsulIcon name="refresh-cw" className="w-4 h-4 animate-spin" /> Reviewing Standup...
                  </>
                ) : (
                  <>
                    <ConsulIcon name="user-check" className="w-4 h-4" /> Submit Standup & Get Feedback
                  </>
                )}
              </Button>

              {apiError && (
                <p className="text-[12px] font-mono text-consul-rejected-text border border-consul-rejected/40 rounded-lg px-3 py-2">
                  {apiError}
                </p>
              )}
            </div>
          </div>

          {/* Standup Review Output */}
          <div className="lg:col-span-7 space-y-6">
            {!standupResult && (
              <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-xl p-10 text-center">
                <p className="text-sm text-consul-secondary">No standup review yet — submit today\'s sync to get the co-founder read.</p>
              </div>
            )}
            {standupResult && (
              <div className="bg-consul-panel border border-consul-hairline rounded-xl p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-consul-hairline pb-4">
                  <div className="flex items-center gap-2">
                    <ConsulIcon name="user-check" className="w-5 h-5 text-consul-agent" />
                    <span className="font-bold text-consul-ink">Co-Founder Daily Review</span>
                  </div>
                  <span className="text-xs text-consul-secondary">
                    {new Date(standupResult.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Priority Drift Warning Banner */}
                {standupResult.northStarDriftDetected && (
                  <div className="bg-consul-pending/10 border border-consul-pending/60 rounded-xl p-4 flex items-start gap-3">
                    <ConsulIcon name="alert-triangle" className="w-5 h-5 text-consul-pending-text shrink-0 mt-0.5" />
                    <div className="text-xs text-consul-pending-text">
                      <div className="font-bold text-consul-pending-text text-sm">North Star Drift Detected</div>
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
                <div className="border border-consul-agent/40 rounded-xl bg-consul-agent/5 p-4 space-y-1">
                  <div className="text-xs font-bold text-consul-agent font-mono uppercase tracking-wider flex items-center gap-1.5">
                    <ConsulIcon name="target" className="w-4 h-4" /> Your #1 Singular Metric Focus For Today
                  </div>
                  <div className="text-base font-extrabold text-consul-ink">
                    {standupResult.singularPriorityForToday}
                  </div>
                </div>

                {/* Delegations to Markdown Workforce */}
                <div className="space-y-3">
                  <div className="text-xs font-bold font-mono uppercase tracking-wider text-consul-secondary">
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

          {/* Priority queue — real pending vault approvals */}
          <div className="lg:col-span-12 space-y-3 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider text-consul-secondary flex items-center gap-2">
                  <ConsulIcon name="sparkles" className="w-4 h-4 text-consul-agent" />
                  Awaiting your signature
                </h3>
                <p className="text-xs text-consul-secondary">
                  Consequential actions held by the approval vault until signed
                </p>
              </div>
              <span className="text-xs font-mono text-consul-secondary bg-consul-panel border border-consul-hairline px-2.5 py-1 rounded-full">
                {pendingActions.length} pending
              </span>
            </div>

            <div className="space-y-3">
              {pendingError && (
                <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{pendingError}</div>
              )}
              {!pendingError && pendingActions.length === 0 && (
                <div className="p-6 rounded-xl bg-consul-panel/40 border border-consul-hairline border-dashed text-center text-xs text-consul-secondary">
                  No pending approvals — the vault queue is clear.
                </div>
              )}
              {pendingActions.map((action: any) => (
                <div key={action.actionId} className="p-4 rounded-xl bg-consul-panel/60 border border-consul-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-consul-ink">
                      {String(action.actionType || 'ACTION').replace(/_/g, ' ')} — {action.startupName}
                    </div>
                    <div className="text-xs text-consul-secondary">
                      {action.beneficiaryDetails || 'Beneficiary unspecified'}
                      {typeof action.amountUSD === 'number' && ` · $${action.amountUSD.toLocaleString()}`}
                      {' · '}{action.signatures?.length ?? 0} of {action.requiredSignaturesCount} signatures
                    </div>
                  </div>
                  <a
                    href="/dashboard/vault"
                    className="text-xs font-bold font-mono text-consul-agent hover:text-consul-ink shrink-0"
                  >
                    Open vault →
                  </a>
                </div>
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
                <ConsulIcon name="file-text" className="w-4 h-4 text-consul-secondary" /> Architectural & Strategic Decision Records (ADRs)
              </h2>
              <p className="text-xs text-consul-secondary mt-1">
                Persistent company memory stored in git markdown. Ensures you never forget why a trade-off was made or repeat failed experiments.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-consul-secondary">
              <ConsulIcon name="git-commit" className="w-4 h-4 text-consul-agent" /> Stored in /skills & repo root
            </div>
          </div>

          {decisionsError && (
            <div className="text-xs font-mono text-consul-secondary">Decision log unavailable: {decisionsError}</div>
          )}
          <div className="space-y-4">
            {decisionLog.map((adr) => (
              <div key={adr.id} className="bg-consul-panel border border-consul-hairline rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-consul-hairline pb-3">
                  <div className="flex items-center gap-3">
 <span className="cds-tag cds-tag--attested px-2 py-0.5 rounded border font-mono text-xs font-bold">
                      {adr.id}
                    </span>
                    <h3 className="font-bold text-consul-ink text-base">
                      {adr.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-consul-secondary">
                    <span>{adr.date}</span>
 <span className="cds-tag cds-tag--settled px-2 py-0.5 rounded border font-semibold text-xs">
                      {adr.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="bg-consul-raised/40 p-3 rounded-lg border border-consul-hairline space-y-1">
                    <div className="font-bold text-consul-secondary font-mono uppercase tracking-wider text-[12px]">Context & Pain Point</div>
                    <div className="text-consul-secondary leading-relaxed">{adr.context}</div>
                  </div>
                  <div className="bg-consul-raised/40 p-3 rounded-lg border border-consul-hairline space-y-1">
                    <div className="font-bold text-consul-secondary font-mono uppercase tracking-wider text-[12px]">Decision Taken</div>
                    <div className="text-consul-ink leading-relaxed">{adr.decision}</div>
                  </div>
                  <div className="bg-consul-raised/40 p-3 rounded-lg border border-consul-hairline space-y-1">
                    <div className="font-bold text-consul-pending-text font-mono uppercase tracking-wider text-[12px]">Consequences & Trade-Offs</div>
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
