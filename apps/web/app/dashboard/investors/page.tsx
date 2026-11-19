'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import { Briefcase, ArrowUpRight, Copy, Check, Download, Sparkles, Filter, ShieldCheck } from 'lucide-react';

interface DealCapsuleItem {
  id: string;
  startupName: string;
  tagline: string;
  sector: string;
  askUSD: number;
  mrrUSD: number;
  momGrowthPct: number;
  sdg8Jobs: number;
  useOfFunds: string[];
  matchedFunds: Array<{ name: string; matchPct: number; thesisNote: string }>;
  blurb: string;
}

export default function InvestorsPage() {
  const [deals, setDeals] = useState<DealCapsuleItem[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<DealCapsuleItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/venture/investor-deal')
      .then(async res => {
        if (!res.ok) throw new Error(`Venture API ${res.status}`);
        const data = await res.json();
        if (!alive) return;
        const items: DealCapsuleItem[] = data.entities.map((e: any) => e.payload);
        setDeals(items);
        setSelectedDeal(items[0] || null);
      })
      .catch(err => alive && setLoadError(err.message || 'Failed to load deal capsules'));
    return () => { alive = false; };
  }, []);

  const handleCopyBlurb = (deal: DealCapsuleItem) => {
    navigator.clipboard.writeText(deal.blurb);
    setCopiedId(deal.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-pink-400" /> Investor Deal Room & Syndication
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Verified cohort deal capsules, fund thesis matching, and 1-click warm intro generation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs px-2.5 py-1 rounded-full bg-pink-950 text-pink-300 border border-pink-800 font-semibold">
            Demo Day Cohort 2026-A
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Deal Cards Column */}
        <div className="lg:col-span-7 space-y-4">
          {loadError && (
            <div className="rounded-xl border border-rose-800/60 bg-rose-950/40 px-4 py-3 text-xs text-rose-300 font-mono">
              Deal room unreachable: {loadError}
            </div>
          )}
          {!loadError && deals.length === 0 && (
            <div className="text-xs text-slate-500 font-mono">Loading deal capsules…</div>
          )}
          {deals.map(deal => (
            <div
              key={deal.id}
              onClick={() => setSelectedDeal(deal)}
              className={`p-5 rounded-2xl border transition cursor-pointer space-y-3 ${
                selectedDeal?.id === deal.id
                  ? 'bg-slate-900 border-pink-500 shadow-xl shadow-pink-500/10'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-white text-base">{deal.startupName}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-950 text-slate-400 border border-slate-800">
                      {deal.sector}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{deal.tagline}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-black text-pink-400">${(deal.askUSD / 1000).toFixed(0)}k</div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Target Raise</div>
                </div>
              </div>

              {/* Traction Pills */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">Current MRR</span>
                  <span className="font-bold text-white">${deal.mrrUSD.toLocaleString()}</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">MoM Growth</span>
                  <span className="font-bold text-emerald-400">+{deal.momGrowthPct}%</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
                  <span className="text-[10px] text-slate-500 block">SDG 8 Jobs</span>
                  <span className="font-bold text-blue-400">+{deal.sdg8Jobs}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-800/80 text-slate-400">
                <span>Top Match: <strong className="text-pink-300">{deal.matchedFunds[0]?.name}</strong> ({deal.matchedFunds[0]?.matchPct}%)</span>
                <span className="text-slate-500 text-[11px]">Click to view capsule →</span>
              </div>
            </div>
          ))}
        </div>

        {/* Selected Deal Capsule Preview */}
        <div className="lg:col-span-5">
          {!selectedDeal && (
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-xs text-slate-500 font-mono">
              Select a deal capsule to preview.
            </div>
          )}
          {selectedDeal && (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 sticky top-24 shadow-xl">
            <div className="flex items-start justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-pink-400">Deal Capsule Preview</span>
                <h3 className="text-xl font-black text-white mt-0.5">{selectedDeal.startupName}</h3>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified Metrics
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Use of Funds</span>
              <ul className="space-y-1 text-xs text-slate-300">
                {selectedDeal.useOfFunds.map((u, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-pink-400 font-bold shrink-0">•</span>
                    <span>{u}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Matched Seed Funds</span>
              <div className="space-y-2">
                {selectedDeal.matchedFunds.map((fund, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-xs space-y-0.5">
                    <div className="flex items-center justify-between font-bold text-pink-300">
                      <span>{fund.name}</span>
                      <span className="text-emerald-400">{fund.matchPct}% match</span>
                    </div>
                    <div className="text-slate-400 text-[11px]">{fund.thesisNote}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Warm Intro Blurb</span>
                <button
                  onClick={() => handleCopyBlurb(selectedDeal)}
                  className="text-[11px] text-pink-400 hover:text-pink-300 flex items-center gap-1"
                >
                  {copiedId === selectedDeal.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === selectedDeal.id ? 'Copied' : 'Copy Blurb'}</span>
                </button>
              </div>
              <p className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed italic">
                "{selectedDeal.blurb}"
              </p>
            </div>

            <button
              onClick={() => alert(`Downloading verified 1-page Deal Capsule for ${selectedDeal.startupName}`)}
              className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 font-semibold text-xs text-white shadow-lg transition flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download Deal Capsule (PDF / MD)
            </button>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
