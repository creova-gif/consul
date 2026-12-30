'use client';

import { useEffect, useState } from 'react';
import { CreditCard, Loader2, Check, Github } from 'lucide-react';
import { apiFetch } from '../../utils/api';

interface Plan { code: string; name: string; priceCents: number; seatLimit: number; features: string[] }
interface Subscription { planCode: string; status: string; seats: number }
interface Usage { metric: string; value: number }

const metricLabel: Record<string, string> = { tokens: 'AI tokens', ai_calls: 'AI calls', ai_cost_usd: 'AI cost (USD)' };
const FEATURE_LABELS: Record<string, string> = {
  all_modules: 'All founder modules',
  collab_sessions: 'Multiplayer agent sessions',
  goals_risks_meetings_docs: 'Goals, risks, meetings, documents',
  shared_org: 'Shared organization workspace',
  approvals: 'Approval workflows & governance',
  portfolio_view: 'Venture portfolio view',
};

export default function BillingPage() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<Usage[]>([]);
  const [period, setPeriod] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      apiFetch('/api/v1/billing/plans'),
      apiFetch('/api/v1/billing/subscription?orgId=local'),
      apiFetch('/api/v1/billing/usage?orgId=local'),
    ])
      .then(async ([pr, sr, ur]) => {
        const pd = await pr.json();
        const sd = await sr.json();
        const ud = await ur.json();
        if (!alive) return;
        if (!sr.ok && !pr.ok) throw new Error(sd.error || pd.error || 'Billing API unavailable');
        setPlan((pd.plans || [])[0] || sd.plan || null);
        setSub(sd.subscription || null);
        setUsage(ud.usage || []);
        setPeriod(ud.period || '');
      })
      .catch(err => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  if (loading) return <div className="p-6 text-sm text-consul-secondary flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>;

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Plan & Usage</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Consul is open source and free — there is nothing to pay us. AI usage is billed by your
          own provider keys (or $0 on a local model). Usage below is metered for transparency.
        </p>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-consul-ink">{plan?.name || 'Community'}</h3>
            <div className="mt-1 font-mono text-2xl text-consul-ink">
              $0<span className="text-xs text-consul-secondary"> · open source</span>
            </div>
            {sub && (
              <div className="text-[12px] font-mono text-consul-secondary mt-1">
                {sub.seats} seat{sub.seats === 1 ? '' : 's'} · {sub.status}
              </div>
            )}
          </div>
          <a
            href="https://github.com/creova-gif/consul"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-consul-hairline text-xs font-semibold text-consul-secondary hover:text-consul-ink transition"
          >
            <Github className="w-3.5 h-3.5" /> Source
          </a>
        </div>
        {plan?.features && plan.features.length > 0 && (
          <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {plan.features.map(f => (
              <li key={f} className="text-[12px] font-mono text-consul-secondary flex items-center gap-1.5">
                <Check className="w-3 h-3 text-consul-attested-text" />{FEATURE_LABELS[f] || f}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-[12px] text-consul-muted font-mono">
          Self-hosting operators can attach their own Stripe account to bill their own users —
          see STRIPE_* env vars in the repo docs. Consul itself never invoices you.
        </p>
      </div>

      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-consul-ink flex items-center gap-2"><CreditCard className="w-4 h-4" /> Usage — {period}</h3>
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
