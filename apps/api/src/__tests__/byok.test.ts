import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { consulDb } from '../db/sqlite.js';
import { aiProviderService } from '../ai/provider.js';
import { encryptSecret, decryptSecret } from '../byok/keystore.js';

const TEST_PROVIDER = 'gemini';
const TEST_KEY = 'sk-test-b9f0d2a1c3e4f5a6b7c8d9e0';

describe('BYOK keystore — encrypted at rest', () => {
  test('encrypt/decrypt roundtrip', () => {
    const enc = encryptSecret(TEST_KEY);
    assert.ok(enc.split(':').length === 3);
    assert.ok(!enc.includes(TEST_KEY));
    assert.strictEqual(decryptSecret(enc), TEST_KEY);
  });

  test('setByokKey persists encrypted; getByokKey recovers the real key', () => {
    consulDb.setByokKey(TEST_PROVIDER, TEST_KEY);
    const real = consulDb.getByokKey(TEST_PROVIDER);
    assert.strictEqual(real, TEST_KEY);
  });

  test('status reports configured with mask — never the real key', () => {
    consulDb.setByokKey(TEST_PROVIDER, TEST_KEY);
    const status = consulDb.getByokStatus();
    assert.strictEqual(status[TEST_PROVIDER].configured, true);
    assert.ok(status[TEST_PROVIDER].masked?.includes('••••'));
    assert.ok(!JSON.stringify(status).includes(TEST_KEY));
  });

  test('tampered ciphertext fails decryption instead of returning garbage', () => {
    const enc = encryptSecret(TEST_KEY);
    const [iv, tag, ct] = enc.split(':');
    const tampered = `${iv}:${tag}:${ct.slice(0, -2)}ff`;
    assert.throws(() => decryptSecret(tampered));
  });

  test('removeByokKey makes the provider unconfigured', () => {
    consulDb.setByokKey(TEST_PROVIDER, TEST_KEY);
    assert.strictEqual(consulDb.removeByokKey(TEST_PROVIDER), true);
    assert.strictEqual(consulDb.getByokKey(TEST_PROVIDER), null);
    assert.strictEqual(consulDb.getByokStatus()[TEST_PROVIDER].configured, false);
  });
});

describe('Org-scoped BYOK keys', () => {
  test('org keys are isolated per org and never leak the real key', () => {
    consulDb.setOrgByokKey('org-a', 'anthropic', 'sk-ant-org-a-key-0001');
    consulDb.setOrgByokKey('org-b', 'anthropic', 'sk-ant-org-b-key-0002');

    assert.strictEqual(consulDb.getOrgByokKey('org-a', 'anthropic'), 'sk-ant-org-a-key-0001');
    assert.strictEqual(consulDb.getOrgByokKey('org-b', 'anthropic'), 'sk-ant-org-b-key-0002');
    assert.strictEqual(consulDb.getOrgByokKey('org-c', 'anthropic'), null);

    const statusA = consulDb.getOrgByokStatus('org-a');
    assert.strictEqual(statusA.anthropic.configured, true);
    assert.strictEqual(statusA.anthropic.source, 'org');
    assert.ok(!JSON.stringify(statusA).includes('sk-ant-org-a-key-0001'));
  });

  test('org status falls back to global key with source=global', () => {
    consulDb.setByokKey('openai', 'sk-global-openai-0001');
    const status = consulDb.getOrgByokStatus('org-x');
    assert.strictEqual(status.openai.configured, true);
    assert.strictEqual(status.openai.source, 'global');
    assert.strictEqual(consulDb.getOrgByokStatus('org-y').openai.source, 'global');
  });

  test('org key overrides global key for that org only', () => {
    consulDb.setByokKey('gemini', 'AIza-global-0001');
    consulDb.setOrgByokKey('org-override', 'gemini', 'AIza-org-0002');
    assert.strictEqual(consulDb.getOrgByokKey('org-override', 'gemini'), 'AIza-org-0002');
    assert.strictEqual(consulDb.getOrgByokStatus('org-override').gemini.source, 'org');
    assert.strictEqual(consulDb.getOrgByokStatus('org-other').gemini.source, 'global');
  });

  test('removeOrgByokKey deletes only the org row', () => {
    consulDb.setOrgByokKey('org-del', 'nvidia', 'nvapi-org-del-0001');
    assert.strictEqual(consulDb.removeOrgByokKey('org-del', 'nvidia'), true);
    assert.strictEqual(consulDb.getOrgByokKey('org-del', 'nvidia'), null);
    assert.strictEqual(consulDb.removeOrgByokKey('org-del', 'nvidia'), false);
  });

  test('listOrgByokKeys returns decrypted keys for runtime warm-up', () => {
    consulDb.setOrgByokKey('org-list', 'claude', 'sk-ant-list-0001');
    const keys = consulDb.listOrgByokKeys();
    const hit = keys.find(k => k.orgId === 'org-list' && k.provider === 'claude');
    assert.strictEqual(hit?.apiKey, 'sk-ant-list-0001');
  });
});

describe('Provider resolution — BYOK activates real providers', () => {
  // Earlier tests leave global keys behind; global keys are visible to every org, so clear them first.
  for (const p of ['anthropic', 'claude', 'openai', 'gemini', 'nvidia', 'ollama']) {
    aiProviderService.removeRuntimeKey(p);
  }

  test('org BYOK key makes that provider active for the org only', () => {
    aiProviderService.setRuntimeKey('gemini', 'AIza-byok-activate-0001', 'org-byok');
    assert.strictEqual(aiProviderService.activeProviderFor('org-byok'), 'gemini');
    assert.strictEqual(aiProviderService.activeProviderFor('org-empty'), 'simulation');
    aiProviderService.removeRuntimeKey('gemini', 'org-byok');
    assert.strictEqual(aiProviderService.activeProviderFor('org-byok'), 'simulation');
  });

  test('anthropic alias resolves to claude provider', () => {
    aiProviderService.setRuntimeKey('anthropic', 'sk-ant-alias-0001', 'org-alias');
    assert.strictEqual(aiProviderService.activeProviderFor('org-alias'), 'claude');
    aiProviderService.removeRuntimeKey('anthropic', 'org-alias');
  });
});
