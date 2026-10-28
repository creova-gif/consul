'use client';

import { useState } from 'react';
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
} from 'lucide-react';

export default function CovenantsPage() {
  const [selectedTranche, setSelectedTranche] = useState<'TRANCHE_1' | 'TRANCHE_2' | 'TRANCHE_3'>('TRANCHE_2');
  const [disbursed, setDisbursed] = useState(false);

  const covenants = [
    {
      id: 'COV_MIN_CASH_BUFFER',
      name: 'Minimum Cash Runway Covenant',
      type: 'FINANCIAL',
      threshold: '>= 3.0 Months Runway',
      current: '6.0 months ($24,000 cash in bank)',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_BURN_MULTIPLE',
      name: 'Capital Efficiency Burn Multiple',
      type: 'FINANCIAL',
      threshold: '<= 2.0x Net Burn / Net New ARR',
      current: '1.33x (Healthy Series A target zone)',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_FOUNDER_SALARY',
      name: 'Seed-Stage Founder Compensation Cap',
      type: 'NEGATIVE',
      threshold: '<= $4,000 / month cash salary',
      current: '$3,000 / month',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_SENIOR_DEBT',
      name: 'Unapproved Senior Debt Restriction',
      type: 'NEGATIVE',
      threshold: 'Zero unapproved liens or loans > $25k',
      current: '$0 senior debt',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_FOUNDER_VESTING',
      name: 'Standard Founder Equity Vesting',
      type: 'AFFIRMATIVE',
      threshold: '4-Year Vesting / 1-Year Cliff (83b filed)',
      current: 'Executed across all co-founders',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
    {
      id: 'COV_SDG8_LIVING_WAGE',
      name: 'UN SDG 8 Decent Work Living Wage',
      type: 'SDG_IMPACT',
      threshold: '>= 120% Regional Statutory Minimum Wage',
      current: '100% of staff verified with living wages',
      status: 'COMPLIANT',
      remedy: 'None required.',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-emerald-400" /> Venture Covenants & Tranche Gates
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Automated compliance audits, capital efficiency scorecards, and milestone grant disbursement gates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> 6/6 Covenants Compliant
          </span>
        </div>
      </div>

      {/* Capital Efficiency Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>Burn Multiple</span>
            <span className="text-emerald-400 font-bold">TOP TIER</span>
          </div>
          <div className="text-2xl font-black text-white mt-1">1.33x</div>
          <p className="text-[11px] text-slate-400 mt-1">
            Bessemer standard: Generates $1 ARR for every $1.33 net cash burned.
          </p>
        </div>

        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>SaaS Magic Number</span>
            <span className="text-emerald-400 font-bold">HEALTHY</span>
          </div>
          <div className="text-2xl font-black text-white mt-1">1.15</div>
          <p className="text-[11px] text-slate-400 mt-1">
            Sales efficiency: Every $1 in S&M generates $1.15 in annualized revenue.
          </p>
        </div>

        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>Quick Ratio</span>
            <span className="text-indigo-400 font-bold">EXCELLENT</span>
          </div>
          <div className="text-2xl font-black text-white mt-1">4.2x</div>
          <p className="text-[11px] text-slate-400 mt-1">
            Expansion & new ARR outpaces churn and contraction by 4.2 to 1.
          </p>
        </div>

        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold flex items-center justify-between">
            <span>Cash Conversion</span>
            <span className="text-emerald-400 font-bold">STRONG PMF</span>
          </div>
          <div className="text-2xl font-black text-white mt-1">0.75x</div>
          <p className="text-[11px] text-slate-400 mt-1">
            Reciprocal efficiency score indicating high capital discipline.
          </p>
        </div>
      </div>

      {/* Tranche Gatekeeper */}
      <div className="bg-slate-900/70 p-6 rounded-2xl border border-slate-800 space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="text-xs uppercase font-bold text-emerald-400 tracking-wider">Tranche Disbursement Gate</div>
            <h2 className="text-lg font-black text-white mt-0.5">
              Tranche 2: Customer Discovery & Efficiency Gate ($10,000 / 40%)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedTranche('TRANCHE_1')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedTranche === 'TRANCHE_1' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              Tranche 1 (30%)
            </button>
            <button
              onClick={() => setSelectedTranche('TRANCHE_2')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedTranche === 'TRANCHE_2' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              Tranche 2 (40%)
            </button>
            <button
              onClick={() => setSelectedTranche('TRANCHE_3')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                selectedTranche === 'TRANCHE_3' ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}
            >
              Tranche 3 (30%)
            </button>
          </div>
        </div>

        {/* Mandatory Conditions List */}
        <div className="space-y-3">
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Capital Efficiency Burn Multiple &lt;= 2.0x</div>
                <div className="text-[11px] text-slate-400">Current multiple is 1.33x — audited via Stripe and QuickBooks API.</div>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
              VERIFIED
            </span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Minimum Cash Buffer &gt;= 3.0 Months Runway</div>
                <div className="text-[11px] text-slate-400">Bank telemetry reports 6.0 months active runway ($24,000 cash).</div>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
              VERIFIED
            </span>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-white">Monthly Investor Updates Submitted On Time</div>
                <div className="text-[11px] text-slate-400">P&L, runway, and SDG 8 metrics filed on the 1st of every month.</div>
              </div>
            </div>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
              VERIFIED
            </span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            Authorization: <span className="text-emerald-400 font-bold">100% Conditions Met</span> · Mobile Money Escrow Rails Active
          </div>

          <button
            onClick={() => setDisbursed(true)}
            disabled={disbursed}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-lg transition flex items-center gap-2 ${
              disbursed
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950'
            }`}
          >
            {disbursed ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Disbursed $10,000 via M-Pesa Escrow
              </>
            ) : (
              <>
                <Unlock className="w-4 h-4" /> Authorize & Release Tranche 2 ($10,000)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Active Covenants Grid */}
      <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-indigo-400" /> Active Venture Covenants Registry
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {covenants.map(cov => (
            <div key={cov.id} className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                  {cov.type}
                </span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800/60">
                  {cov.status}
                </span>
              </div>
              <div className="text-xs font-bold text-white">{cov.name}</div>
              <div className="text-[11px] text-slate-400">
                <span className="text-slate-500">Requirement: </span>{cov.threshold}
              </div>
              <div className="text-[11px] text-emerald-300">
                <span className="text-slate-500">Telemetry: </span>{cov.current}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
