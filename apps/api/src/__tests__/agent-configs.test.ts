import './isolate-db';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consulDb } from '../db/sqlite';

test('agent config upsert/merge/list/delete', () => {
  consulDb.upsertAgentConfig('growth-marketer', 'org1', { provider: 'claude', model: 'claude-sonnet-4-6' });
  let c = consulDb.getAgentConfig('growth-marketer', 'org1')!;
  assert.equal(c.provider, 'claude');
  assert.equal(c.maxTokensPerRun, null);

  consulDb.upsertAgentConfig('growth-marketer', 'org1', { maxTokensPerRun: 4000, monthlyTokenBudget: 100000 });
  c = consulDb.getAgentConfig('growth-marketer', 'org1')!;
  assert.equal(c.provider, 'claude'); // merged, not clobbered
  assert.equal(c.maxTokensPerRun, 4000);
  assert.equal(c.monthlyTokenBudget, 100000);

  assert.equal(consulDb.listAgentConfigs('org1').length, 1);
  consulDb.upsertAgentConfig('other', 'org2', { provider: 'gemini' });
  assert.equal(consulDb.listAgentConfigs('org1').length, 1);
  consulDb.deleteAgentConfig('growth-marketer', 'org1');
  assert.equal(consulDb.getAgentConfig('growth-marketer', 'org1'), undefined);
});

test('skill versions snapshot with incrementing versions', () => {
  consulDb.recordSkillVersion('cfo-treasury', '# v1 content', 'u1');
  consulDb.recordSkillVersion('cfo-treasury', '# v2 content', 'u2');
  const versions = consulDb.listSkillVersions('cfo-treasury');
  assert.equal(versions.length, 2);
  assert.equal(versions[0].version, 2);
  assert.equal(versions[0].content, '# v2 content');
  assert.equal(consulDb.getSkillVersion('cfo-treasury', 1)!.content, '# v1 content');
});

test('agent monthly token budget meters via logTokenSpend agentKey', () => {
  consulDb.logTokenSpend({ provider: 'simulation', model: 'sim', tokensUsed: 500, costUSD: 0, orgId: 'orgB', agentKey: 'researcher' });
  assert.equal(consulDb.agentMonthlyTokensUsed('researcher', 'orgB'), 500);
  const usage = consulDb.getUsage('orgB');
  assert.ok(usage.find(u => u.metric === 'agent:researcher:tokens'));
});
