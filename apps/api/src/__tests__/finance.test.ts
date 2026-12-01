import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('financial plan: store assumptions + projection, org scope, delete', () => {
  const assumptions = JSON.stringify({ startingRevenue: 10000, monthlyGrowthPct: 10, grossMarginPct: 80, monthlyOpex: 5000, startingCash: 50000, months: 3 });
  const projection = JSON.stringify([{ month: 1, revenue: 10000, grossProfit: 8000, net: 3000, cash: 53000 }]);
  consulDb.createFinancialPlan('fp1', 'org1', 'Base case', assumptions, projection, 'u1');
  const p = consulDb.getFinancialPlan('fp1')!;
  assert.equal(p.name, 'Base case');
  assert.equal(JSON.parse(p.projectionJson)[0].cash, 53000);

  consulDb.createFinancialPlan('fp2', 'org2', 'Other org', assumptions, projection, null);
  assert.deepEqual(consulDb.listFinancialPlans('org1').map(x => x.id), ['fp1']);

  consulDb.deleteFinancialPlan('fp1');
  assert.equal(consulDb.getFinancialPlan('fp1'), undefined);
});
