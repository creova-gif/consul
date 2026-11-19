import crypto from 'node:crypto';
import { AIProviderType } from '../ai/types.js';
import { consulBrain } from '../brain/brain.js';
import { consulDb, DecisionRecordRow } from '../db/sqlite.js';
import { localBackend, waitForRun } from '../runtime/local-backend.js';
import { resolveModePolicy } from '../runtime/modes.js';
import { ExecutionMode } from '../runtime/types.js';
import { listDomain, VENTURE_DOMAINS } from '../venture/service.js';

/**
 * Sourced decision records — the Phase 5 decision loop.
 *
 * A founder question gathers evidence (Brain memory hits + venture
 * entities), runs a real DECISION_ANALYSIS run through the runtime
 * (model call, policy, SSE events), then persists an ADR-style record
 * carrying every citation. The record is also stored as a Brain
 * 'decision' memory so later questions see earlier decisions — the
 * brain-as-flywheel loop.
 */

export const RUN_KIND_DECISION = 'DECISION_ANALYSIS';

export interface DecisionSource {
  type: 'memory' | 'venture' | 'run';
  ref: string;
  title: string;
}

export interface SourcedDecision {
  record: DecisionRecordRow;
  sources: DecisionSource[];
  runId: string;
  status: string;
  output?: unknown;
}

/** Short human label for a venture entity payload. */
function entityTitle(domain: string, entityId: string, payload: Record<string, unknown>): string {
  const title = payload.title || payload.name || payload.dealName || payload.milestone || payload.instrument;
  return typeof title === 'string' && title ? `${domain}: ${title}` : `${domain}/${entityId}`;
}

/** Compact evidence snippet for the model prompt. */
function entitySnippet(payload: Record<string, unknown>): Record<string, unknown> {
  const keys = ['title', 'name', 'dealName', 'milestone', 'status', 'instrument', 'amount', 'amountCents', 'terms', 'notes', 'readinessScore'];
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    if (payload[k] !== undefined) out[k] = payload[k];
  }
  return out;
}

export const decisionService = {
  /**
   * Founder question -> evidence -> runtime analysis -> persisted sourced record.
   */
  async ask(question: string, opts: { provider?: AIProviderType; mode?: ExecutionMode; orgId?: string } = {}): Promise<SourcedDecision> {
    const orgId = opts.orgId || 'local';
    const mode = opts.mode || 'research';

    // 1. Gather cited evidence — Brain hits first, then venture entities.
    const sources: DecisionSource[] = [];
    const evidence: Record<string, unknown>[] = [];

    const hits = consulBrain.search(question, orgId, 8);
    for (const h of hits) {
      sources.push({ type: 'memory', ref: h.memoryId, title: `${h.kind} memory` });
      evidence.push({ ref: h.memoryId, source: 'brain', kind: h.kind, content: h.content.slice(0, 300) });
    }

    for (const domain of VENTURE_DOMAINS) {
      const entities = listDomain(orgId, domain);
      for (const e of entities) {
        const payload = e.payload as Record<string, unknown>;
        sources.push({ type: 'venture', ref: `${domain}/${e.entityId}`, title: entityTitle(domain, e.entityId, payload) });
        evidence.push({ ref: `${domain}/${e.entityId}`, source: 'venture', domain, ...entitySnippet(payload) });
      }
    }

    // 2. Real runtime run — model call under policy, full event trail.
    const provider = opts.provider || (process.env.AI_PROVIDER as AIProviderType) || 'simulation';
    const submitted = await localBackend.submit({
      kind: RUN_KIND_DECISION,
      input: { question, evidence },
      simulated: provider === 'simulation',
      mode,
      policy: resolveModePolicy(mode),
      tasks: [
        {
          kind: 'decision.analyze',
          name: 'Analyze question against cited evidence',
          input: { question, evidence, provider },
          maxAttempts: 1,
        },
      ],
    });
    const run = await waitForRun(submitted.runId, 60_000);
    if (run.status !== 'DONE') {
      throw new Error(run.error || `Decision analysis run ${run.status.toLowerCase()}`);
    }
    sources.push({ type: 'run', ref: run.runId, title: 'analysis run' });

    const output = run.output as {
      recommendation?: string;
      reasoning?: string[];
      risks?: string[];
      nextSteps?: string[];
      evidenceCount?: number;
    } | undefined;

    // 3. Persist the sourced record (ADR shape + question + citations).
    const id = `dec_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const record: DecisionRecordRow = {
      id,
      date: new Date().toISOString().slice(0, 10),
      title: `Decision: ${question.length > 90 ? `${question.slice(0, 90)}…` : question}`,
      status: 'PROPOSED',
      context: `Founder question analyzed against ${sources.length} cited sources (${hits.length} brain memories, ${sources.length - hits.length - 1} venture entities, run ${run.runId}).`,
      decision: [output?.recommendation, ...(output?.reasoning || []).map(r => `• ${r}`)].filter(Boolean).join('\n'),
      consequences: [
        ...(output?.risks || []).map(r => `Risk: ${r}`),
        ...(output?.nextSteps || []).map(s => `Next: ${s}`),
      ].join('\n'),
      created_at: new Date().toISOString(),
      question,
      sources_json: JSON.stringify(sources),
    };
    consulDb.insertDecisionRecord(record);

    // 4. Flywheel — the decision becomes a cited Brain memory.
    consulBrain.remember({
      kind: 'decision',
      content: `Q: ${question}\nA: ${output?.recommendation || '(no recommendation)'}`,
      orgId,
      provenance: { source: 'decision.analyze', sourceId: id },
    });

    return { record, sources, runId: run.runId, status: record.status, output };
  },

  list(): DecisionRecordRow[] {
    return consulDb.getDecisionRecords();
  },

  get(id: string): DecisionRecordRow | undefined {
    return consulDb.getDecisionRecord(id);
  },
};
