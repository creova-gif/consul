import crypto from 'node:crypto';
import type { ConsequentialActionRequest, SettlementAdapter } from './vault.js';

/**
 * Settlement rails — each adapter turns an APPROVED vault action into an
 * externally attested settlement step. Two contract shapes:
 *
 *   Operator-attested  — no settle(); a human performs the rail step and
 *                        attests ref+proof via /confirm ('manual').
 *   Programmable       — settle() performs the rail step and returns its
 *                        own externalRef + proof; the adapter is the attestor.
 *
 * Honesty rules: a proof must state exactly what the rail did — including
 * unsettled states ("awaiting counterparty payment"). A failed rail call
 * throws; the vault records it in settlementError, never hides it.
 */

/**
 * 'manual' — the operator performs the disbursement on a real rail and
 * attests the external reference via /confirm. Default, always available.
 */
export const manualSettlementAdapter: SettlementAdapter = { name: 'manual', allowedHosts: [] };

/**
 * 'sandbox' — deterministic simulated rail. Proves the programmatic
 * settle→confirm chain offline; the reference is labeled [SIMULATED]
 * and attests to nothing about any external rail.
 */
export const sandboxSettlementAdapter: SettlementAdapter = {
  name: 'sandbox',
  allowedHosts: [], // offline rail — no egress declared, none possible
  async settle(request) {
    const ref = `sandbox_tx_${crypto.createHash('sha256').update(request.actionId).digest('hex').slice(0, 16)}`;
    return {
      externalRef: ref,
      proof: `[SIMULATED] deterministic sandbox settlement of ${request.actionType} ${request.actionId} — no external rail contacted`,
    };
  },
};

/**
 * 'stripe' — real global payment rail. Issues a Stripe Payment Link for
 * the action's amountUSD: anyone, anywhere settles by card, Link, or
 * wallet through the hosted URL. Works with a standard STRIPE_SECRET_KEY
 * (test or live — the key determines the mode, the ref proves which).
 *
 * The proof states the truth: the link is ISSUED, funds are not confirmed
 * until the counterparty pays. Confirmation of actual payment arrival is
 * a later attestation (webhook or operator), never assumed.
 *
 * Requires STRIPE_SECRET_KEY; returns null unconfigured so unconfigured
 * rails never appear in the registry. Outbound call: api.stripe.com only.
 */
export function createStripeAdapter(secretKey = process.env.STRIPE_SECRET_KEY): SettlementAdapter | null {
  if (!secretKey) return null;
  return {
    name: 'stripe',
    allowedHosts: ['api.stripe.com'],
    async settle(request, ctx) {
      const railFetch = ctx?.fetch ?? fetch;
      if (!request.amountUSD || request.amountUSD <= 0) {
        throw new Error('stripe settlement requires a positive amountUSD on the action');
      }
      const params = new URLSearchParams();
      params.set('line_items[0][price_data][currency]', 'usd');
      params.set('line_items[0][price_data][unit_amount]', String(Math.round(request.amountUSD * 100)));
      params.set('line_items[0][price_data][product_data][name]', `Consul settlement — ${request.actionType.replace(/_/g, ' ')}`);
      params.set('line_items[0][quantity]', '1');
      params.set('metadata[actionId]', request.actionId);
      params.set('metadata[startupId]', request.startupId);
      params.set('metadata[beneficiary]', request.beneficiaryDetails.slice(0, 200));

      const res = await railFetch('https://api.stripe.com/v1/payment_links', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300);
        throw new Error(`Stripe API ${res.status}: ${detail}`);
      }
      const link = (await res.json()) as { id: string; url: string };
      return {
        externalRef: link.id,
        confirm: false, // issuance ≠ receipt — CONFIRMED only on the signed webhook or operator attestation
        proof:
          `Stripe Payment Link ${link.url} issued for USD ${request.amountUSD.toLocaleString()} ` +
          `(${request.beneficiaryDetails}) — payable by card, Link, or wallet. ` +
          `Action stays EXECUTING until checkout.session.completed arrives via the Stripe webhook ` +
          `(or an operator attests) — this attests issuance, not receipt.`,
      };
    },
  };
}
