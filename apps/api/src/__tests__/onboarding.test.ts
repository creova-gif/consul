import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('onboarding checklist reflects seeded content', () => {
  // before: empty org has no goals/docs/etc.
  const org = 'onboard-test';
  assert.equal(consulDb.listGoals(org).length, 0);
  // simulate seed
  consulDb.createGoal('g1', org, '[SAMPLE] Goal', null, null, null);
  consulDb.createDocument('d1', org, '[SAMPLE] Doc', 'doc', '', null);
  consulDb.createResearchItem('r1', org, '[SAMPLE] Research', {});
  assert.equal(consulDb.listGoals(org).length, 1);
  assert.equal(consulDb.listDocuments(org).length, 1);
  assert.equal(consulDb.listResearchItems(org).length, 1);
});
