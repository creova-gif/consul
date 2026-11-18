import { randomUUID } from 'node:crypto';
import { consulDb, MemoryRecordRow } from '../db/sqlite.js';

export interface MemoryProvenance {
  /** What produced this memory: e.g. 'run', 'decision', 'agent.invoke' */
  source: string;
  sourceId: string;
  runId?: string;
  taskId?: string;
  actor?: string;
}

export interface RememberInput {
  kind: string;
  content: string;
  orgId?: string;
  provenance: MemoryProvenance;
}

export interface MemoryHit {
  memoryId: string;
  kind: string;
  content: string;
  provenance: MemoryProvenance;
  createdAt: string;
}

/**
 * Consul Brain — durable, tenant-scoped memory with provenance.
 * Phase 2 stores verbatim records (kind + content + provenance); semantic
 * embeddings and entity/relationship extraction land with pgvector in Phase 4.
 */
class ConsulBrain {
  remember(input: RememberInput): MemoryRecordRow {
    const row: MemoryRecordRow = {
      memory_id: `mem_${Date.now()}_${randomUUID().slice(0, 8)}`,
      org_id: input.orgId || 'local',
      kind: input.kind,
      content: input.content,
      source_ref: input.provenance.sourceId,
      provenance_json: JSON.stringify(input.provenance),
      created_at: new Date().toISOString(),
    };
    consulDb.insertMemory(row);
    return row;
  }

  /**
   * Correct a memory produced by the same (org, kind, source_ref) — explicit
   * corrections overwrite the prior record in place rather than appending
   * a competing version.
   */
  correct(input: RememberInput): MemoryRecordRow {
    const row: MemoryRecordRow = {
      memory_id: `mem_${Date.now()}_${randomUUID().slice(0, 8)}`,
      org_id: input.orgId || 'local',
      kind: input.kind,
      content: input.content,
      source_ref: input.provenance.sourceId,
      provenance_json: JSON.stringify(input.provenance),
      created_at: new Date().toISOString(),
    };
    consulDb.upsertMemoryBySource(row);
    return row;
  }

  /** Search within one org only — tenants cannot see each other's memories. */
  search(query: string, orgId = 'local', limit = 20): MemoryHit[] {
    return consulDb.searchMemories(orgId, query, limit).map(r => ({
      memoryId: r.memory_id,
      kind: r.kind,
      content: r.content,
      provenance: JSON.parse(r.provenance_json) as MemoryProvenance,
      createdAt: r.created_at,
    }));
  }
}

export const consulBrain = new ConsulBrain();
