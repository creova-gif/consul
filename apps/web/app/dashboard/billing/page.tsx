'use client';

import { useEffect, useState } from 'react';
import { CreditCard, Loader2, Check } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import Button from '../../components/cds/Button';

interface Plan { code: string; name: string; priceCents: number; seatLimit: number; features: string[] }
interface Subscription { planCode: string; status: string; seats: number }
interface Usage { metric: string; value: number }

const fmt$ = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const metricLabel: Record<string, string> = { tokens: 'AI tokens', ai_calls: 'AI calls', ai_cost_usd: 'AI cost (USD)' };

export default function BillingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [currentPlan, setCurrentPlan] = useState<Plan | null>(null);
  const [usage, setUsage] = useState<Usage[]>([]);
  const [period, setPeriod] = useState('');
  const [seats, setSeats] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const [pr, sr, ur] = await Promise.all([
        apiFetch('/api/v1/billing/plans'),
        apiFetch('/api/v1/billing/subscription?orgId=local'),
        apiFetch('/api/v1/billing/usage?orgId=local'),
      ]);
      const pd = await pr.json(); const sd = await sr.json(); const ud = await ur.json();
      if (!pr.ok || !sr.ok || !ur.ok) throw new Error(sd.error || pd.error || ud.error || 'Billing API error');
      setPlans(pd.plans || []);
      setSub(sd.subscription);
      setCurrentPlan(sd.plan);
      setUsage(ud.usage || []);
      setPeriod(ud.period || '');
      setSeats(sd.subscription?.seats || 1);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const choose = async (planCode: string) => {
    setBusy(planCode);
    const res = await apiFetch('/api/v1/billing/subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'local', planCode, seats }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || 'Plan change failed');
    setBusy(null);
    await load();
  };

  const checkout = async (planCode: string) => {
    setBusy(`co-${planCode}`);
    const res = await apiFetch('/api/v1/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'local', planCode, seats }),
    });
    const data = await res.json();
    if (res.ok && data.checkoutUrl) { window.location.href = data.checkoutUrl; return; }
    setError(data.error || 'Checkout unavailable');
    setBusy(null);
  };

  const portal = async () => {
    setBusy('portal');
    const res = await apiFetch('/api/v1/billing/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgId: 'local' }),
    });
    const data = await res.json();
    if (res.ok && data.portalUrl) { window.location.href = data.portalUrl; return; }
    setError(data.error || 'Portal unavailable');
    setBusy(null);
  };

  if (loading) return <div className="p-6 text-sm text-consul-secondary flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>;

  return (
    <div className="p-6 space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Billing & Plan</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Subscription, usage, and payment — card checkout via Stripe when configured; manual plan assignment always available.
        </p>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[11px] border rounded-lg px-3 py-2">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map(p => {
          const active = sub?.planCode === p.code;
          return (
            <div key={p.code} className={`bg-consul-panel/60 border rounded-2xl p-5 ${active ? 'border-consul-attested/50' : 'border-consul-hairline'}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-consul-ink">{p.name}</h3>
                {active && <span className="cds-tag cds-tag--attested text-[10px] font-mono px-2 py-0.5 rounded border">[CURRENT]</span>}
              </div>
              <div className="mt-2 font-mono text-2xl text-consul-ink">{fmt$(p.priceCents)}<span className="text-xs text-consul-secondary">/mo</span></div>
              <div className="text-[11px] font-mono text-consul-secondary mt-1">up to {p.seatLimit} seat{p.seatLimit > 1 ? 's' : ''}</div>
              <ul className="mt-3 space-y-1">
                {p.features.map(f => <li key={f} className="text-[11px] font-mono text-consul-secondary flex items-center gap-1.5"><Check className="w-3 h-3 text-consul-attested-text" />{f}</li>)}
              </ul>
              <div className="mt-4 flex items-center gap-2">
                {p.code === 'team' && (
                  <input type="number" min={1} max={p.seatLimit} value={seats} onChange={e => setSeats(Number(e.target.value))}
                    className="w-16 bg-consul-void border border-consul-hairline rounded-lg px-2 py-1.5 text-xs text-consul-ink" />
                )}
                <Button variant={active ? 'secondary' : 'primary'} size="sm" onClick={() => void choose(p.code)} disabled={busy === p.code || busy === `co-${p.code}`} className="flex-1">
                  {busy === p.code ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : active ? 'Current plan' : 'Switch'}
                </Button>
                {!active && (
                  <Button variant="ghost" size="sm" onClick={() => void checkout(p.code)} disabled={busy === `co-${p.code}`} title="Pay by card via Stripe">
                    {busy === `co-${p.code}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Card'}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-consul-ink flex items-center gap-2"><CreditCard className="w-4 h-4" /> Usage — {period}</h3>
          <div className="flex items-center gap-2">
            {currentPlan && <span className="text-[11px] font-mono text-consul-secondary">{currentPlan.name} · {sub?.seats || 1} seat(s) · {sub?.status}</span>}
            {sub && <Button variant="ghost" size="sm" onClick={() => void portal()} disabled={busy === 'portal'}>Manage billing</Button>}
          </div>
        </div>
        {usage.length === 0 ? (
          <p className="text-xs text-consul-secondary">No metered usage this period yet — AI calls meter automatically.</p>
        ) : (
          <div className="divide-y divide-consul-hairline">
            {usage.map(u => (
              <div key={u.metric} className="flex items-center justify-between py-2">
                <span className="text-xs text-consul-ink">{metricLabel[u.metric] || u.metric}</span>
                <span className="font-mono text-sm text-consul-ink">{u.metric === 'ai_cost_usd' ? `$${u.value.toFixed(4)}` : u.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
