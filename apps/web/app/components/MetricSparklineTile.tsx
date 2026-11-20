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
      border: 'border-consul-pending/30',
      bg: 'bg-consul-pending/10',
      text: 'text-consul-pending',
      stroke: '#f59e0b',
      iconBg: 'bg-consul-pending/20 text-consul-pending border-consul-pending/40',
    },
    emerald: {
      border: 'border-consul-settled/30',
      bg: 'bg-consul-settled/10',
      text: 'text-consul-settled',
      stroke: '#10b981',
      iconBg: 'bg-consul-settled/20 text-consul-settled border-consul-settled/40',
    },
    purple: {
      border: 'border-consul-agent/30',
      bg: 'bg-consul-agent/10',
      text: 'text-consul-agent',
      stroke: '#8b5cf6',
      iconBg: 'bg-consul-agent/20 text-consul-agent border-consul-agent/40',
    },
    cyan: {
      border: 'border-consul-attested/30',
      bg: 'bg-consul-attested/10',
      text: 'text-consul-attested',
      stroke: '#06b6d4',
      iconBg: 'bg-consul-attested/20 text-consul-attested border-consul-attested/40',
    },
  }[theme];

  return (
    <div className={`obsidian-card rounded-2xl p-4 flex items-center justify-between border ${themeStyles.border} ${themeStyles.bg}`}>
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border ${themeStyles.iconBg} shadow-inner`}>
          {iconEmoji}
        </div>
        <div>
          <div className="text-[11px] font-medium text-consul-secondary">{label}</div>
          <div className={`text-base font-extrabold font-mono tracking-tight ${themeStyles.text}`}>
            {value}
          </div>
          <div className="text-[9px] text-consul-muted font-mono">{subtitle}</div>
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
