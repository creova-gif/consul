import crypto from 'node:crypto';
import { Request, Response } from 'express';
import { cryptographicApprovalVault } from '../agents/vault.js';
import { consulDb } from '../db/sqlite.js';

/**
 * Stripe settlement webhook — the receipt half of the Payment Link rail.
 *
 * The adapter issues a link and leaves the action EXECUTING (issuance ≠
 * receipt). This endpoint is what moves it to CONFIRMED: Stripe signs
 * every event with the endpoint secret (HMAC-SHA256 over `t.payload`),
 * we verify it, and only a `checkout.session.completed` against the
 * recorded `settlementRef` (the plink_ id) confirms the action.
 *
 * Unconfigured (no STRIPE_WEBHOOK_SECRET) → 503, honestly refused —
 * unsigned webhooks are never accepted. Unmatched events → 200 ack so
 * Stripe doesn't retry-loop events for non-vault links.
 */

const TOLERANCE_SECONDS = 300;

/**
 * Verifies a `Stripe-Signature` header (`t=…,v1=…`) against the raw body.
 * Returns the parsed event or throws. Exported for tests.
 */
export function verifyStripeSignature(rawBody: Buffer | string, header: string, secret: string) {
  const parts = Object.fromEntries(
    header.split(',').map(kv => {
      const i = kv.indexOf('=');
      return [kv.slice(0, i), kv.slice(i + 1)];
    })
  );
  const timestamp = parts['t'];
  const signatures = header.split(',').filter(kv => kv.startsWith('v1=')).map(kv => kv.slice(3));
  if (!timestamp || signatures.length === 0) {
    throw new Error('Malformed Stripe-Signature header — no timestamp or v1 signature.');
  }
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) {
    throw new Error('Stripe webhook timestamp outside tolerance — possible replay.');
  }
  const signedPayload = `${timestamp}.${typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex');
  const valid = signatures.some(sig => {
    try {
      return crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expected, 'utf8'));
    } catch {
      return false;
    }
  });
  if (!valid) throw new Error('Stripe webhook signature verification failed.');
  return JSON.parse(typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8'));
}

export class StripeWebhookController {
  handleEvent = (req: Request, res: Response) => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      // Unsigned webhooks are never trusted — say so rather than silently accept.
      return res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET not configured — webhook endpoint unarmed.' });
    }
    const header = req.headers['stripe-signature'];
    if (typeof header !== 'string') {
      return res.status(400).json({ error: 'Missing Stripe-Signature header.' });
    }
    // express.raw mounts on this path before express.json — req.body is the
    // raw Buffer the signature was computed over.
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body ?? {}));

    let event: { type?: string; id?: string; data?: { object?: Record<string, unknown> } };
    try {
      event = verifyStripeSignature(rawBody, header, secret);
    } catch (err) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Signature verification failed' });
    }

    const obj = event.data?.object ?? {};

    // Subscription lifecycle — billing rail (B34)
    if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
      const sub = obj as Record<string, any>;
      const orgId = sub.metadata?.orgId as string | undefined;
      if (orgId) {
        const map: Record<string, string> = { active: 'ACTIVE', trialing: 'TRIALING', past_due: 'PAST_DUE', unpaid: 'PAST_DUE', canceled: 'CANCELED', incomplete_expired: 'CANCELED' };
        const status = event.type === 'customer.subscription.deleted' ? 'CANCELED' : (map[sub.status as string] || 'ACTIVE');
        consulDb.setSubscriptionStatus(orgId, status);
        consulDb.setStripeBilling(orgId, { subscriptionId: sub.id as string, status });
        consulDb.appendAuditEvent('stripe.subscription_synced', { orgId, subscriptionId: sub.id, status, eventId: event.id });
        return res.json({ received: true, handled: 'subscription', orgId, status });
      }
      return res.json({ received: true, handled: false, reason: 'subscription has no orgId metadata' });
    }

    if (event.type !== 'checkout.session.completed') {
      return res.json({ received: true, handled: false, type: event.type });
    }
    const session = obj as Record<string, any>;

    // Billing checkout — subscription mode with org metadata (B34)
    const billingOrgId = session.metadata?.orgId as string | undefined;
    if (billingOrgId && session.mode === 'subscription') {
      const planCode = String(session.metadata?.planCode || '');
      const seats = Math.max(1, Number(session.metadata?.seats) || 1);
      const plan = consulDb.getPlan(planCode);
      if (plan) {
        consulDb.upsertSubscription(billingOrgId, plan.code, Math.min(plan.seatLimit, seats));
        consulDb.setStripeBilling(billingOrgId, {
          customerId: (session.customer as string) || null,
          subscriptionId: (session.subscription as string) || null,
          priceId: null,
          status: 'ACTIVE',
        });
        consulDb.appendAuditEvent('stripe.checkout_completed', { orgId: billingOrgId, planCode, sessionId: session.id, eventId: event.id });
        return res.json({ received: true, handled: 'billing_checkout', orgId: billingOrgId, planCode });
      }
      return res.json({ received: true, handled: false, reason: `unknown planCode "${planCode}"` });
    }

    const linkId = session.payment_link as string | undefined;
    if (!linkId) {
      return res.json({ received: true, matched: false, reason: 'session has no payment_link' });
    }
    const action = cryptographicApprovalVault.findBySettlementRef(linkId);
    if (!action) {
      return res.json({ received: true, matched: false, reason: 'no vault action for this payment link' });
    }
    if (action.executionState !== 'EXECUTING') {
      // Idempotent ack — Stripe retries expect 200 even if already confirmed.
      return res.json({ received: true, matched: true, alreadySettled: action.executionState });
    }
    const paymentRef = (session.payment_intent as string) || (session.id as string) || linkId;
    const confirmed = cryptographicApprovalVault.confirmSettlement(action.actionId, {
      externalRef: paymentRef,
      proof:
        `Stripe checkout.session.completed (${event.id ?? 'event'}) — payment received for link ${linkId}. ` +
        `Payment intent ${paymentRef}. Attested by Stripe's signed webhook, not operator claim.`,
      attestedBy: 'webhook:stripe',
    });
    consulDb.appendAuditEvent('stripe.webhook_settlement_confirmed', {
      actionId: action.actionId,
      eventId: event.id,
      paymentRef,
    });
    return res.json({ received: true, matched: true, actionId: confirmed.actionId, executionState: confirmed.executionState });
  };
}

export const stripeWebhookController = new StripeWebhookController();
