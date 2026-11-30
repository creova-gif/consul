import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { consulDb } from '../db/sqlite.js';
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
