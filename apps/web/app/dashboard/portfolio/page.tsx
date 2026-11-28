'use client';

import { useState } from 'react';
import { TrendingUp, AlertTriangle, CheckCircle2, DollarSign, Briefcase, Zap, ShieldAlert, ArrowUpRight } from 'lucide-react';

interface CohortStartupMetric {
  id: string;
  name: string;
  mrr: number;
  momGrowth: number;
  monthlyBurn: number;
  cashRunwayMonths: number;
  sdg8Jobs: number;
  grantDisbursedUSD: number;
  status: 'HEALTHY' | 'AT_RISK' | 'HIGH_GROWTH';
}

const COHORT_DATA: CohortStartupMetric[] = [
  {
    id: 's1',
    name: 'TalentGrid East Africa',
    mrr: 4800,
    momGrowth: 22.5,
    monthlyBurn: 2400,
    cashRunwayMonths: 8.5,
    sdg8Jobs: 42,
    grantDisbursedUSD: 3000,
    status: 'HIGH_GROWTH',
  },
  {
    id: 's2',
    name: 'AgroLogix Africa',
    mrr: 8200,
    momGrowth: 15.0,
    monthlyBurn: 4500,
    cashRunwayMonths: 9.3,
    sdg8Jobs: 48,
    grantDisbursedUSD: 4500,
    status: 'HEALTHY',
  },
  {
    id: 's3',
    name: 'SkillForge Africa',
    mrr: 5200,
    momGrowth: 18.2,
    monthlyBurn: 3100,
    cashRunwayMonths: 7.2,
    sdg8Jobs: 24,
    grantDisbursedUSD: 2500,
    status: 'HEALTHY',
  },
  {
    id: 's4',
    name: 'DevTalentHub',
    mrr: 2100,
    momGrowth: -3.5,
    monthlyBurn: 3800,
    cashRunwayMonths: 2.8,
    sdg8Jobs: 12,
    grantDisbursedUSD: 1500,
    status: 'AT_RISK',
  },
];

export default function PortfolioPage() {
  const [startups] = useState<CohortStartupMetric[]>(COHORT_DATA);

  const totalMrr = startups.reduce((acc, s) => acc + s.mrr, 0);
  const totalJobs = startups.reduce((acc, s) => acc + s.sdg8Jobs, 0);
  const totalGrants = startups.reduce((acc, s) => acc + s.grantDisbursedUSD, 0);
  const avgRunway = (startups.reduce((acc, s) => acc + s.cashRunwayMonths, 0) / startups.length).toFixed(1);

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-consul-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-consul-secondary" /> Cohort Runway & SDG 8 Grant Tracker
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Real-time portfolio intelligence, runway burn warnings, and Mobile Money milestone grant reconciliations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-consul-raised text-consul-secondary border border-consul-hairline text-xs font-semibold">
            Batch 2026-A (Active)
          </span>
          <span className="px-2 py-0.5 rounded bg-consul-raised border border-consul-hairline text-[9px] font-mono text-consul-muted">[DEMO DATA]</span>
        </div>
      </div>

      {/* Aggregate KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
          <div className="text-xs text-consul-secondary flex items-center justify-between">
            <span>Portfolio MRR</span>
            <DollarSign className="w-4 h-4 text-consul-secondary" />
          </div>
          <div className="text-2xl font-black text-consul-ink">${totalMrr.toLocaleString()}</div>
          <div className="text-[11px] text-consul-secondary font-medium">+18.4% MoM avg</div>
        </div>

        <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
          <div className="text-xs text-consul-secondary flex items-center justify-between">
            <span>SDG 8 Jobs Created</span>
            <Briefcase className="w-4 h-4 text-consul-secondary" />
          </div>
          <div className="text-2xl font-black text-consul-ink">+{totalJobs}</div>
          <div className="text-[11px] text-consul-secondary font-medium">Verified living-wage</div>
        </div>

        <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
          <div className="text-xs text-consul-secondary flex items-center justify-between">
            <span>Avg Cash Runway</span>
            <Zap className="w-4 h-4 text-consul-pending" />
          </div>
          <div className="text-2xl font-black text-consul-ink">{avgRunway} <span className="text-xs font-normal text-consul-muted">months</span></div>
          <div className="text-[11px] text-consul-pending font-medium">1 startup &lt; 90 days</div>
        </div>

        <div className="p-4 rounded-xl bg-consul-panel border border-consul-hairline space-y-1">
          <div className="text-xs text-consul-secondary flex items-center justify-between">
            <span>Grants Disbursed</span>
            <CheckCircle2 className="w-4 h-4 text-consul-secondary" />
          </div>
          <div className="text-2xl font-black text-consul-ink">${totalGrants.toLocaleString()}</div>
          <div className="text-[11px] text-consul-secondary font-medium">Mobile Money B2C</div>
        </div>
      </div>

      {/* Critical Runway Warnings */}
      <div className="p-4 rounded-xl bg-consul-pending/10 border border-consul-pending/40 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-consul-pending shrink-0 mt-0.5" />
        <div className="space-y-0.5 text-xs">
          <div className="font-bold text-consul-pending">Runway Alert Triggered: DevTalentHub has 2.8 months remaining</div>
          <p className="text-consul-pending/80">
            Monthly burn ($3,800) exceeds current revenue growth. Recommended action: schedule emergency mentor clinic and trigger Investor Matcher Agent for bridge financing.
          </p>
        </div>
      </div>

      {/* Cohort Table */}
      <div className="rounded-2xl bg-consul-panel border border-consul-hairline overflow-hidden shadow-xl">
        <div className="p-4 border-b border-consul-hairline font-bold text-sm text-consul-ink">
          Active Portfolio Startups ({startups.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-consul-void text-consul-secondary uppercase tracking-wider font-semibold border-b border-consul-hairline">
              <tr>
                <th className="py-3 px-4">Startup</th>
                <th className="py-3 px-4">MRR</th>
                <th className="py-3 px-4">MoM Growth</th>
                <th className="py-3 px-4">Monthly Burn</th>
                <th className="py-3 px-4">Runway</th>
                <th className="py-3 px-4">SDG 8 Jobs</th>
                <th className="py-3 px-4">Grant Payout</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-consul-hairline text-consul-ink">
              {startups.map(s => (
                <tr key={s.id} className="hover:bg-consul-raised/40 transition">
                  <td className="py-3 px-4 font-bold text-consul-ink">{s.name}</td>
                  <td className="py-3 px-4">${s.mrr.toLocaleString()}</td>
                  <td className={`py-3 px-4 font-semibold ${s.momGrowth >= 0 ? 'text-consul-settled' : 'text-consul-rejected'}`}>
                    {s.momGrowth >= 0 ? `+${s.momGrowth}%` : `${s.momGrowth}%`}
                  </td>
                  <td className="py-3 px-4">${s.monthlyBurn.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded font-bold ${s.cashRunwayMonths < 3 ? 'bg-consul-rejected/10 text-consul-rejected border border-consul-rejected/40' : 'text-consul-secondary'}`}>
                      {s.cashRunwayMonths} mo
                    </span>
                  </td>
                  <td className="py-3 px-4 text-consul-ink font-bold">+{s.sdg8Jobs}</td>
                  <td className="py-3 px-4 text-consul-ink font-mono">${s.grantDisbursedUSD.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      s.status === 'HIGH_GROWTH'
                        ? 'bg-consul-settled/10 text-consul-settled border border-consul-settled/40'
                        : s.status === 'AT_RISK'
                        ? 'bg-consul-rejected/10 text-consul-rejected border border-consul-rejected/40'
                        : 'bg-consul-raised text-consul-secondary border border-consul-hairline'
                    }`}>
                      {s.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
