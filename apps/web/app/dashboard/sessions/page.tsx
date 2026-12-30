'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface SessionRow {
  id: string;
  orgId: string;
  title: string;
  runId: string | null;
  ownerId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/v1/sessions?orgId=local');
      if (!res.ok) {
        if (res.status === 401) throw new Error('Sign in to view sessions');
        throw new Error(`Sessions API ${res.status}`);
      }
      const data = await res.json();
      setSessions(data.sessions || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const create = async () => {
    const t = title.trim();
    if (!t || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', title: t }),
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

  const statusHue = (s: string) =>
    s === 'ACTIVE' ? 'cds-tag--settled' : s === 'PAUSED' ? 'cds-tag--pending' : s === 'COMPLETED' ? 'cds-tag--neutral' : 'cds-tag--neutral';

  const rel = (iso: string) => {
    const d = Date.now() - new Date(iso).getTime();
    const m = Math.floor(d / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-consul-ink font-display">Sessions</h1>
          <p className="text-xs text-consul-secondary mt-1">
            Shared agent work — comments, presence, handoffs.
          </p>
        </div>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 flex items-center gap-3">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && void create()}
          placeholder="New session title — e.g. Q1 fundraise war room"
          className="flex-1 bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested"
        />
        <Button variant="primary" size="sm" onClick={() => void create()} disabled={creating || !title.trim()}>
          {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
          New Session
        </Button>
      </div>

      {error && (
        <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>
      )}

      {loading ? (
        <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
      ) : sessions.length === 0 ? (
        <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-12 text-center">
          <ConsulIcon name="messages-square" className="w-8 h-8 text-consul-muted mx-auto mb-3" />
          <p className="text-sm text-consul-secondary">No sessions yet — create one to start a shared agent workspace.</p>
        </div>
      ) : (
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl divide-y divide-consul-hairline">
          {sessions.map(s => (
            <Link key={s.id} href={`/dashboard/sessions/${s.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-consul-raised/40 transition">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-consul-ink truncate">{s.title}</div>
                <div className="text-[12px] font-mono text-consul-secondary mt-0.5">
                  updated {rel(s.updatedAt)}
                </div>
              </div>
              <span className={`cds-tag ${statusHue(s.status)} text-[12px] font-mono px-2 py-0.5 rounded border`}>{s.status}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
