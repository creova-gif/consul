'use client';

import React, { useState } from 'react';
import {
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Layers,
  ShieldCheck
} from 'lucide-react';

interface NodeItem {
  id: string;
  role: string;
  title: string;
  status: 'COMPLETED' | 'RUNNING' | 'PENDING';
  assignedAgent: string;
  x: number;
  y: number;
  inputs: string[];
  outputs: string[];
  tags: string[];
  metric?: string;
}

// Board 06: agents render as deterministic two-letter monogram sigils — never faces or emoji
function sigil(role: string): string {
  const words = role.split(/\s+/).filter(Boolean);
  const letters = words.length > 1
    ? words[0][0] + words[words.length - 1][0]
    : role.slice(0, 2);
  return letters.toUpperCase();
}

export default function NodeGraphCanvas() {
  const [activeStep, setActiveStep] = useState(2);
  const [isSimulating, setIsSimulating] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const nodes: NodeItem[] = [
    {
      id: 'node-1',
      role: 'Chief of Staff',
      title: 'Strategic Goal Decomposition',
      status: 'COMPLETED',
      assignedAgent: 'AutonomousResolverAgent',
      x: 40,
      y: 120,
      inputs: ['Founder Objective'],
      outputs: ['DAG Spec', 'Markdown Roles'],
      tags: ['Git-Backed', 'Markdown'],
      metric: '6 Sub-Tasks',
    },
    {
      id: 'node-2',
      role: 'Red-Team Auditor',
      title: 'Customer Discovery & Mom Test',
      status: activeStep >= 2 ? 'RUNNING' : 'PENDING',
      assignedAgent: 'CustomerDiscoveryValidatorAgent',
      x: 340,
      y: 40,
      inputs: ['DAG Spec'],
      outputs: ['Validation Score', 'Falsification Log'],
      tags: ['Adversarial', 'Mom Test'],
      metric: '88/100 PMF',
    },
    {
      id: 'node-3',
      role: 'Fractional CFO',
      title: 'Cap Table Dilution & Post-Money SAFE',
      status: activeStep >= 3 ? 'COMPLETED' : 'PENDING',
      assignedAgent: 'CapTableSimulator',
      x: 340,
      y: 220,
      inputs: ['DAG Spec'],
      outputs: ['Cap Table JSON', 'IRS 83(b) Proof'],
      tags: ['Dual-Sig', 'YC SAFE'],
      metric: '$350k Cap',
    },
    {
      id: 'node-4',
      role: 'Lead Architect',
      title: 'GCP Cloud Run & Postgres Engine',
      status: activeStep >= 4 ? 'RUNNING' : 'PENDING',
      assignedAgent: 'EngineeringLeadAgent',
      x: 650,
      y: 130,
      inputs: ['Validation Score', 'Cap Table JSON'],
      outputs: ['Live Microservice', 'API Attestation'],
      tags: ['Production', 'Cloud Run'],
      metric: '99.98% SLA',
    },
  ];

  const handleRunDag = () => {
    setIsSimulating(true);
    let step = 1;
    const interval = setInterval(() => {
      step += 1;
      setActiveStep(step);
      if (step >= 4) {
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 1200);
  };

  return (
    <div className="relative w-full rounded-3xl border border-consul-hairline bg-consul-void overflow-hidden">
      {/* Top Canvas Header Bar */}
      <div className="px-6 py-4 border-b border-consul-hairline bg-consul-void flex flex-wrap items-center justify-between gap-4 z-20 relative">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-consul-agent/10 border border-consul-agent/40 text-consul-agent">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-consul-ink tracking-tight">Workforce Execution DAG</h2>
              <span className="px-2 py-0.5 rounded-sm border border-dashed border-consul-muted text-consul-muted font-mono text-[10px]">
                [SIMULATED] deterministic preview
              </span>
            </div>
            <p className="text-xs text-consul-secondary">
              Garry Tan "Workforce Made of Markdown" orchestration engine
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={handleRunDag}
            disabled={isSimulating}
            className="px-4 py-2 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink font-bold transition flex items-center gap-2 disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
            <span>{isSimulating ? 'Simulating...' : 'Simulate DAG'}</span>
          </button>
          <button
            onClick={() => { setActiveStep(1); }}
            className="p-2 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink transition"
            title="Reset Graph"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Interactive Canvas Area (Samples 2 & 3 Inspired) */}
      <div
        className="w-full h-[480px] bg-dot-grid relative overflow-hidden"
        style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}
      >
        {/* DAG edges — static hairline dash; indigo flow only on the in-flight edge
            while a simulated run is playing (board 06: pulse only while a run is live) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          {[
            { d: 'M 260 160 C 290 160, 310 90, 340 90', step: 2 },
            { d: 'M 260 180 C 290 180, 310 270, 340 270', step: 3 },
            { d: 'M 560 90 C 600 90, 610 170, 650 170', step: 4 },
            { d: 'M 560 270 C 600 270, 610 190, 650 190', step: 4 },
          ].map((edge, i) => {
            const isLive = isSimulating && activeStep === edge.step;
            return (
              <path
                key={i}
                d={edge.d}
                fill="none"
                stroke={isLive ? 'var(--consul-agent)' : 'var(--consul-hairline)'}
                strokeWidth="2.5"
                className={isLive ? 'laser-line laser-line--live' : 'laser-line'}
              />
            );
          })}
        </svg>

        {/* Render Node Cards */}
        {nodes.map((node) => {
          const isDone = node.status === 'COMPLETED';
          const isRunning = node.status === 'RUNNING';

          return (
            <div
              key={node.id}
              className={`absolute z-10 w-56 obsidian-card rounded-2xl p-4 border transition-all duration-300 ${
                isRunning
                  ? 'border-consul-agent/80 ring-1 ring-consul-agent/50'
                  : isDone
                  ? 'border-consul-settled/50'
                  : 'border-consul-hairline opacity-70'
              }`}
              style={{ left: `${node.x}px`, top: `${node.y}px` }}
            >
              {/* Port dots — indigo hairline: agent identity, not state */}
              <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-consul-panel border-2 border-consul-agent" />
              <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-consul-panel border-2 border-consul-agent" />

              {/* Node Header */}
              <div className="flex items-center justify-between pb-2 border-b border-consul-hairline text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-6 h-6 rounded-sm border border-consul-agent/60 bg-consul-agent/10 text-consul-agent font-mono text-[10px] flex items-center justify-center">
                    {sigil(node.role)}
                  </span>
                  <span className="font-semibold text-consul-ink">{node.role}</span>
                </div>
                <span
                  className={`text-[9px] font-mono px-2 py-0.5 rounded-full ${
                    isDone
                      ? 'bg-consul-settled/10 text-consul-settled border border-consul-settled/40'
                      : isRunning
                      ? 'bg-consul-agent/10 text-consul-agent border border-consul-agent/60 animate-pulse'
                      : 'bg-consul-pending/10 text-consul-pending border border-consul-pending/40'
                  }`}
                >
                  {node.status}
                </span>
              </div>

              {/* Node Title & Detail */}
              <div className="py-2.5">
                <div className="text-xs font-bold text-consul-ink tracking-tight leading-snug">
                  {node.title}
                </div>
                <div className="text-[10px] text-consul-secondary font-mono mt-1">
                  {node.assignedAgent}
                </div>
              </div>

              {/* Metric & Tags — simulated values stay neutral; attested is reserved */}
              <div className="pt-2 border-t border-consul-hairline flex items-center justify-between text-[10px]">
                <span className="font-mono text-consul-secondary font-bold bg-consul-panel px-1.5 py-0.5 rounded border border-consul-hairline">
                  {node.metric}
                </span>
                <div className="flex gap-1">
                  {node.tags.map((t, i) => (
                    <span key={i} className="text-consul-muted bg-consul-panel px-1.5 py-0.5 rounded text-[9px]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* Compliance widget — deterministic sample, not live audit state */}
        <div className="absolute right-6 bottom-6 z-20 w-48 obsidian-card rounded-2xl p-3.5 border border-dashed border-consul-muted hidden md:block">
          <div className="flex items-center justify-between text-xs text-consul-secondary pb-2 border-b border-consul-hairline">
            <span className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-consul-secondary" />
              Compliance Audit
            </span>
            <span className="font-mono text-consul-muted text-[9px]">[SIMULATED]</span>
          </div>

          {/* Wireframe mesh — neutral ramp, decorative only */}
          <div className="relative h-20 my-2 flex items-center justify-center">
            <svg viewBox="0 0 120 70" className="w-full h-full opacity-70">
              <path d="M 10 40 L 60 15 L 110 40 L 60 65 Z" fill="none" stroke="var(--consul-hairline)" strokeWidth="1" />
              <path d="M 20 40 L 60 20 L 100 40 L 60 60 Z" fill="none" stroke="var(--consul-agent)" strokeOpacity="0.5" strokeWidth="1" strokeDasharray="2,2" />
              <path d="M 30 40 L 60 25 L 90 40 L 60 55 Z" fill="none" stroke="var(--consul-muted)" strokeWidth="1" />
              <circle cx="60" cy="15" r="2.5" fill="var(--consul-secondary)" />
            </svg>
          </div>

          <div className="text-[10px] text-consul-muted leading-tight">
            Covenant-coverage visualization — deterministic sample
          </div>
        </div>
      </div>

      {/* Floating Glass Pill Toolbar (Exact match from Samples 2 & 3) */}
      <div className="px-6 py-3 border-t border-consul-hairline bg-consul-void backdrop-blur-md flex items-center justify-between text-xs text-consul-secondary">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoomLevel((z) => Math.min(1.4, z + 0.1))}
            className="p-1.5 rounded-lg bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.7, z - 0.1))}
            className="p-1.5 rounded-lg bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] text-consul-muted ml-1">
            {Math.round(zoomLevel * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-consul-agent" />
            <span>4 roles — deterministic preview</span>
          </span>
          <span className="hidden sm:inline text-consul-muted">|</span>
          <span className="hidden sm:inline font-mono text-consul-muted">Auto-save: .consul/workforce.md</span>
        </div>
      </div>
    </div>
  );
}
