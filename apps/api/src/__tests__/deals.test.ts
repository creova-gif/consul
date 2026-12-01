import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('deal pipeline: create, update stage, list ordering, delete', () => {
  consulDb.createDeal('d1', 'org1', 'Sequoia Scout', { stage: 'TARGET', round: 'Seed', checkSizeUsd: 500000, notes: null });
  consulDb.createDeal('d2', 'org1', 'a16z Scout', { stage: 'DD', round: 'Seed', checkSizeUsd: 1000000, notes: 'met partner' });
  consulDb.createDeal('d3', 'org1', 'Angel Syndicate', { stage: 'CLOSED', round: 'Pre-seed', checkSizeUsd: 250000, notes: null });

  const deals = consulDb.listDeals('org1');
  assert.equal(deals.length, 3);
  // CLOSED sorts first
  assert.equal(deals[0].id, 'd3');

  consulDb.updateDeal('d1', 'org1', { stage: 'PARTNER_MEETING', notes: 'intro call booked' });
  const updated = consulDb.listDeals('org1').find((d: any) => d.id === 'd1')!;
  assert.equal(updated.stage, 'PARTNER_MEETING');
  assert.equal(updated.notes, 'intro call booked');
  assert.equal(updated.checkSizeUsd, 500000);

  consulDb.deleteDeal('d2', 'org1');
  assert.equal(consulDb.listDeals('org1').length, 2);
});

test('deals are org-scoped', () => {
  consulDb.createDeal('d4', 'org2', 'Other Org Fund', { stage: 'OUTREACH' });
  assert.ok(!consulDb.listDeals('org1').some((d: any) => d.id === 'd4'));
  assert.equal(consulDb.listDeals('org2')[0].id, 'd4');
});
