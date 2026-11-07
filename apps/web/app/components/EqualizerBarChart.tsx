'use client';

import React from 'react';

interface EqualizerBarChartProps {
  title?: string;
  totalCount?: string;
  totalLabel?: string;
  percentage?: number;
  barCount?: number;
  activeBarIndex?: number;
}

export default function EqualizerBarChart({
  title = 'Active Autonomous Agents Capacity',
  totalCount = '2,540',
  totalLabel = 'Tasks Processed',
  percentage = 78,
  barCount = 28,
}: EqualizerBarChartProps) {
  // Compute how many bars are "filled" up to percentage
  const filledBars = Math.round((percentage / 100) * barCount);

  return (
    <div className="obsidian-card rounded-2xl p-6 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-medium uppercase tracking-wider text-[11px]">{title}</span>
          <span className="text-emerald-400 font-mono font-bold">{percentage}% Capacity</span>
        </div>
        <div className="flex items-baseline gap-2 mt-2">
          <span className="text-3xl font-extrabold font-mono text-white tracking-tight">{totalCount}</span>
          <span className="text-xs text-slate-400">{totalLabel}</span>
        </div>
      </div>

      {/* Segmented Equalizer Bars (Sample 4 Matching) */}
      <div className="my-5">
        <div className="flex items-end justify-between gap-1 h-16 px-1">
          {Array.from({ length: barCount }).map((_, idx) => {
            // Dynamic bar height curve: pseudo-random wave pattern for aesthetic telemetry
            const heightMultiplier = Math.sin((idx / barCount) * Math.PI) * 0.6 + 0.4;
            const barHeight = Math.round(heightMultiplier * 100);
            const isFilled = idx < filledBars;

            return (
              <div
                key={idx}
                className="flex-1 flex flex-col justify-end items-center h-full group cursor-pointer"
              >
                <div
                  style={{ height: `${barHeight}%` }}
                  className={`w-full rounded-sm transition-all duration-300 ${
                    isFilled
                      ? 'bg-gradient-to-t from-cyan-600 to-cyan-400 shadow-sm shadow-cyan-500/20 group-hover:from-cyan-400 group-hover:to-white'
                      : 'bg-slate-800/80 group-hover:bg-slate-700'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mt-2 pt-2 border-t border-slate-800/60">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-slate-400">Autonomous</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-slate-700" />
              <span className="text-slate-500">Reserved</span>
            </span>
          </div>
          <span>Refreshed 2m ago</span>
        </div>
      </div>

      {/* Bottom Summary Pill */}
      <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-400">Peak Orchestration Velocity</span>
        <span className="font-mono text-cyan-400 font-semibold">14.2 req/sec</span>
      </div>
    </div>
  );
}
