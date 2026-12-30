'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';

import Link from 'next/link';
import { apiFetch } from '../../../utils/api';
import Button from '../../../components/cds/Button';
import ConsulIcon from '../../../components/cds/Icon';

interface Member { userId: string; role: string; lastSeen: string | null; online: boolean; joinedAt: string }
interface Session { id: string; orgId: string; title: string; runId: string | null; ownerId: string; status: string; createdAt: string; updatedAt: string }
interface Ev { id: number; kind: string; actorId: string | null; body: any; createdAt: string }

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

function eventText(ev: Ev): string {
  const b = ev.body || {};
  if (typeof b.text === 'string') return b.text;
  if (typeof b.status === 'string') return `status → ${b.status}`;
  if (typeof b.to === 'string' || typeof b.userId === 'string') return `handoff → ${b.to || b.userId}`;
  return JSON.stringify(b);
}

export default function SessionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [me, setMe] = useState<{ userId: string; email: string } | null>(null);
  const [handoffTo, setHandoffTo] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef(0);

  useEffect(() => {
    apiFetch('/auth/me').then(r => r.ok ? r.json() : null).then(d => {
      if (d?.user) setMe({ userId: d.user.user_id || d.user.id, email: d.user.email });
    }).catch(() => {});
  }, []);

  const loadMeta = async () => {
    try {
      const res = await apiFetch(`/api/v1/sessions/${id}`);
      if (!res.ok) throw new Error(res.status === 403 ? 'Not a member of this session' : `Session API ${res.status}`);
      const data = await res.json();
      setSession(data.session);
      setMembers(data.members || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const loadEvents = async (after = 0) => {
    const res = await apiFetch(`/api/v1/sessions/${id}/events?after=${after}`);
    if (!res.ok) return;
    const data = await res.json();
    const evs: Ev[] = data.events || [];
    if (evs.length) {
      cursorRef.current = evs[evs.length - 1].id;
      setEvents(prev => {
        const seen = new Set(prev.map(e => e.id));
        return [...prev, ...evs.filter(e => !seen.has(e.id))];
      });
    }
  };

  // SSE stream + presence heartbeat + meta polling
  useEffect(() => {
    void loadMeta();
    void loadEvents();
    let alive = true;
    const ac = new AbortController();

    (async () => {
      try {
        const res = await apiFetch(`/api/v1/sessions/${id}/stream?after=${cursorRef.current}`, { signal: ac.signal });
        if (!res.ok || !res.body) return;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        while (alive) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const frames = buf.split('\n\n');
          buf = frames.pop() ?? '';
          for (const frame of frames) {
            const name = /^event: (.+)$/m.exec(frame)?.[1];
            const data = /^data: (.+)$/m.exec(frame)?.[1];
            if (!data) continue;
            try {
              const ev = JSON.parse(data);
              if (name === 'stream.timeout') {
                cursorRef.current = Number((ev as any)?.resumeAfter || cursorRef.current);
              } else if (ev.kind) {
                cursorRef.current = Math.max(cursorRef.current, ev.id);
                setEvents(prev => prev.some(e => e.id === ev.id) ? prev : [...prev, ev]);
              }
            } catch { /* heartbeat comment frames */ }
          }
        }
      } catch { /* stream closed */ }
      // reconnect with resume cursor
      if (alive) setTimeout(() => { if (alive) void loadEvents(cursorRef.current); }, 500);
    })();

    const hb = setInterval(() => {
      void apiFetch(`/api/v1/sessions/${id}/presence`, { method: 'POST' }).catch(() => {});
    }, 15_000);
    const metaPoll = setInterval(() => { void loadMeta(); }, 30_000);
    return () => { alive = false; ac.abort(); clearInterval(hb); clearInterval(metaPoll); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [events.length]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const res = await apiFetch(`/api/v1/sessions/${id}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'comment', body: { text } }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Send failed (${res.status})`);
      setDraft('');
      await loadEvents(cursorRef.current);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const setStatus = async (status: string) => {
    const res = await apiFetch(`/api/v1/sessions/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await loadMeta();
  };

  const handoff = async () => {
    if (!handoffTo) return;
    const res = await apiFetch(`/api/v1/sessions/${id}/handoff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: handoffTo }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || 'Handoff failed');
    else { setHandoffTo(''); await loadMeta(); await loadEvents(cursorRef.current); }
  };

  const myRole = members.find(m => me && m.userId === me.userId)?.role
    || (session && me && session.ownerId === me.userId ? 'OWNER' : null);
  const isOwner = myRole === 'OWNER';
  const canComment = ['OWNER', 'ADMIN', 'APPROVER', 'CONTRIBUTOR'].includes(myRole || '');

  return (
    <div className="p-6 space-y-4 max-w-6xl">
      <Link href="/dashboard/sessions" className="inline-flex items-center gap-1.5 text-xs text-consul-secondary hover:text-consul-ink">
        <ConsulIcon name="arrow-left" className="w-3.5 h-3.5" /> All sessions
      </Link>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}
      {!session && !error && <ConsulIcon name="loader" className="w-5 h-5 animate-spin text-consul-secondary" />}

      {session && (
        <>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-consul-ink font-display">{session.title}</h1>
              <div className="text-[12px] font-mono text-consul-secondary mt-1">
                {session.id} · {session.status} · {myRole ? `you: ${myRole}` : 'observer'}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`cds-tag ${session.status === 'ACTIVE' ? 'cds-tag--settled' : session.status === 'PAUSED' ? 'cds-tag--pending' : 'cds-tag--neutral'} text-[12px] font-mono px-2 py-0.5 rounded border`}>
                {session.status}
              </span>
              {(myRole === 'OWNER' || myRole === 'ADMIN') && ['ACTIVE', 'PAUSED', 'COMPLETED'].map(st => (
                st !== session.status && (
                  <button key={st} onClick={() => void setStatus(st)}
                    className="text-[12px] font-mono text-consul-muted hover:text-consul-ink transition">
                    {st === 'ACTIVE' ? 'resume' : st === 'PAUSED' ? 'pause' : 'complete'}
                  </button>
                )
              ))}
            </div>
          </div>

          {/* Roster — presence + role tags */}
          <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3">
            <span className="text-[12px] font-mono text-consul-muted uppercase tracking-wider">Roster</span>
            {members.map(m => (
              <span key={m.userId} className="inline-flex items-center gap-1.5 text-[12px] font-mono">
                <span className={`w-1.5 h-1.5 rounded-full ${m.online ? 'bg-consul-settled' : 'bg-consul-muted'}`} />
                <span className="text-consul-ink">{m.userId}</span>
                <span className={`cds-tag ${m.role === 'OWNER' ? 'cds-tag--attested' : m.role === 'APPROVER' ? 'cds-tag--pending' : 'cds-tag--neutral'} text-[12px] px-1.5 py-0.5 rounded border`}>{m.role}</span>
              </span>
            ))}
            {isOwner && members.length > 1 && (
              <span className="ml-auto inline-flex items-center gap-2">
                <select value={handoffTo} onChange={e => setHandoffTo(e.target.value)}
                  className="bg-consul-void border border-consul-hairline rounded-lg px-2 py-1 text-[12px] font-mono text-consul-ink">
                  <option value="">handoff to…</option>
                  {members.filter(m => m.userId !== session.ownerId).map(m => (
                    <option key={m.userId} value={m.userId}>{m.userId} ({m.role})</option>
                  ))}
                </select>
                <Button variant="primary" size="sm" onClick={() => void handoff()} disabled={!handoffTo}>
                  <ConsulIcon name="user-check" className="w-3.5 h-3.5" /> Handoff
                </Button>
              </span>
            )}
          </div>

          {/* Event ledger */}
          <div className="bg-consul-panel/40 border border-consul-hairline rounded-2xl p-4 min-h-[320px] max-h-[55vh] overflow-y-auto space-y-3">
            {events.length === 0 && (
              <p className="text-sm text-consul-secondary text-center py-10">No events yet — comments and status changes appear here live.</p>
            )}
            {events.map(ev => {
              const isComment = ev.kind === 'comment';
              const isNote = ev.kind === 'note';
              return isComment || isNote ? (
                <div key={ev.id} className="flex items-start gap-3">
                  {isNote ? (
                    <span className="w-6 h-6 rounded-md bg-consul-agent/10 border border-consul-agent/40 flex items-center justify-center shrink-0 mt-0.5">
                      <ConsulIcon name="bot" className="w-3.5 h-3.5 text-consul-agent" />
                    </span>
                  ) : (
                    <span className="w-6 h-6 rounded-md bg-consul-raised border border-consul-hairline flex items-center justify-center text-[12px] font-bold text-consul-ink shrink-0 mt-0.5">
                      {(ev.actorId || '?').replace(/^user_/, '').slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] text-consul-ink leading-relaxed">{eventText(ev)}</div>
                    <div className="text-[12px] font-mono text-consul-muted mt-0.5">
                      {isNote ? 'agent' : ev.actorId || 'system'} · {fmtTime(ev.createdAt)}
                    </div>
                  </div>
                </div>
              ) : (
                <div key={ev.id} className="text-center py-0.5">
                  <span className="text-[12px] font-mono text-consul-muted">
                    {ev.kind.toUpperCase()} · {eventText(ev)} · {ev.actorId || 'system'} · {fmtTime(ev.createdAt)}
                  </span>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {canComment ? (
            <div className="flex items-center gap-2">
              <input
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && void send()}
                placeholder="Comment on this session…"
                className="flex-1 bg-consul-panel border border-consul-hairline rounded-xl px-3 py-2.5 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested"
              />
              <Button variant="primary" size="sm" onClick={() => void send()} disabled={sending || !draft.trim()}>
                {sending ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="send" className="w-3.5 h-3.5" />}
                Send
              </Button>
            </div>
          ) : (
            <p className="text-[12px] font-mono text-consul-muted">Read-only — your role can observe but not comment.</p>
          )}
        </>
      )}
    </div>
  );
}
