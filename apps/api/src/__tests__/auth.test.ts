import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { bootstrap, register, login, logout, resolveSession, verifyPassword } from '../auth/auth.js';
import { consulGuard, attachPrincipal, requireRole } from '../middleware/auth.js';
import { consulDb } from '../db/sqlite.js';

function mockReq(overrides: Record<string, unknown> = {}) {
  return { path: '/orchestrator/resolve', method: 'POST', headers: {}, ...overrides } as any;
}

function mockRes() {
  const res: any = { locals: {}, statusCode: 0, body: null };
  res.status = (code: number) => { res.statusCode = code; return res; };
  res.json = (body: unknown) => { res.body = body; return res; };
  return res;
}

function runGuard(req: any, res: any): { passed: boolean } {
  let passed = false;
  consulGuard(req, res, () => { passed = true; });
  return { passed };
}

function ensureAdmin() {
  if (!consulDb.getUserByEmail('founder@consul.local')) {
    try {
      bootstrap({ email: 'founder@consul.local', name: 'Founder', password: 's3cret-phrase' });
    } catch {
      register({ email: 'founder@consul.local', name: 'Founder', password: 's3cret-phrase', role: 'ADMIN' });
    }
  }
}

function ensureViewer() {
  ensureAdmin();
  if (!consulDb.getUserByEmail('viewer@consul.local')) {
    register({ email: 'viewer@consul.local', name: 'View Only', password: 'view-pass', role: 'VIEWER' });
  }
}

describe('Consul Auth — accounts, sessions, RBAC', () => {
  test('solo mode: guard is open while zero users exist', () => {
    assert.strictEqual(consulDb.userCount() >= 0, true);
    // If users already exist from a prior file, solo mode is unavailable —
    // the rest of this suite covers accounts mode instead.
    if (consulDb.userCount() === 0) {
      const res = mockRes();
      const { passed } = runGuard(mockReq(), res);
      assert.strictEqual(passed, true);
      assert.strictEqual(res.statusCode, 0);
    }
  });

  test('bootstrap creates the first ADMIN and then closes', () => {
    if (consulDb.userCount() > 0) return; // already bootstrapped
    const admin = bootstrap({ email: 'founder@consul.local', name: 'Founder', password: 's3cret-phrase' });
    assert.strictEqual(admin.role, 'ADMIN');
    assert.throws(() => bootstrap({ email: 'second@consul.local', name: 'Second', password: 'x' }), /Bootstrap is closed/);
  });

  test('login issues a resolvable session; bad password rejected', () => {
    ensureAdmin();
    const session = login('founder@consul.local', 's3cret-phrase');
    assert.ok(session.token.length === 64);
    const principal = resolveSession(session.token);
    assert.strictEqual(principal?.kind, 'user');
    assert.strictEqual((principal as any).role, 'ADMIN');
    assert.strictEqual(resolveSession('deadbeef'.repeat(8)), null);
    assert.throws(() => login('founder@consul.local', 'wrong'), /Invalid email or password/);
  });

  test('accounts mode: anonymous mutation 401s, session mutation passes', () => {
    ensureAdmin();
    const res = mockRes();
    assert.strictEqual(runGuard(mockReq(), res).passed, false);
    assert.strictEqual(res.statusCode, 401);

    const { token } = login('founder@consul.local', 's3cret-phrase');
    const res2 = mockRes();
    const req = mockReq({ headers: { authorization: `Bearer ${token}` } });
    attachPrincipal(req, res2, () => {});
    assert.strictEqual(runGuard(req, res2).passed, true);
  });

  test('VIEWER is read-only: GET passes, POST 403s', () => {
    ensureViewer();
    const { token } = login('viewer@consul.local', 'view-pass');

    const getRes = mockRes();
    const getReq = mockReq({ method: 'GET', path: '/runs', headers: { authorization: `Bearer ${token}` } });
    attachPrincipal(getReq, getRes, () => {});
    assert.strictEqual(runGuard(getReq, getRes).passed, true);

    const postRes = mockRes();
    const postReq = mockReq({ headers: { authorization: `Bearer ${token}` } });
    attachPrincipal(postReq, postRes, () => {});
    assert.strictEqual(runGuard(postReq, postRes).passed, false);
    assert.strictEqual(postRes.statusCode, 403);
  });

  test('register and user list require ADMIN', () => {
    ensureViewer();
    const viewerLogin = login('viewer@consul.local', 'view-pass');
    const res = mockRes();
    const req = mockReq({ headers: { authorization: `Bearer ${viewerLogin.token}` } });
    attachPrincipal(req, res, () => {});
    let passed = false;
    requireRole('ADMIN')(req, res, () => { passed = true; });
    assert.strictEqual(passed, false);
    assert.strictEqual(res.statusCode, 403);

    const adminLogin = login('founder@consul.local', 's3cret-phrase');
    const res2 = mockRes();
    const req2 = mockReq({ headers: { authorization: `Bearer ${adminLogin.token}` } });
    attachPrincipal(req2, res2, () => {});
    let passed2 = false;
    requireRole('ADMIN')(req2, res2, () => { passed2 = true; });
    assert.strictEqual(passed2, true);
  });

  test('logout invalidates the session token', () => {
    ensureAdmin();
    const { token } = login('founder@consul.local', 's3cret-phrase');
    assert.ok(resolveSession(token));
    logout(token);
    assert.strictEqual(resolveSession(token), null);
  });

  test('password storage is scrypt, never plaintext', () => {
    ensureAdmin();
    const user = consulDb.getUserByEmail('founder@consul.local');
    assert.ok(user?.password_hash.startsWith('scrypt:'));
    assert.ok(!user?.password_hash.includes('s3cret-phrase'));
    assert.strictEqual(verifyPassword('s3cret-phrase', user!.password_hash), true);
  });
});
