'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface Evaluation {
  certainty: number; uncertainty: number; evidenceCount: number;
  recommendedGate: string; unsupported: boolean; rationale: string;
}
interface Hypothesis {
  id: string; statement: string; kind: string; status: string; priority: string | null;
  evaluation?: Evaluation;
}
interface Entity { id: string; kind: string; name: string; confidence: string | null; source: string }
interface Edge { id: string; from_id: string; to_id: string; kind: string }
interface Execution {
  id: string; kind: string; recommendation: string; status: string; hypothesis_id: string | null; created_at: string;
}
interface Playbook { id: string; name: string; industry: string | null; status: string }

const HYP_STATUSES = ['OPEN', 'TESTING', 'VALIDATED', 'INVALIDATED', 'PARKED'];
const HYP_KINDS = ['market', 'value', 'growth', 'engine', 'pricing', 'channel'];
const statusHue = (s: string) =>
  s === 'VALIDATED' ? 'cds-tag--settled' : s === 'INVALIDATED' || s === 'PARKED' ? 'cds-tag--rejected' : s === 'TESTING' ? 'cds-tag--agent' : 'cds-tag--pending';
const gateHue = (g: string) =>
  g === 'PERSEVERE' ? 'cds-tag--settled' : g === 'KILL' || g === 'PIVOT' ? 'cds-tag--rejected' : 'cds-tag--pending';
const execHue = (s: string) =>
  s === 'EXECUTED' ? 'cds-tag--settled' : s === 'FAILED' || s === 'REJECTED' ? 'cds-tag--rejected' : 'cds-tag--pending';

const inputCls = 'bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink focus:outline-none focus:border-consul-attested';

export default function IntelPage() {
  const [board, setBoard] = useState<Hypothesis[] | null>(null);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [stmt, setStmt] = useState('');
  const [kind, setKind] = useState('market');
  const [creating, setCreating] = useState(false);
  const [entityName, setEntityName] = useState('');
  const [entityKind, setEntityKind] = useState('customer');
  const [showGraph, setShowGraph] = useState(false);
  const [runningPb, setRunningPb] = useState<string | null>(null);
  // Inline micro-forms replacing native dialogs
  const [expFor, setExpFor] = useState<string | null>(null);
  const [expTitle, setExpTitle] = useState('');
  const [evFor, setEvFor] = useState<{ id: string; stance: string } | null>(null);
  const [evObservation, setEvObservation] = useState('');
  const [gateFor, setGateFor] = useState<{ hypId: string; gateId: string; gate: string; rationale: string } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [pbFocus, setPbFocus] = useState<string | null>(null);
  const [pbFocusText, setPbFocusText] = useState('');
  const [pbResult, setPbResult] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const [b, g, e, pb] = await Promise.all([
        apiFetch('/api/v1/hypotheses/board?orgId=local'),
        apiFetch('/api/v1/kg?orgId=local'),
        apiFetch('/api/v1/executions?orgId=local'),
        apiFetch('/api/v1/playbooks?orgId=local'),
      ]);
      const [bd, gd, ed, pbd] = await Promise.all([b.json(), g.json(), e.json(), pb.json()]);
      if (!b.ok) throw new Error(bd.error || `Board API ${b.status}`);
      setBoard(bd.board || []);
      setEntities(gd.entities || []);
      setEdges(gd.edges || []);
      setExecutions(ed.executions || []);
      setPlaybooks(pbd.playbooks || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load venture intelligence');
      setBoard([]);
    }
  };

  useEffect(() => { void load(); }, []);

  const createHypothesis = async () => {
    const s = stmt.trim();
    if (!s || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/hypotheses', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', statement: s, kind }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setStmt('');
      await load();
    } catch (err: any) { setError(err.message); }
    finally { setCreating(false); }
  };

  const createEntity = async () => {
    const n = entityName.trim();
    if (!n) return;
    const res = await apiFetch('/api/v1/kg/entities', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'local', kind: entityKind, name: n }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error); return; }
    setEntityName('');
    await load();
  };

  const submitExperiment = async (h: Hypothesis) => {
    const title = expTitle.trim();
    if (!title) return;
    const res = await apiFetch(`/api/v1/hypotheses/${h.id}/experiments`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) setError((await res.json()).error);
    setExpFor(null); setExpTitle('');
    await load();
  };

  const submitEvidence = async (h: Hypothesis) => {
    const observation = evObservation.trim();
    if (!observation || !evFor) return;
    const res = await apiFetch(`/api/v1/hypotheses/${h.id}/evidence`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ observation, stance: evFor.stance }),
    });
    if (!res.ok) setError((await res.json()).error);
    setEvFor(null); setEvObservation('');
    await load();
  };

  const evaluate = async (h: Hypothesis) => {
    const res = await apiFetch(`/api/v1/hypotheses/${h.id}/evaluate`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) { setError(data.error); return; }
    if (data.gate) {
      setGateFor({ hypId: h.id, gateId: data.gate.id, gate: data.gate.gate, rationale: data.evaluation?.rationale || '' });
    }
    await load();
  };

  const decideGate = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!gateFor) return;
    await apiFetch(`/api/v1/gates/${gateFor.gateId}/decide`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'local', decision }),
    });
    setGateFor(null);
    await load();
  };

  const resolveExecution = async (ex: Execution, status: string) => {
    await apiFetch(`/api/v1/executions/${ex.id}/result`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'local', status }),
    });
    await load();
  };

  const byStatus = (s: string) => (board || []).filter(h => h.status === s);
  const pendingExec = executions.filter(e => e.status === 'PENDING_APPROVAL');

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-consul-ink font-display flex items-center gap-2">
            <ConsulIcon name="brain-circuit" className="w-5 h-5 text-consul-attested" /> Venture Intelligence
          </h1>
          <p className="text-xs text-consul-secondary mt-1">
            Every assumption tracked to evidence. Gates decided on data, not vibes — the moat compounds.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setShowGraph(!showGraph)}>
          <ConsulIcon name="boxes" className="w-3.5 h-3.5" /> {showGraph ? 'Hide Graph' : 'Knowledge Graph'}
        </Button>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}
      {flash && <div className="cds-tag cds-tag--settled text-[12px] border rounded-lg px-3 py-2">{flash}</div>}

      {/* Pending gate decision */}
      {gateFor && (
        <div className="bg-consul-panel/60 border border-consul-attested/50 rounded-2xl p-4 space-y-2">
          <div className="text-[12px] font-mono uppercase tracking-wider text-consul-muted">Gate proposed — {gateFor.gate}</div>
          {gateFor.rationale && <p className="text-sm text-consul-secondary">{gateFor.rationale}</p>}
          <div className="flex items-center gap-2 pt-1">
            <Button variant="primary" size="sm" onClick={() => void decideGate('APPROVED')}>Approve gate</Button>
            <Button variant="ghost" size="sm" onClick={() => void decideGate('REJECTED')}>Reject</Button>
            <button onClick={() => setGateFor(null)} className="text-[12px] font-mono text-consul-muted hover:text-consul-ink ml-auto">dismiss</button>
          </div>
        </div>
      )}

      {/* New hypothesis composer */}
      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-3">
        <div className="text-[12px] font-mono uppercase tracking-wider text-consul-muted">New hypothesis</div>
        <div className="flex items-center gap-3 flex-wrap">
          <input value={stmt} onChange={e => setStmt(e.target.value)} onKeyDown={e => e.key === 'Enter' && void createHypothesis()}
            placeholder="e.g. SMBs will pay $99/mo for automated covenant monitoring"
            className={`flex-1 min-w-64 ${inputCls}`} />
          <select value={kind} onChange={e => setKind(e.target.value)} className={inputCls}>
            {HYP_KINDS.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
          <Button variant="primary" size="sm" onClick={() => void createHypothesis()} disabled={creating || !stmt.trim()}>
            {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
            Hypothesize
          </Button>
        </div>
      </div>

      {/* Pending executions */}
      {pendingExec.length > 0 && (
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-2">
          <div className="text-[12px] font-mono uppercase tracking-wider text-consul-muted flex items-center gap-1.5">
            <ConsulIcon name="send" className="w-3 h-3" /> Awaiting approval — {pendingExec.length}
          </div>
          {pendingExec.map(ex => (
            <div key={ex.id} className="flex items-center gap-3 px-3 py-2.5 bg-consul-void/60 border border-consul-hairline rounded-xl">
              <span className={`cds-tag ${execHue(ex.status)} text-[12px] font-mono px-2 py-0.5 rounded border shrink-0`}>[{ex.kind}]</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm text-consul-ink truncate">{ex.recommendation}</div>
                <div className="text-[12px] font-mono text-consul-muted">{new Date(ex.created_at).toLocaleDateString()}</div>
              </div>
              <Button variant="primary" size="sm" onClick={() => void resolveExecution(ex, 'EXECUTED')}>Executed</Button>
              <Button variant="ghost" size="sm" onClick={() => void resolveExecution(ex, 'REJECTED')}>Reject</Button>
            </div>
          ))}
        </div>
      )}

      {/* Hypothesis board */}
      {!board ? (
        <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
      ) : board.length === 0 ? (
        <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-12 text-center">
          <ConsulIcon name="flask-conical" className="w-8 h-8 text-consul-muted mx-auto mb-3" />
          <p className="text-sm text-consul-secondary">No hypotheses yet — state what you believe and we'll track it to evidence.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {HYP_STATUSES.map(s => {
            const items = byStatus(s);
            if (items.length === 0 && s !== 'OPEN' && s !== 'TESTING') return null;
            return (
              <div key={s} className="bg-consul-panel/40 border border-consul-hairline rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className={`cds-tag ${statusHue(s)} text-[12px] font-mono px-2 py-0.5 rounded border`}>[{s}]</span>
                  <span className="text-[12px] font-mono text-consul-muted">{items.length}</span>
                </div>
                {items.map(h => (
                  <div key={h.id} className="bg-consul-void/60 border border-consul-hairline rounded-xl p-3 space-y-2">
                    <div className="text-[13px] font-semibold text-consul-ink leading-snug">{h.statement}</div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[12px] font-mono text-consul-muted uppercase">{h.kind}</span>
                      {h.priority && <span className="text-[12px] font-mono text-consul-attested">{h.priority}</span>}
                      {h.evaluation && (
                        <>
                          <span className={`cds-tag ${gateHue(h.evaluation.recommendedGate)} text-[12px] font-mono px-1.5 py-0.5 rounded border`}>
                            {h.evaluation.recommendedGate}
                          </span>
                          <span className="text-[12px] font-mono text-consul-secondary">
                            {(h.evaluation.certainty * 100).toFixed(0)}% sure · {h.evaluation.evidenceCount} ev
                          </span>
                        </>
                      )}
                    </div>
                    {h.evaluation?.unsupported && (
                      <div className="text-[12px] text-consul-attested font-mono">⚠ unsupported assumption — no evidence</div>
                    )}
                    <div className="flex items-center gap-1.5 pt-1 border-t border-consul-hairline/60">
                      <button onClick={() => { setExpFor(expFor === h.id ? null : h.id); setExpTitle(''); setEvFor(null); }} className="text-[12px] font-mono text-consul-secondary hover:text-consul-ink">+ experiment</button>
                      <button onClick={() => { setEvFor(evFor?.id === h.id ? null : { id: h.id, stance: 'supports' }); setEvObservation(''); setExpFor(null); }} className="text-[12px] font-mono text-consul-secondary hover:text-emerald-600">+ supports</button>
                      <button onClick={() => { setEvFor(evFor?.id === h.id && evFor.stance === 'refutes' ? null : { id: h.id, stance: 'refutes' }); setEvObservation(''); setExpFor(null); }} className="text-[12px] font-mono text-consul-secondary hover:text-red-500">+ refutes</button>
                      <button onClick={() => void evaluate(h)} className="text-[12px] font-mono text-consul-attested hover:underline ml-auto">evaluate →</button>
                    </div>
                    {expFor === h.id && (
                      <div className="flex items-center gap-2 pt-1">
                        <input value={expTitle} onChange={e => setExpTitle(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && void submitExperiment(h)}
                          placeholder="Experiment title" autoFocus
                          className={`flex-1 min-w-0 ${inputCls}`} />
                        <Button variant="primary" size="sm" onClick={() => void submitExperiment(h)} disabled={!expTitle.trim()}>Add</Button>
                      </div>
                    )}
                    {evFor?.id === h.id && (
                      <div className="flex items-center gap-2 pt-1">
                        <input value={evObservation} onChange={e => setEvObservation(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && void submitEvidence(h)}
                          placeholder={`Observation that ${evFor.stance === 'supports' ? 'supports' : 'refutes'} this`} autoFocus
                          className={`flex-1 min-w-0 ${inputCls}`} />
                        <Button variant="primary" size="sm" onClick={() => void submitEvidence(h)} disabled={!evObservation.trim()}>Log</Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Knowledge graph strip */}
      {showGraph && (
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="text-[12px] font-mono uppercase tracking-wider text-consul-muted">Knowledge graph — {entities.length} nodes, {edges.length} edges</div>
            <input value={entityName} onChange={e => setEntityName(e.target.value)} onKeyDown={e => e.key === 'Enter' && void createEntity()}
              placeholder="New entity — customer, competitor, metric…"
              className={`flex-1 min-w-48 ${inputCls}`} />
            <select value={entityKind} onChange={e => setEntityKind(e.target.value)} className={inputCls}>
              {['customer', 'market', 'competitor', 'finance', 'metric', 'product', 'person', 'decision'].map(k => <option key={k} value={k}>{k}</option>)}
            </select>
            <Button variant="primary" size="sm" onClick={() => void createEntity()} disabled={!entityName.trim()}>
              <ConsulIcon name="plus" className="w-3.5 h-3.5" /> Add
            </Button>
            <Button variant="ghost" size="sm" onClick={async () => {
              const res = await apiFetch('/api/v1/intel/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orgId: 'local' }) });
              const data = await res.json();
              if (res.ok) setFlash(`Synced modules → graph: ${data.sync.created} new, ${data.sync.updated} updated, ${data.sync.pruned} pruned`);
              else setError(data.error);
              await load();
            }}>Sync modules → graph</Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {entities.map(en => (
              <span key={en.id} className="cds-tag cds-tag--pending text-[12px] font-mono px-2 py-1 rounded border">
                {en.kind}:{en.name}{en.confidence ? ` ·${en.confidence}` : ''}
              </span>
            ))}
            {entities.length === 0 && <span className="text-xs text-consul-muted">Empty — every customer, competitor, metric and decision compounds here.</span>}
          </div>
          {edges.length > 0 && (
            <div className="text-[12px] font-mono text-consul-secondary space-y-0.5">
              {edges.slice(0, 12).map(ed => {
                const f = entities.find(x => x.id === ed.from_id);
                const t = entities.find(x => x.id === ed.to_id);
                return <div key={ed.id}>{f?.name || '?'} —{ed.kind.replace(/_/g, ' ')}→ {t?.name || '?'}</div>;
              })}
            </div>
          )}
        </div>
      )}

      {/* Playbooks */}
      {playbooks.length > 0 && (
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-4">
          <div className="text-[12px] font-mono uppercase tracking-wider text-consul-muted mb-2">Playbooks</div>
          <div className="flex flex-wrap gap-1.5">
            {playbooks.map(pb => (
              <div key={pb.id} className="inline-flex flex-col">
                <button disabled={runningPb !== null || pb.status !== 'AVAILABLE'}
                  onClick={() => { setPbFocus(pbFocus === pb.id ? null : pb.id); setPbFocusText(''); setPbResult(null); }}
                  className="cds-tag cds-tag--agent text-[12px] font-mono px-2 py-1 rounded border hover:border-consul-attested disabled:opacity-50">
                  {runningPb === pb.id ? 'running…' : pb.name}{pb.industry ? ` · ${pb.industry}` : ''}
                </button>
                {pbFocus === pb.id && (
                  <div className="mt-1 flex items-center gap-2">
                    <input value={pbFocusText} onChange={e => setPbFocusText(e.target.value)}
                      placeholder="Optional focus (blank = full playbook)"
                      className={`w-64 ${inputCls}`} />
                    <Button variant="primary" size="sm" disabled={runningPb !== null}
                      onClick={async () => {
                        setRunningPb(pb.id);
                        try {
                          const res = await apiFetch(`/api/v1/playbooks/${pb.id}/run`, {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ orgId: 'local', focus: pbFocusText || undefined }),
                          });
                          const data = await res.json();
                          if (!res.ok) { setError(data.error); return; }
                          setPbResult(`Run complete${data.simulated ? ' (simulated provider)' : ''} — ${String(data.output?.executiveBriefing || '').slice(0, 300)}`);
                          setPbFocus(null);
                          await load();
                        } finally { setRunningPb(null); }
                      }}>Run</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {pbResult && <div className="cds-tag cds-tag--settled text-[12px] border rounded-lg px-3 py-2 mt-2">{pbResult}</div>}
        </div>
      )}
    </div>
  );
}
