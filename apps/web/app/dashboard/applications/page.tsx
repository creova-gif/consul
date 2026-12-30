'use client';

import { useEffect, useState } from 'react';

import Button from '../../components/cds/Button';
import { apiFetch } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';

interface ScoredApplication {
  app: {
    id: string;
    startupName: string;
    founders?: Array<{ name: string; role?: string; background?: string }>;
    problemStatement?: string;
    targetAudience?: string;
    solutionDescription?: string;
    sdgGoal?: string;
    tractionMetrics?: { mrr?: number; usersCount?: number; pilotPartners?: string[] };
    marketSizeSummary?: string;
    techStackSummary?: string;
  };
  score?: {
    overallScore: number;
    recommendation: 'STRONG_ACCEPT' | 'ACCEPT_TO_INTERVIEW' | 'WAITLIST' | 'REJECT';
    executiveSummary: string;
    rubricBreakdown: Record<string, { score: number; max: number; rationale: string }>;
    strengths: string[];
    risksAndMitigations: Array<{ risk: string; mitigation: string }>;
    suggestedInterviewQuestions: string[];
    evaluatedBy?: { provider: string; model: string; timestamp: string };
  };
}

const RECOMMENDATION_TAG: Record<string, string> = {
  STRONG_ACCEPT: 'cds-tag--settled',
  ACCEPT_TO_INTERVIEW: 'cds-tag--agent',
  WAITLIST: 'cds-tag--pending',
  REJECT: 'cds-tag--rejected',
};

const EMPTY_FORM = {
  startupName: '',
  founderNames: '',
  problemStatement: '',
  targetAudience: '',
  solutionDescription: '',
  sdgGoal: 'SDG 8: Decent Work & Economic Growth',
  mrr: '',
  marketSizeSummary: '',
  techStackSummary: '',
};

export default function AdmissionsPage() {
  const [apps, setApps] = useState<ScoredApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'ACCEPTED' | 'INTERVIEW' | 'WAITLIST' | 'REJECT'>('ALL');
  const [selectedApp, setSelectedApp] = useState<ScoredApplication | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [scoring, setScoring] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiFetch('/api/v1/orchestrator/applications');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Applications API ${res.status}`);
      const list: ScoredApplication[] = data.applications || [];
      setApps(list);
      setSelectedApp(prev => prev ?? list[0] ?? null);
    } catch (e: any) {
      setLoadError(e.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const submitScore = async () => {
    if (!form.startupName.trim() || !form.problemStatement.trim() || scoring) return;
    setScoring(true);
    setFormError(null);
    try {
      const founders = form.founderNames
        .split(',')
        .map(n => n.trim())
        .filter(Boolean)
        .map(name => ({ name, role: 'Founder' }));
      const application = {
        id: `app_${Date.now().toString(36)}`,
        startupName: form.startupName.trim(),
        founders,
        problemStatement: form.problemStatement.trim(),
        targetAudience: form.targetAudience.trim() || 'Not specified',
        solutionDescription: form.solutionDescription.trim() || 'Not specified',
        sdgGoal: form.sdgGoal.trim() || undefined,
        tractionMetrics: form.mrr ? { mrr: Number(form.mrr) || 0 } : undefined,
        marketSizeSummary: form.marketSizeSummary.trim() || undefined,
        techStackSummary: form.techStackSummary.trim() || undefined,
      };
      const res = await apiFetch('/api/v1/orchestrator/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ application }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Scoring failed (${res.status})`);
      const scored: ScoredApplication = { app: { ...application, id: data.applicationId || application.id }, score: data };
      setApps(prev => [scored, ...prev]);
      setSelectedApp(scored);
      setForm(EMPTY_FORM);
      setShowForm(false);
    } catch (e: any) {
      setFormError(e.message || 'Scoring failed');
    } finally {
      setScoring(false);
    }
  };

  const filteredApps = apps.filter(a => {
    const rec = a.score?.recommendation;
    if (selectedFilter === 'ACCEPTED') return rec === 'STRONG_ACCEPT';
    if (selectedFilter === 'INTERVIEW') return rec === 'ACCEPT_TO_INTERVIEW';
    if (selectedFilter === 'WAITLIST') return rec === 'WAITLIST';
    if (selectedFilter === 'REJECT') return rec === 'REJECT';
    return true;
  });

  const founderNames = (a: ScoredApplication) =>
    (a.app.founders || []).map(f => f.name).join(', ') || '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <ConsulIcon name="layout-dashboard" className="w-6 h-6 text-consul-agent" /> Admissions & Application Board
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Applications scored by the Scorer Agent and stored in the venture record. Score a new
            application below, or submit publicly via <code className="font-mono">POST /api/v1/intake/apply</code>.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-consul-secondary flex items-center gap-1"><ConsulIcon name="filter" className="w-3.5 h-3.5" /> Filter:</span>
          {(['ALL', 'ACCEPTED', 'INTERVIEW', 'WAITLIST', 'REJECT'] as const).map(filter => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                selectedFilter === filter
                  ? 'bg-consul-agent text-white'
                  : 'bg-consul-panel text-consul-secondary hover:text-consul-ink border border-consul-hairline'
              }`}
            >
              {filter}
            </button>
          ))}
          <Button variant="primary" size="sm" onClick={() => setShowForm(s => !s)}>
            <ConsulIcon name="plus" className="w-3.5 h-3.5" /> Score application
          </Button>
        </div>
      </div>

      {loadError && (
        <div className="cds-tag cds-tag--rejected rounded-xl border px-4 py-3 text-xs font-mono">
          {loadError} <button onClick={() => void load()} className="underline ml-2">Retry</button>
        </div>
      )}

      {showForm && (
        <div className="p-5 rounded-2xl bg-consul-panel border border-consul-hairline space-y-3">
          <div className="text-sm font-bold text-consul-ink">New application — scored by the Scorer Agent</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={form.startupName} onChange={e => setForm(f => ({ ...f, startupName: e.target.value }))}
              placeholder="Startup name *" aria-label="Startup name"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={form.founderNames} onChange={e => setForm(f => ({ ...f, founderNames: e.target.value }))}
              placeholder="Founders (comma-separated)" aria-label="Founder names"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={form.targetAudience} onChange={e => setForm(f => ({ ...f, targetAudience: e.target.value }))}
              placeholder="Target audience" aria-label="Target audience"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={form.sdgGoal} onChange={e => setForm(f => ({ ...f, sdgGoal: e.target.value }))}
              placeholder="SDG goal" aria-label="SDG goal"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={form.mrr} onChange={e => setForm(f => ({ ...f, mrr: e.target.value }))}
              type="number" min={0} placeholder="MRR (USD, optional)" aria-label="Monthly recurring revenue"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
            <input value={form.techStackSummary} onChange={e => setForm(f => ({ ...f, techStackSummary: e.target.value }))}
              placeholder="Tech stack (optional)" aria-label="Tech stack"
              className="bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          </div>
          <textarea value={form.problemStatement} onChange={e => setForm(f => ({ ...f, problemStatement: e.target.value }))}
            placeholder="Problem statement *" aria-label="Problem statement" rows={2}
            className="w-full bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          <textarea value={form.solutionDescription} onChange={e => setForm(f => ({ ...f, solutionDescription: e.target.value }))}
            placeholder="Solution description" aria-label="Solution description" rows={2}
            className="w-full bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          <input value={form.marketSizeSummary} onChange={e => setForm(f => ({ ...f, marketSizeSummary: e.target.value }))}
            placeholder="Market size summary (optional)" aria-label="Market size"
            className="w-full bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          {formError && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{formError}</div>}
          <div className="flex justify-end">
            <Button variant="primary" size="sm" onClick={() => void submitScore()} disabled={scoring || !form.startupName.trim() || !form.problemStatement.trim()}>
              {scoring ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="send" className="w-3.5 h-3.5" />} Run scorer
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Applications List */}
        <div className="lg:col-span-7 space-y-3">
          {loading && <div className="text-xs text-consul-muted font-mono py-6 text-center">Loading scored applications…</div>}
          {!loading && filteredApps.length === 0 && !loadError && (
            <div className="p-8 rounded-xl bg-consul-panel/40 border border-consul-hairline border-dashed text-center space-y-2">
              <p className="text-sm font-semibold text-consul-ink">No applications on record</p>
              <p className="text-xs text-consul-secondary max-w-md mx-auto">
                Scored applications persist in the venture store. Score one with the form above,
                or submit through the public intake endpoint.
              </p>
            </div>
          )}
          {filteredApps.map(a => (
            <div
              key={a.app.id}
              onClick={() => setSelectedApp(a)}
              className={`p-4 rounded-xl border transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                selectedApp?.app.id === a.app.id
                  ? 'bg-consul-panel border-consul-agent shadow-lg shadow-consul-agent/10'
                  : 'bg-consul-panel/60 border-consul-hairline hover:border-consul-hairline'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-consul-ink text-sm">{a.app.startupName}</h3>
                  {a.app.sdgGoal && (
                    <span className="text-[12px] px-2 py-0.5 rounded-full bg-consul-void text-consul-secondary border border-consul-hairline">
                      {a.app.sdgGoal}
                    </span>
                  )}
                </div>
                <p className="text-xs text-consul-secondary">Founders: {founderNames(a)}</p>
                {a.score?.executiveSummary && (
                  <p className="text-xs text-consul-secondary line-clamp-2">{a.score.executiveSummary}</p>
                )}
                {!a.score && <p className="text-xs text-consul-muted font-mono">Unscored application</p>}
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0">
                {a.score && (
                  <>
                    <div className="text-xl font-black text-consul-ink">{a.score.overallScore}<span className="text-[12px] text-consul-muted font-normal">/100</span></div>
                    <span className={`cds-tag ${RECOMMENDATION_TAG[a.score.recommendation] || 'cds-tag--neutral'}`}>
                      {a.score.recommendation.replace(/_/g, ' ')}
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Selected Application Details */}
        <div className="lg:col-span-5">
          {selectedApp?.score ? (
            <div className="p-6 rounded-2xl bg-consul-panel border border-consul-hairline space-y-5 sticky top-24">
              <div className="flex items-start justify-between pb-3 border-b border-consul-hairline">
                <div>
                  <h3 className="font-bold text-lg text-consul-ink">{selectedApp.app.startupName}</h3>
                  <p className="text-xs text-consul-secondary">{founderNames(selectedApp)}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-consul-ink">{selectedApp.score.overallScore}/100</div>
                  <span className={`cds-tag ${RECOMMENDATION_TAG[selectedApp.score.recommendation] || 'cds-tag--neutral'}`}>
                    {selectedApp.score.recommendation.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              {selectedApp.app.tractionMetrics?.mrr != null && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-consul-void border border-consul-hairline">
                    <div className="text-consul-secondary">Reported MRR</div>
                    <div className="text-base font-bold text-consul-ink mt-0.5">${selectedApp.app.tractionMetrics.mrr.toLocaleString()}</div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <span className="text-xs font-semibold font-mono uppercase tracking-wider text-consul-secondary">Rubric Breakdown</span>
                <div className="space-y-2">
                  {Object.entries(selectedApp.score.rubricBreakdown || {}).map(([key, c]) => (
                    <div key={key}>
                      <div className="flex justify-between text-[12px] mb-1">
                        <span className="text-consul-secondary font-mono">{key.replace(/([A-Z])/g, ' $1')}</span>
                        <span className="font-mono text-consul-ink font-bold">{c.score}/{c.max}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-consul-void overflow-hidden">
                        <div className="h-full bg-consul-agent rounded-full" style={{ width: `${Math.min(100, (c.score / Math.max(1, c.max)) * 100)}%` }} />
                      </div>
                      {c.rationale && <p className="text-[12px] text-consul-muted mt-1">{c.rationale}</p>}
                    </div>
                  ))}
                </div>
              </div>

              {selectedApp.score.strengths?.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold font-mono uppercase tracking-wider text-consul-secondary">Strengths</span>
                  <ul className="text-xs text-consul-secondary space-y-1">
                    {selectedApp.score.strengths.map((s, i) => <li key={i}>· {s}</li>)}
                  </ul>
                </div>
              )}

              {selectedApp.score.suggestedInterviewQuestions?.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold font-mono uppercase tracking-wider text-consul-secondary">Suggested Interview Questions</span>
                  <ul className="text-xs text-consul-secondary space-y-1">
                    {selectedApp.score.suggestedInterviewQuestions.map((q, i) => <li key={i}>· {q}</li>)}
                  </ul>
                </div>
              )}

              {selectedApp.score.evaluatedBy && (
                <div className="pt-2 border-t border-consul-hairline text-[12px] font-mono text-consul-muted">
                  Scored by {selectedApp.score.evaluatedBy.provider}/{selectedApp.score.evaluatedBy.model} · {new Date(selectedApp.score.evaluatedBy.timestamp).toLocaleString()}
                </div>
              )}
            </div>
          ) : selectedApp ? (
            <div className="p-6 rounded-2xl bg-consul-panel border border-consul-hairline space-y-3 sticky top-24">
              <h3 className="font-bold text-lg text-consul-ink">{selectedApp.app.startupName}</h3>
              <p className="text-xs text-consul-secondary">This application has no score on record yet — run the scorer to evaluate it.</p>
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-consul-panel/40 border border-consul-hairline text-center text-consul-secondary text-xs">
              Select an applicant to view the rubric score and audit.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
