import crypto from 'node:crypto';
import { consulDb, ConsulRole, UserRow } from '../db/sqlite.js';

/**
 * Self-hosted account + session service.
 *
 * Local-first by design: passwords are scrypt-hashed, session tokens are
 * opaque 256-bit values stored only as their sha256 digest. No managed
 * auth dependency — consistent with the sovereign/local-first thesis.
 *
 * Auth model:
 * - 0 users  -> "solo mode": local single-founder use, guard is open.
 * - >=1 user -> "accounts mode": /api/v1 mutations require a session or
 *               the CONSUL_API_KEY service credential; role gates apply.
 */

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SCRYPT_KEYLEN = 64;

export type Principal =
  | { kind: 'anonymous' }
  | { kind: 'service'; role: 'ADMIN' }
  | { kind: 'user'; userId: string; email: string; name: string; role: ConsulRole; orgId: string };

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, expected] = stored.split(':');
  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  const expectedBuf = Buffer.from(expected, 'hex');
  return derived.length === expectedBuf.length && crypto.timingSafeEqual(derived, expectedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function publicUser(u: UserRow) {
  const { password_hash: _ph, ...rest } = u;
  return rest;
}

/** Creates the first account (always ADMIN). Only valid while zero users exist. */
export function bootstrap(input: { email: string; name: string; password: string }) {
  if (consulDb.userCount() > 0) {
    throw new Error('Bootstrap is closed — an ADMIN must register additional users.');
  }
  const user = consulDb.createUser({
    user_id: `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    org_id: 'local',
    email: input.email.toLowerCase(),
    name: input.name,
    password_hash: hashPassword(input.password),
    role: 'ADMIN',
    created_at: new Date().toISOString(),
  });
  consulDb.appendAuditEvent('auth.bootstrap', { userId: user.user_id, email: user.email });
  return publicUser(user);
}

/** ADMIN-only account creation. */
export function register(input: { email: string; name: string; password: string; role?: ConsulRole }) {
  const email = input.email.toLowerCase();
  if (consulDb.getUserByEmail(email)) {
    throw new Error(`A user with email ${email} already exists.`);
  }
  const user = consulDb.createUser({
    user_id: `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    org_id: 'local',
    email,
    name: input.name,
    password_hash: hashPassword(input.password),
    role: input.role ?? 'MEMBER',
    created_at: new Date().toISOString(),
  });
  consulDb.appendAuditEvent('auth.register', { userId: user.user_id, email: user.email, role: user.role });
  return publicUser(user);
}

/** Verifies credentials; returns a raw session token (only shown once). */
export function login(email: string, password: string) {
  const user = consulDb.getUserByEmail(email.toLowerCase());
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new Error('Invalid email or password.');
  }
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const session = consulDb.createSession({
    session_id: `ses_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    user_id: user.user_id,
    token_hash: hashToken(token),
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
  });
  return { token, sessionId: session.session_id, expiresAt: session.expires_at, user: publicUser(user) };
}

/** Resolves a raw Bearer token to a user principal, or null when invalid/expired. */
export function resolveSession(token: string): Principal | null {
  const session = consulDb.getSessionByTokenHash(hashToken(token));
  if (!session) return null;
  const user = consulDb.getUserById(session.user_id);
  if (!user) return null;
  return { kind: 'user', userId: user.user_id, email: user.email, name: user.name, role: user.role, orgId: user.org_id };
}

export function logout(token: string) {
  consulDb.deleteSession(hashToken(token));
}
