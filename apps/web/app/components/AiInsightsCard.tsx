'use client';

import React from 'react';
import { Sparkles, MessageSquare, ArrowUpRight } from 'lucide-react';

interface Segment {
  label: string;
  percentage: number;
  color: string;
  dotColor: string;
}

interface AiInsightsCardProps {
  insightQuote?: string;
  headlineMetricTitle?: string;
  headlineMetricValue?: string;
  segments?: Segment[];
  onAskAi?: () => void;
}

export default function AiInsightsCard({
  insightQuote = 'Unused budget runway improved by 3.5% this month vs. trailing burn rate.',
  headlineMetricTitle = 'Authorized Tranche Allocation',
  headlineMetricValue = '$125,000',
  segments = [
    { label: 'Unused / Safe', percentage: 55, color: 'bg-cyan-500', dotColor: 'bg-cyan-400' },
    { label: 'Burned', percentage: 25, color: 'bg-indigo-500', dotColor: 'bg-indigo-400' },
    { label: 'Dual-Sig Escrow', percentage: 20, color: 'bg-slate-700', dotColor: 'bg-slate-500' },
  ],
  onAskAi,
}: AiInsightsCardProps) {
  return (
    <div className="obsidian-card rounded-2xl p-6 relative overflow-hidden">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-cyan-950/80 text-cyan-400 border border-cyan-800/50">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Sovereign AI Insights
          </span>
        </div>
        <button
          onClick={onAskAi}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 transition"
        >
          <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
          <span>Ask Co-Founder</span>
        </button>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
        {/* Left Column: Bold Insight Quote */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-lg sm:text-xl font-medium tracking-tight text-slate-100 leading-snug">
            {insightQuote}
          </p>
          <div className="flex items-center gap-2 mt-3 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Verified against AfCFTA data residency & Delaware C-Corp covenants</span>
          </div>
        </div>

        {/* Right Column: Multi-segment Progress Allocation */}
        <div className="lg:col-span-5 bg-slate-950/50 rounded-xl p-4 border border-slate-800/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{headlineMetricTitle}</span>
              <button className="text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5 text-[11px]">
                Audit <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="text-2xl font-bold font-mono text-white mt-1">
              {headlineMetricValue}
            </div>
          </div>

          <div className="mt-4">
            {/* Multi-segment Progress Bar */}
            <div className="h-3 w-full rounded-full bg-slate-800/80 overflow-hidden flex gap-0.5 p-0.5">
              {segments.map((seg, idx) => (
                <div
                  key={idx}
                  style={{ width: `${seg.percentage}%` }}
                  className={`h-full rounded-sm ${seg.color} transition-all duration-500`}
                />
              ))}
            </div>

            {/* Segment Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-[11px] text-slate-400">
              {segments.map((seg, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${seg.dotColor}`} />
                  <span>{seg.label}</span>
                  <span className="text-slate-500 font-mono">({seg.percentage}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
