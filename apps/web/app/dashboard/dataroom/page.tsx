'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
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
  Trash2,
  Plus,
} from 'lucide-react';

const EMPTY_SLIDE = {
  slideNumber: 0,
  title: '',
  subtitle: '',
  bulletPoints: [] as string[],
  keyMetricOrHighlight: '',
  tag: '',
};

export default function DataRoomPage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [loading, setLoading] = useState(false);
  const [targetRaise, setTargetRaise] = useState(250000);
  const [slides, setSlides] = useState<any[]>([]);
  const [diligence, setDiligence] = useState<any[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mutError, setMutError] = useState<string | null>(null);
  const [newItem, setNewItem] = useState({ category: '', title: '', detail: '' });
  const [saving, setSaving] = useState(false);

  const updateDiligence = async (entityId: string, payload: any) => {
    setMutError(null);
    const res = await apiFetch(`/api/v1/venture/dataroom-diligence/${encodeURIComponent(entityId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload }),
    });
    if (!res.ok) throw new Error(`Update failed (${res.status})`);
    return res.json();
  };

  const toggleStatus = async (item: any) => {
    const next = item.status === 'READY' ? 'PENDING' : 'READY';
    const payload = { ...item, status: next };
    delete payload.entityId;
    try {
      await updateDiligence(item.entityId, payload);
      setDiligence(d => d.map(x => (x.entityId === item.entityId ? { ...x, status: next } : x)));
    } catch (e: any) {
      setMutError(e.message || 'Failed to update item');
    }
  };

  const removeItem = async (entityId: string) => {
    setMutError(null);
    try {
      const res = await apiFetch(`/api/v1/venture/dataroom-diligence/${encodeURIComponent(entityId)}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 404) throw new Error(`Delete failed (${res.status})`);
      setDiligence(d => d.filter(x => x.entityId !== entityId));
    } catch (e: any) {
      setMutError(e.message || 'Failed to delete item');
    }
  };

  const addItem = async () => {
    if (!newItem.title.trim()) return;
    setSaving(true);
    setMutError(null);
    const entityId = `dd-${Date.now().toString(36)}`;
    const payload = {
      category: newItem.category.trim() || 'GENERAL',
      title: newItem.title.trim(),
      detail: newItem.detail.trim(),
      status: 'PENDING',
    };
    try {
      await updateDiligence(entityId, payload);
      setDiligence(d => [...d, { entityId, ...payload }]);
      setNewItem({ category: '', title: '', detail: '' });
    } catch (e: any) {
      setMutError(e.message || 'Failed to add item');
    } finally {
      setSaving(false);
    }
  };

  const readyCount = diligence.filter(d => d.status === 'READY').length;

  useEffect(() => {
    let alive = true;
    Promise.all([
      apiFetch('/api/v1/venture/dataroom-slide'),
      apiFetch('/api/v1/venture/dataroom-diligence'),
    ])
      .then(async ([slideRes, ddRes]) => {
        if (!slideRes.ok || !ddRes.ok) throw new Error('Venture API unavailable');
        const slideData = await slideRes.json();
        const ddData = await ddRes.json();
        if (!alive) return;
        setSlides(slideData.entities.map((e: any) => e.payload));
        setDiligence(ddData.entities.map((e: any) => ({ entityId: e.entityId, ...e.payload })));
      })
      .catch(err => alive && setLoadError(err.message || 'Failed to load data room'));
    return () => { alive = false; };
  }, []);

  // Slide payloads carry a {{targetRaise}} placeholder — substituted live so
  // the Ask slide tracks the runway control.
  const raiseLabel = `$${targetRaise.toLocaleString()}`;
  const interpolate = (text: string) => text.replace(/\$\{\{targetRaise\}\}/g, raiseLabel);
  const currentSlide = { ...EMPTY_SLIDE, ...(slides[activeSlide] || {}) };
  currentSlide.subtitle = interpolate(currentSlide.subtitle);
  currentSlide.keyMetricOrHighlight = interpolate(currentSlide.keyMetricOrHighlight);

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
              const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(slides, null, 2));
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

      {loadError && (
        <div className="rounded-xl border border-rose-800/60 bg-rose-950/40 px-4 py-3 text-xs text-rose-300 font-mono">
          Data room store unreachable: {loadError}
        </div>
      )}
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
              onClick={() => setActiveSlide(prev => (prev > 0 ? prev - 1 : slides.length - 1))}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-400 font-mono text-xs">
              {activeSlide + 1} of 10
            </span>
            <button
              onClick={() => setActiveSlide(prev => (prev < slides.length - 1 ? prev + 1 : 0))}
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
                {currentSlide.bulletPoints.map((bullet: string, idx: number) => (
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
            {slides.map((s, idx) => (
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
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
              diligence.length > 0 && readyCount === diligence.length
                ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                : 'bg-amber-950 text-amber-400 border-amber-800'
            }`}>
              {readyCount}/{diligence.length} READY
            </span>
          </div>

          {mutError && (
            <div className="rounded-xl border border-rose-800/60 bg-rose-950/40 px-3 py-2 text-[11px] text-rose-300 font-mono">
              {mutError}
            </div>
          )}

          <div className="space-y-2.5">
            {diligence.map((item) => (
              <div
                key={item.entityId}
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

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => toggleStatus(item)}
                    title="Toggle readiness — persists to the venture store"
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                      item.status === 'READY'
                        ? 'bg-emerald-950 text-emerald-400 border-emerald-800/60 hover:bg-emerald-900'
                        : 'bg-amber-950 text-amber-400 border-amber-800/60 hover:bg-amber-900'
                    }`}
                  >
                    {item.status}
                  </button>
                  <button
                    onClick={() => removeItem(item.entityId)}
                    aria-label={`Delete ${item.title}`}
                    className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {diligence.length === 0 && !loadError && (
              <div className="text-[11px] text-slate-500 font-mono px-1">
                No diligence items — add the first requirement below.
              </div>
            )}
          </div>

          <div className="pt-3 mt-1 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-[110px_1fr_auto] gap-2">
            <input
              value={newItem.category}
              onChange={e => setNewItem(n => ({ ...n, category: e.target.value }))}
              placeholder="CATEGORY"
              aria-label="New item category"
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-[11px] font-mono text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-slate-600"
            />
            <input
              value={newItem.title}
              onChange={e => setNewItem(n => ({ ...n, title: e.target.value }))}
              placeholder="Requirement title"
              aria-label="New item title"
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-[11px] text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-slate-600"
            />
            <button
              onClick={addItem}
              disabled={saving || !newItem.title.trim()}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800/60 text-[11px] font-bold hover:bg-emerald-900 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Add
            </button>
            <input
              value={newItem.detail}
              onChange={e => setNewItem(n => ({ ...n, detail: e.target.value }))}
              placeholder="Detail / evidence expected (optional)"
              aria-label="New item detail"
              className="sm:col-span-3 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-[11px] text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-slate-600"
            />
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
