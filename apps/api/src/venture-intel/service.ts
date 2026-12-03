import crypto from 'node:crypto';
import { consulDb, KgEntityRow, KgEdgeRow, HypothesisRow, ExperimentRow, EvidenceRow, DecisionGateRow, ExecutionRow } from '../db/sqlite';

/**
 * Compounding Venture Intelligence — the domain layer that turns module data
 * into a persistent, compounding business context.
 *
 * Primitives:
 *  - knowledge graph (kg_entities / kg_edges): typed nodes & edges with provenance
 *  - hypothesis engine: hypotheses → experiments → evidence → decision gates
 *  - evaluation: evidence quality, uncertainty, unsupported-assumption flags
 *  - execution ledger: recommendation → approval → action → measured result
 */

export const KG_KINDS = ['customer', 'market', 'competitor', 'hypothesis', 'finance', 'decision', 'metric', 'product', 'person', 'document', 'experiment', 'playbook', 'goal', 'risk', 'meeting'] as const;
export const KG_EDGE_KINDS = ['competes_with', 'serves', 'depends_on', 'evidences', 'contradicts', 'informs', 'owns', 'measures', 'tests', 'produces'] as const;
export const HYPOTHESIS_KINDS = ['market', 'value', 'growth', 'engine', 'pricing', 'channel'] as const;
export const HYPOTHESIS_STATUSES = ['OPEN', 'TESTING', 'VALIDATED', 'INVALIDATED', 'PARKED'] as const;
export const EXPERIMENT_STATUSES = ['PLANNED', 'RUNNING', 'COMPLETED', 'FAILED'] as const;
export const EVIDENCE_STANCES = ['supports', 'refutes', 'neutral'] as const;
export const GATE_KINDS = ['PIVOT', 'PERSEVERE', 'KILL'] as const;
export const EXECUTION_KINDS = ['email', 'publish', 'charge', 'post', 'api_call', 'document', 'task', 'other'] as const;
export const EXECUTION_STATUSES = ['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXECUTED', 'FAILED'] as const;

const CONFIDENCE_W: Record<string, number> = { HIGH: 1.0, MEDIUM: 0.6, LOW: 0.3 };

function now() { return new Date().toISOString(); }
function id(prefix: string) { return `${prefix}_${crypto.randomBytes(8).toString('hex')}`; }

// ---------- Knowledge graph ----------

export function createEntity(orgId: string, input: { kind: string; name: string; payload?: unknown; source?: string; confidence?: string; refType?: string; refId?: string }) {
  if (!KG_KINDS.includes(input.kind as any)) throw new Error(`kind must be one of ${KG_KINDS.join(', ')}`);
  const ts = now();
  const row: KgEntityRow = {
    id: id('kg'), org_id: orgId, kind: input.kind, name: input.name,
    payload_json: JSON.stringify(input.payload ?? {}),
    source: input.source || 'user', confidence: input.confidence || null,
    ref_type: input.refType || null, ref_id: input.refId || null,
    created_at: ts, updated_at: ts,
  };
  consulDb.createKgEntity(row);
  return row;
}

export function updateEntity(entityId: string, patch: { name?: string; payload?: unknown; confidence?: string; source?: string }) {
  const p: any = {};
  if (patch.name !== undefined) p.name = patch.name;
  if (patch.payload !== undefined) p.payload_json = JSON.stringify(patch.payload);
  if (patch.confidence !== undefined) p.confidence = patch.confidence;
  if (patch.source !== undefined) p.source = patch.source;
  consulDb.updateKgEntity(entityId, p);
  return consulDb.getKgEntity(entityId);
}

export function createEdge(orgId: string, input: { fromId: string; toId: string; kind: string; payload?: unknown; source?: string }) {
  if (!KG_EDGE_KINDS.includes(input.kind as any)) throw new Error(`edge kind must be one of ${KG_EDGE_KINDS.join(', ')}`);
  if (!consulDb.getKgEntity(input.fromId) || !consulDb.getKgEntity(input.toId)) throw new Error('Both edge endpoints must exist');
  const row: KgEdgeRow = {
    id: id('edge'), org_id: orgId, from_id: input.fromId, to_id: input.toId,
    kind: input.kind, payload_json: JSON.stringify(input.payload ?? {}),
    source: input.source || 'user', created_at: now(),
  };
  consulDb.createKgEdge(row);
  return row;
}

export function getGraph(orgId: string) {
  const entities = consulDb.listKgEntities(orgId);
  const edges = consulDb.listKgEdges(orgId);
  const byId = new Map(entities.map(e => [e.id, e]));
  return {
    entities: entities.map(e => ({ ...e, payload: safeJson(e.payload_json) })),
    edges: edges.filter(e => byId.has(e.from_id) && byId.has(e.to_id)),
    stats: {
      entities: entities.length,
      edges: edges.length,
      byKind: countBy(entities.map(e => e.kind)),
    },
  };
}

// ---------- Hypothesis engine ----------

export function createHypothesis(orgId: string, input: { statement: string; kind?: string; priority?: string; ownerId?: string; kgEntityId?: string; payload?: unknown }) {
  if (!input.statement?.trim()) throw new Error('statement is required');
  const ts = now();
  const row: HypothesisRow = {
    id: id('hyp'), org_id: orgId, statement: input.statement.trim(),
    kind: input.kind || 'market', status: 'OPEN',
    priority: input.priority || null, owner_id: input.ownerId || null,
    kg_entity_id: input.kgEntityId || null,
    payload_json: JSON.stringify(input.payload ?? {}),
    created_at: ts, updated_at: ts,
  };
  consulDb.createHypothesis(row);
  // Mirror into the graph so hypotheses are traversable entities.
  const kg = createEntity(orgId, {
    kind: 'hypothesis', name: row.statement.slice(0, 120),
    payload: { hypothesisId: row.id, kind: row.kind, status: row.status },
    source: 'user', refType: 'hypothesis', refId: row.id,
  });
  if (!row.kg_entity_id) consulDb.updateHypothesis(row.id, { kg_entity_id: kg.id });
  return { ...row, kg_entity_id: row.kg_entity_id || kg.id };
}

export function createExperiment(orgId: string, input: { hypothesisId: string; title: string; method?: string; successCriteria?: string; costEstimateUsd?: number; createdBy?: string }) {
  const hyp = consulDb.getHypothesis(input.hypothesisId);
  if (!hyp || hyp.org_id !== orgId) throw new Error('Hypothesis not found');
  if (!input.title?.trim()) throw new Error('title is required');
  const ts = now();
  const row: ExperimentRow = {
    id: id('exp'), org_id: orgId, hypothesis_id: input.hypothesisId,
    title: input.title.trim(), method: input.method || null,
    success_criteria: input.successCriteria || null, status: 'PLANNED',
    cost_estimate_usd: input.costEstimateUsd ?? null, result_json: null,
    created_by: input.createdBy || null, created_at: ts, updated_at: ts,
  };
  consulDb.createExperiment(row);
  if (hyp.status === 'OPEN') consulDb.updateHypothesis(hyp.id, { status: 'TESTING' });
  return row;
}

export function createEvidence(orgId: string, input: { hypothesisId?: string; experimentId?: string; observation: string; sourceUrl?: string; stance?: string; confidence?: string; payload?: unknown; createdBy?: string }) {
  if (!input.observation?.trim()) throw new Error('observation is required');
  const stance = input.stance || 'supports';
  if (!EVIDENCE_STANCES.includes(stance as any)) throw new Error(`stance must be one of ${EVIDENCE_STANCES.join(', ')}`);
  const row: EvidenceRow = {
    id: id('ev'), org_id: orgId,
    experiment_id: input.experimentId || null, hypothesis_id: input.hypothesisId || null,
    observation: input.observation.trim(), source_url: input.sourceUrl || null,
    stance, confidence: input.confidence || 'MEDIUM',
    payload_json: JSON.stringify(input.payload ?? {}),
    created_by: input.createdBy || null, created_at: now(),
  };
  consulDb.createEvidence(row);
  const hyp = input.hypothesisId ? consulDb.getHypothesis(input.hypothesisId) : undefined;
  if (hyp && hyp.status === 'OPEN') consulDb.updateHypothesis(hyp.id, { status: 'TESTING' });
  return row;
}

// ---------- Evaluation: evidence quality, uncertainty, gate recommendation ----------

export interface EvidenceTally {
  supports: number; refutes: number; neutral: number;
  weightedSupports: number; weightedRefutes: number;
  netScore: number;            // weightedSupports - weightedRefutes
  sourceCount: number;         // distinct source_urls — independence proxy
  avgConfidence: number;
}

export function tallyEvidence(orgId: string, hypothesisId: string): EvidenceTally {
  const rows = consulDb.listEvidence(orgId, hypothesisId);
  const t: EvidenceTally = { supports: 0, refutes: 0, neutral: 0, weightedSupports: 0, weightedRefutes: 0, netScore: 0, sourceCount: 0, avgConfidence: 0 };
  const sources = new Set<string>();
  let confSum = 0;
  for (const e of rows) {
    const w = CONFIDENCE_W[e.confidence] ?? 0.5;
    confSum += w;
    if (e.stance === 'supports') { t.supports++; t.weightedSupports += w; }
    else if (e.stance === 'refutes') { t.refutes++; t.weightedRefutes += w; }
    else t.neutral++;
    if (e.source_url) sources.add(e.source_url);
  }
  t.netScore = t.weightedSupports - t.weightedRefutes;
  t.sourceCount = sources.size || rows.filter(e => !e.source_url).length;
  t.avgConfidence = rows.length ? confSum / rows.length : 0;
  return t;
}

export interface HypothesisEvaluation {
  hypothesisId: string;
  evidenceCount: number;
  experimentCount: number;
  completedExperiments: number;
  tally: EvidenceTally;
  /** 0..1 — higher means more certain. Based on evidence mass, confidence, source diversity. */
  certainty: number;
  /** 0..1 — higher means more unresolved uncertainty. */
  uncertainty: number;
  /** true when a high-priority hypothesis has no evidence at all. */
  unsupported: boolean;
  recommendedGate: 'PIVOT' | 'PERSEVERE' | 'KILL' | 'PARKED' | 'CONTINUE_TESTING';
  gateReason: string;
}

export function evaluateHypothesis(orgId: string, hypothesisId: string): HypothesisEvaluation {
  const hyp = consulDb.getHypothesis(hypothesisId);
  if (!hyp || hyp.org_id !== orgId) throw new Error('Hypothesis not found');
  const experiments = consulDb.listExperiments(orgId, hypothesisId);
  const tally = tallyEvidence(orgId, hypothesisId);
  const completed = experiments.filter(e => e.status === 'COMPLETED').length;
  const running = experiments.filter(e => e.status === 'RUNNING' || e.status === 'PLANNED').length;

  // Certainty: evidence mass discounted by thin source diversity.
  const mass = tally.weightedSupports + tally.weightedRefutes;
  const diversity = Math.min(1, tally.sourceCount / 3); // 3+ independent sources = full credit
  const depth = Math.min(1, (tally.supports + tally.refutes) / 4); // 4+ items = full credit
  const certainty = Math.min(1, mass * 0.35 * diversity * (0.5 + depth * 0.5));
  const uncertainty = Math.round((1 - certainty) * 100) / 100;

  const unsupported = (hyp.priority === 'HIGH' || !hyp.priority) && tally.supports + tally.refutes === 0 && hyp.status !== 'VALIDATED' && hyp.status !== 'INVALIDATED';

  let recommendedGate: HypothesisEvaluation['recommendedGate'] = 'CONTINUE_TESTING';
  let gateReason = 'Insufficient evidence to gate — design and run experiments.';
  if (hyp.status === 'VALIDATED') {
    recommendedGate = 'PERSEVERE'; gateReason = 'Already validated — scale what works.';
  } else if (hyp.status === 'INVALIDATED' || hyp.status === 'PARKED') {
    recommendedGate = hyp.status === 'INVALIDATED' ? 'KILL' : 'PARKED';
    gateReason = hyp.status === 'INVALIDATED' ? 'Evidence falsified the hypothesis.' : 'Hypothesis parked.';
  } else if (mass >= 2 && running === 0) {
    if (tally.netScore >= 1.2) { recommendedGate = 'PERSEVERE'; gateReason = `Evidence favors the hypothesis (net +${tally.netScore.toFixed(1)} across ${tally.sourceCount} source(s)).`; }
    else if (tally.netScore <= -1.2) { recommendedGate = 'KILL'; gateReason = `Evidence falsifies the hypothesis (net ${tally.netScore.toFixed(1)}). Pivot if adjacent learnings exist.`; }
    else { recommendedGate = 'PIVOT'; gateReason = `Mixed evidence (net ${tally.netScore.toFixed(1)}) — refine the hypothesis or pivot.`; }
  } else if (mass > 0 && running === 0 && completed >= experiments.length && experiments.length > 0) {
    recommendedGate = tally.netScore >= 0 ? 'PERSEVERE' : 'PIVOT';
    gateReason = 'All experiments complete; decide on accumulated evidence.';
  }

  return {
    hypothesisId, evidenceCount: tally.supports + tally.refutes + tally.neutral,
    experimentCount: experiments.length, completedExperiments: completed,
    tally, certainty: Math.round(certainty * 100) / 100, uncertainty,
    unsupported, recommendedGate, gateReason,
  };
}

/** Persist a computed gate recommendation as a PROPOSED decision gate. */
export function proposeGate(orgId: string, hypothesisId: string, decidedBy?: string) {
  const ev = evaluateHypothesis(orgId, hypothesisId);
  if (ev.recommendedGate === 'CONTINUE_TESTING') {
    return { gate: null, evaluation: ev, deduplicated: false, note: 'Not enough evidence to propose a gate — continue experiments.' };
  }
  const existing = consulDb.listDecisionGates(orgId, hypothesisId).find(g => g.status === 'PROPOSED');
  if (existing) return { gate: existing, evaluation: ev, deduplicated: true };
  const ts = now();
  const row: DecisionGateRow = {
    id: id('gate'), org_id: orgId, hypothesis_id: hypothesisId,
    gate: ev.recommendedGate === 'PARKED' ? 'PIVOT' : ev.recommendedGate,
    reasoning: ev.gateReason,
    evidence_tally_json: JSON.stringify(ev.tally),
    status: 'PROPOSED', decided_by: decidedBy || null,
    created_at: ts, updated_at: ts,
  };
  consulDb.createDecisionGate(row);
  return { gate: row, evaluation: ev, deduplicated: false };
}

export function decideGateForOrg(orgId: string, gateId: string, decision: 'APPROVED' | 'REJECTED', decidedBy?: string) {
  const all = consulDb.listDecisionGates(orgId);
  const gate = all.find(g => g.id === gateId);
  if (!gate) throw new Error('Gate not found');
  consulDb.updateDecisionGate(gateId, { status: decision, decided_by: decidedBy || null });
  if (decision === 'APPROVED') {
    const target = gate.gate === 'PERSEVERE' ? 'VALIDATED' : gate.gate === 'KILL' ? 'INVALIDATED' : null;
    if (target) consulDb.updateHypothesis(gate.hypothesis_id, { status: target });
  }
  return consulDb.listDecisionGates(orgId).find(g => g.id === gateId);
}

/** Full hypothesis board: every hypothesis enriched with live evaluation. */
export function hypothesisBoard(orgId: string) {
  return consulDb.listHypotheses(orgId).map(h => {
    const ev = evaluateHypothesis(orgId, h.id);
    return { ...h, evaluation: ev };
  });
}

// ---------- Execution ledger ----------

export function proposeExecution(orgId: string, input: { kind: string; recommendation: string; actionPayload?: unknown; hypothesisId?: string; createdBy?: string }) {
  if (!EXECUTION_KINDS.includes(input.kind as any)) throw new Error(`kind must be one of ${EXECUTION_KINDS.join(', ')}`);
  if (!input.recommendation?.trim()) throw new Error('recommendation is required');
  const ts = now();
  const row: ExecutionRow = {
    id: id('exec'), org_id: orgId, kind: input.kind,
    recommendation: input.recommendation.trim(),
    action_payload_json: JSON.stringify(input.actionPayload ?? {}),
    approval_id: null, hypothesis_id: input.hypothesisId || null,
    status: 'PENDING_APPROVAL', result_json: null,
    created_by: input.createdBy || null, created_at: ts, updated_at: ts,
  };
  consulDb.createExecution(row);
  return row;
}

export function recordExecutionResult(executionId: string, orgId: string, result: { status: 'EXECUTED' | 'FAILED' | 'REJECTED'; resultPayload?: unknown; approvalId?: string }) {
  const all = consulDb.listExecutions(orgId);
  const ex = all.find(e => e.id === executionId);
  if (!ex) throw new Error('Execution not found');
  consulDb.updateExecution(executionId, {
    status: result.status,
    approval_id: result.approvalId || ex.approval_id,
    result_json: JSON.stringify(result.resultPayload ?? {}),
  });
  return consulDb.getExecution(executionId);
}


// ---------- Default playbook catalog (specialized workflows) ----------

const DEFAULT_PLAYBOOKS: { name: string; industry: string | null; description: string; skillId: string }[] = [
  { name: 'Market Validation Sprint', industry: null, description: 'Size the market, map competitors, run smoke tests — output: validated market hypothesis with evidence.', skillId: 'market-validation' },
  { name: 'Customer Discovery Protocol', industry: null, description: 'Interview script, problem ranking, and evidence capture for demand validation.', skillId: 'customer-discovery' },
  { name: 'Pricing Experiment', industry: null, description: 'Van Westendorp + willingness-to-pay tests, price sensitivity evidence, gate recommendation.', skillId: 'pricing-experiment' },
  { name: 'Product Launch Checklist', industry: null, description: 'Pre-launch gates: messaging, onboarding, support readiness, distribution channels.', skillId: 'product-launch' },
  { name: 'Financial Planning Model', industry: null, description: 'Assumptions-driven projection: revenue, margin, opex, runway scenarios.', skillId: 'financial-planning' },
  { name: 'Fundraising Readiness', industry: 'vc', description: 'Dataroom completeness, narrative consistency, investor pipeline hygiene.', skillId: 'fundraising-readiness' },
];

export function ensureDefaultPlaybooks(orgId: string) {
  const existing = new Set(consulDb.listVenturePlaybooks(orgId).map(p => p.name));
  const ts = now();
  for (const pb of DEFAULT_PLAYBOOKS) {
    if (existing.has(pb.name)) continue;
    consulDb.createVenturePlaybook({
      id: id('pb'), org_id: orgId, name: pb.name, industry: pb.industry,
      description: pb.description, skill_id: pb.skillId, status: 'AVAILABLE',
      created_at: ts, updated_at: ts,
    });
  }
  return consulDb.listVenturePlaybooks(orgId);
}



// ---------- Internal module sync: mirror venture modules into the graph ----------

interface SyncItem { refType: string; refId: string; kind: string; name: string; payload: unknown; confidence?: string }

export function syncInternalModules(orgId: string) {
  const items: SyncItem[] = [];

  for (const g of consulDb.listGoals(orgId)) {
    items.push({ refType: 'goal', refId: g.id, kind: 'goal', name: g.title,
      payload: { description: g.description, horizon: g.horizon, status: g.status, ownerId: g.ownerId } });
  }
  for (const r of consulDb.listRisks(orgId)) {
    items.push({ refType: 'risk', refId: r.id, kind: 'risk', name: r.title,
      payload: { description: r.description, category: r.category, likelihood: r.likelihood, impact: r.impact, status: r.status, mitigation: r.mitigation },
      confidence: r.likelihood === 'HIGH' || r.impact === 'HIGH' ? 'HIGH' : 'MEDIUM' });
  }
  for (const m of consulDb.listMeetings(orgId)) {
    items.push({ refType: 'meeting', refId: m.id, kind: 'meeting', name: m.title,
      payload: { scheduledAt: m.scheduledAt, attendees: m.attendees, agenda: m.agenda, status: m.status } });
  }
  for (const d of consulDb.listDocuments(orgId)) {
    items.push({ refType: 'document', refId: d.id, kind: 'document', name: d.title,
      payload: { docKind: d.kind, version: d.version, excerpt: String(d.body || '').slice(0, 400) } });
  }
  for (const r of consulDb.listResearchItems(orgId)) {
    items.push({ refType: 'research', refId: r.id, kind: 'market', name: r.topic,
      payload: { kind: r.kind, findings: r.findings, sourceUrl: r.sourceUrl, status: r.status },
      confidence: r.confidence || undefined });
  }
  for (const f of consulDb.listFinancialPlans(orgId)) {
    items.push({ refType: 'financial_plan', refId: f.id, kind: 'finance', name: f.name,
      payload: { assumptions: safeJson(f.assumptionsJson), projection: safeJson(f.projectionJson) } });
  }
  for (const d of consulDb.listDeals(orgId)) {
    items.push({ refType: 'deal', refId: d.id, kind: 'finance', name: `${d.investorName} — ${d.stage}`,
      payload: { investorName: d.investorName, stage: d.stage, round: d.round, checkSizeUsd: d.checkSizeUsd, notes: d.notes } });
  }

  // Idempotent upsert keyed on (ref_type, ref_id); stale system-synced
  // entities whose source row vanished are pruned so the graph stays true.
  const existing = consulDb.listKgEntities(orgId);
  const byRef = new Map(existing.filter(e => e.ref_type && e.ref_id).map(e => [`${e.ref_type}:${e.ref_id}`, e]));
  const seen = new Set<string>();
  let created = 0, updated = 0;
  const moduleRefTypes = new Set(['goal', 'risk', 'meeting', 'document', 'research', 'financial_plan', 'deal']);

  for (const it of items) {
    const key = `${it.refType}:${it.refId}`;
    seen.add(key);
    const cur = byRef.get(key);
    if (cur) {
      const payloadChanged = cur.payload_json !== JSON.stringify(it.payload);
      if (cur.name !== it.name || payloadChanged) {
        updateEntity(cur.id, { name: it.name, payload: it.payload, confidence: it.confidence, source: 'system' });
        updated++;
      }
    } else {
      createEntity(orgId, { kind: it.kind, name: it.name, payload: it.payload,
        source: 'system', confidence: it.confidence, refType: it.refType, refId: it.refId });
      created++;
    }
  }

  let pruned = 0;
  for (const e of existing) {
    if (e.source === 'system' && e.ref_type && moduleRefTypes.has(e.ref_type)
        && !seen.has(`${e.ref_type}:${e.ref_id}`)) {
      consulDb.deleteKgEntity(e.id);
      pruned++;
    }
  }
  return { created, updated, pruned, total: items.length };
}

// ---------- Benchmarks: compounding-value metrics ----------
// ---------- Benchmarks: compounding-value metrics ----------

export function ventureMetrics(orgId: string) {
  const hyps = consulDb.listHypotheses(orgId);
  const experiments = consulDb.listExperiments(orgId);
  const evidence = consulDb.listEvidence(orgId);
  const executions = consulDb.listExecutions(orgId);
  const gates = consulDb.listDecisionGates(orgId);
  const graph = getGraph(orgId);

  const by = <T>(xs: T[], f: (x: T) => string) => xs.reduce<Record<string, number>>((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});

  const expDone = experiments.filter(e => e.status === 'COMPLETED').length;
  const execDone = executions.filter(e => e.status === 'EXECUTED').length;
  const execDecided = executions.filter(e => ['EXECUTED', 'REJECTED', 'FAILED'].includes(e.status)).length;
  const gatesDecided = gates.filter(g => g.status !== 'PROPOSED').length;

  return {
    knowledge: { entities: graph.stats.entities, edges: graph.stats.edges },
    hypotheses: {
      total: hyps.length,
      byStatus: by(hyps, h => h.status),
      validatedRate: hyps.length ? hyps.filter(h => h.status === 'VALIDATED').length / hyps.length : 0,
    },
    experiments: {
      total: experiments.length,
      byStatus: by(experiments, e => e.status),
      completionRate: experiments.length ? expDone / experiments.length : 0,
    },
    evidence: {
      total: evidence.length,
      byStance: by(evidence, e => e.stance),
      avgConfidence: evidence.length
        ? evidence.reduce((s, e) => s + (CONFIDENCE_W[e.confidence] ?? 0.5), 0) / evidence.length
        : 0,
      sourceUrls: new Set(evidence.map(e => e.source_url).filter(Boolean)).size,
    },
    executions: {
      total: executions.length,
      byStatus: by(executions, e => e.status),
      approvalRate: execDecided ? execDone / execDecided : 0,
    },
    gates: { total: gates.length, byStatus: by(gates, g => g.status), decided: gatesDecided },
  };
}


// ---------- Privacy-preserving benchmarks (opt-in, k-anonymous) ----------

/** Metrics safe to share across the cohort — aggregate rates and counts
 * only. No statements, names, URLs, or payloads ever leave the org. */
export function benchmarkContribution(orgId: string) {
  const m = ventureMetrics(orgId);
  return {
    hypothesesTotal: m.hypotheses.total,
    hypothesesValidatedRate: m.hypotheses.validatedRate,
    experimentsTotal: m.experiments.total,
    experimentCompletionRate: m.experiments.completionRate,
    evidenceTotal: m.evidence.total,
    evidenceAvgConfidence: m.evidence.avgConfidence,
    evidenceSourceCount: m.evidence.sourceUrls,
    executionsTotal: m.executions.total,
    executionApprovalRate: m.executions.approvalRate,
    kgEntities: m.knowledge.entities,
    kgEdges: m.knowledge.edges,
    gatesDecided: m.gates.decided,
  };
}

export function currentPeriod(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}

const K_ANONYMITY = 5;

function pct(xs: number[], p: number): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
}

function cohortStat(values: number[]) {
  const n = values.length;
  return {
    n,
    mean: n ? values.reduce((a, b) => a + b, 0) / n : 0,
    median: pct(values, 0.5),
    p25: pct(values, 0.25),
    p75: pct(values, 0.75),
  };
}

/** Cross-org benchmark aggregates. Only orgs that explicitly opted in
 * contribute; results are suppressed below the k-anonymity threshold so
 * no individual venture's data can be inferred. */
export function cohortBenchmarks(period?: string) {
  const p = period || currentPeriod();
  const rows = consulDb.listBenchmarkContributions(p);
  const orgs = new Set(rows.map(r => r.org_id));
  if (orgs.size < K_ANONYMITY) {
    return { period: p, sufficient: false, contributingOrgs: orgs.size, requiredOrgs: K_ANONYMITY,
      note: `Need at least ${K_ANONYMITY} opted-in ventures for this period to protect privacy.` };
  }
  const contributions = rows.map(r => JSON.parse(r.metrics_json) as Record<string, number>);
  const keys = Object.keys(contributions[0] || {});
  const stats: Record<string, ReturnType<typeof cohortStat>> = {};
  for (const k of keys) {
    stats[k] = cohortStat(contributions.map(c => Number(c[k]) || 0));
  }
  return { period: p, sufficient: true, contributingOrgs: orgs.size, kAnonymity: K_ANONYMITY, stats };
}

// ---------- Founder intelligence digest (for agent prompts + briefing) ----------
// ---------- Founder intelligence digest (for agent prompts + briefing) ----------
// ---------- Founder intelligence digest (for agent prompts + briefing) ---

export function ventureDigest(orgId: string): string {
  syncInternalModules(orgId); // keep the graph truthful before agents read it
  const board = hypothesisBoard(orgId);
  const graph = getGraph(orgId);
  const executions = consulDb.listExecutions(orgId);
  const pending = executions.filter(e => e.status === 'PENDING_APPROVAL').length;
  const open = board.filter(h => ['OPEN', 'TESTING'].includes(h.status));
  const gated = board.filter(h => h.evaluation.unsupported);
  const lines: string[] = [];
  lines.push(`VENTURE STATE (org ${orgId}): ${graph.stats.entities} knowledge nodes, ${board.length} hypotheses, ${executions.length} executions (${pending} awaiting approval).`);
  if (open.length) {
    lines.push('Open hypotheses:');
    for (const h of open.slice(0, 8)) {
      lines.push(`- [${h.status}/${h.kind}] ${h.statement.slice(0, 100)} — certainty ${(h.evaluation.certainty * 100).toFixed(0)}%, uncertainty ${(h.evaluation.uncertainty * 100).toFixed(0)}%, gate: ${h.evaluation.recommendedGate} (${h.evaluation.evidenceCount} evidence)`);
    }
  }
  if (gated.length) lines.push(`UNSUPPORTED ASSUMPTIONS (high priority, zero evidence): ${gated.map(h => h.statement.slice(0, 60)).join('; ')}`);
  if (pending) lines.push(`${pending} recommended actions await vault approval — do not claim they were executed.`);
  return lines.join('\n');
}

// ---------- Helpers ----------

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return {}; }
}
function countBy(xs: string[]): Record<string, number> {
  const m: Record<string, number> = {};
  for (const x of xs) m[x] = (m[x] || 0) + 1;
  return m;
}
