import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import { consulDb } from '../db/sqlite.js';
import { bootstrap } from '../auth/auth.js';

function uniq(prefix: string) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

describe('Orgs / memberships / invites', () => {
  test('org lifecycle: create, read, list', () => {
    const id = uniq('org');
    consulDb.createOrg(id, 'Acme Ventures', 'user_1', 'acme-ventures');
    const org = consulDb.getOrg(id);
    assert.ok(org);
    assert.equal(org!.name, 'Acme Ventures');
    assert.equal(org!.slug, 'acme-ventures');
    assert.ok(consulDb.listOrgs().some(o => o.id === id));
  });

  test('membership roles round-trip and update', () => {
    const orgId = uniq('org');
    consulDb.createOrg(orgId, 'Role Org', null);
    consulDb.upsertMembership(orgId, 'u_owner', 'OWNER');
    consulDb.upsertMembership(orgId, 'u_viewer', 'OBSERVER');
    assert.equal(consulDb.getMembership(orgId, 'u_owner')!.role, 'OWNER');

    consulDb.upsertMembership(orgId, 'u_viewer', 'APPROVER');
    assert.equal(consulDb.getMembership(orgId, 'u_viewer')!.role, 'APPROVER');
    assert.equal(consulDb.listMemberships(orgId).length, 2);
    assert.deepEqual(consulDb.listOrgsForUser('u_viewer'), [{ orgId, role: 'APPROVER' }]);
  });

  test('removeMembership deletes the row', () => {
    const orgId = uniq('org');
    consulDb.createOrg(orgId, 'Remove Org', null);
    consulDb.upsertMembership(orgId, 'u_gone', 'CONTRIBUTOR');
    consulDb.removeMembership(orgId, 'u_gone');
    assert.equal(consulDb.getMembership(orgId, 'u_gone'), undefined);
  });

  test('invite lifecycle: create, fetch, accept-mark', () => {
    const orgId = uniq('org');
    consulDb.createOrg(orgId, 'Invite Org', null);
    const token = uniq('inv');
    const expires = new Date(Date.now() + 3600_000).toISOString();
    consulDb.createInvite(token, orgId, 'Invitee@Example.com', 'CONTRIBUTOR', 'u_admin', expires);

    const invite = consulDb.getInvite(token)!;
    assert.equal(invite.orgId, orgId);
    assert.equal(invite.email, 'invitee@example.com'); // normalized lowercase
    assert.equal(invite.role, 'CONTRIBUTOR');
    assert.equal(invite.acceptedAt, null);

    consulDb.markInviteAccepted(token);
    assert.ok(consulDb.getInvite(token)!.acceptedAt);
  });

  test('application persistence survives the store (was in-memory Map)', () => {
    const appId = uniq('app');
    consulDb.saveApplication(appId, { id: appId, startupName: 'PersistCo' }, { overallScore: 77 });
    const list = consulDb.listApplications();
    const found = list.find(a => a.app.id === appId);
    assert.ok(found, 'scored application should be retrievable');
    assert.equal(found!.score.overallScore, 77);
  });

  test('applications are org-scoped', () => {
    const appId = uniq('app');
    consulDb.saveApplication(appId, { id: appId }, { overallScore: 50 }, 'org_a');
    consulDb.saveApplication(uniq('app'), { id: 'other' }, { overallScore: 1 }, 'org_b');
    assert.ok(consulDb.listApplications('org_a').some(a => a.app.id === appId));
    assert.ok(!consulDb.listApplications('org_b').some(a => a.app.id === appId));
  });

  test('two orgs isolate memberships', () => {
    const a = uniq('org'); const b = uniq('org');
    consulDb.createOrg(a, 'Org A', null);
    consulDb.createOrg(b, 'Org B', null);
    consulDb.upsertMembership(a, 'shared_user', 'OWNER');
    consulDb.upsertMembership(b, 'shared_user', 'OBSERVER');
    const roles = consulDb.listOrgsForUser('shared_user');
    assert.equal(roles.find(r => r.orgId === a)!.role, 'OWNER');
    assert.equal(roles.find(r => r.orgId === b)!.role, 'OBSERVER');
  });
});
