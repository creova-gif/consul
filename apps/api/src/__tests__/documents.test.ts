import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('document lifecycle: create, version on edit, history, org scope, delete', () => {
  consulDb.createDocument('d1', 'org1', 'Pricing strategy', 'spec', '# v1', 'u1');
  let d = consulDb.getDocument('d1')!;
  assert.equal(d.version, 1);
  assert.equal(d.body, '# v1');

  consulDb.updateDocument('d1', { body: '# v2' }, 'u2');
  d = consulDb.getDocument('d1')!;
  assert.equal(d.version, 2);
  assert.equal(d.body, '# v2');

  const versions = consulDb.listDocumentVersions('d1');
  assert.equal(versions.length, 2);
  assert.equal(versions[0].version, 2);
  assert.equal(consulDb.getDocumentVersion('d1', 1), '# v1');

  consulDb.createDocument('d2', 'org2', 'Other org doc', 'note', '', null);
  assert.deepEqual(consulDb.listDocuments('org1').map(x => x.id), ['d1']);

  consulDb.deleteDocument('d1');
  assert.equal(consulDb.getDocument('d1'), undefined);
  assert.equal(consulDb.listDocumentVersions('d1').length, 0);
});
