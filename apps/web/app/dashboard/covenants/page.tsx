'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  DollarSign,
  TrendingUp,
  FileCheck2,
  Activity,
  Layers,
  Sparkles,
  PieChart,
  Calendar,
  Sliders
} from 'lucide-react';
import RadialSpeedometer from '../../components/RadialSpeedometer';
import RevenueAreaChart from '../../components/RevenueAreaChart';
import AiInsightsCard from '../../components/AiInsightsCard';
import EqualizerBarChart from '../../components/EqualizerBarChart';

export default function CovenantsPage() {
  const [selectedTranche, setSelectedTranche] = useState<'TRANCHE_1' | 'TRANCHE_2' | 'TRANCHE_3'>('TRANCHE_2');
  const [disbursed, setDisbursed] = useState(false);
  const [covenants, setCovenants] = useState<any[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/venture/covenant')
      .then(async res => {
        if (!res.ok) throw new Error(`Venture API ${res.status}`);
        const data = await res.json();
        if (alive) setCovenants(data.entities.map((e: any) => e.payload));
      })
      .catch(err => alive && setLoadError(err.message || 'Failed to load covenants'));
    return () => { alive = false; };
  }, []);

  return (
    <div className="space-y-8">
      {/* Top Greeting & Action Header (Matching Efferd Sample 4) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-consul-ink">Good morning, Founder</h1>
            <span className="w-2 h-2 rounded-full bg-consul-secondary" />
          </div>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Real-time capital efficiency, runway solvency, and SAFE covenant telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-consul-panel border border-consul-hairline text-consul-secondary font-mono flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-consul-muted" />
            <span>Last 30 days: Apr 16 – May 15, 2026</span>
          </div>
          <button className="px-3 py-1.5 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink flex items-center gap-1.5 transition">
            <Sliders className="w-3.5 h-3.5 text-consul-secondary" />
            <span>Customize</span>
          </button>
        </div>
      </div>

      {/* Top 3 Metric Micro-Ribbon (Matching Sample 4) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="consul-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-consul-secondary font-medium">
            <span>Customer Repeat Retention</span>
            <span className="cds-tag text-[10px] font-mono px-1.5 py-0.5 rounded border border-consul-hairline text-consul-muted">[DEMO DATA]</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black font-mono text-consul-ink">38.4%</span>
 <span className="cds-tag cds-tag--settled text-[11px] font-mono font-bold px-1.5 py-0.2 rounded border ">
              ● +2.7% vs prior 30d
            </span>
          </div>
        </div>

        <div className="consul-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-consul-secondary font-medium">
            <span>Verified Active Contracts</span>
            <span className="cds-tag text-[10px] font-mono px-1.5 py-0.5 rounded border border-consul-hairline text-consul-muted">[DEMO DATA]</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black font-mono text-consul-ink">1,842</span>
 <span className="cds-tag cds-tag--settled text-[11px] font-mono font-bold px-1.5 py-0.2 rounded border ">
              ● +4.1% vs prior 30d
            </span>
          </div>
        </div>

        <div className="consul-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-consul-secondary font-medium">
            <span>Average Contract Value (ACV)</span>
            <span className="cds-tag text-[10px] font-mono px-1.5 py-0.5 rounded border border-consul-hairline text-consul-muted">[DEMO DATA]</span>
          </div>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black font-mono text-consul-ink">$154.60</span>
            <span className="text-[11px] font-mono text-consul-secondary font-bold bg-consul-panel px-1.5 py-0.2 rounded border border-consul-hairline">
              ● +1.3% vs prior 30d
            </span>
          </div>
        </div>
      </div>

      {/* Core Analytics Row: Revenue Area Chart (8 cols) + Radial Speedometer (4 cols) (Sample 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <RevenueAreaChart />
        </div>
        <div className="lg:col-span-4">
          <RadialSpeedometer
            value={85}
            max={100}
            title="Total Runway Solvency"
            formattedValue="$284,920.00"
            subtitle="14.2 Months at Current Burn"
            statusLabel="Audit Tranche Vault →"
          />
        </div>
      </div>

      {/* Second Row: AI Insights Card (7 cols) + Equalizer Bar Chart (5 cols) (Sample 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <AiInsightsCard
            insightQuote="Unused budget runway improved by 3.5% this month vs. trailing burn rate."
            headlineMetricTitle="Authorized Tranche Capital"
            headlineMetricValue="$50,734"
            segments={[
              { label: 'Unused', percentage: 50, color: 'bg-consul-secondary', dotColor: 'bg-consul-secondary' },
              { label: 'Used', percentage: 25, color: 'bg-consul-secondary', dotColor: 'bg-consul-secondary' },
              { label: 'Reserved', percentage: 25, color: 'bg-consul-raised', dotColor: 'bg-consul-raised' },
            ]}
          />
        </div>
        <div className="lg:col-span-5">
          <EqualizerBarChart
            title="Active Agent Runs"
            totalCount="2,540"
            totalLabel="Tasks / Week"
            percentage={78}
          />
        </div>
      </div>

      {/* Capital Efficiency Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline">
          <div className="text-[10px] text-consul-secondary font-mono uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>Burn Multiple</span>
            <span className="text-consul-secondary font-bold">TOP TIER</span>
          </div>
          <div className="text-2xl font-black text-consul-ink mt-1">1.33x</div>
          <p className="text-[11px] text-consul-secondary mt-1">
            Bessemer standard: Generates $1 ARR for every $1.33 net cash burned.
          </p>
        </div>

        <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline">
          <div className="text-[10px] text-consul-secondary font-mono uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>SaaS Magic Number</span>
            <span className="text-consul-secondary font-bold">HEALTHY</span>
          </div>
          <div className="text-2xl font-black text-consul-ink mt-1">1.15</div>
          <p className="text-[11px] text-consul-secondary mt-1">
            Sales efficiency: Every $1 in S&M generates $1.15 in annualized revenue.
          </p>
        </div>

        <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline">
          <div className="text-[10px] text-consul-secondary font-mono uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>Quick Ratio</span>
            <span className="text-consul-secondary font-bold">EXCELLENT</span>
          </div>
          <div className="text-2xl font-black text-consul-ink mt-1">4.2x</div>
          <p className="text-[11px] text-consul-secondary mt-1">
            Expansion & new ARR outpaces churn and contraction by 4.2 to 1.
          </p>
        </div>

        <div className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline">
          <div className="text-[10px] text-consul-secondary font-mono uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>Cash Conversion</span>
            <span className="text-consul-secondary font-bold">STRONG PMF</span>
          </div>
          <div className="text-2xl font-black text-consul-ink mt-1">0.75x</div>
          <p className="text-[11px] text-consul-secondary mt-1">
            Reciprocal efficiency score indicating high capital discipline.
          </p>
        </div>
      </div>

      {/* Tranche Gatekeeper */}
      <div className="bg-consul-panel/70 p-6 rounded-2xl border border-consul-hairline space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
          <div>
            <div className="text-xs font-mono uppercase font-bold text-consul-secondary tracking-wider">Tranche Disbursement Gate</div>
            <h2 className="text-lg font-black text-consul-ink mt-0.5">
              Tranche 2: Customer Discovery & Efficiency Gate ($10,000 / 40%)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedTranche('TRANCHE_1')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedTranche === 'TRANCHE_1' ? 'bg-consul-raised text-consul-ink border border-consul-hairline' : 'bg-consul-void text-consul-secondary border border-consul-hairline'
              }`}
            >
              Tranche 1 (30%)
            </button>
            <button
              onClick={() => setSelectedTranche('TRANCHE_2')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedTranche === 'TRANCHE_2' ? 'bg-consul-raised text-consul-ink border border-consul-hairline' : 'bg-consul-void text-consul-secondary border border-consul-hairline'
              }`}
            >
              Tranche 2 (40%)
            </button>
            <button
              onClick={() => setSelectedTranche('TRANCHE_3')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedTranche === 'TRANCHE_3' ? 'bg-consul-raised text-consul-ink border border-consul-hairline' : 'bg-consul-void text-consul-secondary border border-consul-hairline'
              }`}
            >
              Tranche 3 (30%)
            </button>
          </div>
        </div>

        {/* Mandatory Conditions List */}
        <div className="space-y-3">
          <div className="bg-consul-void p-4 rounded-xl border border-consul-hairline flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-consul-settled-text shrink-0" />
              <div>
                <div className="text-xs font-bold text-consul-ink">Capital Efficiency Burn Multiple &lt;= 2.0x</div>
                <div className="text-[11px] text-consul-secondary">Current multiple is 1.33x — audited via Stripe and QuickBooks API.</div>
              </div>
            </div>
 <span className="cds-tag cds-tag--settled text-[10px] font-bold px-2.5 py-1 rounded-full border ">
              VERIFIED
            </span>
          </div>

          <div className="bg-consul-void p-4 rounded-xl border border-consul-hairline flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-consul-settled-text shrink-0" />
              <div>
                <div className="text-xs font-bold text-consul-ink">Minimum Cash Buffer &gt;= 3.0 Months Runway</div>
                <div className="text-[11px] text-consul-secondary">Bank telemetry reports 6.0 months active runway ($24,000 cash).</div>
              </div>
            </div>
 <span className="cds-tag cds-tag--settled text-[10px] font-bold px-2.5 py-1 rounded-full border ">
              VERIFIED
            </span>
          </div>

          <div className="bg-consul-void p-4 rounded-xl border border-consul-hairline flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-consul-settled-text shrink-0" />
              <div>
                <div className="text-xs font-bold text-consul-ink">Monthly Investor Updates Submitted On Time</div>
                <div className="text-[11px] text-consul-secondary">P&L, runway, and SDG 8 metrics filed on the 1st of every month.</div>
              </div>
            </div>
 <span className="cds-tag cds-tag--settled text-[10px] font-bold px-2.5 py-1 rounded-full border ">
              VERIFIED
            </span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2 flex items-center justify-between">
          <div className="text-xs text-consul-secondary">
            Authorization: <span className="text-consul-settled-text font-bold">100% Conditions Met</span> · Mobile Money Escrow Rails Active
            <span className="cds-tag text-[10px] font-mono px-1.5 py-0.5 rounded border border-consul-hairline text-consul-muted ml-2">[DEMO DATA]</span>
          </div>

          <button
            onClick={() => setDisbursed(true)}
            disabled={disbursed}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg transition flex items-center gap-2 ${
              disbursed
                ? 'bg-consul-raised text-consul-muted cursor-not-allowed'
                : 'bg-consul-attested hover:bg-consul-attested/85 text-white'
            }`}
          >
            {disbursed ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Demo control — no disbursement executed
              </>
            ) : (
              <>
                <Unlock className="w-4 h-4" /> Authorize & Release Tranche 2 ($10,000) [DEMO]
              </>
            )}
          </button>
        </div>
      </div>

      {/* Active Covenants Grid */}
      <div className="bg-consul-panel/60 p-6 rounded-2xl border border-consul-hairline space-y-4">
        <h3 className="text-sm font-bold text-consul-ink flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-consul-secondary" /> Active Venture Covenants Registry
        </h3>

        {loadError && (
 <div className="cds-tag cds-tag--rejected rounded-xl border px-4 py-3 text-xs font-mono">
            Covenant store unreachable: {loadError}
          </div>
        )}
        {!loadError && covenants.length === 0 && (
          <div className="text-xs text-consul-muted font-mono">Loading covenant telemetry…</div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {covenants.map(cov => (
            <div key={cov.id} className="bg-consul-void p-4 rounded-xl border border-consul-hairline space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-consul-panel text-consul-secondary border border-consul-hairline">
                  {cov.type}
                </span>
 <span className="cds-tag cds-tag--settled text-[10px] font-bold px-2 py-0.5 rounded-full border ">
                  {cov.status}
                </span>
              </div>
              <div className="text-xs font-bold text-consul-ink">{cov.name}</div>
              <div className="text-[11px] text-consul-secondary">
                <span className="text-consul-muted">Requirement: </span>{cov.threshold}
              </div>
              <div className="text-[11px] text-consul-settled-text">
                <span className="text-consul-muted">Telemetry: </span>{cov.current}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
