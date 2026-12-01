import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('artifacts auto-version per run+kind', () => {
  consulDb.createArtifact('a1', 'run1', 'pitch_deck', 'Deck', '{"slides":1}');
  consulDb.createArtifact('a2', 'run1', 'pitch_deck', 'Deck', '{"slides":2}');
  consulDb.createArtifact('a3', 'run1', 'memo', null, '{}');
  const decks = consulDb.listArtifacts('run1', 'pitch_deck');
  assert.equal(decks.length, 2);
  assert.equal(decks[0].version, 2);
  assert.equal(decks[1].version, 1);
  assert.equal(consulDb.listArtifacts('run1').length, 3);
});

test('handoffs lifecycle + org scope', () => {
  consulDb.createHandoff('h1', 'org1', 'strategy-agent', 'finance-agent', 'run1', '{"context":"q1 plan"}');
  let h = consulDb.listHandoffs('org1')[0];
  assert.equal(h.status, 'PENDING');
  assert.equal(h.fromAgent, 'strategy-agent');
  consulDb.updateHandoffStatus('h1', 'ACCEPTED');
  h = consulDb.listHandoffs('org1')[0];
  assert.equal(h.status, 'ACCEPTED');
  consulDb.createHandoff('h2', 'org2', 'a', 'b', null, '{}');
  assert.equal(consulDb.listHandoffs('org1').length, 1);
});
