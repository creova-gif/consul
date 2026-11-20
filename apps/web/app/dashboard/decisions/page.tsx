'use client';

import { useEffect, useState } from 'react';
import { Scale, Loader2, Sparkles, ChevronDown, ChevronRight, FileText, BrainCircuit, GitBranch, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../../utils/api';

interface DecisionSource {
  type: 'memory' | 'venture' | 'run';
  ref: string;
  title: string;
}

interface DecisionRecord {
  id: string;
  date: string;
  title: string;
  status: string;
  context: string;
  decision: string;
  consequences: string;
  created_at: string;
  question?: string | null;
  sources_json?: string | null;
}

const statusStyle = (status: string) => {
  switch (status) {
    case 'ACCEPTED':
      return 'bg-consul-settled/15 text-consul-settled border-consul-settled/30';
    case 'PROPOSED':
      return 'bg-consul-attested/15 text-consul-attested border-consul-attested/30';
    case 'SUPERSEDED':
      return 'bg-consul-raised/15 text-consul-secondary border-consul-hairline';
    default:
      return 'bg-consul-raised/15 text-consul-secondary border-consul-hairline';
  }
};

const sourceIcon = (type: string) => {
  switch (type) {
    case 'memory':
      return <BrainCircuit className="w-3 h-3 text-consul-agent" />;
    case 'run':
      return <GitBranch className="w-3 h-3 text-consul-pending" />;
    default:
      return <FileText className="w-3 h-3 text-consul-attested" />;
  }
};

export default function DecisionsPage() {
  const [records, setRecords] = useState<DecisionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiFetch('/api/v1/decisions')
      .then(async res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (alive) setRecords(data.decisions || []);
      })
      .catch(() => {
        if (alive) setFetchError('Decision records unavailable — Consul API did not respond.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
  }, []);

  const ask = async () => {
    const q = question.trim();
    if (!q) return;
    setAsking(true);
    setAskError(null);
    try {
      const res = await apiFetch('/api/v1/decisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setAskError(data.error || `Decision analysis failed (${res.status})`);
        return;
      }
      setRecords(prev => [data.record, ...prev]);
      setExpanded(data.record.id);
      setQuestion('');
    } catch {
      setAskError('Consul API did not respond — check that the orchestrator is running.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-consul-hairline">
        <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
          <Scale className="w-6 h-6 text-consul-attested" /> Sourced Decision Records
        </h1>
        <p className="text-consul-secondary text-xs sm:text-sm mt-1">
          Founder questions analyzed against cited Brain memories, venture entities, and runtime runs — recorded as ADRs.
        </p>
      </div>

      {/* Ask box */}
      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
        <label htmlFor="decision-question" className="text-xs font-bold uppercase tracking-wider text-consul-secondary">
          Ask Consul a decision question
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="decision-question"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !asking) ask(); }}
            placeholder="e.g. Should we expand into Canada or East Africa first?"
            className="flex-1 bg-consul-void border border-consul-hairline rounded-xl px-4 py-2.5 text-sm text-consul-ink placeholder:text-consul-muted focus:outline-none focus:border-consul-attested/50"
          />
          <button
            onClick={ask}
            disabled={asking || !question.trim()}
            className="flex items-center gap-2 bg-consul-attested hover:bg-consul-attested disabled:opacity-40 disabled:cursor-not-allowed text-consul-ink text-sm font-semibold px-5 py-2.5 rounded-xl transition"
          >
            {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Analyze
          </button>
        </div>
        {askError && (
          <p className="mt-2 text-xs text-consul-rejected flex items-center gap-1.5" role="alert">
            <AlertTriangle className="w-3.5 h-3.5" /> {askError}
          </p>
        )}
      </div>

      {/* Record list */}
      {loading ? (
        <div className="flex items-center gap-2 text-consul-secondary text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading decision records…
        </div>
      ) : fetchError ? (
        <div className="bg-consul-rejected/10 border border-consul-rejected/30 rounded-xl p-4 text-sm text-consul-rejected" role="alert">{fetchError}</div>
      ) : records.length === 0 ? (
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-xl p-8 text-center text-consul-muted text-sm">
          No decision records yet. Ask a question above to produce the first sourced record.
        </div>
      ) : (
        <div className="space-y-3">
          {records.map(rec => {
            const open = expanded === rec.id;
            let sources: DecisionSource[] = [];
            try {
              if (rec.sources_json) sources = JSON.parse(rec.sources_json);
            } catch { /* malformed sources render as empty — honest, not silent */ }
            return (
              <div key={rec.id} className="bg-consul-panel/60 border border-consul-hairline rounded-2xl overflow-hidden">
                <button
                  onClick={() => setExpanded(open ? null : rec.id)}
                  className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-consul-raised/40 transition"
                >
                  {open ? <ChevronDown className="w-4 h-4 text-consul-muted shrink-0" /> : <ChevronRight className="w-4 h-4 text-consul-muted shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-consul-ink truncate">{rec.title}</p>
                    <p className="text-xs text-consul-muted mt-0.5">{rec.id} · {rec.date}</p>
                  </div>
                  {sources.length > 0 && (
                    <span className="text-[10px] font-mono text-consul-muted">{sources.length} sources</span>
                  )}
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border ${statusStyle(rec.status)}`}>
                    {rec.status}
                  </span>
                </button>

                {open && (
                  <div className="border-t border-consul-hairline px-5 py-4 space-y-4">
                    {rec.question && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-consul-muted mb-1">Question</p>
                        <p className="text-sm text-consul-secondary">{rec.question}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-consul-muted mb-1">Context</p>
                      <p className="text-sm text-consul-secondary whitespace-pre-line">{rec.context}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-consul-muted mb-1">Decision</p>
                      <p className="text-sm text-consul-ink whitespace-pre-line">{rec.decision}</p>
                    </div>
                    {rec.consequences && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-consul-muted mb-1">Consequences</p>
                        <p className="text-sm text-consul-secondary whitespace-pre-line">{rec.consequences}</p>
                      </div>
                    )}
                    {sources.length > 0 && (
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-consul-muted mb-2">Cited sources</p>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {sources.map((s, i) => (
                            <div key={`${s.ref}-${i}`} className="flex items-center gap-2 bg-consul-void border border-consul-hairline rounded-lg px-3 py-1.5">
                              {sourceIcon(s.type)}
                              <span className="text-xs text-consul-secondary truncate" title={s.ref}>{s.title}</span>
                              <span className="text-[9px] font-mono text-consul-muted ml-auto shrink-0">{s.type}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
