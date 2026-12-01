import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('research lifecycle: log, findings, status, org scope', () => {
  consulDb.createResearchItem('res1', 'org1', 'AI co-founder TAM', { kind: 'market', confidence: 'MEDIUM', findings: 'early' });
  let i = consulDb.getResearchItem('res1')!;
  assert.equal(i.status, 'OPEN');
  assert.equal(i.confidence, 'MEDIUM');

  consulDb.updateResearchItem('res1', { findings: 'TAM $2B', status: 'VALIDATED', sourceUrl: 'https://x.com' });
  i = consulDb.getResearchItem('res1')!;
  assert.equal(i.status, 'VALIDATED');
  assert.equal(i.findings, 'TAM $2B');

  consulDb.createResearchItem('res2', 'org2', 'Other org', {});
  assert.deepEqual(consulDb.listResearchItems('org1').map(x => x.id), ['res1']);
});
