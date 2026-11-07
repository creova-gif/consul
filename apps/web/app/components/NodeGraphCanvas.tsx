'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  CheckCircle2,
  Cpu,
  Layers,
  ShieldCheck,
  FileText,
  Activity,
  Flame,
  User,
  Sliders,
  Share2
} from 'lucide-react';

interface NodeItem {
  id: string;
  role: string;
  title: string;
  status: 'COMPLETED' | 'RUNNING' | 'PENDING';
  assignedAgent: string;
  agentAvatar: string;
  x: number;
  y: number;
  inputs: string[];
  outputs: string[];
  tags: string[];
  metric?: string;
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
      agentAvatar: '👔',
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
      agentAvatar: '🔥',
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
      agentAvatar: '📊',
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
      agentAvatar: '⚡',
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
    <div className="relative w-full rounded-3xl border border-slate-800 bg-[#07090e] overflow-hidden shadow-2xl">
      {/* Top Canvas Header Bar */}
      <div className="px-6 py-4 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 z-20 relative">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-950/70 border border-indigo-800/60 text-indigo-400">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white tracking-tight">Workforce Execution DAG</h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 font-mono text-[10px]">
                ● Live Reactive Graph
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Garry Tan "Workforce Made of Markdown" orchestration engine
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={handleRunDag}
            disabled={isSimulating}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 font-bold transition flex items-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
            <span>{isSimulating ? 'Executing Graph...' : 'Execute DAG'}</span>
          </button>
          <button
            onClick={() => { setActiveStep(1); }}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition"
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
        {/* SVG Laser Connecting Lines (Samples 2 & 3) */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          <defs>
            <linearGradient id="laserGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="laserGradGreen" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          {/* Node 1 to Node 2 (Top Branch) */}
          <path
            d="M 260 160 C 290 160, 310 90, 340 90"
            fill="none"
            stroke="url(#laserGradGreen)"
            strokeWidth="2.5"
            className="laser-line"
          />

          {/* Node 1 to Node 3 (Bottom Branch) */}
          <path
            d="M 260 180 C 290 180, 310 270, 340 270"
            fill="none"
            stroke="url(#laserGrad)"
            strokeWidth="2.5"
            className="laser-line"
          />

          {/* Node 2 to Node 4 */}
          <path
            d="M 560 90 C 600 90, 610 170, 650 170"
            fill="none"
            stroke="url(#laserGradGreen)"
            strokeWidth="2.5"
            className="laser-line"
          />

          {/* Node 3 to Node 4 */}
          <path
            d="M 560 270 C 600 270, 610 190, 650 190"
            fill="none"
            stroke="url(#laserGrad)"
            strokeWidth="2.5"
            className="laser-line"
          />
        </svg>

        {/* Collaborative Multi-Agent Live Cursors (Exact match from Sample 2) */}
        {/* Cursor: Paul (CFO) */}
        <div
          className="absolute z-20 flex items-center gap-1.5 pointer-events-none transition-all duration-700"
          style={{ left: '460px', top: '300px' }}
        >
          <svg className="w-4 h-4 text-amber-400 fill-current drop-shadow-md" viewBox="0 0 24 24">
            <path d="M0 0l7 20 4-7 8-3z" />
          </svg>
          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] shadow-lg">
            Paul (CFO Agent)
          </span>
        </div>

        {/* Cursor: Mario (Red Team) */}
        <div
          className="absolute z-20 flex items-center gap-1.5 pointer-events-none transition-all duration-700"
          style={{ left: '480px', top: '120px' }}
        >
          <svg className="w-4 h-4 text-rose-400 fill-current drop-shadow-md" viewBox="0 0 24 24">
            <path d="M0 0l7 20 4-7 8-3z" />
          </svg>
          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white font-bold text-[10px] shadow-lg">
            Mario (Red Team)
          </span>
        </div>

        {/* Cursor: Kate (Legal) */}
        <div
          className="absolute z-20 flex items-center gap-1.5 pointer-events-none transition-all duration-700"
          style={{ left: '720px', top: '220px' }}
        >
          <svg className="w-4 h-4 text-cyan-400 fill-current drop-shadow-md" viewBox="0 0 24 24">
            <path d="M0 0l7 20 4-7 8-3z" />
          </svg>
          <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 font-bold text-[10px] shadow-lg">
            Kate (Compliance)
          </span>
        </div>

        {/* Render Node Cards */}
        {nodes.map((node) => {
          const isDone = node.status === 'COMPLETED';
          const isRunning = node.status === 'RUNNING';

          return (
            <div
              key={node.id}
              className={`absolute z-10 w-56 obsidian-card rounded-2xl p-4 border transition-all duration-300 ${
                isRunning
                  ? 'border-cyan-400/80 shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400/50'
                  : isDone
                  ? 'border-emerald-500/50'
                  : 'border-slate-800/80 opacity-70'
              }`}
              style={{ left: `${node.x}px`, top: `${node.y}px` }}
            >
              {/* Port dots */}
              <div className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-slate-900 border-2 border-indigo-400" />
              <div className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-slate-900 border-2 border-cyan-400" />

              {/* Node Header */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800/70 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{node.agentAvatar}</span>
                  <span className="font-semibold text-slate-200">{node.role}</span>
                </div>
                <span
                  className={`text-[9px] font-mono px-2 py-0.5 rounded-full ${
                    isDone
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50'
                      : isRunning
                      ? 'bg-cyan-950 text-cyan-300 border border-cyan-700/60 animate-pulse'
                      : 'bg-slate-900 text-slate-500'
                  }`}
                >
                  {node.status}
                </span>
              </div>

              {/* Node Title & Detail */}
              <div className="py-2.5">
                <div className="text-xs font-bold text-white tracking-tight leading-snug">
                  {node.title}
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-1">
                  {node.assignedAgent}
                </div>
              </div>

              {/* Metric & Tags */}
              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px]">
                <span className="font-mono text-cyan-400 font-bold bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-900/60">
                  {node.metric}
                </span>
                <div className="flex gap-1">
                  {node.tags.map((t, i) => (
                    <span key={i} className="text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded text-[9px]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* Isometric 3D Compliance Audit Floating Widget (Sample 3 Inspired) */}
        <div className="absolute right-6 bottom-6 z-20 w-48 obsidian-card rounded-2xl p-3.5 border border-slate-800/90 shadow-2xl backdrop-blur-md hidden md:block">
          <div className="flex items-center justify-between text-xs text-slate-300 pb-2 border-b border-slate-800">
            <span className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Compliance Audit
            </span>
            <span className="font-mono text-emerald-400 text-[10px] font-bold">47%</span>
          </div>

          {/* 3D Wireframe Mesh Graphic */}
          <div className="relative h-20 my-2 flex items-center justify-center">
            <svg viewBox="0 0 120 70" className="w-full h-full opacity-70">
              {/* Isometric grid lines */}
              <path d="M 10 40 L 60 15 L 110 40 L 60 65 Z" fill="none" stroke="#22d3ee" strokeWidth="1" />
              <path d="M 20 40 L 60 20 L 100 40 L 60 60 Z" fill="none" stroke="#818cf8" strokeWidth="1" strokeDasharray="2,2" />
              <path d="M 30 40 L 60 25 L 90 40 L 60 55 Z" fill="none" stroke="#34d399" strokeWidth="1" />
              {/* Highlight Peak Node */}
              <circle cx="60" cy="15" r="3" fill="#34d399" className="animate-ping" />
              <circle cx="60" cy="15" r="2.5" fill="#34d399" />
            </svg>
          </div>

          <div className="text-[10px] text-slate-400 leading-tight">
            14 of 30 structural AfCFTA & Delaware covenants checked
          </div>
        </div>
      </div>

      {/* Floating Glass Pill Toolbar (Exact match from Samples 2 & 3) */}
      <div className="px-6 py-3 border-t border-slate-800/80 bg-slate-950/80 backdrop-blur-md flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoomLevel((z) => Math.min(1.4, z + 0.1))}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel((z) => Math.max(0.7, z - 0.1))}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-[11px] text-slate-500 ml-1">
            {Math.round(zoomLevel * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px]">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>4 Agents Synchronized</span>
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline font-mono text-slate-500">Auto-save: .consul/workforce.md</span>
        </div>
      </div>
    </div>
  );
}
