import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  deleteEntity,
  ensureDomainSeeded,
  getEntity,
  listDomain,
  listDomains,
  putEntity,
  VENTURE_DOMAINS,
} from '../venture/service.js';

const ORG = 'test-venture-org';

describe('Venture domain store', () => {
  test('seed-once hydration: empty domain populates from seeds with provenance', () => {
    const rows = listDomain(ORG, 'covenant');
    assert.ok(rows.length >= 5);
    assert.ok(rows.every(r => r.source === 'seed'));
    assert.ok(rows.every(r => r.orgId === ORG));
    assert.ok(rows[0].entityId.startsWith('COV_'));
  });

  test('all five domains list and are tenant-scoped', () => {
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
    // Cross-tenant delete is a miss, not a leak.
    assert.strictEqual(deleteEntity('other-org', 'dataroom-diligence', victim.entityId), false);
    // The other org's own copy is untouched.
    assert.ok(listDomain('other-org', 'dataroom-diligence').length >= seeded.length);
  });

  test('deleting every entity does not resurrect seeds on next read', () => {
    const org = 'delete-all-org';
    const seeded = listDomain(org, 'milestone-claim');
    assert.ok(seeded.length > 0);
    for (const e of seeded) assert.ok(deleteEntity(org, 'milestone-claim', e.entityId));
    const after = listDomain(org, 'milestone-claim');
    assert.strictEqual(after.length, 0);
    // A fresh org still hydrates normally.
    assert.ok(listDomain('fresh-org', 'milestone-claim').length > 0);
  });
});
