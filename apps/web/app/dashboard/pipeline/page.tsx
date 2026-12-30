'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';


const STAGES = ['TARGET', 'OUTREACH', 'PARTNER_MEETING', 'DD', 'TERM_SHEET', 'CLOSED', 'PASSED'] as const;
const STAGE_TAG: Record<string, string> = {
  TARGET: 'cds-tag--neutral', OUTREACH: 'cds-tag--pending', PARTNER_MEETING: 'cds-tag--agent',
  DD: 'cds-tag--agent', TERM_SHEET: 'cds-tag--attested', CLOSED: 'cds-tag--settled', PASSED: 'cds-tag--rejected',
};

interface Deal {
  id: string; investorName: string; stage: string; round: string | null;
  checkSizeUsd: number | null; notes: string | null; createdAt: string; updatedAt: string;
}

export default function PipelinePage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [name, setName] = useState('');
  const [round, setRound] = useState('');
  const [checkSize, setCheckSize] = useState('');
  const [orgId] = useState('local');

  const load = () => apiFetch(`/api/v1/deals?orgId=${orgId}`).then(r => r.ok ? r.json() : { deals: [] }).then(d => setDeals(d.deals || []));
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!name.trim()) return;
    await apiFetch('/api/v1/deals', {
      method: 'POST',
      body: JSON.stringify({ orgId, investorName: name.trim(), round: round || null, checkSizeUsd: checkSize ? Number(checkSize) : null }),
    });
    setName(''); setRound(''); setCheckSize('');
    load();
  };

  const move = async (d: Deal, stage: string) => {
    await apiFetch(`/api/v1/deals/${d.id}`, { method: 'PATCH', body: JSON.stringify({ orgId, stage }) });
    load();
  };

  const remove = async (d: Deal) => {
    await apiFetch(`/api/v1/deals/${d.id}?orgId=${orgId}`, { method: 'DELETE' });
    load();
  };

  const byStage = (s: string) => deals.filter(d => d.stage === s);
  const openUsd = deals.filter(d => !['CLOSED', 'PASSED'].includes(d.stage) && d.checkSizeUsd).reduce((a, d) => a + (d.checkSizeUsd || 0), 0);
  const closedUsd = deals.filter(d => d.stage === 'CLOSED').reduce((a, d) => a + (d.checkSizeUsd || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-consul-hairline">
        <div>
          <h1 className="text-2xl font-black text-consul-ink flex items-center gap-2">
            <ConsulIcon name="trending-up" className="w-6 h-6 text-consul-agent" /> Fundraising Pipeline
          </h1>
          <p className="text-consul-secondary text-xs sm:text-sm mt-1">
            Investor stage tracking — target through term sheet.
          </p>
        </div>
        <div className="flex gap-4 font-mono text-xs">
          <span className="text-consul-secondary">OPEN <span className="text-consul-ink font-bold">${(openUsd / 1000).toFixed(0)}k</span></span>
          <span className="text-consul-secondary">CLOSED <span className="text-consul-settled-text font-bold">${(closedUsd / 1000).toFixed(0)}k</span></span>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-consul-hairline bg-consul-panel p-3">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Investor name"
          className="flex-1 min-w-40 rounded border border-consul-hairline bg-transparent px-2 py-1.5 text-sm text-consul-ink" />
        <input value={round} onChange={e => setRound(e.target.value)} placeholder="Round (Seed…)"
          className="w-28 rounded border border-consul-hairline bg-transparent px-2 py-1.5 text-sm text-consul-ink" />
        <input value={checkSize} onChange={e => setCheckSize(e.target.value)} placeholder="Check $"
          type="number" className="w-28 rounded border border-consul-hairline bg-transparent px-2 py-1.5 text-sm text-consul-ink" />
        <button onClick={add} disabled={!name.trim()}
          className="inline-flex items-center gap-1 rounded bg-consul-agent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">
          <ConsulIcon name="plus" className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {STAGES.map(stage => (
          <div key={stage} className="rounded-lg border border-consul-hairline bg-consul-panel p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className={`cds-tag ${STAGE_TAG[stage]} text-[12px] px-2 py-0.5 rounded-full font-mono font-bold`}>{stage.replace('_', ' ')}</span>
              <span className="font-mono text-[12px] text-consul-secondary">{byStage(stage).length}</span>
            </div>
            {byStage(stage).map(d => (
              <div key={d.id} className="rounded border border-consul-hairline p-2 space-y-1.5 bg-consul-ink/5">
                <div className="flex items-start justify-between gap-1">
                  <span className="text-xs font-semibold text-consul-ink leading-tight">{d.investorName}</span>
                  <button onClick={() => remove(d)} className="text-consul-secondary hover:text-consul-rejected-text shrink-0">
                    <ConsulIcon name="trash2" className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[12px] text-consul-secondary">
                    {d.round || '—'}{d.checkSizeUsd ? ` · $${(d.checkSizeUsd / 1000).toFixed(0)}k` : ''}
                  </span>
                  <select value={d.stage} onChange={e => move(d, e.target.value)}
                    className="text-[12px] font-mono rounded border border-consul-hairline bg-transparent text-consul-secondary">
                    {STAGES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                {d.notes && <p className="text-[12px] text-consul-secondary leading-snug">{d.notes}</p>}
              </div>
            ))}
            {byStage(stage).length === 0 && <p className="text-[12px] text-consul-secondary/50 font-mono py-2 text-center">—</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
