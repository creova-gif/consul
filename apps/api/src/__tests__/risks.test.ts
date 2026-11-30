import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('risk lifecycle: create, score fields, status transitions, org scope', () => {
  consulDb.createRisk('r1', 'org1', 'Key person dependency', { likelihood: 'HIGH', impact: 'CRITICAL', category: 'people' });
  const r = consulDb.getRisk('r1');
  assert.ok(r);
  assert.equal(r!.likelihood, 'HIGH');
  assert.equal(r!.status, 'OPEN');

  consulDb.updateRisk('r1', { status: 'MITIGATING', mitigation: 'cross-train deputy' });
  const u = consulDb.getRisk('r1')!;
  assert.equal(u.status, 'MITIGATING');
  assert.equal(u.mitigation, 'cross-train deputy');

  consulDb.createRisk('r2', 'org2', 'Other org risk', {});
  assert.deepEqual(consulDb.listRisks('org1').map(x => x.id), ['r1']);
  assert.deepEqual(consulDb.listRisks('org2').map(x => x.id), ['r2']);
});
