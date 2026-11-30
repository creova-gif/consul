import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { validateIntakeApplication } from '../agents/intake.js';
import { createRateLimiter } from '../middleware/rate-limit.js';

function fakeRes() {
  const res = {
    statusCode: 200,
    body: null as unknown,
    headers: {} as Record<string, string>,
    status(code: number) { this.statusCode = code; return this; },
    json(payload: unknown) { this.body = payload; return this; },
    setHeader(k: string, v: string | number) { this.headers[k] = String(v); },
  };
  return res;
}

describe('Public intake — validation', () => {
  test('rejects missing or malformed payloads', () => {
    assert.strictEqual(validateIntakeApplication(null).ok, false);
    assert.strictEqual(validateIntakeApplication({}).ok, false);
    assert.strictEqual(validateIntakeApplication({ application: 'x' }).ok, false);
    const noName = validateIntakeApplication({ application: { problemStatement: 'p' } });
    assert.strictEqual(noName.ok, false);
    assert.ok(noName.error?.includes('startupName'));
  });

  test('accepts a valid application and caps oversized fields', () => {
    const huge = 'x'.repeat(5000);
    const res = validateIntakeApplication({
      application: {
        startupName: 'SkillForge',
        problemStatement: huge,
        founders: [{ name: 'Kofi', role: 'CEO', background: huge }],
      },
    });
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.application!.startupName, 'SkillForge');
    assert.strictEqual((res.application!.problemStatement as string).length, 2000);
    assert.strictEqual((res.application!.founders as any[])[0].background.length, 2000);
  });
});

describe('Public intake — tighter rate limit', () => {
  test('the limiter is per-instance and returns 429 with retryAfter', () => {
    const limiter = createRateLimiter({ maxRequests: 2, windowMs: 60_000 });
    const req = { ip: '10.0.0.9' } as any;
    let passed = 0;
    const next = () => { passed++; };

    const r1 = fakeRes(); limiter(req, r1 as any, next);
    const r2 = fakeRes(); limiter(req, r2 as any, next);
    const r3 = fakeRes(); limiter(req, r3 as any, next);

    assert.strictEqual(passed, 2);
    assert.strictEqual(r3.statusCode, 429);
    assert.ok((r3.body as { retryAfterSeconds: number }).retryAfterSeconds > 0);

    // a different IP is unaffected
    const r4 = fakeRes(); limiter({ ip: '10.0.0.10' } as any, r4 as any, next);
    assert.strictEqual(passed, 3);
  });
});
