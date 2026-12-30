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
        setSlides(slideData.entities.map((e: any) => ({ ...e.payload, simulated: e.source === 'seed' })));
        setDiligence(ddData.entities.map((e: any) => ({ entityId: e.entityId, simulated: e.source === 'seed', ...e.payload })));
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <Presentation className="w-6 h-6 text-consul-secondary" /> Venture Pitch Deck & Data Room
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Agent 8: Automated 10-slide venture narrative, due diligence audit, and financial runway allocation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(slides, null, 2));
              const downloadAnchor = document.createElement('a');
              downloadAnchor.setAttribute('href', dataStr);
              downloadAnchor.setAttribute('download', 'consul_pitch_deck.json');
              document.body.appendChild(downloadAnchor);
              downloadAnchor.click();
              downloadAnchor.remove();
            }}
            className="px-3 py-1.5 rounded-xl bg-consul-panel hover:bg-consul-raised text-consul-secondary border border-consul-hairline text-xs font-semibold transition flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Deck JSON
          </button>
        </div>
      </div>

      {loadError && (
 <div className="cds-tag cds-tag--rejected rounded-xl border px-4 py-3 text-xs font-mono">
          Data room store unreachable: {loadError}
        </div>
      )}
      {slides.length === 0 && !loadError && (
        <div className="bg-consul-panel/60 border border-consul-hairline border-dashed rounded-2xl p-10 text-center space-y-2">
          <Presentation className="w-8 h-8 text-consul-muted mx-auto" />
          <p className="text-sm font-semibold text-consul-ink">No pitch deck on record</p>
          <p className="text-xs text-consul-secondary max-w-md mx-auto">
            Deck slides live in the venture store (<code className="font-mono">dataroom-slide</code> domain).
            Generate one with the deck agent or write slides via{' '}
            <code className="font-mono">PUT /api/v1/venture/dataroom-slide/:id</code>. The sample
            workspace includes an example 10-slide deck.
          </p>
        </div>
      )}
      {/* Main Pitch Deck Carousel Card */}
      {slides.length > 0 && (
      <div className="bg-consul-panel/70 border border-consul-hairline rounded-2xl overflow-hidden shadow-2xl">
        {/* Top Control Bar */}
        <div className="bg-consul-void px-5 py-3 border-b border-consul-hairline flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-consul-raised text-consul-secondary border border-consul-hairline font-bold text-[12px]">
              SLIDE {currentSlide.slideNumber} / 10
            </span>
            <span className="text-consul-secondary font-medium flex items-center gap-2">
              {currentSlide.tag}
              {currentSlide.simulated && (
                <span className="cds-tag cds-tag--simulated text-[12px] font-mono px-1.5 py-0.5">SEED</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveSlide(prev => (prev > 0 ? prev - 1 : slides.length - 1))}
              className="p-1.5 rounded-lg bg-consul-panel hover:bg-consul-raised text-consul-secondary border border-consul-hairline transition"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-consul-secondary font-mono text-xs">
              {activeSlide + 1} of 10
            </span>
            <button
              onClick={() => setActiveSlide(prev => (prev < slides.length - 1 ? prev + 1 : 0))}
              className="p-1.5 rounded-lg bg-consul-panel hover:bg-consul-raised text-consul-secondary border border-consul-hairline transition"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Slide Canvas */}
        <div className="p-8 sm:p-12 min-h-[380px] flex flex-col justify-between bg-consul-panel">
          <div>
            <div className="text-xs font-mono uppercase font-bold tracking-widest text-consul-muted mb-1">
              Your Venture · Pitch Deck
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-black text-consul-ink">
              {currentSlide.title}
            </h2>
            <p className="text-sm sm:text-base text-consul-secondary mt-1 mb-8">
              {currentSlide.subtitle}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              {/* Bullet Points */}
              <div className="md:col-span-8 space-y-3.5">
                {currentSlide.bulletPoints.map((bullet: string, idx: number) => (
                  <div key={idx} className="flex items-start gap-3">
                    <span className="w-2 h-2 rounded-full bg-consul-secondary mt-2 shrink-0" />
                    <span className="text-consul-ink text-sm leading-relaxed">{bullet}</span>
                  </div>
                ))}
              </div>

              {/* Graphic Highlight Card */}
              <div className="md:col-span-4 bg-consul-panel/80 p-6 rounded-2xl border border-consul-hairline text-center flex flex-col justify-center shadow-inner">
                <div className="text-[12px] font-mono uppercase font-bold text-consul-secondary tracking-wider mb-1">
                  Key Investment Metric
                </div>
                <div className="text-xl sm:text-2xl font-black text-consul-ink">
                  {currentSlide.keyMetricOrHighlight}
                </div>
                <div className="text-[12px] text-consul-muted mt-2">
                  From the venture record
                </div>
              </div>
            </div>
          </div>

          {/* Slide Navigation Thumbnails */}
          <div className="pt-8 mt-8 border-t border-consul-hairline flex items-center justify-between gap-1 overflow-x-auto pb-1">
            {slides.map((s, idx) => (
              <button
                key={s.slideNumber}
                onClick={() => setActiveSlide(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  activeSlide === idx
                    ? 'bg-consul-raised text-consul-ink'
                    : 'bg-consul-void text-consul-secondary hover:text-consul-ink border border-consul-hairline'
                }`}
              >
                {idx + 1}. {s.tag}
              </button>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Due Diligence Checklist & Ask Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Due Diligence Checklist */}
        <div className="lg:col-span-7 bg-consul-panel/60 p-6 rounded-2xl border border-consul-hairline space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-consul-ink flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-consul-secondary" /> Automated Due Diligence Room
            </h3>
            <span className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold border ${
              diligence.length > 0 && readyCount === diligence.length
                ? 'bg-consul-settled/15 text-consul-settled-text border-consul-settled/40'
 : 'bg-consul-pending/15 text-consul-pending-text border-consul-pending/40'
            }`}>
              {readyCount}/{diligence.length} READY
            </span>
          </div>

          {mutError && (
 <div className="cds-tag cds-tag--rejected rounded-xl border px-3 py-2 text-[12px] font-mono">
              {mutError}
            </div>
          )}

          <div className="space-y-2.5">
            {diligence.map((item) => (
              <div
                key={item.entityId}
                className="bg-consul-void p-3.5 rounded-xl border border-consul-hairline flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-mono px-1.5 py-0.5 rounded bg-consul-panel text-consul-secondary border border-consul-hairline">
                      {item.category}
                    </span>
                    <span className="text-xs font-bold text-consul-ink flex items-center gap-1.5">
                      {item.title}
                      {item.simulated && (
                        <span className="cds-tag cds-tag--simulated text-[12px] font-mono px-1 py-0.5">SEED</span>
                      )}
                    </span>
                  </div>
                  <p className="text-[12px] text-consul-secondary leading-relaxed">{item.detail}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => toggleStatus(item)}
                    title="Toggle readiness — persists to the venture store"
                    className={`px-2 py-0.5 rounded-full text-[12px] font-bold border transition ${
                      item.status === 'READY'
                        ? 'cds-tag cds-tag--settled'
                        : 'cds-tag cds-tag--pending'
                    }`}
                  >
                    {item.status}
                  </button>
                  <button
                    onClick={() => removeItem(item.entityId)}
                    aria-label={`Delete ${item.title}`}
                    className="p-1 rounded-lg text-consul-muted hover:text-consul-rejected-text hover:bg-consul-panel transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {diligence.length === 0 && !loadError && (
              <div className="text-[12px] text-consul-muted font-mono px-1">
                No diligence items — add the first requirement below.
              </div>
            )}
          </div>

          <div className="pt-3 mt-1 border-t border-consul-hairline grid grid-cols-1 sm:grid-cols-[110px_1fr_auto] gap-2">
            <input
              value={newItem.category}
              onChange={e => setNewItem(n => ({ ...n, category: e.target.value }))}
              placeholder="CATEGORY"
              aria-label="New item category"
              className="bg-consul-void border border-consul-hairline rounded-lg px-2 py-1.5 text-[12px] font-mono text-consul-secondary placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline"
            />
            <input
              value={newItem.title}
              onChange={e => setNewItem(n => ({ ...n, title: e.target.value }))}
              placeholder="Requirement title"
              aria-label="New item title"
              className="bg-consul-void border border-consul-hairline rounded-lg px-2 py-1.5 text-[12px] text-consul-secondary placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline"
            />
            <button
              onClick={addItem}
              disabled={saving || !newItem.title.trim()}
              className="px-2.5 py-1.5 rounded-lg bg-consul-raised text-consul-ink border border-consul-hairline text-[12px] font-bold hover:bg-consul-raised transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Add
            </button>
            <input
              value={newItem.detail}
              onChange={e => setNewItem(n => ({ ...n, detail: e.target.value }))}
              placeholder="Detail / evidence expected (optional)"
              aria-label="New item detail"
              className="sm:col-span-3 bg-consul-void border border-consul-hairline rounded-lg px-2 py-1.5 text-[12px] text-consul-secondary placeholder:text-consul-muted focus:outline-none focus:border-consul-hairline"
            />
          </div>
        </div>

        {/* Ask configuration — drives the {{targetRaise}} placeholder live */}
        <div className="lg:col-span-5 bg-consul-panel/60 p-6 rounded-2xl border border-consul-hairline space-y-5">
          <h3 className="text-sm font-bold text-consul-ink flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-consul-secondary" /> The Ask
          </h3>

          <div>
            <label htmlFor="target-raise" className="text-[12px] font-mono uppercase font-bold text-consul-secondary tracking-wider">
              Target raise (USD)
            </label>
            <input
              id="target-raise"
              type="number"
              min={0}
              step={1000}
              value={targetRaise}
              onChange={e => setTargetRaise(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1.5 w-full bg-consul-void border border-consul-hairline rounded-lg px-3 py-2 font-mono text-sm text-consul-ink focus:outline-none focus:border-consul-hairline"
            />
            <p className="text-[12px] text-consul-muted mt-1.5">
              Slides containing {'{{targetRaise}}'} render this value live — export the deck after setting it.
            </p>
          </div>

          <div className="pt-4 border-t border-consul-hairline grid grid-cols-2 gap-3 text-center">
            <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
              <div className="text-[12px] text-consul-secondary">Deck Slides</div>
              <div className="text-lg font-black text-consul-ink mt-0.5">{slides.length}</div>
            </div>
            <div className="bg-consul-void p-3 rounded-xl border border-consul-hairline">
              <div className="text-[12px] text-consul-secondary">Diligence Ready</div>
              <div className="text-lg font-black text-consul-ink mt-0.5">{readyCount}/{diligence.length}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
