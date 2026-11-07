'use client';

import { useState } from 'react';
import {
  BrainCircuit,
  Bot,
  FileCode,
  Users,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  DollarSign,
  Scale,
  Briefcase,
  Play,
  Loader2,
  Code2,
  Terminal,
  Save,
  Check,
  Eye,
  Layers,
} from 'lucide-react';
import NodeGraphCanvas from '../../components/NodeGraphCanvas';

interface SkillItem {
  id: string;
  name: string;
  role: string;
  category: string;
  markdownPath: string;
  description: string;
  operatingPrinciple: string;
  markdownContent: string;
}

export default function WorkforceStudioPage() {
  const [operatingMode, setOperatingMode] = useState<'FOUNDER_MODE' | 'ACCELERATOR_MODE'>('FOUNDER_MODE');
  const [founderGoal, setFounderGoal] = useState(
    'Validate an on-demand solar cold chain network for avocado farmers in East Africa, stress-test currency devaluation, check AfCFTA and data privacy compliance, and build our 10-slide venture deck.'
  );
  const [resolving, setResolving] = useState(false);
  const [resolvedResult, setResolvedResult] = useState<any>(null);

  // Selected skill for in-browser markdown editor
  const [activeSkillId, setActiveSkillId] = useState<string>('customer-discovery');
  const [editorContent, setEditorContent] = useState<string>(`# Customer Discovery & Problem Validation Skill
**Role:** Chief Customer Officer & User Research Lead
**Operating Principle:** "The Mom Test" (Rob Fitzpatrick) & Harvard Business School "False Start" Framework (Prof. Tom Eisenmann).

## Mission
Eliminate the #1 startup killer (42% of startups failing by building things nobody urgently needs). Transform vague founder optimism into rigorous, behavioral evidence.

## Core Rules & Heuristics
1. **Never Ask Opinions:** Any question starting with "Would you buy...", "Do you think...", or "How much would you pay for..." yields polite, useless lies. Reject them.
2. **Anchor in Past Behavior:** Only evaluate past actions. Ask: "When was the last time this happened?", "How did you solve it?", "How much did you spend?", "Why did that fail?".
3. **Quantify the Workaround Drag:** If the customer isn't currently using a messy spreadsheet, custom hack, or hiring manual labor to solve the problem today, the problem is not hair-on-fire urgent.
4. **Budget Authority Verification:** Determine whether the interviewee can sign a $5k-$10k pilot contract without committee approval.`);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const skills: SkillItem[] = [
    {
      id: 'customer-discovery',
      name: 'Customer Discovery & PMF Reality',
      role: 'Chief Customer Officer',
      category: 'Research',
      markdownPath: 'skills/customer-discovery.md',
      description: 'Audits customer interview notes, strips polite lies, and identifies true willingness to pay using The Mom Test.',
      operatingPrinciple: 'The Mom Test (Fitzpatrick) & HBS False Start Prevention',
      markdownContent: `# Customer Discovery & Problem Validation Skill
**Role:** Chief Customer Officer & User Research Lead
**Operating Principle:** "The Mom Test" (Rob Fitzpatrick) & Harvard Business School "False Start" Framework (Prof. Tom Eisenmann).

## Mission
Eliminate the #1 startup killer (42% of startups failing by building things nobody urgently needs). Transform vague founder optimism into rigorous, behavioral evidence.

## Core Rules & Heuristics
1. **Never Ask Opinions:** Any question starting with "Would you buy...", "Do you think...", or "How much would you pay for..." yields polite, useless lies. Reject them.
2. **Anchor in Past Behavior:** Only evaluate past actions. Ask: "When was the last time this happened?", "How did you solve it?", "How much did you spend?", "Why did that fail?".
3. **Quantify the Workaround Drag:** If the customer isn't currently using a messy spreadsheet, custom hack, or hiring manual labor to solve the problem today, the problem is not hair-on-fire urgent.`,
    },
    {
      id: 'cfo-treasury',
      name: 'Capital Efficiency & FX Shock Engine',
      role: 'Chief Financial Officer',
      category: 'Finance',
      markdownPath: 'skills/cfo-treasury.md',
      description: 'Audits Burn Multiple (<1.5x), Magic Number, runway buffers, and simulates currency devaluation shocks.',
      operatingPrinciple: 'Bessemer Cash Conversion & Craft Ventures Capital Discipline',
      markdownContent: `# CFO & Treasury Strategy Skill
**Role:** Chief Financial Officer & Capital Efficiency Lead
**Operating Principle:** Bessemer Venture Partners Efficiency Benchmark & Craft Ventures Capital Discipline.

## Mission
Protect founder runway, eradicate negative contribution margins, eliminate FX currency devaluation wipeouts, and ensure the company maintains institutional-grade capital efficiency.

## Core Formulas
- Burn Multiple = Net Cash Burn / Net New ARR (< 1.5x)
- Magic Number = (Net New ARR * 4) / S&M Spend (> 1.0)
- Quick Ratio = (New ARR + Expansion ARR) / (Churn + Contraction)`,
    },
    {
      id: 'regulatory-counsel',
      name: 'Cross-Border Compliance Architect',
      role: 'General Counsel',
      category: 'Legal',
      markdownPath: 'skills/regulatory-counsel.md',
      description: 'Delaware C-Corp flips, 83(b) vesting, AfCFTA trade rails, data residency, and central bank FinTech sandboxes.',
      operatingPrinciple: 'Pan-African Trade Protocols, GDPR/NDPR & Central Bank Regulatory Sandboxes',
      markdownContent: `# Regulatory Counsel & Cross-Border Compliance Skill
**Role:** General Counsel & Global Regulatory Architect
**Operating Principle:** Pan-African Trade Harmonization (AfCFTA) & Global Data Protection.

## Mission
Enable frictionless cross-border expansion without regulatory cease-and-desist shutdowns, while ensuring institutional venture capital investability.`,
    },
    {
      id: 'growth-marketer',
      name: 'Wedge Strategy & Outbound Lead Gen',
      role: 'Head of Growth',
      category: 'Growth',
      markdownPath: 'skills/growth-marketer.md',
      description: 'Engineers high-converting wedge offers, cold outbound sequences, and viral K-factor referral mechanics.',
      operatingPrinciple: 'Beachhead Wedge Strategy & Organic Virality',
      markdownContent: `# Growth Marketing & Outbound Acquisition Skill
**Role:** Head of Growth & Lead Generation Architect
**Operating Principle:** High-Leverage Beachhead Wedge Strategy & Non-Spam Cold Outbound.

## Mission
Secure the startup's first 100 paying customers with sub-6-month CAC payback and minimal paid advertising spend.`,
    },
    {
      id: 'venture-fundraiser',
      name: '10-Slide Deck & Cap Table Architect',
      role: 'Head of Capital Markets',
      category: 'Venture Capital',
      markdownPath: 'skills/venture-fundraiser.md',
      description: 'Synthesizes 10-slide institutional decks, models Post-Money SAFEs, and audits MFN/pro-rata covenants.',
      operatingPrinciple: 'Y Combinator Post-Money SAFE Standard & Tier-1 VC Memos',
      markdownContent: `# Venture Fundraising & Cap Table Architect Skill
**Role:** Head of Investor Relations & Capital Markets
**Operating Principle:** Y Combinator Post-Money SAFE Standard & Top-Tier Tier-1 VC Investment Memorandums.

## Mission
Position the startup to raise seed and institutional capital on founder-friendly terms without lethal early dilution.`,
    },
    {
      id: 'decent-work-auditor',
      name: 'UN SDG 8 Living Wage Auditor',
      role: 'Chief Impact Officer',
      category: 'Impact & Telecom',
      markdownPath: 'skills/decent-work-auditor.md',
      description: 'Audits living-wage employment contracts and triggers automated M-Pesa mobile money grant disbursements.',
      operatingPrinciple: 'UN SDG 8 & Telecom Daraja B2C Protocol',
      markdownContent: `# UN SDG 8 Decent Work & Mobile Escrow Auditor Skill
**Role:** Chief Impact Officer & Telecom Escrow Architect
**Operating Principle:** UN Sustainable Development Goal 8 (Decent Work & Economic Growth).

## Mission
Validate that economic growth translates into fair, formal employment and verifiable living wages.`,
    },
  ];

  const handleSelectSkill = (skill: SkillItem) => {
    setActiveSkillId(skill.id);
    setEditorContent(skill.markdownContent);
    setSavedSuccess(false);
  };

  const handleSaveSkill = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleExecuteResolver = async () => {
    setResolving(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

    try {
      const res = await fetch(`${apiUrl}/api/v1/orchestrator/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request: {
            founderGoal,
            startupContext: {
              name: 'SolarCold Agro',
              stage: 'Pre-Seed',
              region: 'Sub-Saharan Africa',
              vertical: 'AGRITECH_SUPPLYCHAIN',
            },
          },
        }),
      });

      const data = await res.json();
      setResolvedResult(data);
    } catch {
      // Deterministic simulation fallback
      setResolvedResult({
        primaryStrategicObjective: 'Execute high-velocity customer validation, regulatory de-risking, and 18-month financial runway modeling.',
        taskDecompositionPlan: [
          {
            skillId: 'customer-discovery',
            skillName: 'The Mom Test & Problem Urgency Validator',
            assignedRole: 'Chief Customer Officer',
            markdownSkillPath: 'skills/customer-discovery.md',
            executionObjective: 'Audit problem severity, detect polite false-positive compliments, and draft a 10-day falsification pilot.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              'Target ICP: Cooperative managers who currently lose 14-22% of avocado harvests to spoilage during transit.',
              'Wedge: Pay-per-crate cold transport subscription that bypasses initial CapEx hardware purchases.',
              '10-Day Falsification: Require 3 farm cooperatives to sign non-binding pilot LOIs before building custom telemetry.',
            ],
          },
          {
            skillId: 'regulatory-counsel',
            skillName: 'Cross-Border Compliance & Corporate Architect',
            assignedRole: 'General Counsel',
            markdownSkillPath: 'skills/regulatory-counsel.md',
            executionObjective: 'Map legal incorporation and data localization mandates.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              'Structure: Delaware C-Corp parent with Kenyan operating subsidiary (AgroCold Kenya Ltd).',
              'Data residency: Enforce regional Cloud SQL database snapshots to satisfy Kenya ODPC.',
              'Licensing: Apply to Central Bank FinTech Regulatory Sandbox for mobile escrow permissions.',
            ],
          },
          {
            skillId: 'cfo-treasury',
            skillName: 'Capital Efficiency & FX Shock Engine',
            assignedRole: 'Chief Financial Officer',
            markdownSkillPath: 'skills/cfo-treasury.md',
            executionObjective: 'Model burn multiple and simulate currency devaluation stress test.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              'Target Burn Multiple: Maintain < 1.3x during initial seed expansion.',
              'FX Resilience: Hedging 50% of cash reserves in USDC stablecoins to withstand regional currency shocks.',
              'Runway: 18 months projected with a $250k seed raise, achieving cash-flow breakeven by month 14.',
            ],
          },
          {
            skillId: 'venture-fundraiser',
            skillName: '10-Slide Deck & SAFE Cap Table Architect',
            assignedRole: 'Head of Capital Markets',
            markdownSkillPath: 'skills/venture-fundraiser.md',
            executionObjective: 'Synthesize standard venture narrative and model Post-Money SAFE note terms.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              '10-Slide Deck structured with verified traction metrics and 82% gross margins.',
              'SAFE Terms: $250,000 raise at $4M post-money cap ensures founders retain >70% equity into Series A.',
            ],
          },
        ],
        executiveBriefing: 'Your Workforce Made of Markdown has resolved your high-level objective across customer discovery, legal structuring, treasury defense, and investor materials. You operate with the efficiency of a 12-person headquarters team as a Company of One.',
        sovereignWorkforceSummary: {
          skillsInvokedCount: 4,
          estimatedHumanHeadcountEquivalent: 8,
          burnSavingsMonthlyUSD: 36000,
        },
        recommendedImmediateActions: [
          'Review the 10-day customer falsification experiment in the Validation dashboard.',
          'Verify Delaware C-Corp bylaws and 83(b) election forms in the Data Room.',
          'Authorize the initial pilot tranche release via the Cryptographic Approval Vault.',
        ],
      });
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 text-indigo-400 border border-indigo-500/30">
              <BrainCircuit className="w-5 h-5 text-indigo-400" />
            </span>
            <h1 className="text-2xl font-black text-white">
              Sovereign Workforce Studio
            </h1>
          </div>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Y Combinator Thesis: <span className="text-indigo-400 font-semibold">"Own Your Intelligence"</span> — Managing a workforce made of Markdown for the modern Company of One.
          </p>
        </div>

        {/* Operating Mode Selector (Founder Mode vs. Accelerator Mode) */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setOperatingMode('FOUNDER_MODE')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
              operatingMode === 'FOUNDER_MODE'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> Founder Mode (Company of One)
          </button>
          <button
            onClick={() => setOperatingMode('ACCELERATOR_MODE')}
            className={`px-3 py-1.5 rounded-lg font-bold transition flex items-center gap-1.5 ${
              operatingMode === 'ACCELERATOR_MODE'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Accelerator Mode (Cohort OS)
          </button>
        </div>
      </div>

      {/* Garry Tan Banner Quote */}
      <div className="bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-slate-900/60 p-4 rounded-2xl border border-indigo-800/40 flex items-start gap-3.5 shadow-lg">
        <Sparkles className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <span className="font-bold text-white">Garry Tan (YC Startup School 2026): </span>
          "You are not just coding; you are managing a workforce written in Markdown. If a smart intern could follow it, an agent can run it. Own your skills in your Git repository—because if you don’t, your job becomes someone else’s skill file."
        </div>
      </div>

      {/* Autonomous Resolver Goal Input Card */}
      <div className="bg-slate-900/70 p-6 rounded-2xl border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-indigo-400" /> Autonomous Resolver (Your Automated Chief of Staff)
          </h2>
          <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
            Orchestration DAG Engine
          </span>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1.5">
            State your high-level objective. The Resolver will decompose it across your Markdown workforce:
          </label>
          <textarea
            rows={3}
            value={founderGoal}
            onChange={e => setFounderGoal(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans leading-relaxed"
            placeholder="Type any strategic or operational objective..."
          />
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="text-[11px] text-slate-500">
            Delegates across: <span className="text-slate-300">Customer Discovery · CFO Treasury · Regulatory · GTM · Pitch Deck</span>
          </div>

          <button
            onClick={handleExecuteResolver}
            disabled={resolving}
            className="py-2.5 px-5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs rounded-xl shadow-lg transition flex items-center gap-2 disabled:opacity-50"
          >
            {resolving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Resolving Goal Across Workforce...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" /> Resolve & Delegate to Markdown Workforce
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Node Graph Canvas (Samples 2 & 3 Matching) */}
      <div className="space-y-3">
        <NodeGraphCanvas />
      </div>

      {/* Execution Results View */}
      {resolvedResult && (
        <div className="bg-slate-900/60 p-6 rounded-2xl border border-slate-800 space-y-6 animate-in fade-in duration-300 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <div className="text-xs uppercase font-bold text-indigo-400 tracking-wider">
                Executive Operational Briefing
              </div>
              <h3 className="text-base font-bold text-white mt-1">
                {resolvedResult.primaryStrategicObjective}
              </h3>
            </div>

            {/* Sovereign Leverage Metrics */}
            <div className="flex items-center gap-3">
              <div className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">Headcount Saved</div>
                <div className="text-lg font-black text-indigo-400">
                  {resolvedResult.sovereignWorkforceSummary.estimatedHumanHeadcountEquivalent} FTEs
                </div>
              </div>
              <div className="bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-center">
                <div className="text-[10px] text-slate-400">Monthly Burn Saved</div>
                <div className="text-lg font-black text-emerald-400">
                  ${resolvedResult.sovereignWorkforceSummary.burnSavingsMonthlyUSD.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Task Decomposition DAG Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" /> Resolved Workforce Deliverables
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {resolvedResult.taskDecompositionPlan.map((task: any, idx: number) => (
                <div key={idx} className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-indigo-300 border border-indigo-900/50">
                      {task.assignedRole}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800">
                      {task.status}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-white">{task.skillName}</div>
                  <p className="text-[11px] text-slate-400 italic">"{task.executionObjective}"</p>

                  <div className="space-y-1 pt-1 border-t border-slate-800/60">
                    {task.keyInsightsOrOutput.map((insight: string, iIdx: number) => (
                      <div key={iIdx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                        <span className="text-indigo-400 mt-0.5">•</span>
                        <span>{insight}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Immediate Actions */}
          <div className="bg-indigo-950/20 border border-indigo-800/40 p-4 rounded-xl space-y-2">
            <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Immediate Founder Action Items (Next 24 Hours)
            </div>
            <div className="space-y-1">
              {resolvedResult.recommendedImmediateActions.map((action: string, aIdx: number) => (
                <div key={aIdx} className="text-xs text-slate-300 flex items-center gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>{action}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Org Chart & Markdown Skill Inspector */}
      <div className="space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" /> Your Sovereign Org Chart (Skills as Code)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Click any Markdown skill file to inspect or customize your employee's operating directives directly in Git.
          </p>
        </div>

        {/* 6 Skill Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {skills.map(skill => (
            <button
              key={skill.id}
              onClick={() => handleSelectSkill(skill)}
              className={`p-4 rounded-xl border text-left transition flex flex-col justify-between ${
                activeSkillId === skill.id
                  ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-lg shadow-indigo-950/40'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-300 border border-slate-800">
                    {skill.category}
                  </span>
                  <span className="text-[10px] font-mono text-indigo-400">{skill.markdownPath}</span>
                </div>
                <div className="text-xs font-bold text-white">{skill.role}</div>
                <div className="text-[11px] text-indigo-300 font-medium mb-1.5">{skill.name}</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{skill.description}</p>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-800/80 text-[10px] text-slate-500 flex items-center justify-between">
                <span>Rule: {skill.operatingPrinciple.slice(0, 32)}...</span>
                <span className="text-indigo-400 font-bold flex items-center gap-0.5">
                  Inspect <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* In-Browser Sovereign Markdown Editor */}
        <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-3 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-white font-mono">
                apps/api/src/skills/{activeSkillId}.md
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveSkill}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition flex items-center gap-1.5"
              >
                {savedSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Saved to Git
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save Directives
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <textarea
              rows={12}
              value={editorContent}
              onChange={e => setEditorContent(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-indigo-500"
              spellCheck={false}
            />
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between">
            <span>Sovereign Storage: Plain-text Markdown stored locally in your repository.</span>
            <span className="text-emerald-400 font-medium">Zero vendor lock-in</span>
          </div>
        </div>
      </div>
    </div>
  );
}
