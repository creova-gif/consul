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
      <div className="pb-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-purple-400" /> Cohort Runway & SDG 8 Grant Tracker
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Real-time portfolio intelligence, runway burn warnings, and Mobile Money milestone grant reconciliations.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-purple-950 text-purple-300 border border-purple-800 text-xs font-semibold">
            Batch 2026-A (Active)
          </span>
        </div>
      </div>

      {/* Aggregate KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Portfolio MRR</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">${totalMrr.toLocaleString()}</div>
          <div className="text-[11px] text-emerald-400 font-medium">+18.4% MoM avg</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>SDG 8 Jobs Created</span>
            <Briefcase className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-blue-400">+{totalJobs}</div>
          <div className="text-[11px] text-slate-400 font-medium">Verified living-wage</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Avg Cash Runway</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white">{avgRunway} <span className="text-xs font-normal text-slate-500">months</span></div>
          <div className="text-[11px] text-amber-400 font-medium">1 startup &lt; 90 days</div>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Grants Disbursed</span>
            <CheckCircle2 className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-purple-400">${totalGrants.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400 font-medium">Mobile Money B2C</div>
        </div>
      </div>

      {/* Critical Runway Warnings */}
      <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-800/60 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5 text-xs">
          <div className="font-bold text-amber-300">Runway Alert Triggered: DevTalentHub has 2.8 months remaining</div>
          <p className="text-amber-200/80">
            Monthly burn ($3,800) exceeds current revenue growth. Recommended action: schedule emergency mentor clinic and trigger Investor Matcher Agent for bridge financing.
          </p>
        </div>
      </div>

      {/* Cohort Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 font-bold text-sm text-white">
          Active Portfolio Startups ({startups.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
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
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {startups.map(s => (
                <tr key={s.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 font-bold text-white">{s.name}</td>
                  <td className="py-3 px-4">${s.mrr.toLocaleString()}</td>
                  <td className={`py-3 px-4 font-semibold ${s.momGrowth >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {s.momGrowth >= 0 ? `+${s.momGrowth}%` : `${s.momGrowth}%`}
                  </td>
                  <td className="py-3 px-4">${s.monthlyBurn.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded font-bold ${s.cashRunwayMonths < 3 ? 'bg-red-950 text-red-400 border border-red-800' : 'text-slate-300'}`}>
                      {s.cashRunwayMonths} mo
                    </span>
                  </td>
                  <td className="py-3 px-4 text-blue-400 font-bold">+{s.sdg8Jobs}</td>
                  <td className="py-3 px-4 text-purple-300 font-mono">${s.grantDisbursedUSD.toLocaleString()}</td>
                  <td className="py-3 px-4">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      s.status === 'HIGH_GROWTH'
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : s.status === 'AT_RISK'
                        ? 'bg-red-950 text-red-400 border border-red-800'
                        : 'bg-blue-950 text-blue-400 border border-blue-800'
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
