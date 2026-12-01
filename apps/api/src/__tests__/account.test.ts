import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('export includes user, orgs, authored content; never password hash', () => {
  consulDb.createUser({ user_id: 'u-exp', org_id: 'org1', email: 'exp@x.com', name: 'Exp', password_hash: 'hash', role: 'MEMBER', created_at: new Date().toISOString() } as any);
  consulDb.createDocument('docX', 'org1', 'My doc', 'doc', 'body', 'u-exp');
  consulDb.upsertMembership('org1', 'u-exp', 'CONTRIBUTOR');
  const data = consulDb.exportUserData('u-exp')!;
  assert.ok(data);
  assert.equal((data.user as any).password_hash, undefined);
  assert.equal(data.authored.documents.length, 1);
  assert.equal(data.orgs[0].orgId, 'org1');
});

test('last-owner protection blocks deletion eligibility check', () => {
  consulDb.upsertMembership('orgL', 'u-owner', 'OWNER');
  const blocked = consulDb.orgsWhereUserIsLastOwner('u-owner');
  assert.deepEqual(blocked, ['orgL']);
  // add second owner → no longer blocked
  consulDb.upsertMembership('orgL', 'u-owner2', 'OWNER');
  assert.deepEqual(consulDb.orgsWhereUserIsLastOwner('u-owner'), []);
});
