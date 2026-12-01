import './isolate-db';
import test from 'node:test';
import assert from 'node:assert/strict';
import { AIProviderService } from '../ai/provider.js';
import { consulDb } from '../db/sqlite';

const msgs = [{ role: 'user' as const, content: 'ping' }];

test('agent without config completes normally', async () => {
  const p = new AIProviderService();
  const res = await p.complete(msgs, { provider: 'simulation', agentKey: 'unconfigured-agent' });
  assert.equal(res.provider, 'simulation');
});

test('permissions.llm=false blocks model calls', async () => {
  consulDb.upsertAgentConfig('no-llm-agent', 'local', { permissions: { llm: false } });
  const p = new AIProviderService();
  await assert.rejects(
    () => p.complete(msgs, { provider: 'simulation', agentKey: 'no-llm-agent' }),
    /not permitted to call the LLM/
  );
});

test('monthly token budget exhaustion blocks calls', async () => {
  consulDb.upsertAgentConfig('broke-agent', 'local', { monthlyTokenBudget: 0 });
  const p = new AIProviderService();
  await assert.rejects(
    () => p.complete(msgs, { provider: 'simulation', agentKey: 'broke-agent' }),
    /monthly token budget exhausted/
  );
});

test('budget is per-agent and per-org — other agents unaffected', async () => {
  consulDb.upsertAgentConfig('broke-agent-2', 'orgX', { monthlyTokenBudget: 0 });
  const p = new AIProviderService();
  // Same key, different org → no config → allowed
  const res = await p.complete(msgs, { provider: 'simulation', agentKey: 'broke-agent-2', orgId: 'local' });
  assert.equal(res.provider, 'simulation');
});

test('permissions.llm=true (explicit) still allowed', async () => {
  consulDb.upsertAgentConfig('allowed-agent', 'local', { permissions: { llm: true } });
  const p = new AIProviderService();
  const res = await p.complete(msgs, { provider: 'simulation', agentKey: 'allowed-agent' });
  assert.equal(res.provider, 'simulation');
});
