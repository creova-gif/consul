'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface DocMeta { id: string; title: string; kind: string; version: number; updatedAt: string }
interface Doc extends DocMeta { body: string; orgId: string; createdAt: string }
interface Version { version: number; editedBy: string | null; createdAt: string }

const KINDS = ['doc', 'note', 'spec', 'plan', 'policy'];
const kindHue = (k: string) =>
  k === 'policy' ? 'cds-tag--attested' : k === 'spec' ? 'cds-tag--agent' : k === 'plan' ? 'cds-tag--pending' : 'cds-tag--neutral';
const inputCls = 'w-full bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested';

export default function DocumentsPage() {
  const [docs, setDocs] = useState<DocMeta[] | null>(null);
  const [selected, setSelected] = useState<Doc | null>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('doc');
  const [body, setBody] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const res = await apiFetch('/api/v1/documents?orgId=local');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Documents API ${res.status}`);
      setDocs(data.documents || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load documents');
      setDocs([]);
    }
  };

  useEffect(() => { void load(); }, []);

  const open = async (id: string) => {
    const res = await apiFetch(`/api/v1/documents/${id}`);
    const data = await res.json();
    if (res.ok) {
      setSelected(data.document);
      setVersions(data.versions || []);
      setBody(data.document.body);
      setShowHistory(false);
      setConfirmDelete(false);
    }
  };

  const create = async () => {
    const t = title.trim();
    if (!t || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', title: t, kind, body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setTitle(''); setBody('');
      await load();
      await open(data.document.id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    const res = await apiFetch(`/api/v1/documents/${selected.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    });
    if (!res.ok) { const d = await res.json(); setError(d.error || 'Save failed'); }
    setSaving(false);
    await load();
    await open(selected.id);
  };

  const viewVersion = async (v: number) => {
    if (!selected) return;
    const res = await apiFetch(`/api/v1/documents/${selected.id}/versions/${v}`);
    const data = await res.json();
    if (res.ok) setBody(data.body);
  };

  const remove = async () => {
    if (!selected) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await apiFetch(`/api/v1/documents/${selected.id}`, { method: 'DELETE' });
    setSelected(null);
    setConfirmDelete(false);
    await load();
  };

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Documents & Knowledge</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Company knowledge base — specs, plans, policies. Every save is versioned.
        </p>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-3">
        <div className="flex gap-3">
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="New document title"
            className={`flex-1 ${inputCls}`} />
          <select value={kind} onChange={e => setKind(e.target.value)} className={`${inputCls} w-32`}>
            {KINDS.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <Button variant="primary" size="sm" onClick={() => void create()} disabled={creating || !title.trim()}>
            {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
            Create
          </Button>
        </div>
        <textarea value={body} onChange={e => setBody(e.target.value)} rows={3}
          placeholder="Initial content (markdown supported)…"
          className={`${inputCls} resize-y font-mono text-xs`} />
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-2">
          {!docs ? (
            <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
          ) : docs.length === 0 ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-10 text-center">
              <ConsulIcon name="file-text" className="w-8 h-8 text-consul-muted mx-auto mb-3" />
              <p className="text-sm text-consul-secondary">No documents yet — this is your company knowledge base.</p>
            </div>
          ) : docs.map(d => (
            <button key={d.id} onClick={() => void open(d.id)}
              className={`w-full text-left px-4 py-3 rounded-xl border transition ${selected?.id === d.id ? 'bg-consul-raised border-consul-attested/40' : 'bg-consul-panel/60 border-consul-hairline hover:bg-consul-raised/40'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-consul-ink truncate">{d.title}</span>
                <span className={`cds-tag ${kindHue(d.kind)} text-[12px] font-mono px-2 py-0.5 rounded border shrink-0`}>[{d.kind}]</span>
              </div>
              <div className="text-[12px] font-mono text-consul-secondary mt-1">
                v{d.version} · updated {new Date(d.updatedAt).toLocaleDateString()}
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-3">
          {!selected ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-10 text-center h-full flex items-center justify-center">
              <p className="text-sm text-consul-secondary">Select a document to read or edit.</p>
            </div>
          ) : (
            <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-consul-ink truncate">{selected.title}</h3>
                  <div className="text-[12px] font-mono text-consul-secondary">v{selected.version}</div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => setShowHistory(!showHistory)}>
                    <ConsulIcon name="history" className="w-3.5 h-3.5" /> History
                  </Button>
                  {confirmDelete ? (
                    <Button variant="danger" size="sm" onClick={() => void remove()}>
                      Confirm delete?
                    </Button>
                  ) : (
                    <Button variant="danger" size="sm" onClick={() => void remove()} aria-label="Delete document">
                      <ConsulIcon name="trash2" className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
              {showHistory && (
                <div className="border border-consul-hairline rounded-xl divide-y divide-consul-hairline max-h-40 overflow-y-auto">
                  {versions.map(v => (
                    <button key={v.version} onClick={() => void viewVersion(v.version)}
                      className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-consul-raised/40 transition">
                      <span className="font-mono text-[12px] text-consul-ink">v{v.version}</span>
                      <span className="font-mono text-[12px] text-consul-secondary">
                        {new Date(v.createdAt).toLocaleString()}{v.editedBy ? ` · ${v.editedBy}` : ''}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <textarea value={body} onChange={e => setBody(e.target.value)} rows={16}
                className={`${inputCls} resize-y font-mono text-xs leading-relaxed`} />
              <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving}>
                {saving ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : null}
                Save (creates v{selected.version + 1})
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
