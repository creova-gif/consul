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
  run_summary: 'bg-consul-agent/10 text-consul-agent border-consul-agent/40',
  evaluation: 'bg-consul-settled/10 text-consul-settled border-consul-settled/40',
  decision: 'bg-consul-pending/10 text-consul-pending border-consul-pending/40',
  standup: 'bg-consul-attested/10 text-consul-attested border-consul-attested/40',
  disbursement: 'bg-consul-rejected/10 text-consul-rejected border-consul-rejected/40',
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
      <div className="pb-4 border-b border-consul-hairline">
        <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
          <Database className="w-6 h-6 text-consul-agent" /> Consul Brain — Memory Explorer
        </h1>
        <p className="text-consul-secondary text-xs sm:text-sm mt-1">
          Every run, evaluation, standup, disbursement and decision — durable, tenant-scoped, with provenance.
        </p>
      </div>

      <div className="flex gap-2">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && search()}
          placeholder="Search remembered knowledge…"
          className="flex-1 bg-consul-void border border-consul-hairline rounded-xl px-4 py-2.5 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-agent"
        />
        <button
          onClick={search}
          disabled={loading || !query.trim()}
          className="px-5 py-2.5 rounded-xl bg-consul-agent hover:bg-consul-agent text-consul-ink font-semibold text-sm flex items-center gap-2 disabled:opacity-50 transition"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Search
        </button>
      </div>

      {error && (
        <div className="text-[12px] text-consul-rejected bg-consul-rejected/10 border border-consul-rejected/40 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {searched && !loading && !error && hits.length === 0 && (
        <div className="p-8 rounded-2xl bg-consul-panel/40 border border-consul-hairline text-center">
          <p className="text-sm text-consul-secondary">No memories match. The brain records every completed run and agent output automatically.</p>
        </div>
      )}

      <div className="space-y-3">
        {hits.map(hit => (
          <div key={hit.memoryId} className="bg-consul-panel/60 p-4 rounded-xl border border-consul-hairline space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${KIND_COLORS[hit.kind] || 'bg-consul-panel text-consul-secondary border-consul-hairline'}`}>
                {hit.kind}
              </span>
              <button onClick={() => forget(hit.memoryId)} className="text-consul-muted hover:text-consul-rejected transition" title="Forget this memory">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[13px] text-consul-ink leading-relaxed break-words">{hit.content}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-consul-muted font-mono pt-1 border-t border-consul-hairline">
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
