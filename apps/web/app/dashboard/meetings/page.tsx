'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface Meeting {
  id: string; title: string; scheduledAt: string | null; attendees: string | null;
  agenda: string | null; notes: string | null; status: string;
}

const STATUSES = ['SCHEDULED', 'HELD', 'CANCELLED'];
const statusHue = (s: string) =>
  s === 'HELD' ? 'cds-tag--settled' : s === 'CANCELLED' ? 'cds-tag--rejected' : 'cds-tag--pending';
const inputCls = 'w-full bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested';

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[] | null>(null);
  const [selected, setSelected] = useState<Meeting | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('');
  const [attendees, setAttendees] = useState('');
  const [agenda, setAgenda] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const res = await apiFetch('/api/v1/meetings?orgId=local');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Meetings API ${res.status}`);
      setMeetings(data.meetings || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load meetings');
      setMeetings([]);
    }
  };

  useEffect(() => { void load(); }, []);

  const create = async () => {
    const t = title.trim();
    if (!t || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: 'local', title: t,
          scheduledAt: when ? new Date(when).toISOString() : null,
          attendees: attendees.trim() || null,
          agenda: agenda.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setTitle(''); setWhen(''); setAttendees(''); setAgenda('');
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const select = (m: Meeting) => {
    setSelected(m);
    setNotes(m.notes || '');
    setAgenda(m.agenda || '');
  };

  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    const res = await apiFetch(`/api/v1/meetings/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agenda, notes }),
    });
    if (!res.ok) { const d = await res.json(); setError(d.error || 'Save failed'); }
    setSaving(false);
    await load();
  };

  const setStatus = async (status: string) => {
    if (!selected) return;
    await apiFetch(`/api/v1/meetings/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await load();
    const fresh = meetings?.find(m => m.id === selected.id);
    if (fresh) select({ ...fresh, status });
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Meetings</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Prep with an agenda, follow up with notes — founder syncs, investor calls, board meetings.
        </p>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-3">
        <div className="flex gap-3 flex-wrap">
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Meeting title"
            className={`flex-1 min-w-48 ${inputCls}`} />
          <input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} className={`${inputCls} w-52`} />
          <input value={attendees} onChange={e => setAttendees(e.target.value)} placeholder="Attendees (comma-separated)"
            className={`flex-1 min-w-48 ${inputCls}`} />
          <Button variant="primary" size="sm" onClick={() => void create()} disabled={creating || !title.trim()}>
            {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
            Schedule
          </Button>
        </div>
        <textarea value={agenda} onChange={e => setAgenda(e.target.value)} rows={2}
          placeholder="Agenda (prep) — what needs deciding?"
          className={`${inputCls} resize-y`} />
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-2">
          {!meetings ? (
            <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
          ) : meetings.length === 0 ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-10 text-center">
              <ConsulIcon name="calendar-days" className="w-8 h-8 text-consul-muted mx-auto mb-3" />
              <p className="text-sm text-consul-secondary">No meetings scheduled.</p>
            </div>
          ) : meetings.map(m => (
            <button key={m.id} onClick={() => select(m)}
              className={`w-full text-left px-4 py-3 rounded-xl border transition ${selected?.id === m.id ? 'bg-consul-raised border-consul-attested/40' : 'bg-consul-panel/60 border-consul-hairline hover:bg-consul-raised/40'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-consul-ink truncate">{m.title}</span>
                <span className={`cds-tag ${statusHue(m.status)} text-[12px] font-mono px-2 py-0.5 rounded border shrink-0`}>[{m.status}]</span>
              </div>
              <div className="text-[12px] font-mono text-consul-secondary mt-1">
                {m.scheduledAt ? new Date(m.scheduledAt).toLocaleString() : 'unscheduled'}
                {m.attendees ? ` · ${m.attendees}` : ''}
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-3">
          {!selected ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-10 text-center h-full flex items-center justify-center">
              <p className="text-sm text-consul-secondary">Select a meeting to prep agenda and capture follow-up notes.</p>
            </div>
          ) : (
            <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-consul-ink">{selected.title}</h3>
                <div className="flex gap-2">
                  {STATUSES.map(s => (
                    <Button key={s} variant={selected.status === s ? 'primary' : 'ghost'} size="sm" onClick={() => void setStatus(s)}>
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[12px] font-mono text-consul-secondary uppercase tracking-wider">Agenda — prep</label>
                <textarea value={agenda} onChange={e => setAgenda(e.target.value)} rows={4}
                  placeholder="What needs deciding? Who owns what follow-up?"
                  className={`${inputCls} resize-y mt-1`} />
              </div>
              <div>
                <label className="text-[12px] font-mono text-consul-secondary uppercase tracking-wider">Notes — follow-up</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={5}
                  placeholder="Decisions made, action items, owners…"
                  className={`${inputCls} resize-y mt-1`} />
              </div>
              <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving}>
                {saving ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="check" className="w-3.5 h-3.5" />}
                Save
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
