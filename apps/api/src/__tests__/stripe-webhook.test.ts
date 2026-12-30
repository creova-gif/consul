import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import { verifyStripeSignature } from '../webhooks/stripe.js';
import { cryptographicApprovalVault } from '../agents/vault.js';

const SECRET = 'whsec_test_secret';

function signPayload(payload: string, secret = SECRET, timestamp = Math.floor(Date.now() / 1000)) {
  const sig = crypto.createHmac('sha256', secret).update(`${timestamp}.${payload}`, 'utf8').digest('hex');
  return `t=${timestamp},v1=${sig}`;
}

function makeSessionEvent(linkId: string, paymentIntent = 'pi_test_1') {
  return JSON.stringify({
    id: 'evt_test_1',
    type: 'checkout.session.completed',
    data: { object: { id: 'cs_test_1', payment_link: linkId, payment_intent: paymentIntent } },
  });
}

describe('Stripe webhook — signature verification', () => {
  test('valid signature parses the event', () => {
    const payload = makeSessionEvent('plink_1');
    const event = verifyStripeSignature(payload, signPayload(payload), SECRET);
    assert.strictEqual(event.type, 'checkout.session.completed');
  });

  test('tampered body fails verification', () => {
    const payload = makeSessionEvent('plink_1');
    const header = signPayload(payload);
    assert.throws(
      () => verifyStripeSignature(payload.replace('plink_1', 'plink_evil'), header, SECRET),
      /signature verification failed/
    );
  });

  test('wrong secret fails verification', () => {
    const payload = makeSessionEvent('plink_1');
    assert.throws(
      () => verifyStripeSignature(payload, signPayload(payload, 'whsec_wrong'), SECRET),
      /signature verification failed/
    );
  });

  test('stale timestamp is rejected as replay', () => {
    const payload = makeSessionEvent('plink_1');
    const header = signPayload(payload, SECRET, Math.floor(Date.now() / 1000) - 3600);
    assert.throws(() => verifyStripeSignature(payload, header, SECRET), /outside tolerance/);
  });

  test('malformed header is rejected', () => {
    assert.throws(() => verifyStripeSignature('{}', 'garbage', SECRET), /Malformed/);
  });
});

describe('Stripe webhook — settlement confirmation', () => {
  test('checkout.session.completed against a settlementRef confirms the action', async () => {
    // Stage an action in EXECUTING with a settlementRef, as the adapter leaves it.
    const action = await (async () => {
      const a = cryptographicApprovalVault.createActionRequest({
        actionType: 'GRANT_DISBURSEMENT',
        startupId: `s_wh_${Date.now()}`,
        startupName: 'Webhook TestCo',
        beneficiaryDetails: 'acct_1',
        amountUSD: 500,
        generatedByAgent: 'test',
        agentEvaluationSummary: 'e',
        verifiableEvidenceProof: 'p',
      });
      await cryptographicApprovalVault.signActionRequest(a.actionId, { signerRole: 'MANAGING_DIRECTOR' }, { kind: 'user', userId: 'usr_md2', email: 'md@test.local', name: 'MD Two', role: 'ADMIN', orgId: 'local' });
      await cryptographicApprovalVault.signActionRequest(a.actionId, { signerRole: 'INVESTMENT_DIRECTOR' }, { kind: 'user', userId: 'usr_id2', email: 'id@test.local', name: 'ID Two', role: 'MEMBER', orgId: 'local' });
      // manual adapter → EXECUTING without any ref; set it as the adapter would
      const executing = await cryptographicApprovalVault.executeActionRequest(a.actionId, 'manual');
      executing.settlementRef = 'plink_webhook_test';
      return executing;
    })();

    const found = cryptographicApprovalVault.findBySettlementRef('plink_webhook_test');
    assert.ok(found);
    assert.strictEqual(found!.actionId, action.actionId);
    assert.strictEqual(found!.executionState, 'EXECUTING');

    const confirmed = cryptographicApprovalVault.confirmSettlement(found!.actionId, {
      externalRef: 'pi_test_1',
      proof: 'Stripe checkout.session.completed — payment received',
      attestedBy: 'webhook:stripe',
    });
    assert.strictEqual(confirmed.executionState, 'CONFIRMED');
    assert.strictEqual(confirmed.executionTransactionHash, 'pi_test_1');
    assert.strictEqual(confirmed.settlementAttestation?.attestedBy, 'webhook:stripe');
  });

  test('findBySettlementRef returns undefined for unknown links', () => {
    assert.strictEqual(cryptographicApprovalVault.findBySettlementRef('plink_nonexistent'), undefined);
  });
});

describe('Stripe webhook — subscription billing (B34)', () => {
  function fakeReqRes(payload: object) {
    const raw = JSON.stringify(payload);
    const req: any = {
      headers: { 'stripe-signature': signPayload(raw) },
      body: Buffer.from(raw),
    };
    const res: any = {
      statusCode: 200,
      body: null as any,
      status(code: number) { this.statusCode = code; return this; },
      json(b: any) { this.body = b; return this; },
    };
    return { req, res };
  }

  test('checkout.session.completed with org metadata activates subscription', async () => {
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
    const { stripeWebhookController } = await import('../webhooks/stripe.js');
    const { consulDb } = await import('../db/sqlite.js');

    consulDb.listPlans(); // seed plans
    const { req, res } = fakeReqRes({
      id: 'evt_billing_1',
      type: 'checkout.session.completed',
      data: { object: {
        id: 'cs_sub_1', mode: 'subscription',
        customer: 'cus_123', subscription: 'sub_123',
        metadata: { orgId: 'org_bill', planCode: 'community', seats: '3' },
      }},
    });
    stripeWebhookController.handleEvent(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.handled, 'billing_checkout');

    const sub = consulDb.getSubscription('org_bill');
    assert.ok(sub);
    assert.strictEqual(sub!.planCode, 'community');
    assert.strictEqual(sub!.status, 'ACTIVE');
    const billing = consulDb.getStripeBilling('org_bill');
    assert.strictEqual(billing!.customerId, 'cus_123');
    assert.strictEqual(billing!.subscriptionId, 'sub_123');
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  test('customer.subscription.deleted marks subscription CANCELED', async () => {
    process.env.STRIPE_WEBHOOK_SECRET = SECRET;
    const { stripeWebhookController } = await import('../webhooks/stripe.js');
    const { consulDb } = await import('../db/sqlite.js');

    consulDb.upsertSubscription('org_bill2', 'community', 1);
    consulDb.setStripeBilling('org_bill2', { customerId: 'cus_9', subscriptionId: 'sub_9' });
    const { req, res } = fakeReqRes({
      id: 'evt_cancel_1',
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_9', status: 'canceled', metadata: { orgId: 'org_bill2' } } },
    });
    stripeWebhookController.handleEvent(req, res);
    assert.strictEqual(res.body.handled, 'subscription');
    assert.strictEqual(consulDb.getSubscription('org_bill2')!.status, 'CANCELED');
    delete process.env.STRIPE_WEBHOOK_SECRET;
  });
});
