import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import crypto from 'node:crypto';
import { consulDb } from '../db/sqlite.js';

function uniq(prefix: string) {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

describe('Collaborative sessions', () => {
  test('session lifecycle: create → member → events → status', () => {
    const orgId = uniq('org');
    const sid = uniq('ses');
    consulDb.createOrg(orgId, 'Session Org', null);
    consulDb.createCollabSession(sid, orgId, 'Launch plan', 'owner_1', null);
    consulDb.addSessionMember(sid, 'owner_1', 'OWNER');
    consulDb.addSessionMember(sid, 'contrib_1', 'CONTRIBUTOR');

    const s = consulDb.getCollabSession(sid)!;
    assert.equal(s.title, 'Launch plan');
    assert.equal(s.status, 'ACTIVE');
    assert.equal(consulDb.listSessionMembers(sid).length, 2);
    assert.ok(consulDb.listCollabSessions(orgId).some(x => x.id === sid));

    consulDb.updateCollabSession(sid, { status: 'PAUSED' });
    assert.equal(consulDb.getCollabSession(sid)!.status, 'PAUSED');
  });

  test('events append in order and resume from cursor', () => {
    const sid = uniq('ses');
    consulDb.createCollabSession(sid, 'local', 'Events', 'u1');
    const e1 = consulDb.appendSessionEvent(sid, 'comment', 'u1', { text: 'first' });
    const e2 = consulDb.appendSessionEvent(sid, 'status', 'u1', { status: 'PAUSED' });
    const e3 = consulDb.appendSessionEvent(sid, 'comment', 'u2', { text: 'second' });
    assert.ok(e1 < e2 && e2 < e3);

    const all = consulDb.listSessionEvents(sid);
    assert.equal(all.length, 3);
    const resumed = consulDb.listSessionEvents(sid, e2);
    assert.equal(resumed.length, 1);
    assert.equal(resumed[0].id, e3);
    assert.equal(resumed[0].body.text, 'second');
  });

  test('member role updates and removal', () => {
    const sid = uniq('ses');
    consulDb.createCollabSession(sid, 'local', 'Roles', 'u1');
    consulDb.addSessionMember(sid, 'u2', 'OBSERVER');
    assert.equal(consulDb.getSessionMember(sid, 'u2')!.role, 'OBSERVER');

    consulDb.addSessionMember(sid, 'u2', 'APPROVER');
    assert.equal(consulDb.getSessionMember(sid, 'u2')!.role, 'APPROVER');

    consulDb.removeSessionMember(sid, 'u2');
    assert.equal(consulDb.getSessionMember(sid, 'u2'), undefined);
  });

  test('presence heartbeat updates last_seen', async () => {
    const sid = uniq('ses');
    consulDb.createCollabSession(sid, 'local', 'Presence', 'u1');
    consulDb.addSessionMember(sid, 'u1', 'OWNER');
    const before = consulDb.getSessionMember(sid, 'u1')!.lastSeen;
    await new Promise(r => setTimeout(r, 5));
    consulDb.heartbeatSessionMember(sid, 'u1');
    const after = consulDb.getSessionMember(sid, 'u1')!.lastSeen;
    assert.ok(after! >= before!);
  });

  test('handoff: owner transfer is recorded as an event', () => {
    const sid = uniq('ses');
    consulDb.createCollabSession(sid, 'local', 'Handoff', 'u1');
    consulDb.addSessionMember(sid, 'u1', 'OWNER');
    consulDb.addSessionMember(sid, 'u2', 'CONTRIBUTOR');
    consulDb.updateCollabSession(sid, { ownerId: 'u2' });
    consulDb.addSessionMember(sid, 'u2', 'OWNER');
    consulDb.appendSessionEvent(sid, 'handoff', 'u1', { to: 'u2' });
    assert.equal(consulDb.getCollabSession(sid)!.ownerId, 'u2');
    const events = consulDb.listSessionEvents(sid);
    assert.equal(events[events.length - 1].kind, 'handoff');
  });

  test('sessions are org-isolated', () => {
    const a = uniq('org'); const b = uniq('org');
    const sa = uniq('ses'); const sb = uniq('ses');
    consulDb.createOrg(a, 'A', null); consulDb.createOrg(b, 'B', null);
    consulDb.createCollabSession(sa, a, 'in A', 'u');
    consulDb.createCollabSession(sb, b, 'in B', 'u');
    assert.ok(consulDb.listCollabSessions(a).every(x => x.id !== sb));
    assert.ok(consulDb.listCollabSessions(b).every(x => x.id !== sa));
  });
});
