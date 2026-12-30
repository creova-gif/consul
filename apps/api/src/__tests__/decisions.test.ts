import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { decisionService } from '../decisions/service.js';
import { consulDb } from '../db/sqlite.js';
import { consulBrain } from '../brain/brain.js';
import { localBackend } from '../runtime/local-backend.js';
import { registerDefaultExecutors } from '../runtime/executors.js';
import { seedVentureDomains } from '../venture/service.js';

registerDefaultExecutors(localBackend);

describe('Sourced decision records', () => {
  test('insertDecisionRecord round-trips question + sources_json', () => {
    consulDb.insertDecisionRecord({
      id: 'dec_test_rt',
      date: '2026-01-01',
      title: 'Round-trip test',
      status: 'PROPOSED',
      context: 'ctx',
      decision: 'dec',
      consequences: 'cons',
      created_at: new Date().toISOString(),
      question: 'Test question?',
      sources_json: JSON.stringify([{ type: 'memory', ref: 'm1', title: 'mem' }]),
    });
    const row = consulDb.getDecisionRecord('dec_test_rt');
    assert.ok(row);
    assert.strictEqual(row.question, 'Test question?');
    const sources = JSON.parse(row.sources_json!);
    assert.strictEqual(sources[0].ref, 'm1');
  });

  test('legacy ADR seeds still list without question/sources', () => {
    const all = decisionService.list();
    const adrs = all.filter(r => r.id.startsWith('ADR-'));
    assert.ok(adrs.length >= 3, 'seeded ADRs should still be present');
    assert.ok(adrs.every(r => r.question === null || r.question === undefined));
  });

  test('ask() runs analysis, persists cited record, and stores a decision memory', async () => {
    // ask() defaults to the 'local' org — seed it explicitly since reads no
    // longer auto-hydrate venture domains.
    seedVentureDomains('local');
    const before = consulBrain.search('East Africa', 'local', 50).length;
    const result = await decisionService.ask('Should we expand into Canada or East Africa first?', {
      provider: 'simulation',
    });

    assert.ok(result.runId, 'analysis run id');
    assert.ok(result.record.question?.includes('Canada'));
    assert.strictEqual(result.record.status, 'PROPOSED');

    const sources = JSON.parse(result.record.sources_json!) as { type: string; ref: string }[];
    assert.ok(sources.some(s => s.type === 'venture'), 'venture entities cited');
    assert.ok(sources.some(s => s.type === 'run' && s.ref === result.runId), 'analysis run cited');
    assert.ok(result.record.decision.length > 0, 'recommendation recorded');

    // The decision is retrievable and the flywheel memory was written.
    const fetched = decisionService.get(result.record.id);
    assert.strictEqual(fetched?.question, result.record.question);
    const after = consulBrain.search('East Africa', 'local', 50).length;
    assert.ok(after > before, 'decision memory should be searchable');
  });
});
