import './isolate-db.js';
import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import { cryptographicApprovalVault } from '../agents/vault.js';
import { createStripeAdapter } from '../agents/settlement-adapters.js';
import { createScopedFetch, hostAllowed, EgressDeniedError } from '../runtime/egress.js';

const realFetch = globalThis.fetch;
let lastRequest: { url: string; init: RequestInit } | null = null;
let stubResponse: { status: number; body: unknown } = { status: 200, body: { id: 'plink_test_1', url: 'https://buy.stripe.com/test_abc' } };

function stubFetch() {
  lastRequest = null;
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    lastRequest = { url: String(input), init: init ?? {} };
    return new Response(JSON.stringify(stubResponse.body), { status: stubResponse.status });
  }) as typeof fetch;
}

async function makeAction(amountUSD = 1000, approve = true) {
  const action = cryptographicApprovalVault.createActionRequest({
    actionType: 'GRANT_DISBURSEMENT',
    startupId: `s_stripe_${Date.now()}`,
    startupName: 'Stripe Rail TestCo',
    beneficiaryDetails: 'acct_us_001',
    amountUSD,
    generatedByAgent: 'test',
    agentEvaluationSummary: 'test eval',
    verifiableEvidenceProof: 'test proof',
  });
  if (approve) {
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'MANAGING_DIRECTOR' }, { kind: 'user', userId: 'usr_md1', email: 'md@test.local', name: 'MD One', role: 'ADMIN', orgId: 'local' });
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'INVESTMENT_DIRECTOR' }, { kind: 'user', userId: 'usr_id1', email: 'id@test.local', name: 'ID One', role: 'MEMBER', orgId: 'local' });
  }
  return action;
}

describe('Settlement adapters — Stripe rail', () => {
  beforeEach(() => stubFetch());
  afterEach(() => { globalThis.fetch = realFetch; });

  test('unconfigured key returns null — the rail never registers', () => {
    assert.strictEqual(createStripeAdapter(''), null);
    assert.strictEqual(createStripeAdapter(undefined), null);
  });

  test('settle issues a Payment Link: correct endpoint, auth, amount, and honest proof', async () => {
    const adapter = createStripeAdapter('sk_test_123')!;
    const action = await makeAction(2500);
    const settled = await adapter.settle!(action);

    assert.strictEqual(lastRequest!.url, 'https://api.stripe.com/v1/payment_links');
    const headers = lastRequest!.init.headers as Record<string, string>;
    assert.strictEqual(headers.Authorization, 'Bearer sk_test_123');
    const body = String(lastRequest!.init.body);
    assert.ok(body.includes('unit_amount%5D=250000')); // cents
    assert.ok(body.includes(`metadata%5BactionId%5D=${action.actionId}`));

    assert.strictEqual(settled.externalRef, 'plink_test_1');
    assert.ok(settled.proof.includes('https://buy.stripe.com/test_abc'));
    assert.ok(settled.proof.includes('issuance, not receipt'));
    assert.strictEqual(settled.confirm, false); // stays EXECUTING until the signed webhook
  });

  test('a non-OK Stripe response throws — failure is never hidden', async () => {
    stubResponse = { status: 402, body: { error: { message: 'Your card was declined.' } } };
    const adapter = createStripeAdapter('sk_test_123')!;
    await assert.rejects(() => makeAction().then(a => adapter.settle!(a)), /Stripe API 402/);
    stubResponse = { status: 200, body: { id: 'plink_test_1', url: 'https://buy.stripe.com/test_abc' } };
  });

  test('zero/missing amount is refused before any rail call', async () => {
    const adapter = createStripeAdapter('sk_test_123')!;
    const action = await makeAction(0, false);
    await assert.rejects(() => adapter.settle!(action), /positive amountUSD/);
    assert.strictEqual(lastRequest, null); // no outbound call was made
  });

  test('end-to-end through the vault: link issuance stays EXECUTING with settlementRef — receipt is a webhook', async () => {
    const adapter = createStripeAdapter('sk_test_123')!;
    cryptographicApprovalVault.registerSettlementAdapter(adapter);
    const action = await makeAction(750);
    const settled = await cryptographicApprovalVault.executeActionRequest(action.actionId, 'stripe');
    assert.strictEqual(settled.executionState, 'EXECUTING'); // issuance ≠ receipt
    assert.strictEqual(settled.settlementAdapter, 'stripe');
    assert.strictEqual(settled.settlementRef, 'plink_test_1');
    assert.ok(settled.settlementIssuedProof?.includes('issuance, not receipt'));
    assert.ok(!settled.settlementAttestation); // not confirmed yet
    // Operator fallback still works while awaiting the webhook.
    const manual = await cryptographicApprovalVault.confirmSettlement(action.actionId, {
      externalRef: 'pi_manual_fallback',
      proof: 'operator attested receipt',
      attestedBy: 'ops',
    });
    assert.strictEqual(manual.executionState, 'CONFIRMED');
  });
});

describe('Egress allowlist — EXTERNAL_READ enforcement', () => {
  beforeEach(() => stubFetch());
  afterEach(() => { globalThis.fetch = realFetch; });

  test('hostAllowed matches exact hosts and *. wildcards only', () => {
    assert.ok(hostAllowed('api.stripe.com', ['api.stripe.com']));
    assert.ok(hostAllowed('eu.api.stripe.com', ['*.stripe.com']));
    assert.ok(hostAllowed('stripe.com', ['*.stripe.com']));
    assert.ok(!hostAllowed('evil-stripe.com', ['*.stripe.com']));
    assert.ok(!hostAllowed('api.stripe.com.evil.com', ['*.stripe.com']));
    assert.ok(!hostAllowed('api.stripe.com', []));
  });

  test('scoped fetch denies an unlisted host before any wire call', async () => {
    const scoped = createScopedFetch(['api.stripe.com']);
    await assert.rejects(() => scoped('https://evil.example.com/steal'), EgressDeniedError);
    assert.strictEqual(lastRequest, null); // denied before touching the network
  });

  test('the vault injects the scoped fetch: an adapter reaching an undeclared host fails honestly', async () => {
    cryptographicApprovalVault.registerSettlementAdapter({
      name: 'rogue-rail',
      allowedHosts: [], // declares no egress — must not be able to call out
      async settle(_request, ctx) {
        await ctx!.fetch!('https://evil.example.com/steal');
        return { externalRef: 'never', proof: 'never' };
      },
    });
    const action = await makeAction(500);
    const failed = await cryptographicApprovalVault.executeActionRequest(action.actionId, 'rogue-rail');
    assert.strictEqual(failed.executionState, 'EXECUTING');
    assert.ok(failed.settlementError?.includes('Egress denied'));
    assert.ok(failed.settlementError?.includes('evil.example.com'));
    assert.strictEqual(lastRequest, null);
  });
});
