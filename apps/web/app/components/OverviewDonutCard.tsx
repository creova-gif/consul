'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

interface MetricBreakdown {
  label: string;
  percentage: number;
  delta: string;
  color: string;
  dotBg: string;
}

interface OverviewDonutCardProps {
  title?: string;
  totalPercent?: string;
  totalLabel?: string;
  breakdown?: MetricBreakdown[];
}

export default function OverviewDonutCard({
  title = 'Sovereign Capital & Retention',
  totalPercent = '+23%',
  totalLabel = 'Total Net Growth',
  breakdown = [
    { label: 'ARR Expansion', percentage: 48, delta: '+12.5%', color: '#22d3ee', dotBg: 'bg-cyan-400' },
    { label: 'Founder Equity', percentage: 32, delta: '+3.4%', color: '#818cf8', dotBg: 'bg-indigo-400' },
    { label: 'Unused Runway', percentage: 20, delta: '+6.2%', color: '#34d399', dotBg: 'bg-emerald-400' },
  ],
}: OverviewDonutCardProps) {
  // SVG Donut calculation
  const size = 130;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;

  return (
    <div className="obsidian-card rounded-2xl p-5 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between text-xs text-slate-400 pb-2">
        <span className="font-bold text-white uppercase tracking-wider text-[11px]">{title}</span>
        <button className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white transition">
          <span>Monthly</span>
          <ChevronDown className="w-3 h-3 text-slate-500" />
        </button>
      </div>

      {/* Donut and Legend Split */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
        {/* Donut SVG (Image 1 Style) */}
        <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
          <svg width={size} height={size} className="-rotate-90">
            {/* Background ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Segments */}
            {breakdown.map((item, idx) => {
              const dashLength = (item.percentage / 100) * circumference;
              const dashOffset = -accumulated;
              accumulated += dashLength;

              return (
                <circle
                  key={idx}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  fill="transparent"
                  strokeLinecap="round"
                  className="transition-all duration-700"
                />
              );
            })}
          </svg>

          {/* Center Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-xl font-black font-mono text-white tracking-tight">{totalPercent}</span>
            <span className="text-[9px] uppercase tracking-wider text-slate-500 font-mono">Total</span>
          </div>
        </div>

        {/* Legend with Delta Badges (Image 1 Matching) */}
        <div className="space-y-2 flex-1 w-full text-xs">
          {breakdown.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between py-0.5 border-b border-slate-800/40">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${item.dotBg}`} />
                <span className="text-slate-300 font-medium text-[11px]">{item.label}</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-white font-bold">{item.percentage}%</span>
                <span className="text-emerald-400 text-[10px] bg-emerald-950/60 px-1 py-0.2 rounded border border-emerald-900/60">
                  {item.delta}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
