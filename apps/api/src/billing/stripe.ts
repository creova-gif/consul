import { consulDb } from '../db/sqlite.js';

/**
 * Stripe subscription billing — checkout + customer portal.
 *
 * Requires STRIPE_SECRET_KEY and per-plan price IDs
 * (STRIPE_PRICE_SOLO / STRIPE_PRICE_TEAM / STRIPE_PRICE_STUDIO).
 * Unconfigured → honest refusal (503), never a fake checkout URL.
 * Outbound calls go only to api.stripe.com.
 *
 * Subscription state syncs via the signed webhook at
 * /api/v1/webhooks/stripe (checkout.session.completed +
 * customer.subscription.updated/deleted).
 */

const API = 'https://api.stripe.com/v1';

export function stripeBillingConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

function priceIdForPlan(planCode: string): string | null {
  const envName = `STRIPE_PRICE_${planCode.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
  return process.env[envName] || null;
}

async function stripePost(path: string, params: URLSearchParams): Promise<any> {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(`Stripe API ${res.status}: ${detail}`);
  }
  return res.json();
}

/** Plans billed per seat vs flat — team is $19/seat, solo & studio are flat. */
const PER_SEAT_PLANS = new Set(['team']);

/** Creates a Stripe Checkout session in subscription mode. */
export async function createCheckoutSession(orgId: string, planCode: string, seats: number, baseUrl: string) {
  const priceId = priceIdForPlan(planCode);
  if (!priceId) {
    throw new Error(`No Stripe price configured for plan "${planCode}" (set ${`STRIPE_PRICE_${planCode.toUpperCase()}`}).`);
  }
  const quantity = PER_SEAT_PLANS.has(planCode) ? Math.max(1, seats) : 1;
  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('line_items[0][price]', priceId);
  params.set('line_items[0][quantity]', String(quantity));
  params.set('success_url', `${baseUrl}/dashboard/billing?checkout=success`);
  params.set('cancel_url', `${baseUrl}/dashboard/billing?checkout=cancelled`);
  params.set('metadata[orgId]', orgId);
  params.set('metadata[planCode]', planCode);
  params.set('metadata[seats]', String(seats));
  params.set('subscription_data[metadata][orgId]', orgId);
  params.set('subscription_data[metadata][planCode]', planCode);
  params.set('subscription_data[metadata][seats]', String(seats));
  return stripePost('/checkout/sessions', params);
}

/** Creates a Stripe Billing Portal session for plan/payment management. */
export async function createPortalSession(orgId: string, baseUrl: string) {
  const billing = consulDb.getStripeBilling(orgId);
  if (!billing?.customerId) {
    throw new Error('No Stripe customer on file for this org — subscribe via checkout first.');
  }
  const params = new URLSearchParams();
  params.set('customer', billing.customerId);
  params.set('return_url', `${baseUrl}/dashboard/billing`);
  return stripePost('/billing_portal/sessions', params);
}
