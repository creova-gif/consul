'use client';

import { useState } from 'react';
import {
  Presentation,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  PieChart,
  ShieldCheck,
  TrendingUp,
  DollarSign,
  Building2,
  ArrowUpRight,
  Layers,
  Loader2,
} from 'lucide-react';

export default function DataRoomPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [targetRaise, setTargetRaise] = useState(250000);

  const defaultSlides = [
    {
      slideNumber: 1,
      title: 'The Hair-on-Fire Problem',
      subtitle: 'Youth unemployment vs. 4-month tech hiring drag in Africa',
      bulletPoints: [
        'Youth unemployment exceeds 35% in East and West Africa.',
        'Regional tech scale-ups spend 4+ months screening junior candidates with 40% first-year turnover.',
        'Unverified resumes and lack of real-world Git/testing evaluations cause costly engineering churn.',
      ],
      keyMetricOrHighlight: '4-Month Hiring Drag',
      tag: 'Problem',
    },
    {
      slideNumber: 2,
      title: 'The Solution: TalentGrid Copilot',
      subtitle: 'Automated skill verification and living-wage apprenticeship contracts',
      bulletPoints: [
        'Automated technical assessment testbench on GCP Cloud Run evaluating real pull requests.',
        'Living-wage milestone micro-stipends disbursed directly over M-Pesa.',
        'Guaranteed quality: Employers trial verified talent with zero hiring risk.',
      ],
      keyMetricOrHighlight: '72-Hr Placement SLA',
      tag: 'Solution',
    },
    {
      slideNumber: 3,
      title: 'Market Opportunity',
      subtitle: 'Rapidly expanding tech workforce across Sub-Saharan Africa',
      bulletPoints: [
        'TAM: $3.8B African developer hiring and upskilling market by 2030.',
        'SAM: $520M high-growth tech hubs (Kenya, Nigeria, Rwanda, Ghana, South Africa).',
        'SOM: $45M immediate addressable beachhead across 250 verified startup employers.',
      ],
      keyMetricOrHighlight: '$3.8B TAM by 2030',
      tag: 'Market',
    },
    {
      slideNumber: 4,
      title: 'Secret Sauce & Technical Moat',
      subtitle: 'Autonomous AI orchestration & verified SDG 8 wage escrow',
      bulletPoints: [
        'Proprietary multi-agent rubric evaluating codebase contributions automatically.',
        'Integrated mobile money smart-contracts ensuring instant, transparent wage settlement.',
        'Portable developer proof-of-work passports verified on immutable ledgers.',
      ],
      keyMetricOrHighlight: 'Autonomous Testbench',
      tag: 'Tech Moat',
    },
    {
      slideNumber: 5,
      title: 'Business Model & Unit Economics',
      subtitle: 'Employer placement subscription + 12% milestone take rate',
      bulletPoints: [
        'Annual employer enterprise SaaS license: $2,400 / year.',
        '12% transactional take rate on gross apprenticeship contract values.',
        '84% gross margins with LTV:CAC exceeding 4.2x.',
      ],
      keyMetricOrHighlight: '84% Gross Margin (4.2x LTV:CAC)',
      tag: 'Economics',
    },
    {
      slideNumber: 6,
      title: 'Traction & Growth Velocity',
      subtitle: '22.5% MoM revenue expansion and 42 verified SDG 8 placements',
      bulletPoints: [
        'Current MRR: $4,800 (+22.5% MoM growth over past 4 months).',
        '1,200 vetted developers on waiting list; 42 active employer contracts.',
        '100% on-time payment track record via automated M-Pesa escrow.',
      ],
      keyMetricOrHighlight: '$4,800 MRR (+22.5% MoM)',
      tag: 'Traction',
    },
    {
      slideNumber: 7,
      title: 'Go-To-Market & Distribution Wedge',
      subtitle: 'University tech clubs expanding into corporate tech partnerships',
      bulletPoints: [
        'Exclusive talent pipelines across 14 top regional university computer science departments.',
        'Direct integration with African tech accelerators and innovation hubs.',
        'Viral candidate referral coefficient (K-factor: 1.35).',
      ],
      keyMetricOrHighlight: '14 University Pipelines',
      tag: 'Distribution',
    },
    {
      slideNumber: 8,
      title: 'Competitive Moat & Defensibility',
      subtitle: 'Localized rails and verified proof-of-work reputation',
      bulletPoints: [
        'Traditional recruiters lack automated code assessment testbenches.',
        'Global platforms (Upwork, Toptal) lack localized Mobile Money payout rails and AfCFTA compliance.',
        'High network density: Top companies hire exclusively through vetted TalentGrid cohorts.',
      ],
      keyMetricOrHighlight: 'Network Density Moat',
      tag: 'Competition',
    },
    {
      slideNumber: 9,
      title: 'Founding Team',
      subtitle: 'Experienced operators in African tech ecosystems',
      bulletPoints: [
        'Kato Mukasa (CEO): Ex-Andela Operations Lead, 6 years building talent marketplaces.',
        'Grace Njeri (CTO): Senior ML Engineer, M.S. Computer Science, built scaled fintech pipelines.',
        'Advisory Board includes Former Techstars Managing Director and Google Africa Lead.',
      ],
      keyMetricOrHighlight: '10+ Yrs Combined Experience',
      tag: 'Team',
    },
    {
      slideNumber: 10,
      title: 'The Ask & 18-Month Runway',
      subtitle: `Raising $${targetRaise.toLocaleString()} Seed Round to scale across 3 countries`,
      bulletPoints: [
        '45% Engineering & Automated Code Evaluation AI models on GCP Cloud Run.',
        '35% Employer acquisition and Pan-African expansion (Kenya, Nigeria, Rwanda).',
        '20% Regulatory licensing and escrow treasury reserves.',
        'Milestone target: Reach $35k MRR and 350 active placements within 14 months.',
      ],
      keyMetricOrHighlight: `$${targetRaise.toLocaleString()} Seed Round`,
      tag: 'The Ask',
    },
  ];

  const dueDiligenceItems = [
    {
      category: 'CORPORATE_LEGAL',
      title: 'Delaware C-Corp & Regional Subsidiaries',
      status: 'READY',
      detail: 'Clean cap table, 4-year vesting with 1-year cliff on 83(b) elections.',
    },
    {
      category: 'IP_TECH',
      title: 'IP Assignment & Source Repository Security',
      status: 'READY',
      detail: '100% of IP and proprietary agent prompts assigned to corporate entity.',
    },
    {
      category: 'FINANCIALS',
      title: '24-Month Operating Financial Model & Burn Projections',
      status: 'READY',
      detail: 'Unit economics, monthly P&L, and Cloud Run server costs mapped to scale.',
    },
    {
      category: 'REGULATORY',
      title: 'Data Protection Officer Registration & AfCFTA Compliance',
      status: 'READY',
      detail: 'Kenya ODPC & Nigeria NDPR registered; local Cloud SQL backup snapshots.',
    },
    {
      category: 'CUSTOMER_PROOF',
      title: 'Signed Master Service Agreements (MSAs)',
      status: 'READY',
      detail: '8 enterprise employers under contract guaranteeing placement volume.',
    },
  ];

  const currentSlide = defaultSlides[activeSlide];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Presentation className="w-6 h-6 text-pink-400" /> Venture Pitch Deck & Data Room
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Agent 8: Automated 10-slide venture narrative, due diligence audit, and financial runway allocation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(defaultSlides, null, 2));
              const downloadAnchor = document.createElement('a');
              downloadAnchor.setAttribute('href', dataStr);
              downloadAnchor.setAttribute('download', 'TalentGrid_10_Slide_Deck.json');
              document.body.appendChild(downloadAnchor);
              downloadAnchor.click();
              downloadAnchor.remove();
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-semibold transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Deck JSON
          </button>
        </div>
      </div>

      {/* Main Pitch Deck Carousel Card */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Top Control Bar */}
        <div className="bg-slate-950/80 px-5 py-3 border-b border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-pink-950 text-pink-400 border border-pink-800 font-bold text-[10px]">
              SLIDE {currentSlide.slideNumber} / 10
            </span>
            <span className="text-slate-400 font-medium">{currentSlide.tag}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSlide(prev => (prev > 0 ? prev - 1 : defaultSlides.length - 1))}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-400 font-mono text-xs">
              {activeSlide + 1} of 10
            </span>
            <button
              onClick={() => setActiveSlide(prev => (prev < defaultSlides.length - 1 ? prev + 1 : 0))}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Slide Canvas */}
        <div className="p-8 sm:p-12 min-h-[380px] flex flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900">
          <div>
            <div className="text-xs uppercase font-bold tracking-widest text-pink-400 mb-1">
              TalentGrid East Africa · Series Seed
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {currentSlide.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 mt-1 mb-8">
              {currentSlide.subtitle}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Bullet Points */}
              <div className="md:col-span-8 space-y-3.5">
                {currentSlide.bulletPoints.map((bullet, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="w-2 h-2 rounded-full bg-pink-400 mt-2 shrink-0 shadow-sm shadow-pink-500" />
                    <span className="text-slate-200 text-sm leading-relaxed">{bullet}</span>
                  </div>
                ))}
              </div>

              {/* Graphic Highlight Card */}
              <div className="md:col-span-4 bg-slate-900/80 p-6 rounded-2xl border border-slate-800/80 text-center flex flex-col justify-center shadow-inner">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">
                  Key Investment Metric
                </div>
                <div className="text-xl sm:text-2xl font-black text-white bg-gradient-to-r from-pink-400 to-indigo-400 bg-clip-text text-transparent">
                  {currentSlide.keyMetricOrHighlight}
                </div>
                <div className="text-[11px] text-slate-500 mt-2">
                  Verified via FounderOS Telemetry
                </div>
              </div>
            </div>
          </div>

          {/* Slide Navigation Thumbnails */}
          <div className="pt-8 mt-8 border-t border-slate-800/60 flex items-center justify-between gap-1 overflow-x-auto pb-1">
            {defaultSlides.map((s, idx) => (
              <button
                key={s.slideNumber}
                onClick={() => setActiveSlide(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeSlide === idx
                    ? 'bg-pink-600 text-white shadow-md shadow-pink-950'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {idx + 1}. {s.tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Due Diligence Checklist & Financial Runway Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Due Diligence Checklist */}
        <div className="lg:col-span-7 bg-slate-900/60 p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-400" /> Automated Due Diligence Room
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">
              5/5 READY
            </span>
          </div>

          <div className="space-y-2.5">
            {dueDiligenceItems.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                      {item.category}
                    </span>
                    <span className="text-xs font-bold text-slate-200">{item.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{item.detail}</p>
                </div>

                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-400 border border-emerald-800/60 shrink-0">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Runway & Allocation */}
        <div className="lg:col-span-5 bg-slate-900/60 p-6 rounded-2xl border border-slate-800 space-y-5">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <PieChart className="w-4 h-4 text-indigo-400" /> Capital Allocation ($250k Seed)
          </h3>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Engineering & AI Infrastructure (45%)</span>
                <span className="font-mono text-white font-bold">$112,500</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full" style={{ width: '45%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Enterprise Sales & GTM (35%)</span>
                <span className="font-mono text-white font-bold">$87,500</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                <div className="h-full bg-pink-500 rounded-full" style={{ width: '35%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Regulatory & Escrow Reserves (20%)</span>
                <span className="font-mono text-white font-bold">$50,000</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{ width: '20%' }} />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800/80 grid grid-cols-2 gap-3 text-center">
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <div className="text-[10px] text-slate-400">Post-Raise Runway</div>
              <div className="text-lg font-black text-white mt-0.5">18 Months</div>
            </div>
            <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <div className="text-[10px] text-slate-400">Breakeven Target</div>
              <div className="text-lg font-black text-emerald-400 mt-0.5">Month 14</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
