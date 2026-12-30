'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface Milestone { id: string; title: string; status: string; dueDate: string | null }
interface Goal {
  id: string; title: string; description: string | null; horizon: string | null;
  status: string; progress: number; milestones: Milestone[];
}

const MS_ORDER = ['PENDING', 'IN_PROGRESS', 'DONE', 'BLOCKED'];
const goalHue = (s: string) =>
  s === 'ACHIEVED' ? 'cds-tag--settled' : s === 'ABANDONED' ? 'cds-tag--rejected' : 'cds-tag--agent';
const msHue = (s: string) =>
  s === 'DONE' ? 'cds-tag--settled' : s === 'BLOCKED' ? 'cds-tag--rejected'
    : s === 'IN_PROGRESS' ? 'cds-tag--pending' : 'cds-tag--neutral';

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState('');
  const [creating, setCreating] = useState(false);
  const [msFor, setMsFor] = useState<string | null>(null);
  const [msTitle, setMsTitle] = useState('');

  const load = async () => {
    setError(null);
    try {
      const res = await apiFetch('/api/v1/goals?orgId=local');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Goals API ${res.status}`);
      setGoals(data.goals || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load goals');
      setGoals([]);
    }
  };

  useEffect(() => { void load(); }, []);

  const create = async () => {
    const t = title.trim();
    if (!t || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', title: t, horizon: horizon.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setTitle(''); setHorizon('');
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const submitMilestone = async (goalId: string) => {
    const t = msTitle.trim();
    if (!t) return;
    const res = await apiFetch(`/api/v1/goals/${goalId}/milestones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: t }),
    });
    if (!res.ok) { const d = await res.json(); setError(d.error || 'Milestone failed'); }
    setMsFor(null); setMsTitle('');
    await load();
  };

  const cycleMilestone = async (ms: Milestone) => {
    const next = MS_ORDER[(MS_ORDER.indexOf(ms.status) + 1) % MS_ORDER.length];
    await apiFetch(`/api/v1/milestones/${ms.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    });
    await load();
  };

  const achieve = async (g: Goal) => {
    const res = await apiFetch(`/api/v1/goals/${g.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'ACHIEVED' }),
    });
    if (!res.ok) { const d = await res.json(); setError(d.error || 'Update failed'); }
    await load();
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-consul-ink font-display">Goals & Milestones</h1>
          <p className="text-xs text-consul-secondary mt-1">
            Execution tracking — what the company is trying to achieve and how far along it is.
          </p>
        </div>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 flex items-center gap-3">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && void create()}
          placeholder="New goal — e.g. Reach $10k MRR"
          className="flex-1 bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested"
        />
        <input
          value={horizon}
          onChange={e => setHorizon(e.target.value)}
          placeholder="Horizon (Q1 2027)"
          className="w-36 bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested"
        />
        <Button variant="primary" size="sm" onClick={() => void create()} disabled={creating || !title.trim()}>
          {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
          New Goal
        </Button>
      </div>

      {error && (
        <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>
      )}

      {!goals ? (
        <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
      ) : goals.length === 0 ? (
        <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-12 text-center">
          <ConsulIcon name="target" className="w-8 h-8 text-consul-muted mx-auto mb-3" />
          <p className="text-sm text-consul-secondary">No goals yet — define what the company is trying to achieve.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map(g => (
            <div key={g.id} className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-consul-ink">{g.title}</h3>
                    <span className={`cds-tag ${goalHue(g.status)} text-[12px] font-mono px-2 py-0.5 rounded border`}>[{g.status}]</span>
                    {g.horizon && <span className="font-mono text-[12px] text-consul-secondary">{g.horizon}</span>}
                  </div>
                  {g.description && <p className="mt-1 text-xs text-consul-secondary">{g.description}</p>}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-20 h-1.5 bg-consul-void rounded-full overflow-hidden">
                    <div className="h-full bg-consul-attested transition-all" style={{ width: `${g.progress}%` }} />
                  </div>
                  <span className="font-mono text-[12px] text-consul-secondary">{g.progress}%</span>
                  {g.status === 'ACTIVE' && (
                    <Button variant="ghost" size="sm" onClick={() => void achieve(g)}>Achieve</Button>
                  )}
                </div>
              </div>
              <div className="mt-3 space-y-1">
                {g.milestones.map(ms => (
                  <button key={ms.id} onClick={() => void cycleMilestone(ms)}
                    className="w-full flex items-center gap-2 text-left px-2 py-1.5 rounded-lg hover:bg-consul-raised/40 transition-colors">
                    <span className={`cds-tag ${msHue(ms.status)} text-[12px] font-mono px-2 py-0.5 rounded border shrink-0`}>[{ms.status}]</span>
                    <span className={`text-sm ${ms.status === 'DONE' ? 'line-through text-consul-muted' : 'text-consul-ink'}`}>{ms.title}</span>
                    {ms.dueDate && <span className="ml-auto font-mono text-[12px] text-consul-muted">{ms.dueDate}</span>}
                  </button>
                ))}
                {msFor === g.id ? (
                  <div className="flex items-center gap-2 px-2 py-1">
                    <input
                      value={msTitle}
                      onChange={e => setMsTitle(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && void submitMilestone(g.id)}
                      placeholder="Milestone title" autoFocus
                      className="flex-1 bg-consul-void border border-consul-hairline rounded-lg px-3 py-1.5 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested"
                    />
                    <Button variant="primary" size="sm" onClick={() => void submitMilestone(g.id)} disabled={!msTitle.trim()}>Add</Button>
                    <Button variant="ghost" size="sm" onClick={() => { setMsFor(null); setMsTitle(''); }}>Cancel</Button>
                  </div>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => { setMsFor(g.id); setMsTitle(''); }} className="mt-1">+ Milestone</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
