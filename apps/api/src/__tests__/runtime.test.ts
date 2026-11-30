import './isolate-db.js';
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { consulDb } from '../db/sqlite.js';
import { LocalBackend, waitForRun } from '../runtime/local-backend.js';
import { registerDefaultExecutors, resolverRunSpec, runAgentSync, supervisedResearchSpec } from '../runtime/executors.js';
import { resolveModePolicy } from '../runtime/modes.js';
import { ModelGateway, ModelBudgetExceededError } from '../runtime/model-gateway.js';
import { consulBrain } from '../brain/brain.js';

function makeBackend() {
  const backend = new LocalBackend();
  registerDefaultExecutors(backend);
  return backend;
}

describe('ExecutionRuntime — LocalBackend', () => {
  test('resolver run persists a real execution: decompose → skill tasks → aggregate → DONE', async () => {
    const backend = makeBackend();
    const spec = resolverRunSpec({
      founderGoal: 'Validate cold-chain logistics demand in Nakuru county',
      startupContext: { name: 'TestCo', stage: 'Pre-Seed' },
    });

    const submitted = await backend.submit(spec);
    assert.ok(submitted.runId.startsWith('run_'));
    assert.equal(submitted.status, 'QUEUED');

    const run = await waitForRun(submitted.runId, 30_000);
    assert.equal(run.status, 'DONE', `run failed: ${run.error}`);

    const tasks = backend.getTasks(run.runId);
    // 1 decompose + N skills + 1 aggregate
    assert.ok(tasks.length >= 3, `expected >=3 tasks, got ${tasks.length}`);
    assert.equal(tasks[0].kind, 'resolver.decompose');
    assert.equal(tasks[tasks.length - 1].kind, 'resolver.aggregate');
    assert.ok(tasks.every(t => t.status === 'DONE'), 'all tasks DONE');

    const output = run.output as any;
    assert.ok(output.resolutionId === run.runId);
    assert.ok(Array.isArray(output.taskDecompositionPlan));
    assert.equal(output.taskDecompositionPlan.length, tasks.length - 2);
    // Honest statuses: COMPLETED because the task rows actually completed.
    assert.ok(output.taskDecompositionPlan.every((t: any) => t.status === 'COMPLETED'));
    assert.ok(output.taskDecompositionPlan.every((t: any) => t.keyInsightsOrOutput.length > 0));

    const events = backend.getEvents(run.runId);
    const types = events.map(e => e.type);
    assert.ok(types.includes('run.queued'));
    assert.ok(types.includes('tasks.appended'));
    assert.ok(types.includes('run.done'));
  });

  test('resumeOrphans re-drives a run left non-terminal by a dead process', async () => {
    const backend = makeBackend();

    // Simulate a crashed process: a run stuck RUNNING with mixed task states.
    // The second backend instance should pick it up and finish it.
    const spec = resolverRunSpec({ founderGoal: 'Resume test goal' });
    const run = await backend.submit(spec);
    await waitForRun(run.runId, 30_000);

    // Force the run back to a crashed-looking state: RUNNING run, one task
    // stuck RUNNING, the rest pending.
    const tasks = backend.getTasks(run.runId);
    consulDb.updateRun(run.runId, { status: 'RUNNING', finished_at: null, output_json: null });
    const skillTask = tasks.find(t => t.kind === 'resolver.execute_skill')!;
    const aggregate = tasks.find(t => t.kind === 'resolver.aggregate')!;
    consulDb.updateRunTask(skillTask.taskId, { status: 'RUNNING', output_json: null, error: null });
    consulDb.updateRunTask(aggregate.taskId, { status: 'PENDING', output_json: null, error: null });

    const backend2 = makeBackend(); // "new process"
    const resumed = backend2.resumeOrphans();
    assert.ok(resumed >= 1);

    const final = await waitForRun(run.runId, 30_000);
    assert.equal(final.status, 'DONE');
    const events = backend2.getEvents(run.runId);
    assert.ok(events.some(e => e.type === 'run.resumed'));
  });

  test('agent.invoke runs an orchestrator agent through the spine', async () => {
    const backend = makeBackend();
    const { output, runId } = await runAgentSync(
      backend, 'scoreApplication', 'Score application',
      [{ startupName: 'SolarCold', founders: [], problem: 'x', solution: 'y', traction: {}, team: {} }]
    );
    const run = backend.getRun(runId)!;
    assert.equal(run.status, 'DONE');
    const tasks = backend.getTasks(runId);
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].kind, 'agent.invoke');
    assert.equal(tasks[0].status, 'DONE');
    assert.ok(output && typeof output === 'object');
    assert.ok(backend.getEvents(runId).some(e => e.type === 'agent.invoked'));
  });

  test('failing task marks run FAILED and skips downstream tasks', async () => {
    const backend = new LocalBackend();
    backend.registerExecutor('always.ok', async () => 'fine');
    backend.registerExecutor('always.fail', async () => { throw new Error('boom'); });

    const run = await backend.submit({
      kind: 'TEST_FAIL',
      tasks: [
        { kind: 'always.ok', name: 'first' },
        { kind: 'always.fail', name: 'second', maxAttempts: 1 },
        { kind: 'always.ok', name: 'never reached' },
      ],
    });
    const final = await waitForRun(run.runId, 10_000);
    assert.equal(final.status, 'FAILED');
    const tasks = backend.getTasks(run.runId);
    assert.equal(tasks[0].status, 'DONE');
    assert.equal(tasks[1].status, 'FAILED');
    assert.equal(tasks[2].status, 'SKIPPED');
  });

  test('ModelGateway enforces per-run call budgets and JSON key validation', async () => {
    const gateway = new ModelGateway();
    const msgs = [{ role: 'user' as const, content: 'hi' }];

    // completeJson rejects output missing required keys (simulation returns
    // text that parses but lacks the key we demand)
    await assert.rejects(
      () => gateway.completeJson('run_budget', msgs, ['definitelyMissingKey'], { provider: 'simulation' }),
      (err: any) => err instanceof Error // either parse or missing-key error is honest
    );

    // Budget: burn through the cap then expect ModelBudgetExceededError
    for (let i = 0; i < 50; i++) await gateway.complete('run_cap', msgs, { provider: 'simulation' });
    await assert.rejects(
      () => gateway.complete('run_cap', msgs, { provider: 'simulation' }),
      ModelBudgetExceededError
    );
  });

  test('Consul Brain: remember + cited search + tenant isolation', async () => {
    consulBrain.remember({
      kind: 'decision',
      content: 'Chose SQLite-first persistence for sovereign local data ownership',
      orgId: 'org_alpha',
      provenance: { source: 'decision', sourceId: 'adr_1', actor: 'founder' },
    });
    consulBrain.remember({
      kind: 'decision',
      content: 'Different tenant chose cloud sync',
      orgId: 'org_beta',
      provenance: { source: 'decision', sourceId: 'adr_9' },
    });

    const hits = consulBrain.search('SQLite persistence', 'org_alpha');
    assert.ok(hits.length >= 1);
    assert.equal(hits[0].provenance.sourceId, 'adr_1');

    // Tenant isolation: beta's memory must never surface in alpha's search.
    assert.equal(consulBrain.search('cloud sync', 'org_alpha').length, 0);
    assert.ok(consulBrain.search('cloud sync', 'org_beta').length >= 1);

    // Run completion writes a brain memory with provenance.
    const backend = makeBackend();
    const spec = resolverRunSpec({ founderGoal: 'Brain wiring proof goal' });
    const run = await backend.submit(spec);
    const final = await waitForRun(run.runId, 30_000);
    assert.equal(final.status, 'DONE');
    const runMemories = consulBrain.search('Run RESOLVER_RESOLUTION completed', final.orgId || 'default');
    assert.ok(runMemories.some(m => m.provenance.runId === run.runId), 'run_summary memory missing');
  });

  test('audit ledger: chained entries verify intact and tampering is detected', () => {
    const before = consulDb.appendAuditEvent('test.event', { n: 1 });
    consulDb.appendAuditEvent('test.event', { n: 2 });
    consulDb.appendAuditEvent('test.event', { n: 3 });

    const v = consulDb.verifyAuditChain();
    assert.equal(v.intact, true);
    assert.ok(v.checked >= 3);

    // Corrupt the earliest entry's payload in the underlying store, then
    // re-verify — the verifier must flag the broken link.
    const db = consulDb as any;
    if (db.isNativeSqlite && db.db) {
      db.db.prepare('UPDATE audit_events SET payload_json = ? WHERE id = ?')
        .run('{"n":99}', before.id);
    } else {
      const row = db.memoryFallbackStore.audit.find((r: any) => r.id === before.id);
      row.payload_json = '{"n":99}';
    }
    const after = consulDb.verifyAuditChain();
    assert.equal(after.intact, false);
    assert.equal(after.firstBrokenId, before.id);

    // Restore the original payload so subsequent tests see an intact chain.
    const original = '{"n":1}';
    if (db.isNativeSqlite && db.db) {
      db.db.prepare('UPDATE audit_events SET payload_json = ? WHERE id = ?').run(original, before.id);
    } else {
      db.memoryFallbackStore.audit.find((r: any) => r.id === before.id).payload_json = original;
    }
    assert.equal(consulDb.verifyAuditChain().intact, true);
  });

  test('run completion writes a chained audit event', async () => {
    const backend = makeBackend();
    const spec = resolverRunSpec({ founderGoal: 'Audit chain proof goal' });
    const run = await backend.submit(spec);
    await waitForRun(run.runId, 30_000);
    const events = consulDb.listAuditEvents(100);
    assert.ok(events.some(e => e.kind === 'run.completed' && JSON.parse(e.payload_json).runId === run.runId));
    assert.equal(consulDb.verifyAuditChain().intact, true);
  });

  test('tool permission gate: CONSEQUENTIAL task denied under default policy, allowed with grant', async () => {
    const backend = new LocalBackend();
    backend.registerExecutor('vault.sign', async () => ({ signed: true }));

    // Default policy grants READ/WRITE_LOCAL/EXTERNAL_READ — vault.sign is CONSEQUENTIAL.
    const denied = await backend.submit({
      kind: 'PERM_DENIED',
      tasks: [{ kind: 'vault.sign', name: 'try to sign' }],
    });
    await waitForRun(denied.runId);
    const deniedRun = backend.getRun(denied.runId)!;
    assert.strictEqual(deniedRun.status, 'FAILED');
    const deniedTask = backend.getTasks(denied.runId)[0];
    assert.strictEqual(deniedTask.status, 'FAILED');
    assert.ok(deniedTask.error?.includes('CONSEQUENTIAL'));
    const permEvents = backend.getEvents(denied.runId).filter(e => e.type === 'task.permission_denied');
    assert.strictEqual(permEvents.length, 1);

    // Explicit grant including CONSEQUENTIAL → same task executes.
    const granted = await backend.submit({
      kind: 'PERM_GRANTED',
      tasks: [{ kind: 'vault.sign', name: 'sign with grant' }],
      policy: { allowedTiers: ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ', 'CONSEQUENTIAL'], approvedVia: 'act_test_grant' },
    });
    await waitForRun(granted.runId);
    assert.strictEqual(backend.getRun(granted.runId)!.status, 'DONE');
    assert.deepStrictEqual(backend.getRun(granted.runId)!.policy?.approvedVia, 'act_test_grant');
  });

  test('execution modes resolve to policy presets; execute needs a grant for CONSEQUENTIAL', async () => {
    const backend = makeBackend();

    // research mode: base tiers, mode persisted on the run record
    const spec = resolverRunSpec({ founderGoal: 'mode test' }, 'simulation', 'research');
    assert.deepStrictEqual(spec.policy?.allowedTiers, ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ']);
    assert.equal(spec.mode, 'research');
    const submitted = await backend.submit(spec);
    const run = await waitForRun(submitted.runId, 30_000);
    assert.equal(run.mode, 'research');

    // execute mode WITHOUT a vault grant: consequential tasks still denied
    const denied = await backend.submit({
      kind: 'EXEC_NO_GRANT',
      mode: 'execute',
      policy: resolveModePolicy('execute'),
      tasks: [{ kind: 'vault.sign', name: 'try to sign' }],
    });
    await waitForRun(denied.runId);
    assert.strictEqual(backend.getRun(denied.runId)!.status, 'FAILED');

    // execute mode WITH a vault grant: consequential ceiling opens
    backend.registerExecutor('vault.sign', async () => ({ signed: true }));
    const granted = await backend.submit({
      kind: 'EXEC_GRANTED',
      mode: 'execute',
      policy: resolveModePolicy('execute', 'act_approved_123'),
      tasks: [{ kind: 'vault.sign', name: 'approved sign' }],
    });
    await waitForRun(granted.runId);
    const grantedRun = backend.getRun(granted.runId)!;
    assert.strictEqual(grantedRun.status, 'DONE');
    assert.deepStrictEqual(grantedRun.policy?.allowedTiers, ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ', 'CONSEQUENTIAL']);
    assert.equal(grantedRun.policy?.approvedVia, 'act_approved_123');
  });

  test('supervisor delegates to a correlated child run and collects cited output', async () => {
    const backend = makeBackend();
    const spec = supervisedResearchSpec({ founderGoal: 'delegation test' }, 'simulation', 'research');
    const submitted = await backend.submit(spec);
    const run = await waitForRun(submitted.runId, 30_000);
    assert.equal(run.status, 'DONE', `run failed: ${run.error}`);

    const delegations = backend.getDelegations(run.runId);
    assert.equal(delegations.length, 1);
    assert.equal(delegations[0].status, 'COMPLETED');
    assert.ok(delegations[0].correlationId.includes(run.runId));
    assert.ok(delegations[0].correlationId.includes(delegations[0].childRunId));

    const child = backend.getRun(delegations[0].childRunId)!;
    assert.equal(child.status, 'DONE');
    assert.equal(child.kind, 'RESOLVER_RESOLUTION');

    const types = backend.getEvents(run.runId).map(e => e.type);
    assert.ok(types.includes('delegate.handoff'));
    assert.ok(types.includes('delegate.result'));

    const collect = backend.getTasks(run.runId).find(t => t.kind === 'supervisor.collect');
    const out = collect?.output as { citations?: { childRunId?: string }[] } | undefined;
    assert.equal(out?.citations?.[0]?.childRunId, child.runId);
  });

  test('delegated child policy is clamped to the parent tier ceiling', async () => {
    const backend = makeBackend();
    backend.registerExecutor('always.ok', async () => ({ ok: true }));
    const spec = {
      kind: 'CLAMP_TEST',
      tasks: [{
        kind: 'delegate.run',
        name: 'delegate with escalating child policy',
        input: {
          childSpec: {
            kind: 'CHILD_RUN',
            tasks: [{ kind: 'always.ok', name: 'child work' }],
            policy: { allowedTiers: ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ', 'CONSEQUENTIAL'] },
          },
        },
      }],
    };
    const submitted = await backend.submit(spec);
    const run = await waitForRun(submitted.runId);
    assert.equal(run.status, 'DONE', `run failed: ${run.error}`);
    const child = backend.getRun(backend.getDelegations(run.runId)[0].childRunId)!;
    assert.deepStrictEqual(child.policy?.allowedTiers, ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ']);
  });

  test('cancel marks run CANCELLED and skips pending tasks', async () => {
    const backend = new LocalBackend();
    backend.registerExecutor('slow.ok', async () => {
      await new Promise(r => setTimeout(r, 300));
      return 'done';
    });

    const run = await backend.submit({
      kind: 'TEST_CANCEL',
      tasks: [
        { kind: 'slow.ok', name: 'one' },
        { kind: 'slow.ok', name: 'two' },
        { kind: 'slow.ok', name: 'three' },
      ],
    });
    assert.equal(backend.cancel(run.runId), true);
    const final = await waitForRun(run.runId, 10_000);
    assert.equal(final.status, 'CANCELLED');
    const tasks = backend.getTasks(run.runId);
    assert.ok(tasks.every(t => t.status !== 'RUNNING' && t.status !== 'PENDING'));
  });
});

describe('Sandbox — SANDBOX_ONLY isolation', () => {
  const SANDBOX_POLICY = { allowedTiers: ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ', 'SANDBOX_ONLY'] as ('READ' | 'WRITE_LOCAL' | 'EXTERNAL_READ' | 'SANDBOX_ONLY')[] };

  function makeSandboxBackend() {
    const backend = new LocalBackend();
    registerDefaultExecutors(backend);
    return backend;
  }

  test('default policy denies sandbox.exec — no mode grants code execution implicitly', async () => {
    const backend = makeSandboxBackend();
    const run = await backend.submit({
      kind: 'SANDBOX_DENIED',
      tasks: [{ kind: 'sandbox.exec', name: 'try code', input: { code: '1+1' } }],
    });
    await waitForRun(run.runId, 30_000);
    const task = backend.getTasks(run.runId)[0];
    assert.strictEqual(task.status, 'FAILED');
    assert.ok(task.error?.includes('SANDBOX_ONLY'));
    const permEvents = backend.getEvents(run.runId).filter(e => e.type === 'task.permission_denied');
    assert.strictEqual(permEvents.length, 1);
  });

  test('explicit SANDBOX_ONLY policy runs code and labels output simulated-unverified', async () => {
    const backend = makeSandboxBackend();
    const run = await backend.submit({
      kind: 'SANDBOX_OK',
      policy: SANDBOX_POLICY,
      tasks: [{
        kind: 'sandbox.exec',
        name: 'compute',
        input: { code: 'console.log("hello from sandbox"); const x = 40 + 2; x' },
      }],
    });
    await waitForRun(run.runId, 30_000);
    const task = backend.getTasks(run.runId)[0];
    assert.strictEqual(task.status, 'DONE');
    const out = task.output as { ok: boolean; result: unknown; logs: string[]; simulatedUnverified: boolean };
    assert.strictEqual(out.ok, true);
    assert.strictEqual(out.result, 42);
    assert.deepStrictEqual(out.logs, ['hello from sandbox']);
    assert.strictEqual(out.simulatedUnverified, true);
  });

  test('sandbox cannot reach fs, process, or the network — globals are stripped', async () => {
    const backend = makeSandboxBackend();
    const run = await backend.submit({
      kind: 'SANDBOX_ESCAPE_ATTEMPT',
      policy: SANDBOX_POLICY,
      tasks: [{
        kind: 'sandbox.exec',
        name: 'escape attempt',
        input: { code: 'typeof require + "|" + typeof process + "|" + typeof fetch + "|" + typeof Buffer' },
      }],
    });
    await waitForRun(run.runId, 30_000);
    const task = backend.getTasks(run.runId)[0];
    const out = task.output as { ok: boolean; result: string };
    assert.strictEqual(out.ok, true);
    assert.strictEqual(out.result, 'undefined|undefined|undefined|undefined');
  });

  test('infinite loop is killed by the wall-clock timeout', async () => {
    const backend = makeSandboxBackend();
    const run = await backend.submit({
      kind: 'SANDBOX_HANG',
      policy: SANDBOX_POLICY,
      tasks: [{
        kind: 'sandbox.exec',
        name: 'hang',
        input: { code: 'while (true) {}', timeoutMs: 1500 },
      }],
    });
    await waitForRun(run.runId, 30_000);
    const task = backend.getTasks(run.runId)[0];
    assert.strictEqual(task.status, 'DONE'); // the sandbox reports honestly — the task itself completed
    const out = task.output as { ok: boolean; timedOut: boolean };
    assert.strictEqual(out.ok, false);
    assert.strictEqual(out.timedOut, true);
  });
});
