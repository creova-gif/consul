'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface Risk {
  id: string; title: string; description: string | null; category: string | null;
  likelihood: string; impact: string; status: string; mitigation: string | null; score: number;
}

const LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const STATUSES = ['OPEN', 'MITIGATING', 'ACCEPTED', 'CLOSED'];
const levelHue = (l: string) =>
  l === 'CRITICAL' || l === 'HIGH' ? 'cds-tag--rejected' : l === 'MEDIUM' ? 'cds-tag--pending' : 'cds-tag--settled';
const statusHue = (s: string) =>
  s === 'CLOSED' ? 'cds-tag--settled' : s === 'ACCEPTED' ? 'cds-tag--agent' : s === 'MITIGATING' ? 'cds-tag--pending' : 'cds-tag--rejected';

export default function RisksPage() {
  const [risks, setRisks] = useState<Risk[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [likelihood, setLikelihood] = useState('MEDIUM');
  const [impact, setImpact] = useState('MEDIUM');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const res = await apiFetch('/api/v1/risks?orgId=local');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Risks API ${res.status}`);
      setRisks(data.risks || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load risks');
      setRisks([]);
    }
  };

  useEffect(() => { void load(); }, []);

  const create = async () => {
    const t = title.trim();
    if (!t || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/risks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', title: t, likelihood, impact }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setTitle('');
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const cycleStatus = async (r: Risk) => {
    const next = STATUSES[(STATUSES.indexOf(r.status) + 1) % STATUSES.length];
    await apiFetch(`/api/v1/risks/${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    await load();
  };

  const inputCls = 'bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink focus:outline-none focus:border-consul-attested';

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-consul-ink font-display">Risk Register</h1>
          <p className="text-xs text-consul-secondary mt-1">
            What could hurt the company — scored by likelihood × impact, sorted by exposure.
          </p>
        </div>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 flex items-center gap-3 flex-wrap">
        <input value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && void create()}
          placeholder="New risk — e.g. Key person dependency"
          className={`flex-1 min-w-52 ${inputCls}`} />
        <select value={likelihood} onChange={e => setLikelihood(e.target.value)} className={inputCls}>
          {LEVELS.map(l => <option key={l} value={l}>L:{l}</option>)}
        </select>
        <select value={impact} onChange={e => setImpact(e.target.value)} className={inputCls}>
          {LEVELS.map(l => <option key={l} value={l}>I:{l}</option>)}
        </select>
        <Button variant="primary" size="sm" onClick={() => void create()} disabled={creating || !title.trim()}>
          {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
          Add Risk
        </Button>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}

      {!risks ? (
        <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
      ) : risks.length === 0 ? (
        <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-12 text-center">
          <ConsulIcon name="shield-alert" className="w-8 h-8 text-consul-muted mx-auto mb-3" />
          <p className="text-sm text-consul-secondary">No risks logged — the register is empty.</p>
        </div>
      ) : (
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl divide-y divide-consul-hairline">
          {risks.map(r => (
            <button key={r.id} onClick={() => void cycleStatus(r)}
              className="w-full flex items-center gap-3 px-5 py-4 hover:bg-consul-raised/40 transition text-left">
              <span className="font-mono text-xs text-consul-muted w-8 shrink-0">{r.score}</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-consul-ink truncate">{r.title}</div>
                <div className="text-[12px] font-mono text-consul-secondary mt-0.5">
                  L:{r.likelihood} × I:{r.impact}{r.category ? ` · ${r.category}` : ''}
                </div>
              </div>
              <span className={`cds-tag ${statusHue(r.status)} text-[12px] font-mono px-2 py-0.5 rounded border shrink-0`}>[{r.status}]</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
