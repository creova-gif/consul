'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface Item {
  id: string; topic: string; kind: string; query: string | null; findings: string | null;
  sourceUrl: string | null; confidence: string; status: string; updatedAt: string;
}

const KINDS = ['market', 'competitor', 'customer', 'technology', 'regulatory', 'other'];
const STATUSES = ['OPEN', 'VALIDATED', 'INVALIDATED'];
const kindHue = (k: string) =>
  k === 'competitor' ? 'cds-tag--rejected' : k === 'market' ? 'cds-tag--attested' : k === 'customer' ? 'cds-tag--agent' : 'cds-tag--neutral';
const confHue = (c: string) => c === 'HIGH' ? 'cds-tag--settled' : c === 'LOW' ? 'cds-tag--rejected' : 'cds-tag--pending';
const statusHue = (s: string) => s === 'VALIDATED' ? 'cds-tag--settled' : s === 'INVALIDATED' ? 'cds-tag--rejected' : 'cds-tag--pending';
const inputCls = 'w-full bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested';

export default function ResearchPage() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [kindFilter, setKindFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [kind, setKind] = useState('market');
  const [query, setQuery] = useState('');
  const [findings, setFindings] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [confidence, setConfidence] = useState('MEDIUM');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const qs = kindFilter ? `?orgId=local&kind=${kindFilter}` : '?orgId=local';
      const res = await apiFetch(`/api/v1/research${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Research API ${res.status}`);
      setItems(data.items || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load research');
      setItems([]);
    }
  };

  useEffect(() => { void load(); }, [kindFilter]);

  const create = async () => {
    const t = topic.trim();
    if (!t || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', topic: t, kind, query: query || null, findings: findings || null, sourceUrl: sourceUrl || null, confidence }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setTopic(''); setQuery(''); setFindings(''); setSourceUrl('');
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const select = async (id: string) => {
    const res = await apiFetch(`/api/v1/research?orgId=local`);
    const data = await res.json();
    const item = (data.items || []).find((i: Item) => i.id === id);
    if (item) {
      setSelected(item);
      setFindings(item.findings || '');
      setSourceUrl(item.sourceUrl || '');
      setConfidence(item.confidence);
    }
  };

  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    const res = await apiFetch(`/api/v1/research/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ findings, sourceUrl: sourceUrl || null, confidence }),
    });
    if (!res.ok) { const d = await res.json(); setError(d.error || 'Save failed'); }
    setSaving(false);
    await load();
  };

  const setStatus = async (status: string) => {
    if (!selected) return;
    await apiFetch(`/api/v1/research/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await load();
    setSelected({ ...selected, status });
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Research Workspace</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Market, competitor and customer intelligence — every finding carries a source and confidence.
        </p>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-3">
        <div className="flex gap-3 flex-wrap">
          <input value={topic} onChange={e => setTopic(e.target.value)} onKeyDown={e => e.key === 'Enter' && void create()}
            placeholder="Research topic — e.g. TAM for AI co-founder tools"
            className={`flex-1 min-w-52 ${inputCls}`} />
          <select value={kind} onChange={e => setKind(e.target.value)} className={`${inputCls} w-36`}>
            {KINDS.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={confidence} onChange={e => setConfidence(e.target.value)} className={`${inputCls} w-32`}>
            {['LOW', 'MEDIUM', 'HIGH'].map(c => <option key={c} value={c}>conf:{c}</option>)}
          </select>
          <Button variant="primary" size="sm" onClick={() => void create()} disabled={creating || !topic.trim()}>
            {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
            Log
          </Button>
        </div>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search query / method used"
          className={inputCls} />
        <div className="flex gap-2">
          {['', ...KINDS].map(k => (
            <button key={k || 'all'} onClick={() => setKindFilter(k)}
              className={`px-2.5 py-1 rounded-lg text-[12px] font-mono border transition ${kindFilter === k ? 'bg-consul-attested/15 border-consul-attested/50 text-consul-ink' : 'border-consul-hairline text-consul-secondary hover:text-consul-ink'}`}>
              {k || 'all'}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-2">
          {!items ? (
            <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
          ) : items.length === 0 ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-10 text-center">
              <ConsulIcon name="telescope" className="w-8 h-8 text-consul-muted mx-auto mb-3" />
              <p className="text-sm text-consul-secondary">No research logged yet.</p>
            </div>
          ) : items.map(i => (
            <button key={i.id} onClick={() => void select(i.id)}
              className={`w-full text-left px-4 py-3 rounded-xl border transition ${selected?.id === i.id ? 'bg-consul-raised border-consul-attested/40' : 'bg-consul-panel/60 border-consul-hairline hover:bg-consul-raised/40'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-consul-ink truncate">{i.topic}</span>
                <span className={`cds-tag ${statusHue(i.status)} text-[12px] font-mono px-2 py-0.5 rounded border shrink-0`}>[{i.status}]</span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className={`cds-tag ${kindHue(i.kind)} text-[12px] font-mono px-2 py-0.5 rounded border`}>[{i.kind}]</span>
                <span className={`cds-tag ${confHue(i.confidence)} text-[12px] font-mono px-2 py-0.5 rounded border`}>conf:{i.confidence}</span>
                <span className="text-[12px] font-mono text-consul-muted ml-auto">{new Date(i.updatedAt).toLocaleDateString()}</span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-3">
          {!selected ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-10 text-center h-full flex items-center justify-center">
              <p className="text-sm text-consul-secondary">Select a research item to review findings.</p>
            </div>
          ) : (
            <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-consul-ink">{selected.topic}</h3>
                <div className="flex gap-2">
                  {STATUSES.map(s => (
                    <Button key={s} variant={selected.status === s ? 'primary' : 'ghost'} size="sm" onClick={() => void setStatus(s)}>
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
              {selected.query && <div className="text-[12px] font-mono text-consul-secondary">method: {selected.query}</div>}
              <div>
                <label className="text-[12px] font-mono text-consul-secondary uppercase tracking-wider">Findings</label>
                <textarea value={findings} onChange={e => setFindings(e.target.value)} rows={8}
                  placeholder="What did you learn? Cite numbers, quotes, dates…"
                  className={`${inputCls} resize-y mt-1`} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-mono text-consul-secondary uppercase tracking-wider">Source URL</label>
                  <input value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} placeholder="https://…"
                    className={`${inputCls} mt-1 font-mono text-xs`} />
                </div>
                <div>
                  <label className="text-[12px] font-mono text-consul-secondary uppercase tracking-wider">Confidence</label>
                  <select value={confidence} onChange={e => setConfidence(e.target.value)} className={`${inputCls} mt-1`}>
                    {['LOW', 'MEDIUM', 'HIGH'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              {selected.sourceUrl && (
                <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12px] font-mono text-consul-attested-text hover:underline">
                  <ConsulIcon name="external-link" className="w-3 h-3" /> {selected.sourceUrl}
                </a>
              )}
              <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving}>
                {saving ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : null}
                Save findings
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
