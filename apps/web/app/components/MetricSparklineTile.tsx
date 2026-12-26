'use client';

import React from 'react';

interface MetricSparklineTileProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtitle?: string;
  theme: 'gold' | 'emerald' | 'purple' | 'cyan';
  trendDirection?: 'up' | 'down';
}

export default function MetricSparklineTile({
  icon,
  label,
  value,
  subtitle = 'vs trailing 30d baseline',
  theme = 'emerald',
}: MetricSparklineTileProps) {
  // CDS dataviz rule: tile accents differentiate on the neutral ramp + agent
  // ink; reserved lifecycle hues are never borrowed for metric decoration
  const themeStyles = {
    gold: {
      border: 'border-consul-hairline',
      bg: 'bg-consul-panel',
      text: 'text-consul-secondary',
      stroke: 'var(--consul-muted)',
      iconBg: 'bg-consul-raised text-consul-muted border-consul-hairline',
    },
    emerald: {
      border: 'border-consul-hairline',
      bg: 'bg-consul-panel',
      text: 'text-consul-ink',
      stroke: 'var(--consul-secondary)',
      iconBg: 'bg-consul-raised text-consul-secondary border-consul-hairline',
    },
    purple: {
      border: 'border-consul-agent/30',
      bg: 'bg-consul-agent/10',
      text: 'text-consul-agent',
      stroke: 'var(--consul-agent)',
      iconBg: 'bg-consul-agent/20 text-consul-agent border-consul-agent/40',
    },
    cyan: {
      border: 'border-consul-hairline',
      bg: 'bg-consul-panel',
      text: 'text-consul-ink',
      stroke: 'var(--consul-ink)',
      iconBg: 'bg-consul-raised text-consul-ink border-consul-hairline',
    },
  }[theme];

  return (
    <div className={`consul-card rounded-2xl p-4 flex items-center justify-between border ${themeStyles.border} ${themeStyles.bg}`}>
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border ${themeStyles.iconBg} shadow-inner`}>
          {icon}
        </div>
        <div>
          <div className="text-[12px] font-medium text-consul-secondary">{label}</div>
          <div className={`text-base font-extrabold font-mono ${themeStyles.text}`}>
            {value}
          </div>
          <div className="text-[12px] text-consul-muted font-mono">{subtitle}</div>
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
