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
    { label: 'Unused / Safe', percentage: 55, color: 'bg-consul-attested', dotColor: 'bg-consul-attested' },
    { label: 'Burned', percentage: 25, color: 'bg-consul-agent', dotColor: 'bg-consul-agent' },
    { label: 'Dual-Sig Escrow', percentage: 20, color: 'bg-consul-raised', dotColor: 'bg-consul-raised' },
  ],
  onAskAi,
}: AiInsightsCardProps) {
  return (
    <div className="obsidian-card rounded-2xl p-6 relative overflow-hidden">
      {/* Top Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-consul-hairline">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-consul-attested/10 text-consul-attested border border-consul-attested/40">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-consul-secondary">
            Sovereign AI Insights
          </span>
        </div>
        <button
          onClick={onAskAi}
          className="inline-flex items-center gap-1.5 text-xs text-consul-secondary hover:text-consul-ink px-2.5 py-1 rounded-lg bg-consul-panel hover:bg-consul-raised border border-consul-hairline transition"
        >
          <MessageSquare className="w-3.5 h-3.5 text-consul-attested" />
          <span>Ask Co-Founder</span>
        </button>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
        {/* Left Column: Bold Insight Quote */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-lg sm:text-xl font-medium tracking-tight text-consul-ink leading-snug">
            {insightQuote}
          </p>
          <div className="flex items-center gap-2 mt-3 text-xs text-consul-secondary">
            <span className="w-2 h-2 rounded-full bg-consul-settled animate-pulse" />
            <span>Verified against AfCFTA data residency & Delaware C-Corp covenants</span>
          </div>
        </div>

        {/* Right Column: Multi-segment Progress Allocation */}
        <div className="lg:col-span-5 bg-consul-void rounded-xl p-4 border border-consul-hairline flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-consul-secondary">
              <span>{headlineMetricTitle}</span>
              <button className="text-consul-attested hover:text-consul-attested flex items-center gap-0.5 text-[11px]">
                Audit <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="text-2xl font-bold font-mono text-consul-ink mt-1">
              {headlineMetricValue}
            </div>
          </div>

          <div className="mt-4">
            {/* Multi-segment Progress Bar */}
            <div className="h-3 w-full rounded-full bg-consul-raised/80 overflow-hidden flex gap-0.5 p-0.5">
              {segments.map((seg, idx) => (
                <div
                  key={idx}
                  style={{ width: `${seg.percentage}%` }}
                  className={`h-full rounded-sm ${seg.color} transition-all duration-500`}
                />
              ))}
            </div>

            {/* Segment Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-[11px] text-consul-secondary">
              {segments.map((seg, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${seg.dotColor}`} />
                  <span>{seg.label}</span>
                  <span className="text-consul-muted font-mono">({seg.percentage}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
