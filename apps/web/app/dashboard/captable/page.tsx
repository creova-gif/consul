'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import {
  PieChart,
  Users,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  Percent,
  Sliders,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export default function CapTablePage() {
  const [valCap, setValCap] = useState(4000000); // $4M Cap
  const [safeRaise, setSafeRaise] = useState(350000); // $350k
  const [esopPool, setEsopPool] = useState(10); // 10%
  const [acceleratorPct, setAcceleratorPct] = useState(7); // 7% for $100k
  const [simulateSeriesA, setSimulateSeriesA] = useState(true);
  const [seriesAPreMoney, setSeriesAPreMoney] = useState(15000000); // $15M
  const [seriesARaise, setSeriesARaise] = useState(3000000); // $3M
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Scenario params hydrate from the persisted venture store — the simulated
  // table survives reloads and is editable elsewhere via the venture API.
  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/venture/captable-scenario')
      .then(async res => {
        if (!res.ok) throw new Error(`Venture API ${res.status}`);
        const data = await res.json();
        const p = data.entities?.[0]?.payload;
        if (!alive || !p) return;
        if (typeof p.safeRaise === 'number') setSafeRaise(p.safeRaise);
        if (typeof p.valCap === 'number') setValCap(p.valCap);
        if (typeof p.esopPool === 'number') setEsopPool(p.esopPool);
        if (typeof p.acceleratorPct === 'number') setAcceleratorPct(p.acceleratorPct);
        if (typeof p.simulateSeriesA === 'boolean') setSimulateSeriesA(p.simulateSeriesA);
        if (typeof p.seriesAPreMoney === 'number') setSeriesAPreMoney(p.seriesAPreMoney);
        if (typeof p.seriesARaise === 'number') setSeriesARaise(p.seriesARaise);
      })
      .catch(err => alive && setLoadError(err.message || 'Failed to load cap table scenario'));
    return () => { alive = false; };
  }, []);

  const saveScenario = () => {
    setSaveState('saving');
    apiFetch('/api/v1/venture/captable-scenario/captable-scenario', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payload: { safeRaise, valCap, esopPool, acceleratorPct, simulateSeriesA, seriesAPreMoney, seriesARaise },
      }),
    })
      .then(res => {
        if (!res.ok) throw new Error(`Venture API ${res.status}`);
        setSaveState('saved');
        setTimeout(() => setSaveState('idle'), 2000);
      })
      .catch(() => setSaveState('error'));
  };

  // Post-Money SAFE Calculations
  const safeOwnershipPct = parseFloat(((safeRaise / valCap) * 100).toFixed(2));
  const nonFounderPct = acceleratorPct + esopPool + safeOwnershipPct;
  const founderPoolPostSafe = parseFloat((Math.max(100 - nonFounderPct, 10)).toFixed(2));

  // Co-founder Split (60/40)
  const founder1Pct = parseFloat((founderPoolPostSafe * 0.6).toFixed(2));
  const founder2Pct = parseFloat((founderPoolPostSafe * 0.4).toFixed(2));

  // Series A Dilution
  const seriesADilutionPct = simulateSeriesA
    ? parseFloat(((seriesARaise / (seriesAPreMoney + seriesARaise)) * 100).toFixed(2))
    : 0;
  const seriesARetention = 1 - seriesADilutionPct / 100;

  const founder1SeriesA = parseFloat((founder1Pct * seriesARetention).toFixed(2));
  const founder2SeriesA = parseFloat((founder2Pct * seriesARetention).toFixed(2));
  const totalFoundersSeriesA = parseFloat((founder1SeriesA + founder2SeriesA).toFixed(2));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <PieChart className="w-6 h-6 text-consul-rejected" /> SAFE Note & Cap Table Simulator
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Model Post-Money SAFEs, MFN provisions, ESOP option pools, and Series A founder dilution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={saveScenario}
            disabled={saveState === 'saving'}
            className="px-3 py-1.5 rounded-xl bg-consul-panel hover:bg-consul-raised text-consul-secondary border border-consul-hairline text-xs font-semibold transition"
          >
            {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved ✓' : saveState === 'error' ? 'Save failed' : 'Save Scenario'}
          </button>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-consul-rejected/10 text-consul-rejected border border-consul-rejected/40 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> YC Post-Money SAFE Standard
          </span>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-consul-rejected/40 bg-consul-rejected/10 px-4 py-3 text-xs text-consul-rejected font-mono">
          Venture store unreachable: {loadError}
        </div>
      )}

      {/* Control Sliders & Real-Time Cap Table Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Sliders & Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-consul-panel/60 p-5 rounded-2xl border border-consul-hairline space-y-4">
            <h2 className="text-sm font-bold text-consul-ink flex items-center gap-2">
              <Sliders className="w-4 h-4 text-consul-rejected" /> Seed SAFE Parameters
            </h2>

            {/* Valuation Cap */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-consul-secondary">Post-Money Valuation Cap</span>
                <span className="font-mono text-consul-ink font-bold">${(valCap / 1_000_000).toFixed(1)}M</span>
              </div>
              <input
                type="range"
                min={2000000}
                max={10000000}
                step={500000}
                value={valCap}
                onChange={e => setValCap(Number(e.target.value))}
                className="w-full accent-consul-rejected"
              />
            </div>

            {/* SAFE Capital Raise */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-consul-secondary">Total SAFE Capital Raised</span>
                <span className="font-mono text-consul-ink font-bold">${(safeRaise / 1000).toFixed(0)}k</span>
              </div>
              <input
                type="range"
                min={100000}
                max={1000000}
                step={50000}
                value={safeRaise}
                onChange={e => setSafeRaise(Number(e.target.value))}
                className="w-full accent-consul-rejected"
              />
            </div>

            {/* ESOP Pool */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-consul-secondary">Unallocated ESOP Pool</span>
                <span className="font-mono text-consul-ink font-bold">{esopPool}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={20}
                step={1}
                value={esopPool}
                onChange={e => setEsopPool(Number(e.target.value))}
                className="w-full accent-consul-rejected"
              />
            </div>

            {/* Accelerator Terms */}
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-consul-secondary">Accelerator Equity Stake</span>
                <span className="font-mono text-consul-ink font-bold">{acceleratorPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={acceleratorPct}
                onChange={e => setAcceleratorPct(Number(e.target.value))}
                className="w-full accent-consul-rejected"
              />
            </div>

            {/* Series A Toggle */}
            <div className="pt-3 border-t border-consul-hairline space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-consul-ink">Project Series A Round</span>
                <input
                  type="checkbox"
                  checked={simulateSeriesA}
                  onChange={e => setSimulateSeriesA(e.target.checked)}
                  className="accent-consul-rejected w-4 h-4"
                />
              </div>

              {simulateSeriesA && (
                <div className="space-y-3 bg-consul-void p-3.5 rounded-xl border border-consul-hairline">
                  <div>
                    <div className="flex justify-between text-[11px] text-consul-secondary mb-1">
                      <span>Series A Pre-Money</span>
                      <span className="font-mono text-consul-ink font-bold">${(seriesAPreMoney / 1_000_000).toFixed(0)}M</span>
                    </div>
                    <input
                      type="range"
                      min={10000000}
                      max={30000000}
                      step={1000000}
                      value={seriesAPreMoney}
                      onChange={e => setSeriesAPreMoney(Number(e.target.value))}
                      className="w-full accent-consul-agent"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-consul-secondary mb-1">
                      <span>Series A Raise</span>
                      <span className="font-mono text-consul-ink font-bold">${(seriesARaise / 1_000_000).toFixed(1)}M</span>
                    </div>
                    <input
                      type="range"
                      min={2000000}
                      max={8000000}
                      step={500000}
                      value={seriesARaise}
                      onChange={e => setSeriesARaise(Number(e.target.value))}
                      className="w-full accent-consul-agent"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Visual Ownership Waterfall */}
        <div className="lg:col-span-7 space-y-5">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline text-center">
              <div className="text-[10px] text-consul-secondary uppercase font-semibold">Post-SAFE Founders</div>
              <div className="text-2xl font-black text-consul-settled mt-1">{founderPoolPostSafe}%</div>
              <div className="text-[10px] text-consul-muted mt-0.5">Healthy &gt; 70%</div>
            </div>

            <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline text-center">
              <div className="text-[10px] text-consul-secondary uppercase font-semibold">SAFE Investors</div>
              <div className="text-2xl font-black text-consul-rejected mt-1">{safeOwnershipPct}%</div>
              <div className="text-[10px] text-consul-muted mt-0.5">${(safeRaise / 1000).toFixed(0)}k at ${(valCap / 1_000_000).toFixed(1)}M Cap</div>
            </div>

            <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline text-center col-span-2 sm:col-span-1">
              <div className="text-[10px] text-consul-secondary uppercase font-semibold">Series A Founders</div>
              <div className="text-2xl font-black text-consul-ink mt-1">
                {simulateSeriesA ? `${totalFoundersSeriesA}%` : 'N/A'}
              </div>
              <div className="text-[10px] text-consul-muted mt-0.5">Retains Voting Control</div>
            </div>
          </div>

          {/* Equity Waterfall Progress Bar */}
          <div className="bg-consul-panel/60 p-5 rounded-2xl border border-consul-hairline space-y-4">
            <h3 className="text-xs font-bold text-consul-secondary uppercase tracking-wider">
              Post-Seed Ownership Waterfall
            </h3>

            <div className="w-full h-4 rounded-full bg-consul-void overflow-hidden flex shadow-inner">
              <div className="bg-consul-settled h-full" style={{ width: `${founder1Pct}%` }} title={`CEO: ${founder1Pct}%`} />
              <div className="bg-consul-settled h-full" style={{ width: `${founder2Pct}%` }} title={`CTO: ${founder2Pct}%`} />
              <div className="bg-consul-agent h-full" style={{ width: `${acceleratorPct}%` }} title={`Accelerator: ${acceleratorPct}%`} />
              <div className="bg-consul-pending h-full" style={{ width: `${esopPool}%` }} title={`ESOP: ${esopPool}%`} />
              <div className="bg-consul-rejected h-full" style={{ width: `${safeOwnershipPct}%` }} title={`SAFE Investors: ${safeOwnershipPct}%`} />
            </div>

            {/* Shareholder Breakdown Table */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-consul-void border border-consul-hairline">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-consul-settled" />
                  <span className="font-semibold text-consul-ink">Kato Mukasa (CEO)</span>
                </div>
                <div className="font-mono text-consul-ink font-bold">{founder1Pct}% (Series A: {founder1SeriesA}%)</div>
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-consul-void border border-consul-hairline">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-consul-settled" />
                  <span className="font-semibold text-consul-ink">Grace Njeri (CTO)</span>
                </div>
                <div className="font-mono text-consul-ink font-bold">{founder2Pct}% (Series A: {founder2SeriesA}%)</div>
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-consul-void border border-consul-hairline">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-consul-rejected" />
                  <span className="font-semibold text-consul-ink">Seed SAFE Investors</span>
                </div>
                <div className="font-mono text-consul-ink font-bold">{safeOwnershipPct}% (${safeRaise.toLocaleString()})</div>
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-consul-void border border-consul-hairline">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-consul-agent" />
                  <span className="font-semibold text-consul-ink">FounderOS Accelerator</span>
                </div>
                <div className="font-mono text-consul-ink font-bold">{acceleratorPct}% ($100k Grant + Program)</div>
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-consul-void border border-consul-hairline">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-consul-pending" />
                  <span className="font-semibold text-consul-ink">Unallocated ESOP Pool</span>
                </div>
                <div className="font-mono text-consul-ink font-bold">{esopPool}% (Reserved for Key Hires)</div>
              </div>

              {simulateSeriesA && (
                <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-consul-agent/10 border border-consul-agent/40">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-consul-agent" />
                    <span className="font-semibold text-consul-agent">Series A VC Lead</span>
                  </div>
                  <div className="font-mono text-consul-agent font-bold">{seriesADilutionPct}% (${(seriesARaise / 1_000_000).toFixed(1)}M Round)</div>
                </div>
              )}
            </div>
          </div>

          {/* Dilution Alert & Investor Rights */}
          <div className="p-4 rounded-xl border border-consul-hairline bg-consul-panel/40 space-y-2">
            <div className="text-xs font-semibold text-consul-secondary flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-consul-settled" /> Protective Governance & Investor Rights
            </div>
            <p className="text-[11px] text-consul-secondary leading-relaxed">
              • <strong className="text-consul-ink">MFN Clause:</strong> FutureWork Africa Fund holds Most Favored Nation rights; their effective valuation cap automatically ratchets down to the lowest cap issued in this round.
            </p>
            <p className="text-[11px] text-consul-secondary leading-relaxed">
              • <strong className="text-consul-ink">Pro-Rata Rights:</strong> Major investors holding &gt; 5% have contractual rights to participate in Series A to maintain their ownership percentage.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
