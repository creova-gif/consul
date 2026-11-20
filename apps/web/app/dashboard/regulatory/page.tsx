'use client';

import { useEffect, useState } from 'react';
import { Scale, ShieldAlert, CheckCircle2, Globe, Building2, FileText, ArrowRight, Loader2, Sparkles, MapPin } from 'lucide-react';
import { apiFetch } from '../../utils/api';

export default function RegulatoryPage() {
  const [region, setRegion] = useState<'SUB_SAHARAN_AFRICA' | 'LATIN_AMERICA' | 'GLOBAL_NORTH'>('SUB_SAHARAN_AFRICA');
  const [startupName, setStartupName] = useState('PayAfrik Borderless');
  const [sector, setSector] = useState('Fintech & Cross-Border B2B Trade');
  const [hqCountry, setHqCountry] = useState('Kenya');
  const [expansionMarkets, setExpansionMarkets] = useState('Nigeria, Rwanda, Ghana, Tanzania');
  const [processesMoney, setProcessesMoney] = useState(true);
  const [collectsPii, setCollectsPii] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/venture/regulatory-assessment')
      .then(async res => {
        if (!res.ok) return;
        const data = await res.json();
        if (alive) setHistory(data.entities.map((e: any) => ({ entityId: e.entityId, ...e.payload })).reverse());
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const handleAssess = async () => {
    setLoading(true);
    setFetchError(null);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

    try {
      const res = await apiFetch('/api/v1/orchestrator/assess-regulatory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: {
            startupId: `reg_${Date.now()}`,
            startupName,
            sector,
            operatingRegion: region,
            headquartersCountry: hqCountry,
            targetExpansionCountries: expansionMarkets.split(',').map(s => s.trim()),
            processesCustomerMoney: processesMoney,
            collectsPersonalData: collectsPii,
            usesAutonomousAIOrIoT: true,
            businessModelSummary: 'Cross-border B2B escrow and settlement utilizing Mobile Money and banking rails under AfCFTA protocols.',
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setFetchError(data.error || `Regulatory assessment failed (${res.status})`);
        return;
      }
      setResult(data);
      // Persist the assessment so past audits survive reloads.
      const assessmentId = `ra_${Date.now()}`;
      const record = { startupName, operatingRegion: region, complianceReadinessScore: data.complianceReadinessScore, regulatoryCategory: data.regulatoryCategory, assessedAt: new Date().toISOString(), result: data };
      apiFetch(`/api/v1/venture/regulatory-assessment/${assessmentId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: record }),
      }).then(() => setHistory(prev => [{ entityId: assessmentId, ...record }, ...prev])).catch(() => {});
    } catch {
      setFetchError(`Regulatory copilot unavailable — Consul API at ${apiUrl} did not respond.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <Scale className="w-6 h-6 text-consul-attested" /> AfCFTA & Global Regulatory Copilot
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Agent 6: Automated cross-border licensing audits, data residency checks, and central bank sandbox navigator.
          </p>
        </div>

        {/* Region Toggle */}
        <div className="flex items-center gap-1.5 bg-consul-panel p-1 rounded-xl border border-consul-hairline text-xs">
          <button
            onClick={() => {
              setRegion('SUB_SAHARAN_AFRICA');
              setHqCountry('Kenya');
              setExpansionMarkets('Nigeria, Rwanda, Ghana, Tanzania');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              region === 'SUB_SAHARAN_AFRICA'
                ? 'bg-consul-attested text-consul-ink shadow-lg'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            🌍 Sub-Saharan Africa
          </button>
          <button
            onClick={() => {
              setRegion('LATIN_AMERICA');
              setHqCountry('Brazil');
              setExpansionMarkets('Mexico, Colombia, Chile');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              region === 'LATIN_AMERICA'
                ? 'bg-consul-attested text-consul-ink shadow-lg'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            🌎 Latin America
          </button>
          <button
            onClick={() => {
              setRegion('GLOBAL_NORTH');
              setHqCountry('United States (Delaware)');
              setExpansionMarkets('United Kingdom, Germany, Canada');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              region === 'GLOBAL_NORTH'
                ? 'bg-consul-attested text-consul-ink shadow-lg'
                : 'text-consul-secondary hover:text-consul-ink'
            }`}
          >
            🌐 US & Global
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Parameters Column */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-consul-panel border border-consul-hairline space-y-3.5 shadow-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-consul-attested block pb-1 border-b border-consul-hairline">
              Venture Compliance Profile
            </span>

            <div>
              <label className="block text-[11px] font-medium text-consul-secondary mb-1">Startup Name</label>
              <input
                type="text"
                value={startupName}
                onChange={e => setStartupName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-xs text-consul-ink focus:outline-none focus:border-consul-attested"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-consul-secondary mb-1">Industry Sector</label>
              <input
                type="text"
                value={sector}
                onChange={e => setSector(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-xs text-consul-ink focus:outline-none focus:border-consul-attested"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-consul-secondary mb-1">Headquarters</label>
                <input
                  type="text"
                  value={hqCountry}
                  onChange={e => setHqCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-xs text-consul-ink focus:outline-none focus:border-consul-attested"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-consul-secondary mb-1">Primary Jurisdiction</label>
                <input
                  type="text"
                  disabled
                  value={region}
                  className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-[10px] text-consul-attested font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-consul-secondary mb-1">Target Expansion Corridors</label>
              <input
                type="text"
                value={expansionMarkets}
                onChange={e => setExpansionMarkets(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-consul-void border border-consul-hairline text-xs text-consul-ink focus:outline-none focus:border-consul-attested"
              />
            </div>

            {/* Checkbox Toggles */}
            <div className="space-y-2 pt-2 border-t border-consul-hairline text-xs text-consul-secondary">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={processesMoney}
                  onChange={e => setProcessesMoney(e.target.checked)}
                  className="rounded bg-consul-void border-consul-hairline text-consul-attested focus:ring-0"
                />
                <span>Processes customer money / payments</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={collectsPii}
                  onChange={e => setCollectsPii(e.target.checked)}
                  className="rounded bg-consul-void border-consul-hairline text-consul-attested focus:ring-0"
                />
                <span>Collects personal data / identities (PII)</span>
              </label>
            </div>

            <button
              onClick={handleAssess}
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-consul-attested hover:bg-consul-attested text-consul-ink font-semibold text-xs shadow-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Auditing Regulatory Frameworks...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" /> Run Regulatory & Sandbox Audit
                </>
              )}
            </button>
          </div>
        </div>

        {/* Audit Results Column */}
        <div className="lg:col-span-7">
          {fetchError && (
            <div className="text-[12px] text-consul-rejected bg-consul-rejected/10 border border-consul-rejected/40 rounded-xl px-4 py-3 mb-4">
              {fetchError}
            </div>
          )}

          {!result && !loading && (
            <div className="p-8 rounded-2xl bg-consul-panel/40 border border-consul-hairline text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-consul-attested/10 text-consul-attested mx-auto flex items-center justify-center border border-consul-attested/40">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-consul-ink">Cross-Border Compliance Audit Ready</h3>
              <p className="text-xs text-consul-secondary max-w-md mx-auto leading-relaxed">
                Click "Run Regulatory & Sandbox Audit" to evaluate licensing requirements across central banks (CBK, CBN, BNR), AfCFTA protocols, and data localization mandates on GCP Cloud Run.
              </p>
            </div>
          )}

          {result && (
            <div className="p-6 rounded-2xl bg-consul-panel border border-consul-hairline space-y-5 shadow-xl">
              <div className="flex items-start justify-between pb-3 border-b border-consul-hairline">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-consul-attested">{result.operatingRegion}</span>
                  <h3 className="text-lg font-bold text-consul-ink mt-0.5">{result.startupName} Compliance Assessment</h3>
                  <p className="text-xs text-consul-secondary">Category: {result.regulatoryCategory}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-consul-attested">{result.complianceReadinessScore}<span className="text-xs text-consul-muted font-normal">/100</span></div>
                  <span className="text-[10px] font-semibold text-consul-settled">Readiness Score</span>
                </div>
              </div>

              {/* Data Localization Mandate */}
              <div className="p-3.5 rounded-xl bg-consul-void border border-consul-hairline space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold text-consul-ink">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-consul-attested" /> Data Residency & Cloud Architecture
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                    result.dataLocalizationMandate?.requiresLocalDataResidency
                      ? 'bg-consul-pending/10 text-consul-pending border border-consul-pending/40'
                      : 'bg-consul-settled/10 text-consul-settled border border-consul-settled/40'
                  }`}>
                    {result.dataLocalizationMandate?.requiresLocalDataResidency ? 'Local Residency Required' : 'Global Cloud Run Compliant'}
                  </span>
                </div>
                <div className="text-consul-secondary text-[11px]">{result.dataLocalizationMandate?.applicableLaw}</div>
                <p className="text-consul-secondary text-[11px] bg-consul-panel/60 p-2 rounded border border-consul-hairline">
                  <strong>Cloud Run Recommendation:</strong> {result.dataLocalizationMandate?.cloudRunArchitectureRecommendation}
                </p>
              </div>

              {/* Sandbox Recommendations */}
              {result.sandboxRecommendations?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-consul-secondary uppercase tracking-wider">Central Bank Sandbox Fast-Tracks</span>
                  <div className="space-y-2">
                    {result.sandboxRecommendations.map((sbox: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-consul-void border border-consul-hairline text-xs space-y-1">
                        <div className="flex items-center justify-between font-bold text-consul-attested">
                          <span>{sbox.sandboxName} ({sbox.jurisdiction})</span>
                          <span className="text-[10px] text-consul-settled font-semibold">{sbox.eligibilityStatus}</span>
                        </div>
                        <p className="text-consul-secondary text-[11px]">{sbox.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Critical Requirements */}
              {result.criticalRequirements?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-consul-secondary uppercase tracking-wider">Licensing & Regulatory Obligations</span>
                  <div className="space-y-2">
                    {result.criticalRequirements.map((req: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-consul-void border border-consul-hairline text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-consul-ink">{req.requirementTitle}</span>
                          <span className="text-[10px] font-bold text-consul-pending">{req.urgency.replace(/_/g, ' ')}</span>
                        </div>
                        <div className="text-[11px] text-consul-secondary">{req.regulatoryBody} · Est. Cost: ${req.estimatedCostUSD} · Timeline: {req.estimatedTimelineMonths} mo</div>
                        <p className="text-[11px] text-consul-secondary">{req.practicalGuidance}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cross-Border Expansion Roadmap */}
              {result.crossBorderExpansionRoadmap?.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-consul-hairline">
                  <span className="text-xs font-semibold text-consul-secondary uppercase tracking-wider">Cross-Border Expansion Steps</span>
                  <ul className="space-y-1.5 text-xs text-consul-secondary">
                    {result.crossBorderExpansionRoadmap.map((step: string, i: number) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-consul-attested/10 text-consul-attested border border-consul-attested/40 text-[10px] flex items-center justify-center shrink-0 font-bold">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Assessment history — persisted to the venture store */}
          {history.length > 0 && (
            <div className="mt-4 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-consul-muted">Audit History</span>
              {history.slice(0, 6).map(h => (
                <div key={h.entityId} className="flex items-center justify-between p-3 rounded-xl bg-consul-panel/60 border border-consul-hairline text-xs">
                  <div>
                    <span className="font-bold text-consul-ink">{h.startupName}</span>
                    <span className="text-consul-muted ml-2">{h.operatingRegion?.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px]">
                    <span className="text-consul-attested font-bold">{h.complianceReadinessScore}/100</span>
                    <span className="text-consul-muted">{h.assessedAt ? new Date(h.assessedAt).toLocaleDateString() : ''}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
