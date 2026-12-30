import './isolate-db.js';
import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import {
  deleteEntity,
  ensureDomainSeeded,
  getEntity,
  listDomain,
  listDomains,
  putEntity,
  seedVentureDomains,
  VENTURE_DOMAINS,
} from '../venture/service.js';

const ORG = 'test-venture-org';

describe('Venture domain store', () => {
  before(() => {
    // Reads never auto-seed — tests opt in explicitly, matching the
    // onboarding/sample endpoint contract.
    seedVentureDomains(ORG);
    seedVentureDomains('other-org');
  });

  test('reads do not auto-seed: a fresh org sees honest empty domains', () => {
    assert.deepStrictEqual(listDomain('never-seeded-org', 'covenant'), []);
    const domains = listDomains('never-seeded-org');
    assert.deepStrictEqual(domains.map(d => d.domain).sort(), [...VENTURE_DOMAINS].sort());
    for (const d of domains) assert.strictEqual(d.count, 0);
  });

  test('explicit seeding populates domains with provenance', () => {
    const rows = listDomain(ORG, 'covenant');
    assert.ok(rows.length >= 5);
    assert.ok(rows.every(r => r.source === 'seed'));
    assert.ok(rows.every(r => r.orgId === ORG));
    assert.ok(rows[0].entityId.startsWith('COV_'));
  });

  test('all domains list and are tenant-scoped', () => {
    const domains = listDomains(ORG);
    assert.deepStrictEqual(domains.map(d => d.domain).sort(), [...VENTURE_DOMAINS].sort());
    for (const d of domains) {
      if (d.domain === 'regulatory-assessment') {
        // Write-only domain — seeded empty, populated when assessments are run.
        assert.strictEqual(d.count, 0);
        continue;
      }
      assert.ok(d.count > 0, `${d.domain} should be seeded`);
      assert.ok(d.sources.includes('seed'));
    }
    // Another org gets its own seed copy — no cross-tenant leakage.
    const other = listDomain('other-org', 'investor-deal');
    assert.ok(other.every(r => r.orgId === 'other-org'));
  });

  test('seeding is idempotent — a second read does not duplicate rows', () => {
    const a = listDomain(ORG, 'dataroom-slide');
    const b = listDomain(ORG, 'dataroom-slide');
    assert.strictEqual(a.length, b.length);
    assert.strictEqual(new Set(a.map(r => r.entityId)).size, a.length);
  });

  test('putEntity updates payload, flips source to user, preserves created_at', () => {
    const seeded = getEntity(ORG, 'captable-scenario', 'captable-scenario');
    assert.ok(seeded);
    const updated = putEntity(ORG, 'captable-scenario', 'captable-scenario', {
      ...(seeded.payload as object),
      safeRaise: 999000,
    });
    assert.strictEqual((updated.payload as any).safeRaise, 999000);
    assert.strictEqual(updated.source, 'user');
    assert.strictEqual(updated.createdAt, seeded.createdAt);
    assert.ok(updated.updatedAt >= seeded.updatedAt);
  });

  test('slide payloads carry the targetRaise placeholder for live substitution', () => {
    const slides = listDomain(ORG, 'dataroom-slide');
    const ask = slides.find((s: any) => (s.payload as any).tag === 'The Ask');
    assert.ok(ask);
    assert.match((ask.payload as any).keyMetricOrHighlight, /\{\{targetRaise\}\}/);
  });

  test('deleteEntity removes a row tenant-scoped and reports missing entities', () => {
    const seeded = listDomain(ORG, 'dataroom-diligence');
    const victim = seeded[0];
    assert.ok(deleteEntity(ORG, 'dataroom-diligence', victim.entityId));
    assert.strictEqual(getEntity(ORG, 'dataroom-diligence', victim.entityId), undefined);
    assert.strictEqual(deleteEntity(ORG, 'dataroom-diligence', victim.entityId), false);
    // Cross-tenant delete is a miss, not a leak. Seed ids are shared across
    // orgs, so probe with an id that exists only in ORG.
    putEntity(ORG, 'dataroom-diligence', 'org-only-row', { note: 'tenant probe' });
    assert.strictEqual(deleteEntity('other-org', 'dataroom-diligence', 'org-only-row'), false);
    assert.ok(getEntity(ORG, 'dataroom-diligence', 'org-only-row'));
    // The other org's own copy is untouched.
    assert.ok(listDomain('other-org', 'dataroom-diligence').length >= seeded.length);
  });

  test('explicit re-seed does not resurrect deleted entities', () => {
    const org = 'delete-all-org';
    ensureDomainSeeded(org, 'milestone-claim');
    const seeded = listDomain(org, 'milestone-claim');
    assert.ok(seeded.length > 0);
    for (const e of seeded) assert.ok(deleteEntity(org, 'milestone-claim', e.entityId));
    assert.strictEqual(listDomain(org, 'milestone-claim').length, 0);
    // Re-running the explicit seeder respects the hydration flag.
    ensureDomainSeeded(org, 'milestone-claim');
    assert.strictEqual(listDomain(org, 'milestone-claim').length, 0);
  });

  test('putEntity into an unseeded domain does not resurrect seeds', () => {
    const org = 'write-only-org';
    putEntity(org, 'milestone-claim', 'user-claim-1', { title: 'Real claim' });
    const rows = listDomain(org, 'milestone-claim');
    assert.strictEqual(rows.length, 1);
    assert.strictEqual(rows[0].source, 'user');
  });
});
