'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';
import ConsulIcon from '../../components/cds/Icon';

interface Assumptions {
  startingRevenue: number; monthlyGrowthPct: number; grossMarginPct: number;
  monthlyOpex: number; startingCash: number; months: number;
}
interface PlanRow { month: number; revenue: number; grossProfit: number; net: number; cash: number }
interface Plan { id: string; name: string; assumptions: Assumptions; projection: PlanRow[]; updatedAt: string }

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
const inputCls = 'w-full bg-consul-void border border-consul-hairline rounded-xl px-3 py-2 text-sm text-consul-ink focus:outline-none focus:border-consul-attested';

const DEFAULTS: Assumptions = { startingRevenue: 10000, monthlyGrowthPct: 15, grossMarginPct: 70, monthlyOpex: 8000, startingCash: 100000, months: 12 };

export default function FinancePage() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [selected, setSelected] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [a, setA] = useState<Assumptions>(DEFAULTS);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setError(null);
    try {
      const res = await apiFetch('/api/v1/finance/plans?orgId=local');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Finance API ${res.status}`);
      setPlans(data.plans || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load plans');
      setPlans([]);
    }
  };

  useEffect(() => { void load(); }, []);

  const setNum = (k: keyof Assumptions) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setA(prev => ({ ...prev, [k]: Number(e.target.value) }));

  const create = async () => {
    const n = name.trim();
    if (!n || creating) return;
    setCreating(true);
    try {
      const res = await apiFetch('/api/v1/finance/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', name: n, ...a }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Create failed (${res.status})`);
      setName('');
      await load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const remove = async (id: string) => {
    await apiFetch(`/api/v1/finance/plans/${id}`, { method: 'DELETE' });
    if (selected?.id === id) setSelected(null);
    await load();
  };

  const numField = (label: string, key: keyof Assumptions, hint?: string) => (
    <label className="block">
      <span className="text-[12px] font-mono text-consul-secondary uppercase tracking-wider">{label}</span>
      <input type="number" value={a[key]} onChange={setNum(key)} className={`${inputCls} mt-1`} />
      {hint && <span className="text-[12px] font-mono text-consul-muted">{hint}</span>}
    </label>
  );

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Financial Planning</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Every projection is computed from explicit, inspectable assumptions — no black boxes.
        </p>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-consul-ink mb-4">New scenario</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <label className="block col-span-2 md:col-span-1">
            <span className="text-[12px] font-mono text-consul-secondary uppercase tracking-wider">Plan name</span>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Base case / Stretch / Fundraise"
              className={`${inputCls} mt-1`} />
          </label>
          {numField('Starting revenue ($/mo)', 'startingRevenue')}
          {numField('Monthly growth (%)', 'monthlyGrowthPct')}
          {numField('Gross margin (%)', 'grossMarginPct', '0–100')}
          {numField('Monthly opex ($)', 'monthlyOpex')}
          {numField('Starting cash ($)', 'startingCash')}
          {numField('Horizon (months)', 'months', '1–60')}
        </div>
        <div className="mt-4">
          <Button variant="primary" size="sm" onClick={() => void create()} disabled={creating || !name.trim()}>
            {creating ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="plus" className="w-3.5 h-3.5" />}
            Compute projection
          </Button>
        </div>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="space-y-2">
          {!plans ? (
            <div className="text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>
          ) : plans.length === 0 ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-8 text-center">
              <ConsulIcon name="trending-up" className="w-7 h-7 text-consul-muted mx-auto mb-2" />
              <p className="text-sm text-consul-secondary">No plans yet — model your runway.</p>
            </div>
          ) : plans.map(p => (
            <button key={p.id} onClick={() => setSelected(p)}
              className={`w-full text-left px-4 py-3 rounded-xl border transition ${selected?.id === p.id ? 'bg-consul-raised border-consul-attested/40' : 'bg-consul-panel/60 border-consul-hairline hover:bg-consul-raised/40'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-consul-ink truncate">{p.name}</span>
                <button onClick={e => { e.stopPropagation(); void remove(p.id); }} className="text-consul-muted hover:text-consul-rejected-text transition">
                  <ConsulIcon name="trash2" className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-[12px] font-mono text-consul-secondary mt-1">
                rev ${fmt(p.assumptions.startingRevenue)}/mo · +{p.assumptions.monthlyGrowthPct}%/mo · {p.projection.length}mo
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-3">
          {!selected ? (
            <div className="bg-consul-panel/40 border border-consul-hairline border-dashed rounded-2xl p-10 text-center h-full flex items-center justify-center">
              <p className="text-sm text-consul-secondary">Select a plan to inspect its monthly projection.</p>
            </div>
          ) : (
            <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-consul-hairline">
                <h3 className="text-sm font-semibold text-consul-ink">{selected.name}</h3>
                <div className="text-[12px] font-mono text-consul-secondary mt-1">
                  {JSON.stringify(selected.assumptions)}
                </div>
              </div>
              <div className="overflow-x-auto max-h-[32rem] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-consul-panel">
                    <tr className="text-left font-mono text-[12px] uppercase tracking-wider text-consul-secondary border-b border-consul-hairline">
                      <th className="px-4 py-2">Mo</th>
                      <th className="px-4 py-2 text-right">Revenue</th>
                      <th className="px-4 py-2 text-right">Gross profit</th>
                      <th className="px-4 py-2 text-right">Net</th>
                      <th className="px-4 py-2 text-right">Cash</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-consul-hairline">
                    {selected.projection.map(r => (
                      <tr key={r.month} className={r.cash < 0 ? 'text-consul-rejected-text' : 'text-consul-ink'}>
                        <td className="px-4 py-2 font-mono text-consul-secondary">{r.month}</td>
                        <td className="px-4 py-2 text-right font-mono">${fmt(r.revenue)}</td>
                        <td className="px-4 py-2 text-right font-mono">${fmt(r.grossProfit)}</td>
                        <td className="px-4 py-2 text-right font-mono">${fmt(r.net)}</td>
                        <td className="px-4 py-2 text-right font-mono">${fmt(r.cash)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
