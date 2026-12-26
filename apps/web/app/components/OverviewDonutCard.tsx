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
    { label: 'ARR Expansion', percentage: 48, delta: '+12.5%', color: 'var(--consul-ink)', dotBg: 'bg-consul-ink' },
    { label: 'Founder Equity', percentage: 32, delta: '+3.4%', color: 'var(--consul-muted)', dotBg: 'bg-consul-muted' },
    { label: 'Unused Runway', percentage: 20, delta: '+6.2%', color: 'var(--consul-hairline)', dotBg: 'bg-consul-hairline' },
  ],
}: OverviewDonutCardProps) {
  // SVG Donut calculation
  const size = 130;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;

  return (
    <div className="consul-card rounded-2xl p-5 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between text-xs text-consul-secondary pb-2">
        <span className="font-bold text-consul-ink font-mono uppercase tracking-wider text-[12px]">{title}</span>
        <button className="flex items-center gap-1 text-[12px] text-consul-secondary hover:text-consul-ink transition">
          <span>Monthly</span>
          <ChevronDown className="w-3 h-3 text-consul-muted" />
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
              stroke="var(--consul-hairline)"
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
            <span className="text-xl font-black font-mono text-consul-ink">{totalPercent}</span>
            <span className="text-[12px] uppercase tracking-wider text-consul-muted font-mono">Total</span>
          </div>
        </div>

        {/* Legend with Delta Badges (Image 1 Matching) */}
        <div className="space-y-2 flex-1 w-full text-xs">
          {breakdown.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between py-0.5 border-b border-consul-hairline">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${item.dotBg}`} />
                <span className="text-consul-secondary font-medium text-[12px]">{item.label}</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[12px]">
                <span className="text-consul-ink font-bold">{item.percentage}%</span>
                <span className="text-consul-secondary text-[12px] bg-consul-panel px-1 py-0.2 rounded border border-consul-hairline">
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
