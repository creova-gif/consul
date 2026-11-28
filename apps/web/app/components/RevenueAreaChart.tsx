'use client';

import React, { useState } from 'react';
import { TrendingUp, Calendar, ChevronDown } from 'lucide-react';

interface DataPoint {
  date: string;
  shortDate: string;
  value: number; // e.g. 92
  burn: number; // e.g. 38
}

const DEFAULT_SERIES: DataPoint[] = [
  { date: 'Sun, Apr 11', shortDate: 'Apr 11', value: 45, burn: 32 },
  { date: 'Sat, Apr 17', shortDate: 'Apr 17', value: 58, burn: 35 },
  { date: 'Thu, Apr 22', shortDate: 'Apr 22', value: 64, burn: 34 },
  { date: 'Wed, Apr 28', shortDate: 'Apr 28', value: 76, burn: 36 },
  { date: 'Tue, May 4', shortDate: 'May 4', value: 84, burn: 37 },
  { date: 'Sun, May 10', shortDate: 'May 10', value: 92, burn: 38 },
];

export default function RevenueAreaChart() {
  const [hoveredIdx, setHoveredIdx] = useState<number>(DEFAULT_SERIES.length - 1);
  const activePoint = DEFAULT_SERIES[hoveredIdx];

  // SVG dimensions
  const width = 640;
  const height = 180;
  const paddingX = 40;
  const paddingY = 20;

  // Build SVG path coordinates
  const points = DEFAULT_SERIES.map((d, i) => {
    const x = paddingX + (i / (DEFAULT_SERIES.length - 1)) * (width - paddingX * 2);
    const y = height - paddingY - (d.value / 100) * (height - paddingY * 2);
    return { x, y, data: d };
  });

  const pathD = points.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    // Bezier control points for smooth curvature
    const prev = points[i - 1];
    const cx1 = prev.x + (p.x - prev.x) / 2;
    const cy1 = prev.y;
    const cx2 = prev.x + (p.x - prev.x) / 2;
    const cy2 = p.y;
    return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p.x} ${p.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  return (
    <div className="obsidian-card rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
      {/* Top Header Metrics (Sample 4 Matching) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-3xl font-black font-mono text-consul-ink tracking-tight">
              ${activePoint.value}K
            </span>
            <span className="px-2 py-0.5 rounded-full bg-consul-panel border border-consul-hairline text-consul-secondary font-mono text-xs flex items-center gap-1 font-bold">
              <TrendingUp className="w-3 h-3" /> +27.4% vs trailing 30d
            </span>
          </div>
          <div className="text-xs text-consul-secondary mt-1">
            Monthly Recurring Revenue & Capital Solvency Velocity
          </div>
        </div>

        {/* Date Filter & Tooling */}
        <div className="flex items-center gap-2">
          <button className="px-3 py-1.5 rounded-xl bg-consul-panel border border-consul-hairline text-consul-secondary hover:text-consul-ink text-xs font-medium flex items-center gap-2 transition">
            <Calendar className="w-3.5 h-3.5 text-consul-muted" />
            <span>Apr 16 - May 15, 2026</span>
            <ChevronDown className="w-3 h-3 text-consul-muted" />
          </button>
        </div>
      </div>

      {/* Area Chart Container */}
      <div className="relative w-full my-2">
        {/* Floating Tooltip Pill (Sample 4) */}
        {activePoint && (
          <div
            className="absolute z-20 -top-2 bg-consul-void border border-consul-hairline rounded-xl px-3 py-1.5 shadow-xl text-xs pointer-events-none transition-all duration-200"
            style={{
              left: `${(hoveredIdx / (DEFAULT_SERIES.length - 1)) * 80 + 10}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <div className="text-[10px] text-consul-secondary font-mono">{activePoint.date}</div>
            <div className="flex items-center gap-2 mt-0.5 font-mono">
              <span className="text-consul-ink font-bold">MRR: ${activePoint.value}K</span>
              <span className="text-consul-muted">|</span>
              <span className="text-consul-secondary">Burn: ${activePoint.burn}K</span>
            </div>
          </div>
        )}

        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
          <defs>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C9CBD4" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#C9CBD4" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {[20, 50, 80, 110, 140].map((y, i) => (
            <line
              key={i}
              x1={paddingX}
              y1={y}
              x2={width - paddingX}
              y2={y}
              stroke="rgba(255, 255, 255, 0.05)"
              strokeDasharray="4 4"
            />
          ))}

          {/* Shaded Area */}
          <path d={areaD} fill="url(#revenueGrad)" />

          {/* Smooth Line */}
          <path d={pathD} fill="none" stroke="var(--consul-secondary)" strokeWidth="2.5" />

          {/* Interactive Data Nodes */}
          {points.map((p, i) => {
            const isHovered = i === hoveredIdx;
            return (
              <g
                key={i}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onClick={() => setHoveredIdx(i)}
              >
                {/* Hit target */}
                <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                {isHovered && (
                  <circle cx={p.x} cy={p.y} r="7" fill="none" stroke="var(--consul-secondary)" opacity="0.4" />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? '5' : '3.5'}
                  fill={isHovered ? 'var(--consul-secondary)' : 'var(--consul-void)'}
                  stroke="var(--consul-secondary)"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        {/* Timeline Bottom Axis Labels */}
        <div className="flex items-center justify-between px-6 pt-1 text-[11px] text-consul-muted font-mono">
          {DEFAULT_SERIES.map((d, i) => (
            <button
              key={i}
              onClick={() => setHoveredIdx(i)}
              className={`hover:text-consul-ink transition ${
                i === hoveredIdx ? 'text-consul-ink font-bold' : ''
              }`}
            >
              {d.shortDate}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
