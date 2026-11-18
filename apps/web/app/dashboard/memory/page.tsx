'use client';

import React, { useState } from 'react';
import { Database, Search, Trash2, Loader2, Fingerprint, Clock } from 'lucide-react';
import { apiFetch } from '../../utils/api';

interface MemoryHit {
  memoryId: string;
  kind: string;
  content: string;
  provenance: { source: string; sourceId: string; runId?: string; taskId?: string; actor?: string };
  createdAt: string;
}

const KIND_COLORS: Record<string, string> = {
  run_summary: 'bg-indigo-950/60 text-indigo-300 border-indigo-800/60',
  evaluation: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60',
  decision: 'bg-amber-950/60 text-amber-300 border-amber-800/60',
  standup: 'bg-cyan-950/60 text-cyan-300 border-cyan-800/60',
  disbursement: 'bg-rose-950/60 text-rose-300 border-rose-800/60',
};

export default function MemoryExplorerPage() {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<MemoryHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

  const search = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const res = await apiFetch('/api/v1/brain/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit: 50 }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || `Search failed (${res.status})`);
        setHits([]);
        return;
      }
      setHits(data.hits);
    } catch {
      setError(`Consul Brain unavailable — API at ${apiUrl} did not respond.`);
      setHits([]);
    } finally {
      setLoading(false);
    }
  };

  const forget = async (memoryId: string) => {
    try {
      const res = await apiFetch(`/api/v1/brain/memories/${memoryId}`, { method: 'DELETE' });
      if (res.ok) setHits(prev => prev.filter(h => h.memoryId !== memoryId));
      else setError(`Delete failed (${res.status})`);
    } catch {
      setError('Delete failed — API unreachable.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <Database className="w-6 h-6 text-indigo-400" /> Consul Brain — Memory Explorer
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm mt-1">
          Every run, evaluation, standup, disbursement and decision — durable, tenant-scoped, with provenance.
        </p>
      </div>

      <div className="flex gap-2">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && search()}
          placeholder="Search remembered knowledge…"
          className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-600"
        />
        <button
          onClick={search}
          disabled={loading || !query.trim()}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center gap-2 disabled:opacity-50 transition"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Search
        </button>
      </div>

      {error && (
        <div className="text-[12px] text-rose-300 bg-rose-950/40 border border-rose-800/60 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {searched && !loading && !error && hits.length === 0 && (
        <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-center">
          <p className="text-sm text-slate-400">No memories match. The brain records every completed run and agent output automatically.</p>
        </div>
      )}

      <div className="space-y-3">
        {hits.map(hit => (
          <div key={hit.memoryId} className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${KIND_COLORS[hit.kind] || 'bg-slate-900 text-slate-400 border-slate-800'}`}>
                {hit.kind}
              </span>
              <button onClick={() => forget(hit.memoryId)} className="text-slate-500 hover:text-rose-400 transition" title="Forget this memory">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[13px] text-slate-200 leading-relaxed break-words">{hit.content}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500 font-mono pt-1 border-t border-slate-800/60">
              <span className="flex items-center gap-1"><Fingerprint className="w-3 h-3" />{hit.provenance.source}:{hit.provenance.sourceId}</span>
              {hit.provenance.runId && <span>run: {hit.provenance.runId}</span>}
              {hit.provenance.actor && <span>actor: {hit.provenance.actor}</span>}
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(hit.createdAt).toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
