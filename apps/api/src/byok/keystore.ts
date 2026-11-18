import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * BYOK encryption — AES-256-GCM with a machine-local master key.
 *
 * Master key resolution order:
 *  1. CONSUL_MASTER_KEY (hex, 32 bytes) — production/explicit control
 *  2. <dataDir>/consul-master.key — generated on first use, mode 0600
 *
 * The master key never leaves the machine; only `iv:tag:ciphertext` (hex)
 * is stored in byok_keys.encrypted_key. Decrypted keys are held in memory
 * only and are never returned by the API.
 */

const KEY_FILE = 'consul-master.key';
let cachedMasterKey: Buffer | null = null;

function dataDir(): string {
  const root = process.cwd().includes(path.join('apps', 'api'))
    ? path.resolve(process.cwd(), '../..')
    : process.cwd();
  return path.resolve(root, 'data');
}

export function loadMasterKey(): Buffer {
  if (cachedMasterKey) return cachedMasterKey;

  const envKey = process.env.CONSUL_MASTER_KEY;
  if (envKey) {
    const key = Buffer.from(envKey, 'hex');
    if (key.length !== 32) throw new Error('CONSUL_MASTER_KEY must be 64 hex chars (32 bytes)');
    cachedMasterKey = key;
    return key;
  }

  const keyPath = path.join(dataDir(), KEY_FILE);
  try {
    const existing = fs.readFileSync(keyPath, 'utf8').trim();
    const key = Buffer.from(existing, 'hex');
    if (key.length === 32) {
      cachedMasterKey = key;
      return key;
    }
  } catch {
    // fall through to generate
  }

  const key = crypto.randomBytes(32);
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.writeFileSync(keyPath, key.toString('hex'), { mode: 0o600 });
  cachedMasterKey = key;
  return key;
}

/** Returns `iv:tag:ciphertext` hex — safe to persist. */
export function encryptSecret(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', loadMasterKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${ciphertext.toString('hex')}`;
}

export function decryptSecret(payload: string): string {
  const [ivHex, tagHex, ctHex] = payload.split(':');
  if (!ivHex || !tagHex || !ctHex) throw new Error('Malformed encrypted secret');
  const decipher = crypto.createDecipheriv('aes-256-gcm', loadMasterKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(ctHex, 'hex')), decipher.final()]).toString('utf8');
}
