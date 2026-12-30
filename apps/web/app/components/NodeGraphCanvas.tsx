'use client';

import React, { useEffect, useRef, useState } from 'react';
import ConsulIcon from '../components/cds/Icon';


export interface DagStep {
  role: string;
  skill: string;
  deliverable: string;
}

interface NodeGraphCanvasProps {
  steps?: DagStep[];
  goal?: string;
  runSignal?: number;
}

// Fallback graph for surfaces that don't pass archetype steps (e.g. workforce).
const DEFAULT_STEPS: DagStep[] = [
  { role: 'Chief of Staff', skill: 'resolver.md', deliverable: 'Strategic Goal Decomposition → DAG Spec + Markdown Roles' },
  { role: 'Red-Team Auditor', skill: 'customer-discovery.md', deliverable: 'Customer Discovery & Mom Test — Validation Score + Falsification Log' },
  { role: 'Fractional CFO', skill: 'cfo-treasury.md', deliverable: 'Cap Table Dilution & Post-Money SAFE — Cap Table JSON + IRS 83(b) Proof' },
  { role: 'Lead Architect', skill: 'engineering-lead.md', deliverable: 'GCP Cloud Run & Postgres Engine — Live Microservice + API Attestation' },
];

const POSITIONS = [
  { x: 40, y: 120 },
  { x: 340, y: 40 },
  { x: 340, y: 220 },
  { x: 650, y: 130 },
];

// Board 06: agents render as deterministic two-letter monogram sigils — never faces or emoji
function sigil(role: string): string {
  const words = role.split(/\s+/).filter(Boolean);
  const letters = words.length > 1
    ? words[0][0] + words[words.length - 1][0]
    : role.slice(0, 2);
  return letters.toUpperCase();
}

type NodeStatus = 'DONE' | 'RUNNING' | 'PENDING';

export default function NodeGraphCanvas({ steps = DEFAULT_STEPS, goal, runSignal = 0 }: NodeGraphCanvasProps) {
  // activeStep = number of completed nodes. Nothing claims RUNNING until a run starts.
  const [activeStep, setActiveStep] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  };

  const runDag = () => {
    clearTimers();
    setIsSimulating(true);
    setActiveStep(0);
    for (let i = 0; i <= steps.length; i += 1) {
      timersRef.current.push(window.setTimeout(() => setActiveStep(i), i * 900));
    }
    timersRef.current.push(
      window.setTimeout(() => setIsSimulating(false), steps.length * 900 + 50)
    );
  };

  const resetDag = () => {
    clearTimers();
    setActiveStep(0);
    setIsSimulating(false);
  };

  // Parent sandbox "Decompose & Execute" drives this canvas too — one run state.
  useEffect(() => {
    if (runSignal > 0) runDag();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runSignal]);

  useEffect(() => clearTimers, []);

  const nodeCount = Math.min(steps.length, POSITIONS.length);
  const nodes = steps.slice(0, nodeCount).map((step, i) => {
    const pos = POSITIONS[i];
    const status: NodeStatus =
      i < activeStep ? 'DONE' : isSimulating && i === activeStep ? 'RUNNING' : 'PENDING';
    return {
      id: `node-${i + 1}`,
      role: step.role,
      title: step.deliverable,
      agent: step.skill,
      status,
      x: pos.x,
      y: pos.y,
    };
  });

  return (
    <div className="relative w-full">
      {/* Top Canvas Header Bar */}
      <div className="px-6 py-4 border-b border-consul-hairline bg-consul-void flex flex-wrap items-center justify-between gap-4 z-20 relative">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-consul-agent/10 border border-consul-agent/40 text-consul-agent shrink-0">
            <ConsulIcon name="layers" className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-consul-ink">Workforce Execution DAG</h2>
              <span className="cds-tag cds-tag--simulated">SIMULATED · deterministic preview</span>
            </div>
            <p className="text-xs text-consul-secondary truncate">
              {goal ? `Objective: ${goal}` : 'Garry Tan "Workforce Made of Markdown" orchestration engine'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={runDag}
            disabled={isSimulating}
            className="px-4 py-2 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink font-bold transition flex items-center gap-2 disabled:opacity-50"
          >
            <ConsulIcon name="play" className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
            <span>{isSimulating ? 'Simulating...' : 'Simulate DAG'}</span>
          </button>
          <button
            onClick={resetDag}
            className="p-2 rounded-xl bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary hover:text-consul-ink transition"
            title="Reset Graph"
            aria-label="Reset graph"
          >
            <ConsulIcon name="rotate-ccw" className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas area — scrolls both axes so zoom never clips nodes out of reach */}
      <div className="overflow-auto max-h-[560px]">
      <div
        className="w-full min-w-[900px] h-[480px] bg-dot-grid relative"
        style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}
      >
        {/* DAG edges — static hairline dash; indigo flow only on the in-flight edge
            while a simulated run is playing (board 06: pulse only while a run is live) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          {[
            { d: 'M 260 160 C 290 160, 310 90, 340 90', step: 1 },
            { d: 'M 260 180 C 290 180, 310 270, 340 270', step: 2 },
            { d: 'M 560 90 C 600 90, 610 170, 650 170', step: 3 },
            { d: 'M 560 270 C 600 270, 610 190, 650 190', step: 3 },
          ].map((edge, i) => {
            const isLive = isSimulating && activeStep === edge.step;
            return (
              <path
                key={i}
                d={edge.d}
                fill="none"
                stroke={isLive ? 'var(--consul-agent)' : 'var(--consul-hairline)'}
                strokeWidth="2.5"
                className={isLive ? 'edge-flow edge-flow--live' : 'edge-flow'}
              />
            );
          })}
        </svg>

        {/* Render Node Cards */}
        {nodes.map((node) => {
          const isDone = node.status === 'DONE';
          const isRunning = node.status === 'RUNNING';

          return (
            <div
              key={node.id}
              className={`absolute z-10 w-56 consul-card rounded-2xl p-4 border transition-all duration-300 ${
                isRunning
                  ? 'border-consul-agent/80 ring-1 ring-consul-agent/50'
                  : isDone
                  ? 'border-consul-settled/50'
                  : 'border-consul-hairline'
              }`}
              style={{ left: `${node.x}px`, top: `${node.y}px` }}
            >
              {/* Port dots — indigo hairline: agent identity, not state */}
              <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-consul-panel border-2 border-consul-agent" />
              <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-consul-panel border-2 border-consul-agent" />

              {/* Node Header */}
              <div className="flex items-center justify-between pb-2 border-b border-consul-hairline text-xs gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-6 h-6 rounded-md border border-consul-agent/60 bg-consul-agent/10 flex items-center justify-center text-consul-agent font-mono text-[12px] shrink-0">
                    {sigil(node.role)}
                  </span>
                  <span className="font-semibold text-consul-ink truncate">{node.role}</span>
                </div>
                <span
                  className={`shrink-0 ${
                    isDone
                      ? 'cds-tag cds-tag--settled'
                      : isRunning
                      ? 'cds-tag cds-tag--agent animate-pulse'
                      : 'cds-tag cds-tag--pending'
                  }`}
                >
                  {node.status}
                </span>
              </div>

              {/* Node Title & Skill */}
              <div className="py-2.5">
                <div className="text-xs font-bold text-consul-ink leading-snug line-clamp-3">
                  {node.title}
                </div>
                <div className="text-[12px] text-consul-secondary font-mono mt-1 truncate">
                  {node.agent}
                </div>
              </div>

              {/* Provenance tags — markdown workforce, git-backed */}
              <div className="pt-2 border-t border-consul-hairline flex items-center justify-between text-[12px]">
                <span className="font-mono text-consul-secondary bg-consul-panel px-1.5 py-0.5 rounded border border-consul-hairline">
                  markdown://{node.agent}
                </span>
                <div className="flex gap-1">
                  {['Git-Backed', 'Markdown'].map((t) => (
                    <span key={t} className="text-consul-muted bg-consul-panel px-1.5 py-0.5 rounded text-[12px]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* Compliance widget — deterministic sample, not live audit state */}
        <div className="absolute right-6 bottom-6 z-20 w-48 consul-card rounded-2xl p-3.5 border border-dashed border-consul-muted hidden md:block">
          <div className="flex items-center justify-between text-xs text-consul-secondary pb-2 border-b border-consul-hairline gap-2">
            <span className="font-bold flex items-center gap-1.5 shrink-0">
              <ConsulIcon name="shield-check" className="w-3.5 h-3.5 text-consul-secondary" />
              Compliance Audit
            </span>
            <span className="cds-tag cds-tag--simulated shrink-0">SIMULATED</span>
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

          <div className="text-[12px] text-consul-muted leading-snug">
            Covenant-coverage visualization — deterministic sample
          </div>
        </div>
      </div>
      </div>

      {/* Floating toolbar */}
      <div className="px-6 py-3 border-t border-consul-hairline bg-consul-void flex items-center justify-between text-xs text-consul-secondary">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoomLevel((z) => Math.min(1.4, z + 0.1))}
            className="p-1.5 rounded-lg bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary"
            title="Zoom In"
            aria-label="Zoom in"
          >
            <ConsulIcon name="zoom-in" className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.7, z - 0.1))}
            className="p-1.5 rounded-lg bg-consul-panel hover:bg-consul-raised border border-consul-hairline text-consul-secondary"
            title="Zoom Out"
            aria-label="Zoom out"
          >
            <ConsulIcon name="zoom-out" className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[12px] text-consul-muted ml-1">
            {Math.round(zoomLevel * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-3 text-[12px]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2" />
            <span>{nodeCount} roles — deterministic preview</span>
          </span>
          <span className="hidden sm:inline text-consul-muted">|</span>
          <span className="hidden sm:inline font-mono text-consul-muted">Auto-save: .consul/workforce.md</span>
        </div>
      </div>
    </div>
  );
}
