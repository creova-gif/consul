'use client';

import { useEffect, useState } from 'react';

import { apiFetch } from '../../utils/api';
import ConsulIcon from '../../components/cds/Icon';

interface Plan { code: string; name: string; priceCents: number; seatLimit: number; features: string[] }
interface Subscription { planCode: string; status: string; seats: number }
interface Usage { metric: string; value: number }
interface Credits { entitled: boolean; planCode: string | null; creditUsd: number; spentUsd: number; remainingUsd: number }

const metricLabel: Record<string, string> = {
  tokens: 'AI tokens',
  ai_calls: 'AI calls',
  ai_cost_usd: 'AI cost (USD, BYOK estimate)',
  managed_cost_usd: 'Managed inference spend (USD)',
};
const FEATURE_LABELS: Record<string, string> = {
  all_modules: 'All founder modules',
  collab_sessions: 'Multiplayer agent sessions',
  goals_risks_meetings_docs: 'Goals, risks, meetings, documents',
  shared_org: 'Shared organization workspace',
  approvals: 'Approval workflows & governance',
  portfolio_view: 'Venture portfolio view',
  managed_inference: 'Managed inference credits',
  priority_support: 'Priority support',
};

export default function BillingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<Usage[]>([]);
  const [credits, setCredits] = useState<Credits | null>(null);
  const [period, setPeriod] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => {
    Promise.all([
      apiFetch('/api/v1/billing/plans'),
      apiFetch('/api/v1/billing/subscription?orgId=local'),
      apiFetch('/api/v1/billing/usage?orgId=local'),
      apiFetch('/api/v1/billing/credits?orgId=local'),
    ])
      .then(async ([pr, sr, ur, cr]) => {
        const pd = await pr.json();
        const sd = await sr.json();
        const ud = await ur.json();
        const cd = await cr.json();
        if (!sr.ok && !pr.ok) throw new Error(sd.error || pd.error || 'Billing API unavailable');
        setPlans(pd.plans || []);
        setSub(sd.subscription || null);
        setUsage(ud.usage || []);
        setPeriod(ud.period || '');
        setCredits(cd.credits || null);
      })
      .catch(err => setError(err.message));
  };

  useEffect(() => {
    let alive = true;
    load();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentPlan = plans.find(p => p.code === sub?.planCode) || plans.find(p => p.code === 'community') || null;
  const proPlan = plans.find(p => p.code === 'pro') || null;
  const isPro = sub?.planCode === 'pro' && sub?.status === 'ACTIVE';

  const subscribe = async (planCode: string) => {
    setBusy(planCode);
    setError(null);
    try {
      // Paid plans go through Stripe checkout when the operator configured it;
      // the webhook activates the subscription. Fall back to the manual
      // endpoint for self-hosted/manual-billing instances.
      const co = await apiFetch('/api/v1/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', planCode }),
      });
      if (co.ok) {
        const cd = await co.json();
        if (cd.checkoutUrl) { window.location.href = cd.checkoutUrl; return; }
      }
      const r = await apiFetch('/api/v1/billing/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orgId: 'local', planCode }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Subscription change failed');
      load();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <div className="p-6 text-sm text-consul-secondary flex items-center gap-2"><ConsulIcon name="loader" className="w-4 h-4 animate-spin" /> Loading…</div>;

  const creditPct = credits && credits.creditUsd > 0 ? Math.min(100, (credits.spentUsd / credits.creditUsd) * 100) : 0;

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-consul-ink font-display">Plan & Usage</h1>
        <p className="text-xs text-consul-secondary mt-1">
          Consul is open source and free — every feature is in Community. Pro adds managed
          inference credits so agents can run on operator-hosted models with no key at all.
          BYOK and your own LLM subscriptions always work on any plan.
        </p>
      </div>

      {error && <div className="cds-tag cds-tag--rejected text-[12px] border rounded-lg px-3 py-2">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Current plan */}
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-consul-ink">{currentPlan?.name || 'Community'}</h3>
          <div className="mt-1 font-mono text-2xl text-consul-ink">
            {currentPlan ? `$${(currentPlan.priceCents / 100).toFixed(0)}` : '$0'}
            <span className="text-xs text-consul-secondary">{currentPlan && currentPlan.priceCents > 0 ? '/mo' : ' · open source'}</span>
          </div>
          {sub && (
            <div className="text-[12px] font-mono text-consul-secondary mt-1">
              {sub.seats} seat{sub.seats === 1 ? '' : 's'} · {sub.status}
            </div>
          )}
          {currentPlan?.features && currentPlan.features.length > 0 && (
            <ul className="mt-4 space-y-1.5">
              {currentPlan.features.map(f => (
                <li key={f} className="text-[12px] font-mono text-consul-secondary flex items-center gap-1.5">
                  <ConsulIcon name="check" className="w-3 h-3 text-consul-attested-text shrink-0" />{FEATURE_LABELS[f] || f}
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-2 mt-4">
            <a
              href="https://github.com/creova-gif/consul"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-consul-hairline text-xs font-semibold text-consul-secondary hover:text-consul-ink transition"
            >
              <ConsulIcon name="github" className="w-3.5 h-3.5" /> Source
            </a>
            {!isPro && proPlan && (
              <button
                onClick={() => subscribe('pro')}
                disabled={busy !== null}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-consul-ink text-consul-ground text-xs font-semibold hover:opacity-90 transition disabled:opacity-50"
              >
                {busy === 'pro' ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="zap" className="w-3.5 h-3.5" />}
                Upgrade to Pro
              </button>
            )}
            {isPro && (
              <button
                onClick={() => subscribe('community')}
                disabled={busy !== null}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-consul-hairline text-xs font-semibold text-consul-secondary hover:text-consul-ink transition disabled:opacity-50"
              >
                {busy === 'community' ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : null}
                Downgrade to Community
              </button>
            )}
          </div>
        </div>

        {/* Managed credits */}
        <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-consul-ink flex items-center gap-2"><ConsulIcon name="zap" className="w-4 h-4" /> Managed inference credits</h3>
          {credits?.entitled ? (
            <>
              <div className="mt-3 font-mono text-2xl text-consul-ink">
                ${credits.remainingUsd.toFixed(2)}
                <span className="text-xs text-consul-secondary"> of ${credits.creditUsd.toFixed(2)} left</span>
              </div>
              <div className="mt-3 h-1.5 rounded-full bg-consul-void overflow-hidden">
                <div
                  className={`h-full rounded-full ${creditPct >= 90 ? 'bg-consul-rejected' : 'bg-consul-attested'}`}
                  style={{ width: `${creditPct}%` }}
                />
              </div>
              <p className="mt-3 text-[12px] text-consul-secondary">
                ${credits.spentUsd.toFixed(2)} spent this period ({period}). Resets monthly.
                BYOK keys and connected LLM subscriptions are used first — credits only cover
                what they don&apos;t.
              </p>
            </>
          ) : (
            <>
              <div className="mt-3 font-mono text-2xl text-consul-ink">$0<span className="text-xs text-consul-secondary"> · not on Pro</span></div>
              <p className="mt-3 text-[12px] text-consul-secondary">
                Pro includes ${proPlan ? '$20' : 'monthly'} in managed inference credits — agents
                run on hosted models with zero configuration. Community stays free with BYOK,
                your own LLM subscriptions, or local Ollama.
              </p>
              {!isPro && proPlan && (
                <button
                  onClick={() => subscribe('pro')}
                  disabled={busy !== null}
                  className="mt-4 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-consul-ink text-consul-ground text-xs font-semibold hover:opacity-90 transition disabled:opacity-50"
                >
                  {busy === 'pro' ? <ConsulIcon name="loader" className="w-3.5 h-3.5 animate-spin" /> : <ConsulIcon name="arrow-right" className="w-3.5 h-3.5" />}
                  Get Pro — ${((proPlan.priceCents) / 100).toFixed(0)}/mo
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Usage */}
      <div className="bg-consul-panel/60 border border-consul-hairline rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-consul-ink flex items-center gap-2"><ConsulIcon name="credit-card" className="w-4 h-4" /> Usage — {period}</h3>
        </div>
        {usage.length === 0 ? (
          <p className="text-xs text-consul-secondary">No metered usage this period yet — AI calls meter automatically.</p>
        ) : (
          <div className="divide-y divide-consul-hairline">
            {usage.map(u => (
              <div key={u.metric} className="flex items-center justify-between py-2">
                <span className="text-xs text-consul-ink">{metricLabel[u.metric] || u.metric}</span>
                <span className="font-mono text-sm text-consul-ink">{u.metric.endsWith('_usd') ? `$${u.value.toFixed(4)}` : u.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-[12px] text-consul-muted font-mono">
          Self-hosting operators can attach their own Stripe account and set CONSUL_MANUAL_BILLING=true
          to manage plans manually — see the repo docs.
        </p>
      </div>
    </div>
  );
}
