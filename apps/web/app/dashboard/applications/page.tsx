'use client';

import { useState } from 'react';
import { LayoutDashboard, CheckCircle2, Clock, AlertCircle, ArrowUpRight, Sparkles, Filter } from 'lucide-react';

interface MockApplication {
  id: string;
  name: string;
  founders: string;
  score: number;
  status: 'STRONG_ACCEPT' | 'ACCEPT_TO_INTERVIEW' | 'WAITLIST' | 'REJECT';
  sector: string;
  sdgJobs: number;
  mrr: number;
  highlight: string;
}

const INITIAL_APPS: MockApplication[] = [
  {
    id: 'app_1',
    name: 'TalentGrid East Africa',
    founders: 'Kato Mukasa, Grace Njeri',
    score: 88,
    status: 'STRONG_ACCEPT',
    sector: 'HR Tech & Future of Work',
    sdgJobs: 42,
    mrr: 4800,
    highlight: 'Automated skill verification marketplace with 22.5% MoM growth.',
  },
  {
    id: 'app_2',
    name: 'AgroLogix Africa',
    founders: 'Samuel Mensah, Dr. Fatima Bello',
    score: 82,
    status: 'ACCEPT_TO_INTERVIEW',
    sector: 'AgriTech Supply Chain',
    sdgJobs: 48,
    mrr: 8200,
    highlight: 'Cold-chain logistics booking platform for smallholder farmer cooperatives.',
  },
  {
    id: 'app_3',
    name: 'SkillForge Africa',
    founders: 'Kofi Mensah',
    score: 79,
    status: 'ACCEPT_TO_INTERVIEW',
    sector: 'Vocational EdTech',
    sdgJobs: 24,
    mrr: 5200,
    highlight: 'Digital craft verification passports guaranteeing living wage standards.',
  },
  {
    id: 'app_4',
    name: 'SwiftPay P2P',
    founders: 'Tunde Adeleke',
    score: 62,
    status: 'WAITLIST',
    sector: 'Fintech Payments',
    sdgJobs: 6,
    mrr: 1200,
    highlight: 'Consumer payment app facing heavy regulatory licensing costs.',
  },
];

export default function AdmissionsPage() {
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'ACCEPTED' | 'INTERVIEW' | 'WAITLIST'>('ALL');
  const [selectedApp, setSelectedApp] = useState<MockApplication | null>(INITIAL_APPS[0]);

  const filteredApps = INITIAL_APPS.filter(app => {
    if (selectedFilter === 'ACCEPTED') return app.status === 'STRONG_ACCEPT';
    if (selectedFilter === 'INTERVIEW') return app.status === 'ACCEPT_TO_INTERVIEW';
    if (selectedFilter === 'WAITLIST') return app.status === 'WAITLIST';
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-consul-agent" /> Admissions & Application Board <span className="ml-1 px-2 py-0.5 rounded bg-consul-raised border border-consul-hairline text-[9px] font-mono text-consul-muted font-normal">[DEMO DATA]</span>
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Automated 100-point rubric evaluation and SDG 8 compliance across all cohort applicants.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-consul-secondary flex items-center gap-1"><Filter className="w-3.5 h-3.5" /> Filter:</span>
          {(['ALL', 'ACCEPTED', 'INTERVIEW', 'WAITLIST'] as const).map(filter => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                selectedFilter === filter
                  ? 'bg-consul-agent text-consul-ink'
                  : 'bg-consul-panel text-consul-secondary hover:text-consul-ink border border-consul-hairline'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Applications List */}
        <div className="lg:col-span-7 space-y-3">
          {filteredApps.map(app => (
            <div
              key={app.id}
              onClick={() => setSelectedApp(app)}
              className={`p-4 rounded-xl border transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                selectedApp?.id === app.id
                  ? 'bg-consul-panel border-consul-agent shadow-lg shadow-consul-agent/10'
                  : 'bg-consul-panel/60 border-consul-hairline hover:border-consul-hairline'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-consul-ink text-sm">{app.name}</h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-consul-void text-consul-secondary border border-consul-hairline">
                    {app.sector}
                  </span>
                </div>
                <p className="text-xs text-consul-secondary">Founders: {app.founders}</p>
                <p className="text-xs text-consul-secondary">{app.highlight}</p>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between shrink-0">
                <div className="text-xl font-black text-consul-ink">{app.score}<span className="text-[11px] text-consul-muted font-normal">/100</span></div>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    app.status === 'STRONG_ACCEPT'
                      ? 'bg-consul-settled/10 text-consul-settled border border-consul-settled/40'
                      : app.status === 'ACCEPT_TO_INTERVIEW'
                      ? 'bg-consul-agent/10 text-consul-agent border border-consul-agent/40'
                      : 'bg-consul-pending/10 text-consul-pending border border-consul-pending/40'
                  }`}
                >
                  {app.status.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Selected Application Details */}
        <div className="lg:col-span-5">
          {selectedApp ? (
            <div className="p-6 rounded-2xl bg-consul-panel border border-consul-hairline space-y-5 sticky top-24">
              <div className="flex items-start justify-between pb-3 border-b border-consul-hairline">
                <div>
                  <h3 className="font-bold text-lg text-consul-ink">{selectedApp.name}</h3>
                  <p className="text-xs text-consul-secondary">{selectedApp.sector}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-consul-ink">{selectedApp.score}/100</div>
                  <span className="text-[10px] font-bold text-consul-settled">{selectedApp.status}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-consul-void border border-consul-hairline">
                  <div className="text-consul-secondary">Monthly Revenue</div>
                  <div className="text-base font-bold text-consul-ink mt-0.5">${selectedApp.mrr.toLocaleString()}</div>
                </div>
                <div className="p-3 rounded-lg bg-consul-void border border-consul-hairline">
                  <div className="text-consul-secondary">SDG 8 Jobs Created</div>
                  <div className="text-base font-bold text-consul-settled mt-0.5">+{selectedApp.sdgJobs} verified</div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-consul-secondary">Rubric Summary</span>
                <p className="text-xs text-consul-secondary leading-relaxed bg-consul-void p-3 rounded-lg border border-consul-hairline">
                  {selectedApp.highlight} Evaluated via Scorer Agent against Problem Grounding (18/20), Feasibility (22/25), and SDG 8 Job Impact (9/10).
                </p>
              </div>

              <div className="pt-2 border-t border-consul-hairline flex items-center gap-2">
                <button className="flex-1 py-2 rounded-lg bg-consul-ink hover:bg-consul-ink text-xs font-semibold text-consul-void transition flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Advance to Interview
                </button>
                <button className="px-3 py-2 rounded-lg bg-consul-raised hover:bg-consul-raised text-xs font-semibold text-consul-secondary transition">
                  Reject
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-consul-panel/40 border border-consul-hairline text-center text-consul-secondary text-xs">
              Select an applicant to view detailed rubric score and audit.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
