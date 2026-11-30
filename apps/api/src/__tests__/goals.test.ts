import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('goal lifecycle: create, milestones, progress, status', () => {
  consulDb.createGoal('g1', 'org1', 'Reach $10k MRR', 'first revenue milestone', 'Q2 2027', 'u1');
  const g = consulDb.getGoal('g1');
  assert.ok(g);
  assert.equal(g!.orgId, 'org1');
  assert.equal(g!.status, 'ACTIVE');

  consulDb.createMilestone('m1', 'g1', 'First paying customer');
  consulDb.createMilestone('m2', 'g1', 'Launch pricing page');
  assert.equal(consulDb.listMilestones('g1').length, 2);

  consulDb.updateMilestone('m1', { status: 'DONE' });
  consulDb.updateMilestone('m2', { status: 'IN_PROGRESS' });
  assert.equal(consulDb.getMilestone('m1')!.status, 'DONE');

  consulDb.updateGoal('g1', { status: 'ACHIEVED' });
  assert.equal(consulDb.getGoal('g1')!.status, 'ACHIEVED');

  consulDb.deleteMilestone('m2');
  assert.equal(consulDb.listMilestones('g1').length, 1);
});

test('goals are org-scoped', () => {
  consulDb.createGoal('g2', 'org1', 'Goal A', null, null, null);
  consulDb.createGoal('g3', 'org2', 'Goal B', null, null, null);
  assert.deepEqual(consulDb.listGoals('org1').map(g => g.id).sort(), ['g1', 'g2']);
  assert.deepEqual(consulDb.listGoals('org2').map(g => g.id), ['g3']);
});
