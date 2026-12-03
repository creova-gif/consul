'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, ArrowRight } from 'lucide-react';
import Button from '../components/cds/Button';

interface Plan { code: string; name: string; priceCents: number; seatLimit: number; features: string[] }

const FEATURE_LABELS: Record<string, string> = {
  all_modules: 'All founder modules',
  collab_sessions: 'Multiplayer agent sessions',
  goals_risks_meetings_docs: 'Goals, risks, meetings, documents',
  shared_org: 'Shared organization workspace',
  approvals: 'Approval workflows & governance',
  portfolio_view: 'Venture portfolio view',
  priority_support: 'Priority support',
};

export default function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/billing/plans`)
      .then(r => r.json())
      .then(d => setPlans(d.plans || []))
      .catch(() => setPlans([]))
      .finally(() => setLoading(false));
  }, []);

  const fmt$ = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

  return (
    <div className="min-h-screen bg-consul-ground text-consul-ink">
      <div className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <div className="font-mono text-[11px] text-consul-attested-text uppercase tracking-widest mb-3">[PRICING]</div>
          <h1 className="text-4xl font-display font-bold">Your AI co-founder team,<br />priced per company.</h1>
          <p className="mt-4 text-consul-secondary max-w-xl mx-auto">
            Every plan includes the full agentic OS — workforce, sessions, vault, goals, finance.
            Pay for the company, not per seat-of-shame.
          </p>
        </div>

        {loading ? (
          <div className="text-center text-consul-secondary font-mono text-sm">[LOADING PLANS]</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map(p => (
              <div key={p.code} className={`bg-consul-panel/60 border rounded-2xl p-6 flex flex-col ${p.code === 'team' ? 'border-consul-attested/50' : 'border-consul-hairline'}`}>
                <div className="font-mono text-[10px] text-consul-secondary uppercase tracking-wider">{p.name}</div>
                <div className="mt-2 font-mono text-3xl">{fmt$(p.priceCents)}<span className="text-sm text-consul-secondary">/mo</span></div>
                <div className="text-[11px] font-mono text-consul-muted mt-1">up to {p.seatLimit} seat{p.seatLimit > 1 ? 's' : ''}</div>
                <ul className="mt-5 space-y-2 flex-1">
                  {p.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-xs text-consul-secondary">
                      <Check className="w-3.5 h-3.5 text-consul-attested-text mt-0.5 shrink-0" />
                      {FEATURE_LABELS[f] || f}
                    </li>
                  ))}
                </ul>
                <Link href="/login" className="mt-6">
                  <Button variant={p.code === 'team' ? 'primary' : 'secondary'} size="md" className="w-full">
                    Start with {p.name} <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 text-center">
          <p className="text-xs font-mono text-consul-muted">
            Usage-metered AI calls included · Stripe checkout in private beta · [DEMO] pricing subject to change
          </p>
          <Link href="/" className="inline-block mt-4 text-xs font-mono text-consul-attested-text hover:underline">
            ← Back to Consul
          </Link>
        </div>
      </div>
    </div>
  );
}
