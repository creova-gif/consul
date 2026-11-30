import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import { cryptographicApprovalVault } from '../agents/vault.js';
import { consulDb } from '../db/sqlite.js';
import type { Principal } from '../auth/auth.js';

// Signatures bind to the authenticated principal — tests sign through a
// principal whose name is the recorded signer identity.
const signingPrincipal = (name: string): Principal =>
  ({ kind: 'user', userId: `usr_test_${name}`, email: `${name}@test.local`, name, role: 'ADMIN', orgId: 'local' });

function makeAction() {
  return cryptographicApprovalVault.createActionRequest({
    actionType: 'GRANT_DISBURSEMENT',
    startupId: `s_test_${Date.now()}`,
    startupName: 'Vault Lifecycle TestCo',
    beneficiaryDetails: 'Test Rail Acct',
    amountUSD: 1000, // critical tier → requires 2 signatures
    generatedByAgent: 'test',
    agentEvaluationSummary: 'test eval',
    verifiableEvidenceProof: 'test proof',
  });
}

describe('Vault — asymmetric signatures + settlement lifecycle', () => {
  test('registered Ed25519 key: signature required and verified', async () => {
    const action = makeAction();
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    const pubHex = (publicKey.export({ format: 'der', type: 'spki' }) as Buffer).toString('hex');
    consulDb.registerSignerKey({
      signer_role: 'MANAGING_DIRECTOR',
      signer_name: 'Ed Signer',
      public_key: pubHex,
      registered_by: 'test',
      registered_at: new Date().toISOString(),
    });

    // No signature → rejected
    const noSig = await cryptographicApprovalVault.signActionRequest(action.actionId, {
      signerRole: 'MANAGING_DIRECTOR',
    }, signingPrincipal('Ed Signer'));
    assert.strictEqual(noSig.success, false);

    // Forged signature → rejected
    const forged = await cryptographicApprovalVault.signActionRequest(action.actionId, {
      signerRole: 'MANAGING_DIRECTOR',
      signature: Buffer.from('not a real sig').toString('base64'),
    }, signingPrincipal('Ed Signer'));
    assert.strictEqual(forged.success, false);

    // Valid signature over the canonical payload → accepted, scheme recorded
    const payload = cryptographicApprovalVault.signaturePayloadFor(action, 'MANAGING_DIRECTOR', 'Ed Signer');
    const priv = crypto.createPrivateKey({ key: (privateKey.export({ format: 'der', type: 'pkcs8' }) as Buffer), format: 'der', type: 'pkcs8' });
    const sig = crypto.sign(null, Buffer.from(payload), priv).toString('base64');
    const ok = await cryptographicApprovalVault.signActionRequest(action.actionId, {
      signerRole: 'MANAGING_DIRECTOR',
      signature: sig,
    }, signingPrincipal('Ed Signer'));
    assert.strictEqual(ok.success, true);
    assert.strictEqual(ok.request.signatures[0].signatureScheme, 'ED25519');
    assert.strictEqual(ok.request.signatures[0].signerPublicKey, pubHex);
  });

  test('unregistered signer falls back to HMAC with scheme recorded', async () => {
    const action = makeAction();
    const res = await cryptographicApprovalVault.signActionRequest(action.actionId, {
      signerRole: 'INVESTMENT_DIRECTOR',
    }, signingPrincipal('Hmac Signer'));
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.request.signatures[0].signatureScheme, 'HMAC');
  });

  test('APPROVED → EXECUTING → CONFIRMED requires attested external proof', async () => {
    const action = makeAction();
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'MANAGING_DIRECTOR' }, signingPrincipal('MD One'));
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'INVESTMENT_DIRECTOR' }, signingPrincipal('ID One'));
    const approved = cryptographicApprovalVault.getAction(action.actionId)!;
    assert.strictEqual(approved.status, 'APPROVED');
    assert.strictEqual(approved.executionState, 'AWAITING_EXECUTION');
    assert.strictEqual(approved.executionTransactionHash, undefined);

    // Cannot confirm before executing
    assert.throws(() => cryptographicApprovalVault.confirmSettlement(action.actionId, { externalRef: 'x', proof: 'p', attestedBy: 'op' }), /not EXECUTING/);

    const executing = await cryptographicApprovalVault.executeActionRequest(action.actionId);
    assert.strictEqual(executing.executionState, 'EXECUTING');
    assert.strictEqual(executing.settlementAdapter, 'manual');

    // Proof is required — no fabricated hash
    assert.throws(() => cryptographicApprovalVault.confirmSettlement(action.actionId, { externalRef: '', proof: 'p', attestedBy: 'op' }), /externalRef, proof, and attestedBy/);

    const confirmed = cryptographicApprovalVault.confirmSettlement(action.actionId, {
      externalRef: 'mpesa-b2c-987654321',
      proof: 'M-Pesa B2C statement line 14: KES-equivalent of USD 1000 disbursed 2026-11-18',
      attestedBy: 'ops@founderos.local',
    });
    assert.strictEqual(confirmed.executionState, 'CONFIRMED');
    assert.strictEqual(confirmed.executionTransactionHash, 'mpesa-b2c-987654321');
    assert.strictEqual(confirmed.settlementAttestation?.attestedBy, 'ops@founderos.local');

    // Terminal — cannot re-execute or re-confirm
    await assert.rejects(() => cryptographicApprovalVault.executeActionRequest(action.actionId), /not awaiting execution/);
    assert.throws(() => cryptographicApprovalVault.confirmSettlement(action.actionId, { externalRef: 'x', proof: 'p', attestedBy: 'op' }), /not EXECUTING/);
  });

  test('sandbox adapter settles programmatically with a labeled simulated reference', async () => {
    const action = makeAction();
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'MANAGING_DIRECTOR' }, signingPrincipal('MD One'));
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'INVESTMENT_DIRECTOR' }, signingPrincipal('ID One'));

    const adapters = cryptographicApprovalVault.listSettlementAdapters();
    assert.ok(adapters.some(a => a.name === 'manual' && !a.programmable));
    assert.ok(adapters.some(a => a.name === 'sandbox' && a.programmable));

    const settled = await cryptographicApprovalVault.executeActionRequest(action.actionId, 'sandbox');
    assert.strictEqual(settled.executionState, 'CONFIRMED');
    assert.strictEqual(settled.settlementAdapter, 'sandbox');
    assert.ok(settled.executionTransactionHash?.startsWith('sandbox_tx_'));
    assert.ok(settled.settlementAttestation?.proof.includes('[SIMULATED]'));
    assert.strictEqual(settled.settlementAttestation?.attestedBy, 'adapter:sandbox');
  });

  test('unknown adapter is rejected; failing adapter records the error and stays EXECUTING', async () => {
    const action = makeAction();
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'MANAGING_DIRECTOR' }, signingPrincipal('MD One'));
    await cryptographicApprovalVault.signActionRequest(action.actionId, { signerRole: 'INVESTMENT_DIRECTOR' }, signingPrincipal('ID One'));

    await assert.rejects(() => cryptographicApprovalVault.executeActionRequest(action.actionId, 'mercury'), /Unknown settlement adapter 'mercury'/);

    cryptographicApprovalVault.registerSettlementAdapter({
      name: 'failing-test-adapter',
      async settle() { throw new Error('rail timeout: no response in 30s'); },
    });
    const failed = await cryptographicApprovalVault.executeActionRequest(action.actionId, 'failing-test-adapter');
    assert.strictEqual(failed.executionState, 'EXECUTING');
    assert.strictEqual(failed.settlementError, 'rail timeout: no response in 30s');

    // Operator fallback remains available after an adapter failure
    const confirmed = cryptographicApprovalVault.confirmSettlement(action.actionId, {
      externalRef: 'fallback-ref-1',
      proof: 'operator completed disbursement manually',
      attestedBy: 'ops@founderos.local',
    });
    assert.strictEqual(confirmed.executionState, 'CONFIRMED');
  });

  test('vault lifecycle events are chained in the audit ledger', () => {
    const events = consulDb.listAuditEvents(50).filter(e => e.kind.startsWith('vault.'));
    const kinds = events.map(e => e.kind);
    assert.ok(kinds.includes('vault.signature'));
    assert.ok(kinds.includes('vault.execution_started'));
    assert.ok(kinds.includes('vault.settlement_confirmed'));
    assert.strictEqual(consulDb.verifyAuditChain().intact, true);
  });
});
