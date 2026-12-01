import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('meeting lifecycle: schedule, agenda, notes, status, org scope', () => {
  consulDb.createMeeting('mt1', 'org1', 'Founder sync', { scheduledAt: '2027-01-01T10:00:00Z', attendees: 'a@x.com, b@x.com', agenda: 'roadmap' });
  const m = consulDb.getMeeting('mt1');
  assert.ok(m);
  assert.equal(m!.status, 'SCHEDULED');
  assert.equal(m!.agenda, 'roadmap');

  consulDb.updateMeeting('mt1', { notes: 'decided: hire eng', status: 'HELD' });
  const u = consulDb.getMeeting('mt1')!;
  assert.equal(u.status, 'HELD');
  assert.equal(u.notes, 'decided: hire eng');

  consulDb.createMeeting('mt2', 'org2', 'Other org', {});
  assert.deepEqual(consulDb.listMeetings('org1').map(x => x.id), ['mt1']);
  assert.deepEqual(consulDb.listMeetings('org2').map(x => x.id), ['mt2']);
});
