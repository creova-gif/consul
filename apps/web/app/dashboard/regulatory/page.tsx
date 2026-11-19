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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Scale className="w-6 h-6 text-cyan-400" /> AfCFTA & Global Regulatory Copilot
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Agent 6: Automated cross-border licensing audits, data residency checks, and central bank sandbox navigator.
          </p>
        </div>

        {/* Region Toggle */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => {
              setRegion('SUB_SAHARAN_AFRICA');
              setHqCountry('Kenya');
              setExpansionMarkets('Nigeria, Rwanda, Ghana, Tanzania');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              region === 'SUB_SAHARAN_AFRICA'
                ? 'bg-cyan-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white'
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
                ? 'bg-cyan-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white'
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
                ? 'bg-cyan-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🌐 US & Global
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Parameters Column */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5 shadow-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 block pb-1 border-b border-slate-800">
              Venture Compliance Profile
            </span>

            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">Startup Name</label>
              <input
                type="text"
                value={startupName}
                onChange={e => setStartupName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">Industry Sector</label>
              <input
                type="text"
                value={sector}
                onChange={e => setSector(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Headquarters</label>
                <input
                  type="text"
                  value={hqCountry}
                  onChange={e => setHqCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-300 mb-1">Primary Jurisdiction</label>
                <input
                  type="text"
                  disabled
                  value={region}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950/60 border border-slate-800 text-[10px] text-cyan-400 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-300 mb-1">Target Expansion Corridors</label>
              <input
                type="text"
                value={expansionMarkets}
                onChange={e => setExpansionMarkets(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Checkbox Toggles */}
            <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs text-slate-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={processesMoney}
                  onChange={e => setProcessesMoney(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-700 text-cyan-600 focus:ring-0"
                />
                <span>Processes customer money / payments</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={collectsPii}
                  onChange={e => setCollectsPii(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-700 text-cyan-600 focus:ring-0"
                />
                <span>Collects personal data / identities (PII)</span>
              </label>
            </div>

            <button
              onClick={handleAssess}
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs shadow-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50 mt-2"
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
            <div className="text-[12px] text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-xl px-4 py-3 mb-4">
              {fetchError}
            </div>
          )}

          {!result && !loading && (
            <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-cyan-950 text-cyan-400 mx-auto flex items-center justify-center border border-cyan-800">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-slate-200">Cross-Border Compliance Audit Ready</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Click "Run Regulatory & Sandbox Audit" to evaluate licensing requirements across central banks (CBK, CBN, BNR), AfCFTA protocols, and data localization mandates on GCP Cloud Run.
              </p>
            </div>
          )}

          {result && (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 shadow-xl">
              <div className="flex items-start justify-between pb-3 border-b border-slate-800">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">{result.operatingRegion}</span>
                  <h3 className="text-lg font-bold text-white mt-0.5">{result.startupName} Compliance Assessment</h3>
                  <p className="text-xs text-slate-400">Category: {result.regulatoryCategory}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-cyan-400">{result.complianceReadinessScore}<span className="text-xs text-slate-500 font-normal">/100</span></div>
                  <span className="text-[10px] font-semibold text-emerald-400">Readiness Score</span>
                </div>
              </div>

              {/* Data Localization Mandate */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex items-center justify-between font-bold text-slate-200">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-cyan-400" /> Data Residency & Cloud Architecture
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                    result.dataLocalizationMandate?.requiresLocalDataResidency
                      ? 'bg-amber-950 text-amber-300 border border-amber-800'
                      : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  }`}>
                    {result.dataLocalizationMandate?.requiresLocalDataResidency ? 'Local Residency Required' : 'Global Cloud Run Compliant'}
                  </span>
                </div>
                <div className="text-slate-400 text-[11px]">{result.dataLocalizationMandate?.applicableLaw}</div>
                <p className="text-slate-300 text-[11px] bg-slate-900/60 p-2 rounded border border-slate-800/80">
                  <strong>Cloud Run Recommendation:</strong> {result.dataLocalizationMandate?.cloudRunArchitectureRecommendation}
                </p>
              </div>

              {/* Sandbox Recommendations */}
              {result.sandboxRecommendations?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Central Bank Sandbox Fast-Tracks</span>
                  <div className="space-y-2">
                    {result.sandboxRecommendations.map((sbox: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-xs space-y-1">
                        <div className="flex items-center justify-between font-bold text-cyan-300">
                          <span>{sbox.sandboxName} ({sbox.jurisdiction})</span>
                          <span className="text-[10px] text-emerald-400 font-semibold">{sbox.eligibilityStatus}</span>
                        </div>
                        <p className="text-slate-400 text-[11px]">{sbox.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Critical Requirements */}
              {result.criticalRequirements?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Licensing & Regulatory Obligations</span>
                  <div className="space-y-2">
                    {result.criticalRequirements.map((req: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{req.requirementTitle}</span>
                          <span className="text-[10px] font-bold text-amber-400">{req.urgency.replace(/_/g, ' ')}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">{req.regulatoryBody} · Est. Cost: ${req.estimatedCostUSD} · Timeline: {req.estimatedTimelineMonths} mo</div>
                        <p className="text-[11px] text-slate-300">{req.practicalGuidance}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cross-Border Expansion Roadmap */}
              {result.crossBorderExpansionRoadmap?.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cross-Border Expansion Steps</span>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {result.crossBorderExpansionRoadmap.map((step: string, i: number) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-4 h-4 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 text-[10px] flex items-center justify-center shrink-0 font-bold">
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
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Audit History</span>
              {history.slice(0, 6).map(h => (
                <div key={h.entityId} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs">
                  <div>
                    <span className="font-bold text-white">{h.startupName}</span>
                    <span className="text-slate-500 ml-2">{h.operatingRegion?.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px]">
                    <span className="text-cyan-400 font-bold">{h.complianceReadinessScore}/100</span>
                    <span className="text-slate-500">{h.assessedAt ? new Date(h.assessedAt).toLocaleDateString() : ''}</span>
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
