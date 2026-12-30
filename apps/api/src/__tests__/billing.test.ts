import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('plans seeded, subscription upsert, usage meters accumulate', () => {
  const plans = consulDb.listPlans();
  assert.equal(plans.length, 1);
  assert.ok(plans.find(p => p.code === 'community'));
  assert.equal(plans[0].priceCents, 0);

  consulDb.upsertSubscription('org1', 'community', 4);
  let sub = consulDb.getSubscription('org1')!;
  assert.equal(sub.planCode, 'community');
  assert.equal(sub.seats, 4);

  consulDb.upsertSubscription('org1', 'community', 12);
  sub = consulDb.getSubscription('org1')!;
  assert.equal(sub.seats, 12);

  consulDb.incrementUsage('org1', 'tokens', 100);
  consulDb.incrementUsage('org1', 'tokens', 50);
  consulDb.incrementUsage('org1', 'ai_calls', 1);
  const usage = consulDb.getUsage('org1');
  assert.deepEqual(usage.find(u => u.metric === 'tokens'), { metric: 'tokens', value: 150 });
  assert.deepEqual(usage.find(u => u.metric === 'ai_calls'), { metric: 'ai_calls', value: 1 });

  // logTokenSpend meters automatically
  consulDb.logTokenSpend({ provider: 'simulation', model: 'sim', tokensUsed: 42, costUSD: 0.001, orgId: 'org2' });
  const u2 = consulDb.getUsage('org2');
  assert.equal(u2.find(u => u.metric === 'tokens')?.value, 42);
});
