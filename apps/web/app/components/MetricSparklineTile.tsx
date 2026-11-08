'use client';

import React from 'react';

interface MetricSparklineTileProps {
  iconEmoji: string;
  label: string;
  value: string;
  subtitle?: string;
  theme: 'gold' | 'emerald' | 'purple' | 'cyan';
  trendDirection?: 'up' | 'down';
}

export default function MetricSparklineTile({
  iconEmoji,
  label,
  value,
  subtitle = 'vs trailing 30d baseline',
  theme = 'emerald',
}: MetricSparklineTileProps) {
  const themeStyles = {
    gold: {
      border: 'border-amber-500/30',
      bg: 'bg-amber-950/20',
      text: 'text-amber-400',
      stroke: '#f59e0b',
      iconBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    },
    emerald: {
      border: 'border-emerald-500/30',
      bg: 'bg-emerald-950/20',
      text: 'text-emerald-400',
      stroke: '#10b981',
      iconBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    },
    purple: {
      border: 'border-purple-500/30',
      bg: 'bg-purple-950/20',
      text: 'text-purple-400',
      stroke: '#8b5cf6',
      iconBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    },
    cyan: {
      border: 'border-cyan-500/30',
      bg: 'bg-cyan-950/20',
      text: 'text-cyan-400',
      stroke: '#06b6d4',
      iconBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    },
  }[theme];

  return (
    <div className={`obsidian-card rounded-2xl p-4 flex items-center justify-between border ${themeStyles.border} ${themeStyles.bg}`}>
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border ${themeStyles.iconBg} shadow-inner`}>
          {iconEmoji}
        </div>
        <div>
          <div className="text-[11px] font-medium text-slate-400">{label}</div>
          <div className={`text-base font-extrabold font-mono tracking-tight ${themeStyles.text}`}>
            {value}
          </div>
          <div className="text-[9px] text-slate-500 font-mono">{subtitle}</div>
        </div>
      </div>

      {/* Mini SVG Sparkline (Image 1 Style) */}
      <div className="w-20 h-9 shrink-0">
        <svg viewBox="0 0 80 36" className="w-full h-full overflow-visible">
          <path
            d="M 2 24 Q 20 6, 38 20 T 78 8"
            fill="none"
            stroke={themeStyles.stroke}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="78" cy="8" r="3.5" fill={themeStyles.stroke} />
        </svg>
      </div>
    </div>
  );
}
