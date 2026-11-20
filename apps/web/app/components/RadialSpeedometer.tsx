'use client';

import React from 'react';

interface RadialSpeedometerProps {
  value: number;
  max?: number;
  title: string;
  formattedValue: string;
  subtitle?: string;
  statusLabel?: string;
  categoryLabels?: { label: string; dotColor: string }[];
}

export default function RadialSpeedometer({
  value,
  max = 100,
  title,
  formattedValue,
  subtitle = 'Solvency Threshold Safe',
  statusLabel = 'View Detail →',
  categoryLabels = [
    { label: 'Uncapped SAFE', dotColor: 'bg-consul-attested' },
    { label: 'MFN Rights', dotColor: 'bg-consul-agent' },
  ],
}: RadialSpeedometerProps) {
  // Generate 32 radial tick marks around an arc of 240 degrees (from 150 deg to 390 deg)
  const totalTicks = 34;
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  const activeTicksCount = Math.round((percentage / 100) * totalTicks);

  return (
    <div className="obsidian-card rounded-2xl p-6 flex flex-col items-center justify-between relative overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-consul-attested/5 rounded-full blur-2xl pointer-events-none" />

      {/* Top Header */}
      <div className="w-full flex items-center justify-between text-xs text-consul-secondary mb-2 font-medium">
        <span className="uppercase tracking-wider text-[11px] font-semibold text-consul-secondary">{title}</span>
        <span className="px-2 py-0.5 rounded-full bg-consul-settled/10 border border-consul-settled/40 text-consul-settled font-mono text-[10px]">
          {percentage.toFixed(0)}% Solvency
        </span>
      </div>

      {/* Radial Speedometer Dial */}
      <div className="relative w-48 h-44 flex items-center justify-center my-1">
        <svg viewBox="0 0 200 180" className="w-full h-full">
          {Array.from({ length: totalTicks }).map((_, i) => {
            // Arc covers 240 degrees: from -210 deg (bottom left) to 30 deg (bottom right)
            const angle = -210 + (i / (totalTicks - 1)) * 240;
            const rad = (angle * Math.PI) / 180;
            const rInner = 68;
            const rOuter = 82;
            const x1 = 100 + rInner * Math.cos(rad);
            const y1 = 100 + rInner * Math.sin(rad);
            const x2 = 100 + rOuter * Math.cos(rad);
            const y2 = 100 + rOuter * Math.sin(rad);

            const isActive = i < activeTicksCount;
            // Gradient color interpolation based on active progress
            const strokeColor = isActive
              ? i > totalTicks * 0.75
                ? '#10b981' // Green
                : i > totalTicks * 0.4
                ? '#22d3ee' // Cyan
                : '#818cf8' // Indigo
              : 'rgba(255, 255, 255, 0.08)';

            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={strokeColor}
                strokeWidth={isActive ? '3' : '2'}
                strokeLinecap="round"
                className="transition-all duration-300"
              />
            );
          })}
        </svg>

        {/* Center Readout (Matching Efferd Sample 4) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center mt-3">
          <div className="w-8 h-8 rounded-full bg-consul-panel/90 border border-consul-hairline flex items-center justify-center mb-1 shadow-inner">
            <span className="w-2 h-2 rounded-full bg-consul-attested animate-pulse" />
          </div>
          <div className="text-[10px] text-consul-secondary uppercase tracking-widest font-mono">Runway Solvency</div>
          <div className="text-xl font-bold font-mono tracking-tight text-consul-ink">{formattedValue}</div>
          <div className="text-[10px] text-consul-muted mt-0.5">{subtitle}</div>
        </div>
      </div>

      {/* Category Dots */}
      <div className="w-full flex items-center justify-center gap-4 text-[11px] text-consul-secondary pt-2 border-t border-consul-hairline">
        {categoryLabels.map((cat, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${cat.dotColor}`} />
            <span>{cat.label}</span>
          </div>
        ))}
      </div>

      {/* Action link */}
      <button className="mt-3 text-xs text-consul-attested hover:text-consul-attested font-medium flex items-center gap-1 transition">
        {statusLabel}
      </button>
    </div>
  );
}
