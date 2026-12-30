import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('plans seeded, subscription upsert, usage meters accumulate', () => {
  const plans = consulDb.listPlans();
  assert.equal(plans.length, 2);
  const community = plans.find(p => p.code === 'community')!;
  const pro = plans.find(p => p.code === 'pro')!;
  assert.equal(community.priceCents, 0);
  assert.equal(pro.priceCents, 2000);
  assert.ok(pro.features.includes('managed_inference'));
  assert.ok(!community.features.includes('managed_inference'));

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

test('managed credits: community has none, pro gets monthly allowance metered by managed_cost_usd', () => {
  // Community org — never entitled
  consulDb.upsertSubscription('org-comm', 'community', 1);
  let credits = consulDb.managedCredits('org-comm');
  assert.equal(credits.entitled, false);
  assert.equal(credits.creditUsd, 0);
  assert.equal(credits.remainingUsd, 0);

  // Pro org — entitled with the plan's credit allowance
  consulDb.upsertSubscription('org-pro', 'pro', 1);
  credits = consulDb.managedCredits('org-pro');
  assert.equal(credits.entitled, true);
  assert.equal(credits.planCode, 'pro');
  assert.equal(credits.creditUsd, 20);
  assert.equal(credits.remainingUsd, 20);

  // Managed spend draws down the allowance; BYOK spend does not
  consulDb.logTokenSpend({ provider: 'managed', model: 'm', tokensUsed: 1000, costUSD: 2.5, orgId: 'org-pro' });
  consulDb.logTokenSpend({ provider: 'claude', model: 'c', tokensUsed: 1000, costUSD: 9.99, orgId: 'org-pro' });
  credits = consulDb.managedCredits('org-pro');
  assert.equal(credits.spentUsd, 2.5);
  assert.equal(credits.remainingUsd, 17.5);
  assert.equal(consulDb.getUsage('org-pro').find(u => u.metric === 'managed_cost_usd')?.value, 2.5);
});
