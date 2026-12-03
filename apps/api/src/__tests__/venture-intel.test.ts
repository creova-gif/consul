import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';
import * as vi from '../venture-intel/service';

test('knowledge graph: entities + edges, org isolation', () => {
  const cust = vi.createEntity('org1', { kind: 'customer', name: 'Acme Corp', confidence: 'HIGH' });
  const comp = vi.createEntity('org1', { kind: 'competitor', name: 'Rival Inc' });
  vi.createEntity('org2', { kind: 'customer', name: 'Other Org Customer' });

  const edge = vi.createEdge('org1', { fromId: cust.id, toId: comp.id, kind: 'competes_with' });
  const graph = vi.getGraph('org1');
  assert.equal(graph.entities.length, 2);
  assert.equal(graph.edges.length, 1);
  assert.equal(graph.edges[0].id, edge.id);
  assert.deepEqual(vi.getGraph('org2').entities.map(e => e.name), ['Other Org Customer']);
});

test('hypothesis lifecycle: create, experiment, evidence, board grouping', () => {
  const h = vi.createHypothesis('org1', { statement: 'SMBs will pay $99/mo for X', kind: 'pricing', priority: 'HIGH' });
  assert.equal(h.status, 'OPEN');

  const exp = vi.createExperiment('org1', { hypothesisId: h.id, title: 'Landing page smoke test', successCriteria: '>20 signups' });
  assert.equal(consulDb.getHypothesis(h.id)!.status, 'TESTING');

  vi.createEvidence('org1', { hypothesisId: h.id, experimentId: exp.id, observation: '31 signups in 7 days', stance: 'supports', confidence: 'MEDIUM' });
  const tally = vi.tallyEvidence('org1', h.id);
  assert.equal(tally.supports, 1);

  const board = vi.hypothesisBoard('org1');
  const testing = board.find(h => h.status === 'TESTING');
  assert.ok(testing);
  assert.equal(testing.id, h.id);
});

test('evaluation + gate proposal + decision', () => {
  const h = vi.createHypothesis('org1', { statement: 'Enterprise buyers want SOC2', kind: 'market' });
  // no evidence -> CONTINUE_TESTING -> no gate proposed
  const early = vi.proposeGate('org1', h.id);
  assert.equal(early.gate, null);
  assert.equal(early.evaluation.recommendedGate, 'CONTINUE_TESTING');

  // strong supporting evidence -> PERSEVERE gate proposed once
  for (let i = 0; i < 3; i++) {
    vi.createEvidence('org1', { hypothesisId: h.id, observation: `Interview ${i}: confirmed`, stance: 'supports', confidence: 'HIGH' });
  }
  const ev = vi.evaluateHypothesis('org1', h.id);
  assert.equal(ev.recommendedGate, 'PERSEVERE');

  const p1 = vi.proposeGate('org1', h.id);
  assert.ok(p1.gate);
  assert.equal(p1.gate!.status, 'PROPOSED');
  const p2 = vi.proposeGate('org1', h.id);
  assert.equal(p2.deduplicated, true);

  const decided = vi.decideGateForOrg('org1', p1.gate!.id, 'APPROVED', 'user1');
  assert.ok(decided);
  assert.equal(decided!.status, 'APPROVED');
  assert.equal(decided!.decided_by, 'user1');
  // org isolation: org2 cannot decide org1's gate
  assert.throws(() => vi.decideGateForOrg('org2', p1.gate!.id, 'REJECTED'));
});

test('execution ledger: propose -> approve -> result, status enforced', () => {
  const ex = vi.proposeExecution('org1', { kind: 'email', recommendation: 'Send win-back to churned users', actionPayload: { template: 'winback' } });
  assert.equal(ex.status, 'PENDING_APPROVAL');

  const done = vi.recordExecutionResult(ex.id, 'org1', { status: 'EXECUTED', resultPayload: { sent: 42 }, approvalId: 'ap_1' });
  assert.ok(done);
  assert.equal(done!.status, 'EXECUTED');
  assert.equal(done!.approval_id, 'ap_1');
  assert.equal(done!.updated_at >= done!.created_at, true);

  const bad = vi.proposeExecution('org1', { kind: 'charge', recommendation: 'Charge card' });
  assert.throws(() => vi.recordExecutionResult(bad.id, 'org2', { status: 'EXECUTED' }));
});

test('playbooks + digest', () => {
  consulDb.createVenturePlaybook({
    id: 'pb1', org_id: 'org1', name: 'Customer Discovery Sprint', industry: 'b2b',
    description: null, skill_id: 'customer-discovery', status: 'AVAILABLE',
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  });
  const pbs = consulDb.listVenturePlaybooks('org1');
  assert.equal(pbs.length, 1);
  consulDb.updateVenturePlaybook('pb1', { status: 'DEPRECATED' });
  assert.equal(consulDb.listVenturePlaybooks('org1')[0].status, 'DEPRECATED');

  const digest = vi.ventureDigest('org1');
  assert.ok(digest.includes('VENTURE STATE'));
  assert.ok(digest.includes('knowledge nodes'));
});

test('module sync: goals/risks/research mirror into KG idempotently', () => {
  consulDb.createGoal('g1', 'org1', 'Reach $10k MRR', null, 'Q3', null);
  consulDb.createRisk('rk1', 'org1', 'Runway risk', { likelihood: 'HIGH', impact: 'HIGH' });
  consulDb.createResearchItem('ri1', 'org1', 'DevOps market sizing', { kind: 'market', findings: 'TAM $4B' });
  consulDb.createDocument('doc1', 'org1', 'Pricing memo', 'doc', '# Pricing', null);

  const r1 = vi.syncInternalModules('org1');
  assert.ok(r1.created >= 3);
  const ents = consulDb.listKgEntities('org1');
  assert.ok(ents.some(e => e.ref_type === 'goal' && e.ref_id === 'g1' && e.kind === 'goal'));
  assert.ok(ents.some(e => e.ref_type === 'risk' && e.kind === 'risk'));
  assert.ok(ents.some(e => e.ref_type === 'research' && e.kind === 'market'));

  // idempotent — second sync updates nothing new
  const r2 = vi.syncInternalModules('org1');
  assert.equal(r2.created, 0);

  // prune: delete the document -> its entity disappears on next sync
  consulDb.deleteDocument('doc1');
  vi.syncInternalModules('org1');
  assert.ok(!consulDb.listKgEntities('org1').some(e => e.ref_id === 'doc1'));
});

test('benchmarks: opt-in contributions, k-anonymity suppression', () => {
  const period = vi.currentPeriod();
  // 4 orgs -> suppressed
  for (let i = 0; i < 4; i++) {
    consulDb.upsertBenchmarkContribution(`bench${i}`, period, JSON.stringify({ hypothesesTotal: 3, validatedRate: 0.5 }));
  }
  const few = vi.cohortBenchmarks(period);
  assert.equal(few.sufficient, false);
  assert.equal(few.contributingOrgs, 4);

  // 5th org -> cohort stats appear
  consulDb.upsertBenchmarkContribution('bench4', period, JSON.stringify({ hypothesesTotal: 5, validatedRate: 0.8 }));
  const many = vi.cohortBenchmarks(period);
  assert.equal(many.sufficient, true);
  assert.equal(many.stats!.hypothesesTotal.n, 5);

  // contribution payload contains only aggregates — no statements/names
  const c = vi.benchmarkContribution('org1');
  const keys = Object.keys(c);
  assert.ok(keys.every(k => /Total|Rate|Count|Confidence|Entities|Edges|Decided/.test(k)));

  // opt-in flag round-trips
  consulDb.createOrg('orgX', 'Org X', null, null);
  consulDb.setBenchmarkOptIn('orgX', true);
  assert.equal(consulDb.getBenchmarkOptIn('orgX'), true);
  consulDb.setBenchmarkOptIn('orgX', false);
  assert.equal(consulDb.getBenchmarkOptIn('orgX'), false);
});
