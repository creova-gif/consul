import { createEntity as ventureIntelCreateEntity, updateEntity } from '../venture-intel/service.js';
import { consulDb } from '../db/sqlite.js';

/**
 * Stripe → venture knowledge graph connector.
 *
 * Pulls aggregate revenue/subscription state from the org's Stripe
 * account and mirrors it into kg_entities as finance/metric nodes so
 * the venture graph reflects real operating data. Read-only: this
 * connector never mutates Stripe.
 *
 * Requires STRIPE_SECRET_KEY. Customer PII (emails, names) is never
 * written to the graph — only counts, amounts, and plan identifiers.
 */

const API = 'https://api.stripe.com/v1';

export function stripeConnectorConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

async function stripeGet(path: string): Promise<any> {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(`Stripe API ${res.status}: ${detail}`);
  }
  return res.json();
}

function intervalToMonths(interval: string | null | undefined, intervalCount: number | null | undefined): number {
  const count = Math.max(1, intervalCount || 1);
  switch (interval) {
    case 'day': return count / 30;
    case 'week': return count / 4.33;
    case 'month': return count;
    case 'year': return count * 12;
    default: return count;
  }
}

export interface StripeSyncResult {
  syncedAt: string;
  customers: number;
  activeSubscriptions: number;
  mrrUsd: number;
  arrUsd: number;
  paidInvoices90d: number;
  revenueUsd90d: number;
  entitiesWritten: number;
}

/** Fetch Stripe state and mirror aggregate metrics into the KG. */
export async function syncStripeToGraph(orgId: string): Promise<StripeSyncResult> {
  if (!stripeConnectorConfigured()) {
    throw new Error('STRIPE_SECRET_KEY not configured — Stripe connector unavailable.');
  }

  const [customers, subscriptions, invoices] = await Promise.all([
    stripeGet('/customers?limit=100'),
    stripeGet('/subscriptions?status=active&limit=100'),
    stripeGet('/invoices?status=paid&limit=100'),
  ]);

  const subs: any[] = subscriptions.data || [];
  const custs: any[] = customers.data || [];
  const invs: any[] = invoices.data || [];

  // MRR: normalize each subscription item to a monthly amount.
  let mrrCents = 0;
  for (const sub of subs) {
    for (const item of sub.items?.data || []) {
      const price = item.price || {};
      const amount = (price.unit_amount || 0) * (item.quantity || 1);
      const months = intervalToMonths(price.recurring?.interval, price.recurring?.interval_count);
      if (months > 0) mrrCents += amount / months;
    }
  }
  const mrrUsd = Math.round(mrrCents) / 100;

  const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
  const recentPaid = invs.filter((i: any) => i.status === 'paid' && i.amount_paid > 0
    && (i.status_transitions?.paid_at ? i.status_transitions.paid_at * 1000 : 0) > ninetyDaysAgo);
  const revenueUsd90d = recentPaid.reduce((s: number, i: any) => s + (i.amount_paid || 0), 0) / 100;

  const syncedAt = new Date().toISOString();
  const metrics: { refId: string; kind: string; name: string; value: unknown; unit?: string }[] = [
    { refId: 'mrr', kind: 'metric', name: 'Stripe MRR', value: mrrUsd, unit: 'USD' },
    { refId: 'arr', kind: 'metric', name: 'Stripe ARR', value: mrrUsd * 12, unit: 'USD' },
    { refId: 'active_subs', kind: 'metric', name: 'Active Stripe subscriptions', value: subs.length },
    { refId: 'customers', kind: 'metric', name: 'Stripe customers', value: custs.length },
    { refId: 'revenue_90d', kind: 'metric', name: 'Stripe revenue (90d)', value: revenueUsd90d, unit: 'USD' },
    { refId: 'account', kind: 'finance', name: 'Stripe account state', value: { syncedAt, paidInvoices90d: recentPaid.length } },
  ];

  // Idempotent upsert keyed on (ref_type='stripe_metric', ref_id) — re-syncs
  // update in place, never duplicate.
  const existing = consulDb.listKgEntities(orgId);
  const byRef = new Map(existing
    .filter(e => e.ref_type === 'stripe_metric' && e.ref_id)
    .map(e => [e.ref_id as string, e]));

  let entitiesWritten = 0;
  for (const mt of metrics) {
    const cur = byRef.get(mt.refId);
    if (cur) {
      updateEntity(cur.id, {
        payload: { connector: 'stripe', syncedAt, value: mt.value, unit: mt.unit },
        confidence: 'HIGH', source: 'system',
      });
    } else {
      ventureIntelCreateEntity(orgId, {
        kind: mt.kind, name: mt.name,
        payload: { connector: 'stripe', syncedAt, value: mt.value, unit: mt.unit },
        source: 'system', confidence: 'HIGH', refType: 'stripe_metric', refId: mt.refId,
      });
    }
    entitiesWritten++;
  }

  return {
    syncedAt, customers: custs.length, activeSubscriptions: subs.length,
    mrrUsd, arrUsd: mrrUsd * 12, paidInvoices90d: recentPaid.length,
    revenueUsd90d, entitiesWritten,
  };
}
