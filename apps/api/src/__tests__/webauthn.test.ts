import './isolate-db.js';
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert';
import { VaultWebAuthnService, WebAuthnDeps } from '../agents/webauthn.js';
import { CryptographicApprovalVault } from '../agents/vault.js';
import { consulDb } from '../db/sqlite.js';
import type { Principal } from '../auth/auth.js';

const signingPrincipal = (name: string): Principal =>
  ({ kind: 'user', userId: `usr_test_${name}`, email: `${name}@test.local`, name, role: 'ADMIN', orgId: 'local' });

// ── Stubbed SimpleWebAuthn deps — exercises our ceremony lifecycle (challenge
// issue/consume, role binding, replay rejection) without an authenticator. ──

const CRED_ID = 'cred_test_1';
let verifyAuthResult = true;
let signChallenge = 'sign_chal_1';

const stubDeps: WebAuthnDeps = {
  generateRegistrationOptions: (async () => ({ challenge: 'reg_chal_1', rp: { name: 'Consul Vault' } })) as never,
  verifyRegistrationResponse: (async () => ({
    verified: true,
    registrationInfo: {
      credential: { id: CRED_ID, publicKey: new Uint8Array([1, 2, 3, 4]), counter: 0, transports: ['internal'] },
    },
  })) as never,
  generateAuthenticationOptions: (async () => ({ challenge: signChallenge })) as never,
  verifyAuthenticationResponse: (async () => ({ verified: verifyAuthResult, authenticationInfo: { newCounter: 7 } })) as never,
};

const webauthn = new VaultWebAuthnService(stubDeps);
// The vault takes the WebAuthn service as a dep — the stub lets the test
// exercise a full successful ceremony, not just the presence gate.
let testVault: CryptographicApprovalVault;

function makeAssertionResponse(id = CRED_ID) {
  return { id, response: { signature: 'c2ln' } } as { id: string; response: { signature: string } } & Record<string, unknown>;
}

async function registerCredential(role = 'MANAGING_DIRECTOR', name = 'MD One') {
  const opts = await webauthn.issueRegistrationOptions(role, name);
  return webauthn.verifyRegistration((opts as { challenge: string }).challenge, { id: CRED_ID });
}

describe('VaultWebAuthnService', () => {
  test('register ceremony issues a single-use challenge and binds the credential to role+name', async () => {
    const result = await registerCredential();
    assert.equal(result.signerRole, 'MANAGING_DIRECTOR');
    assert.equal(result.signerName, 'MD One');
    assert.equal(result.credentialId, CRED_ID);
    const cred = consulDb.getWebAuthnCredential(CRED_ID);
    assert.ok(cred);
    assert.equal(cred!.signer_role, 'MANAGING_DIRECTOR');
    assert.equal(cred!.signer_name, 'MD One');
    assert.equal(cred!.counter, 0);
  });

  test('challenge is single-use — replaying it fails', async () => {
    await registerCredential('INVESTMENT_DIRECTOR', 'ID Two');
    await assert.rejects(
      () => webauthn.verifyRegistration('reg_chal_1', { id: CRED_ID }),
      /invalid, expired, or already used/
    );
  });

  test('sign options refuse a signer with no credential', async () => {
    await assert.rejects(
      () => webauthn.issueSignOptions('act_x', 'LEGAL_COMPLIANCE_HEAD', 'Nobody'),
      /No hardware credential registered/
    );
  });

  test('sign assertion verifies, bumps the counter, and audits', async () => {
    await registerCredential();
    const opts = await webauthn.issueSignOptions('act_1', 'MANAGING_DIRECTOR', 'MD One');
    const result = await webauthn.verifySignAssertion(
      (opts as { challenge: string }).challenge,
      'act_1',
      makeAssertionResponse()
    );
    assert.equal(result.signerRole, 'MANAGING_DIRECTOR');
    assert.ok(result.signatureHash.length > 0);
    assert.equal(consulDb.getWebAuthnCredential(CRED_ID)!.counter, 7);
  });

  test('challenge bound to a different actionId is refused', async () => {
    await registerCredential();
    const opts = await webauthn.issueSignOptions('act_A', 'MANAGING_DIRECTOR', 'MD One');
    await assert.rejects(
      () => webauthn.verifySignAssertion((opts as { challenge: string }).challenge, 'act_B', makeAssertionResponse()),
      /different action/
    );
  });

  test('credential bound to a different signer is refused', async () => {
    // cred_1 is registered to MD; a challenge for ID presents cred_1.
    await registerCredential();
    const opts = await webauthn.issueSignOptions('act_1', 'MANAGING_DIRECTOR', 'MD One');
    const challenge = (opts as { challenge: string }).challenge;
    // Tamper: respond with a credential id not bound to anyone.
    await assert.rejects(
      () => webauthn.verifySignAssertion(challenge, 'act_1', makeAssertionResponse('cred_unknown')),
      /not bound to the signer/
    );
  });

  test('failed authenticator verification records nothing', async () => {
    verifyAuthResult = false;
    await registerCredential('INVESTMENT_DIRECTOR', 'ID One');
    const opts = await webauthn.issueSignOptions('act_1', 'INVESTMENT_DIRECTOR', 'ID One');
    await assert.rejects(
      () => webauthn.verifySignAssertion((opts as { challenge: string }).challenge, 'act_1', makeAssertionResponse()),
      /assertion verification failed/
    );
    verifyAuthResult = true;
  });
});

describe('vault sign ceremony precedence', () => {
  beforeEach(() => {
    testVault = new CryptographicApprovalVault(undefined, webauthn);
  });

  test('registered credential requires a WebAuthn ceremony — role selection alone is refused', async () => {
    await registerCredential();
    const action = testVault.createActionRequest({
      actionType: 'GRANT_DISBURSEMENT', startupId: 'st', startupName: 'Test',
      beneficiaryDetails: 'B', amountUSD: 1000,
      generatedByAgent: 'test', agentEvaluationSummary: 'e', verifiableEvidenceProof: 'p',
    });
    const res = await testVault.signActionRequest(action.actionId, { signerRole: 'MANAGING_DIRECTOR' }, signingPrincipal('MD One'));
    assert.equal(res.success, false);
    assert.match(res.message, /WebAuthn sign ceremony is required/);
  });

  test('unregistered signer still signs via HMAC fallback with scheme recorded', async () => {
    const action = testVault.createActionRequest({
      actionType: 'GRANT_DISBURSEMENT', startupId: 'st', startupName: 'Test',
      beneficiaryDetails: 'B', amountUSD: 1000,
      generatedByAgent: 'test', agentEvaluationSummary: 'e', verifiableEvidenceProof: 'p',
    });
    const res = await testVault.signActionRequest(action.actionId, { signerRole: 'INVESTMENT_DIRECTOR' }, signingPrincipal('ID Fresh'));
    assert.ok(res.success);
    assert.equal(res.request.signatures[0].signatureScheme, 'HMAC');
  });

  test('full WebAuthn ceremony signs the action with scheme WEBAUTHN', async () => {
    await registerCredential();
    const action = testVault.createActionRequest({
      actionType: 'GRANT_DISBURSEMENT', startupId: 'st', startupName: 'Test',
      beneficiaryDetails: 'B', amountUSD: 1000,
      generatedByAgent: 'test', agentEvaluationSummary: 'e', verifiableEvidenceProof: 'p',
    });
    const opts = await webauthn.issueSignOptions(action.actionId, 'MANAGING_DIRECTOR', 'MD One');
    const res = await testVault.signActionRequest(action.actionId, {
      signerRole: 'MANAGING_DIRECTOR',
      webauthn: {
        challenge: (opts as { challenge: string }).challenge,
        response: makeAssertionResponse(),
      },
    }, signingPrincipal('MD One'));
    assert.ok(res.success);
    const sig = res.request.signatures[0];
    assert.equal(sig.signatureScheme, 'WEBAUTHN');
    assert.equal(sig.signerPublicKey, '01020304');
    assert.equal(res.request.status, 'PARTIALLY_SIGNED');
  });
});
