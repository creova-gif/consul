'use client';

import { useState } from 'react';

import Button from '../../components/cds/Button';
import { apiFetch } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';

interface CohortMetricRow {
  startupId: string;
  name: string;
  mrr: string;
  momGrowthPct: string;
  monthlyBurn: string;
  cashInBank: string;
  headcount: string;
  sdgDecentWorkJobsCount: string;
  mentorSessionsLogged: string;
  lastMilestoneCompleted: string;
  localCurrencyCode: string;
  localCurrencyRevenueRatio: string;
}

const EMPTY_ROW: CohortMetricRow = {
  startupId: '', name: '', mrr: '', momGrowthPct: '', monthlyBurn: '', cashInBank: '',
  headcount: '', sdgDecentWorkJobsCount: '', mentorSessionsLogged: '',
  lastMilestoneCompleted: '', localCurrencyCode: '', localCurrencyRevenueRatio: '',
};

interface CohortResult {
  cohortId: string;
  cohortName: string;
  cohortHealthScore: number;
  executiveSummary: string;
  aggregateMetrics: {
    totalStartups: number;
    combinedMrr: number;
    avgMoMGrowthPct: number;
    avgRunwayMonths: number;
    totalJobsCreated: number;
  };
  criticalAlerts: Array<{ startupName: string; level: 'CRITICAL' | 'WARNING' | 'OPPORTUNITY'; issue: string; actionableRecommendation: string }>;
  fxStressTest?: {
    devaluationPercentage: number;
    unaffectedRunwayMonthsAvg: number;
    postShockRunwayMonthsAvg: number;
    runwayLossMonthsAvg: number;
    startupsFallingBelow90DaysRunway: string[];
    vulnerabilityIndex: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    recommendedTreasuryActions: string[];
  };
  acceleratorDirectorTakeaways: string[];
  analyzedBy?: { provider: string; model: string; timestamp: string };
}

const ALERT_TAG: Record<string, string> = {
  CRITICAL: 'cds-tag--rejected',
  WARNING: 'cds-tag--pending',
  OPPORTUNITY: 'cds-tag--settled',
};

export default function PortfolioPage() {
  const [cohortName, setCohortName] = useState('');
  const [rows, setRows] = useState<CohortMetricRow[]>([{ ...EMPTY_ROW, startupId: 's1' }]);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CohortResult | null>(null);

  const updateRow = (i: number, patch: Partial<CohortMetricRow>) =>
    setRows(rs => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const num = (v: string) => (v.trim() === '' ? 0 : Number(v) || 0);

  const runAnalysis = async () => {
    const valid = rows.filter(r => r.name.trim());
    if (valid.length === 0 || analyzing) return;
    setAnalyzing(true);
    setError(null);
    try {
      const metrics = valid.map((r, i) => ({
        startupId: r.startupId.trim() || `s${i + 1}`,
        name: r.name.trim(),
        mrr: num(r.mrr),
        momGrowthPct: num(r.momGrowthPct),
        monthlyBurn: num(r.monthlyBurn),
        cashInBank: num(r.cashInBank),
        headcount: num(r.headcount),
        sdgDecentWorkJobsCount: num(r.sdgDecentWorkJobsCount),
        mentorSessionsLogged: num(r.mentorSessionsLogged),
        lastMilestoneCompleted: r.lastMilestoneCompleted.trim() || 'None logged',
        localCurrencyCode: r.localCurrencyCode.trim() || undefined,
        localCurrencyRevenueRatio: r.localCurrencyRevenueRatio.trim() === '' ? undefined : num(r.localCurrencyRevenueRatio),
      }));
      const res = await apiFetch('/api/v1/orchestrator/analyze-cohort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cohortId: `cohort_${Date.now().toString(36)}`,
          cohortName: cohortName.trim() || 'Untitled cohort',
          metrics,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Analysis failed (${res.status})`);
      setResult(data);
    } catch (e: any) {
      setError(e.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const agg = result?.aggregateMetrics;

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-consul-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <ConsulIcon name="trending-up" className="w-6 h-6 text-consul-secondary" /> Cohort Analyzer
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Run the Portfolio Analyst Agent on your cohort's real metrics — runway, burn, SDG 8
            jobs, and an FX devaluation stress test.
          </p>
        </div>
      </div>

      {/* Metrics input */}
      <div className="p-5 rounded-2xl bg-consul-panel border border-consul-hairline space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label htmlFor="cohort-name" className="text-[12px] font-mono uppercase font-bold text-consul-secondary tracking-wider">Cohort name</label>
            <input id="cohort-name" value={cohortName} onChange={e => setCohortName(e.target.value)}
              placeholder="e.g. Batch 2026-A"
              className="mt-1 w-full bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline" />
          </div>
          <Button variant="primary" size="sm" onClick={() => setRows(rs => [...rs, { ...EMPTY_ROW, startupId: `s${rs.length + 1}` }])}>
            <ConsulIcon name="plus" className="w-3.5 h-3.5" /> Add startup
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[900px]">
            <thead className="bg-consul-void text-consul-secondary font-mono uppercase tracking-wider font-semibold border-b border-consul-hairline">
              <tr>
                <th className="py-2 px-2">Startup</th>
                <th className="py-2 px-2">MRR $</th>
                <th className="py-2 px-2">MoM %</th>
                <th className="py-2 px-2">Burn $/mo</th>
                <th className="py-2 px-2">Cash $</th>
                <th className="py-2 px-2">Headcount</th>
                <th className="py-2 px-2">SDG8 Jobs</th>
                <th className="py-2 px-2">Mentor Sessions</th>
                <th className="py-2 px-2">Last Milestone</th>
                <th className="py-2 px-2">CCY</th>
                <th className="py-2 px-2">Local Rev %</th>
                <th className="py-2 px-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-consul-hairline">
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="py-1.5 px-2"><input value={r.name} onChange={e => updateRow(i, { name: e.target.value })} placeholder="Name" aria-label={`Startup ${i + 1} name`} className="w-32 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.mrr} onChange={e => updateRow(i, { mrr: e.target.value })} type="number" placeholder="0" aria-label="MRR" className="w-20 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.momGrowthPct} onChange={e => updateRow(i, { momGrowthPct: e.target.value })} type="number" step="0.1" placeholder="0" aria-label="MoM growth" className="w-16 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.monthlyBurn} onChange={e => updateRow(i, { monthlyBurn: e.target.value })} type="number" placeholder="0" aria-label="Monthly burn" className="w-20 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.cashInBank} onChange={e => updateRow(i, { cashInBank: e.target.value })} type="number" placeholder="0" aria-label="Cash in bank" className="w-20 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.headcount} onChange={e => updateRow(i, { headcount: e.target.value })} type="number" placeholder="0" aria-label="Headcount" className="w-14 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.sdgDecentWorkJobsCount} onChange={e => updateRow(i, { sdgDecentWorkJobsCount: e.target.value })} type="number" placeholder="0" aria-label="SDG8 jobs" className="w-14 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.mentorSessionsLogged} onChange={e => updateRow(i, { mentorSessionsLogged: e.target.value })} type="number" placeholder="0" aria-label="Mentor sessions" className="w-14 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.lastMilestoneCompleted} onChange={e => updateRow(i, { lastMilestoneCompleted: e.target.value })} placeholder="Milestone" aria-label="Last milestone" className="w-32 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.localCurrencyCode} onChange={e => updateRow(i, { localCurrencyCode: e.target.value })} placeholder="USD" aria-label="Currency code" className="w-14 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2"><input value={r.localCurrencyRevenueRatio} onChange={e => updateRow(i, { localCurrencyRevenueRatio: e.target.value })} type="number" step="0.05" min="0" max="1" placeholder="0.8" aria-label="Local revenue ratio" className="w-16 bg-consul-void border border-consul-hairline rounded px-2 py-1 text-consul-ink" /></td>
                  <td className="py-1.5 px-2">
                    <button onClick={() => setRows(rs => rs.filter((_, idx) => idx !== i))} disabled={rows.length === 1}
                      aria-label={`Remove row ${i + 1}`} className="p-1 text-consul-muted hover:text-consul-rejected-text transition disabled:opacity-30">
                      <ConsulIcon name="trash2" className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}
        <div className="flex justify-end">
          <Button variant="primary" size="sm" onClick={() => void runAnalysis()} disabled={analyzing || !rows.some(r => r.name.trim())}>
            {analyzing ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="send" className="w-3.5 h-3.5" />} Analyze cohort
          </Button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-consul-ink">
              Analysis: <span className="text-consul-agent">{result.cohortName}</span>
            </h2>
            {result.analyzedBy && (
              <span className="text-[12px] font-mono text-consul-muted">
                {result.analyzedBy.provider}/{result.analyzedBy.model}
              </span>
            )}
          </div>

          {/* KPI cards */}
          {agg && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
                <div className="text-xs text-consul-secondary">Health Score</div>
                <div className="text-2xl font-black text-consul-ink">{result.cohortHealthScore}<span className="text-xs font-normal text-consul-muted">/100</span></div>
              </div>
              <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
                <div className="text-xs text-consul-secondary">Combined MRR</div>
                <div className="text-2xl font-black text-consul-ink">${agg.combinedMrr.toLocaleString()}</div>
              </div>
              <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
                <div className="text-xs text-consul-secondary">Avg MoM Growth</div>
                <div className="text-2xl font-black text-consul-ink">{agg.avgMoMGrowthPct}%</div>
              </div>
              <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
                <div className="text-xs text-consul-secondary flex items-center gap-1"><ConsulIcon name="zap" className="w-3.5 h-3.5 text-consul-pending-text" />Avg Runway</div>
                <div className="text-2xl font-black text-consul-ink">{agg.avgRunwayMonths} <span className="text-xs font-normal text-consul-muted">mo</span></div>
              </div>
              <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
                <div className="text-xs text-consul-secondary">SDG 8 Jobs</div>
                <div className="text-2xl font-black text-consul-ink">{agg.totalJobsCreated}</div>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl bg-consul-panel/60 border border-consul-hairline">
            <p className="text-sm text-consul-ink leading-relaxed">{result.executiveSummary}</p>
          </div>

          {/* Alerts */}
          {result.criticalAlerts.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-consul-secondary">Alerts</h3>
              {result.criticalAlerts.map((a, i) => (
                <div key={i} className="p-4 rounded-xl bg-consul-panel border border-consul-hairline flex items-start gap-3">
                  <ConsulIcon name="alert-triangle" className={`w-4 h-4 shrink-0 mt-0.5 ${a.level === 'CRITICAL' ? 'text-consul-rejected-text' : a.level === 'WARNING' ? 'text-consul-pending-text' : 'text-consul-settled-text'}`} />
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-consul-ink">{a.startupName}</span>
                      <span className={`cds-tag ${ALERT_TAG[a.level] || 'cds-tag--neutral'} text-[12px] font-mono px-1.5 py-0.5`}>{a.level}</span>
                    </div>
                    <p className="text-xs text-consul-secondary">{a.issue}</p>
                    <p className="text-xs text-consul-ink">→ {a.actionableRecommendation}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* FX stress test */}
          {result.fxStressTest && (
            <div className="p-5 rounded-2xl bg-consul-panel border border-consul-hairline space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-consul-ink flex items-center gap-2">
                  <ConsulIcon name="shield-alert" className="w-4 h-4 text-consul-secondary" /> FX Devaluation Stress Test
                </h3>
                <span className={`cds-tag ${
                  result.fxStressTest.vulnerabilityIndex === 'LOW' ? 'cds-tag--settled'
                    : result.fxStressTest.vulnerabilityIndex === 'MEDIUM' ? 'cds-tag--pending'
                    : 'cds-tag--rejected'
                } text-[12px] font-mono px-2 py-0.5`}>
                  {result.fxStressTest.vulnerabilityIndex} VULNERABILITY
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
                  <div className="text-[12px] text-consul-secondary">Shock</div>
                  <div className="text-lg font-black text-consul-ink">−{result.fxStressTest.devaluationPercentage}%</div>
                </div>
                <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
                  <div className="text-[12px] text-consul-secondary">Runway Before</div>
                  <div className="text-lg font-black text-consul-ink">{result.fxStressTest.unaffectedRunwayMonthsAvg} mo</div>
                </div>
                <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
                  <div className="text-[12px] text-consul-secondary">Runway After</div>
                  <div className="text-lg font-black text-consul-ink">{result.fxStressTest.postShockRunwayMonthsAvg} mo</div>
                </div>
                <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
                  <div className="text-[12px] text-consul-secondary">Below 90 Days</div>
                  <div className="text-lg font-black text-consul-ink">{result.fxStressTest.startupsFallingBelow90DaysRunway.length}</div>
                </div>
              </div>
              {result.fxStressTest.startupsFallingBelow90DaysRunway.length > 0 && (
                <p className="text-xs text-consul-pending-text">
                  At risk: {result.fxStressTest.startupsFallingBelow90DaysRunway.join(', ')}
                </p>
              )}
              <ul className="text-xs text-consul-secondary space-y-1">
                {result.fxStressTest.recommendedTreasuryActions.map((t, i) => <li key={i}>· {t}</li>)}
              </ul>
            </div>
          )}

          {/* Takeaways */}
          {result.acceleratorDirectorTakeaways.length > 0 && (
            <div className="p-5 rounded-2xl bg-consul-panel border border-consul-hairline space-y-2">
              <h3 className="text-sm font-bold text-consul-ink flex items-center gap-2">
                <ConsulIcon name="check-circle" className="w-4 h-4 text-consul-secondary" /> Director Takeaways
              </h3>
              <ul className="text-xs text-consul-secondary space-y-1">
                {result.acceleratorDirectorTakeaways.map((t, i) => <li key={i}>· {t}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {!result && (
        <div className="p-10 rounded-2xl bg-consul-panel/40 border border-consul-hairline border-dashed text-center space-y-2">
          <ConsulIcon name="trending-up" className="w-8 h-8 text-consul-muted mx-auto" />
          <p className="text-sm font-semibold text-consul-ink">No analysis yet</p>
          <p className="text-xs text-consul-secondary max-w-md mx-auto">
            Enter cohort metrics above and run the Portfolio Analyst Agent. Results include an
            FX devaluation stress test computed from each startup's local-currency revenue mix.
          </p>
        </div>
      )}
    </div>
  );
}
