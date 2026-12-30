import crypto from 'node:crypto';
import { consulDb, VentureEntityRow } from '../db/sqlite';
import {
  CAPTABLE_SCENARIO_SEED,
  COVENANT_SEEDS,
  DATAROOM_DILIGENCE_SEEDS,
  DATAROOM_SLIDE_SEEDS,
  INVESTOR_DEAL_SEEDS,
  MILESTONE_CLAIM_SEEDS,
} from './seeds';

/**
 * Venture domains — the persisted backing store behind the dashboard's
 * venture surfaces. Domains are logical collections of entities; payloads
 * are domain-specific JSON. `source` records honest provenance:
 *   seed  — hydrated once from repo constants on first access
 *   user  — written through the API by a person
 *   agent — written by a runtime run (e.g. an updated model output)
 */
export type VentureDomain =
  | 'captable-scenario'
  | 'covenant'
  | 'dataroom-slide'
  | 'dataroom-diligence'
  | 'investor-deal'
  | 'milestone-claim'
  | 'regulatory-assessment';

export const VENTURE_DOMAINS: VentureDomain[] = [
  'captable-scenario',
  'covenant',
  'dataroom-slide',
  'dataroom-diligence',
  'investor-deal',
  'milestone-claim',
  'regulatory-assessment',
];

export interface VentureEntity {
  entityId: string;
  orgId: string;
  domain: VentureDomain;
  payload: unknown;
  source: 'seed' | 'user' | 'agent';
  createdAt: string;
  updatedAt: string;
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

/** Seed tuples per domain: stable entityId + the payload object. */
function seedRowsFor(domain: VentureDomain): { entityId: string; payload: unknown }[] {
  switch (domain) {
    case 'captable-scenario':
      return [{ entityId: 'captable-scenario', payload: CAPTABLE_SCENARIO_SEED }];
    case 'covenant':
      return COVENANT_SEEDS.map((c: any) => ({ entityId: c.id, payload: c }));
    case 'dataroom-slide':
      return DATAROOM_SLIDE_SEEDS.map((s: any) => ({
        entityId: `slide-${String(s.slideNumber).padStart(2, '0')}`,
        payload: s,
      }));
    case 'dataroom-diligence':
      return DATAROOM_DILIGENCE_SEEDS.map((d: any) => ({
        entityId: `dd-${slugify(d.title)}`,
        payload: d,
      }));
    case 'investor-deal':
      return INVESTOR_DEAL_SEEDS.map((d: any) => ({ entityId: d.id, payload: d }));
    case 'milestone-claim':
      return MILESTONE_CLAIM_SEEDS.map((c: any) => ({ entityId: c.id, payload: c }));
    case 'regulatory-assessment':
      return [];
    default: {
      const neverDomain: never = domain;
      throw new Error(`Unhandled venture domain: ${neverDomain as string}`);
    }
  }
}

function toEntity(row: VentureEntityRow): VentureEntity {
  let payload: unknown;
  try {
    payload = JSON.parse(row.payload);
  } catch {
    payload = row.payload;
  }
  return {
    entityId: row.entity_id,
    orgId: row.org_id,
    domain: row.domain as VentureDomain,
    payload,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * First-touch hydration: an untouched domain is populated from repo seeds
 * exactly once. The venture_hydration flag — not entity count — decides, so
 * deleting every entity does not resurrect seeds on the next read. Databases
 * created before the flag existed self-heal: a domain with entities is marked
 * hydrated without re-seeding (preserving user edits).
 */
export function ensureDomainSeeded(orgId: string, domain: VentureDomain): void {
  if (consulDb.isVentureDomainHydrated(orgId, domain)) return;
  if (consulDb.listVentureEntities(orgId, domain).length > 0) {
    consulDb.markVentureDomainHydrated(orgId, domain);
    return;
  }
  const now = new Date().toISOString();
  for (const { entityId, payload } of seedRowsFor(domain)) {
    consulDb.upsertVentureEntity({
      entity_id: entityId,
      org_id: orgId,
      domain,
      payload: JSON.stringify(payload),
      source: 'seed',
      created_at: now,
      updated_at: now,
    });
  }
  consulDb.markVentureDomainHydrated(orgId, domain);
}

export function listDomain(orgId: string, domain: VentureDomain): VentureEntity[] {
  return consulDb.listVentureEntities(orgId, domain).map(toEntity);
}

export function listDomains(orgId: string): { domain: VentureDomain; count: number; sources: string[] }[] {
  const counts = new Map(consulDb.countVentureEntities(orgId).map(c => [c.domain, c.count]));
  return VENTURE_DOMAINS.map(domain => {
    const sources = [...new Set(consulDb.listVentureEntities(orgId, domain).map(r => r.source))];
    return { domain, count: counts.get(domain) || 0, sources };
  });
}

export function getEntity(orgId: string, domain: VentureDomain, entityId: string): VentureEntity | undefined {
  const row = consulDb.getVentureEntity(orgId, domain, entityId);
  return row ? toEntity(row) : undefined;
}

export function putEntity(
  orgId: string,
  domain: VentureDomain,
  entityId: string,
  payload: unknown,
  source: 'user' | 'agent' = 'user',
): VentureEntity {
  const existing = consulDb.getVentureEntity(orgId, domain, entityId);
  const now = new Date().toISOString();
  const row: VentureEntityRow = {
    entity_id: entityId,
    org_id: orgId,
    domain,
    payload: JSON.stringify(payload),
    source,
    created_at: existing?.created_at || now,
    updated_at: now,
  };
  consulDb.upsertVentureEntity(row);
  return toEntity(row);
}

/**
 * Explicit sample-workspace loader — the only path that writes seed rows.
 * Reads never auto-seed: a fresh org sees honest empty states until someone
 * deliberately loads the sample dataset (onboarding/sample endpoint).
 */
export function seedVentureDomains(orgId: string): void {
  for (const d of VENTURE_DOMAINS) ensureDomainSeeded(orgId, d);
}

/** Delete a tenant's entity — returns false when absent (or foreign). */
export function deleteEntity(orgId: string, domain: VentureDomain, entityId: string): boolean {
  return consulDb.deleteVentureEntity(orgId, domain, entityId);
}

export function newEntityId(prefix = 'ent'): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}
