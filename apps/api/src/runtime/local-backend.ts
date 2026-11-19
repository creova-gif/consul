import crypto from 'node:crypto';
import { consulDb, RunRow, RunTaskRow, RunEventRow } from '../db/sqlite.js';
import { consulBrain } from '../brain/brain.js';
import {
  DelegationRecord,
  ExecutionBackend,
  RunEvent,
  RunPolicy,
  RunRecord,
  RunSpec,
  RunStatus,
  RunTask,
  TaskSpec,
  TaskStatus,
} from './types.js';
import { defaultRunPolicy, resolveTaskTier, ToolPermissionError } from './tool-registry.js';

export interface TaskContext {
  run: RunRecord;
  task: RunTask;
  /** Append tasks mid-run (e.g. a decompose step materializing N skill tasks). */
  addTasks(specs: TaskSpec[]): RunTask[];
  /** Sibling tasks, freshest state — lets aggregators read upstream outputs. */
  siblings(): RunTask[];
  emit(type: string, payload?: unknown): void;
  /**
   * Delegate a child run (supervisor→worker handoff). The child's policy
   * is clamped to this run's tier ceiling — a worker can never exceed the
   * permissions its supervisor was granted. Returns the durable handoff ids.
   */
  delegate(spec: RunSpec): Promise<{ delegationId: string; childRunId: string; correlationId: string }>;
}

export type TaskExecutor = (input: unknown, ctx: TaskContext) => Promise<unknown>;

function rowToRun(r: RunRow): RunRecord {
  return {
    runId: r.run_id,
    orgId: r.org_id,
    userId: r.user_id,
    kind: r.kind,
    status: r.status as RunStatus,
    input: JSON.parse(r.input_json),
    output: r.output_json ? JSON.parse(r.output_json) : undefined,
    error: r.error ?? undefined,
    simulated: r.simulated === 1,
    mode: (r.mode as RunRecord['mode']) ?? undefined,
    policy: r.policy_json ? (JSON.parse(r.policy_json) as RunPolicy) : undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    startedAt: r.started_at ?? undefined,
    finishedAt: r.finished_at ?? undefined,
  };
}

function rowToTask(t: RunTaskRow): RunTask {
  return {
    taskId: t.task_id,
    runId: t.run_id,
    seq: t.seq,
    kind: t.kind,
    name: t.name,
    status: t.status as TaskStatus,
    attempts: t.attempts,
    maxAttempts: t.max_attempts,
    input: JSON.parse(t.input_json),
    output: t.output_json ? JSON.parse(t.output_json) : undefined,
    error: t.error ?? undefined,
    updatedAt: t.updated_at,
  };
}

function rowToEvent(e: RunEventRow): RunEvent {
  return {
    id: e.id,
    runId: e.run_id,
    taskId: e.task_id ?? undefined,
    type: e.type,
    payload: JSON.parse(e.payload_json),
    createdAt: e.created_at,
  };
}

const TERMINAL_TASK_STATUSES: TaskStatus[] = ['DONE', 'FAILED', 'SKIPPED'];

/**
 * LocalBackend — in-process sequential executor with durable, checkpointed
 * state. Every transition is a row + event, so a process kill mid-run resumes
 * from the last non-terminal task without duplicating completed work.
 *
 * Side-effecting executors (Phase 3+) must carry idempotency keys so a
 * re-executed task cannot double-apply its effects.
 */
export class LocalBackend implements ExecutionBackend {
  private executors = new Map<string, TaskExecutor>();
  private cancelled = new Set<string>();
  private inFlight = new Set<string>();

  registerExecutor(kind: string, fn: TaskExecutor) {
    this.executors.set(kind, fn);
  }

  async submit(spec: RunSpec): Promise<RunRecord> {
    const now = new Date().toISOString();
    const runId = `run_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    consulDb.insertRun({
      run_id: runId,
      org_id: spec.orgId || 'local',
      user_id: spec.userId || 'local',
      kind: spec.kind,
      status: 'QUEUED',
      input_json: JSON.stringify(spec.input ?? null),
      output_json: null,
      error: null,
      simulated: spec.simulated ? 1 : 0,
      mode: spec.mode ?? null,
      policy_json: JSON.stringify(spec.policy ?? defaultRunPolicy()),
      created_at: now,
      updated_at: now,
      started_at: null,
      finished_at: null,
    });

    spec.tasks.forEach((t, i) => this.insertTaskRow(runId, i, t));
    consulDb.appendRunEvent(runId, null, 'run.queued', { kind: spec.kind, taskCount: spec.tasks.length });

    const snapshot = this.getRun(runId)!;
    void this.processRun(runId);
    return snapshot;
  }

  getRun(runId: string): RunRecord | null {
    const row = consulDb.getRun(runId);
    return row ? rowToRun(row) : null;
  }

  getTasks(runId: string): RunTask[] {
    return consulDb.getTasksForRun(runId).map(rowToTask);
  }

  listRuns(limit = 50): RunRecord[] {
    return consulDb.listRuns(limit).map(rowToRun);
  }

  getEvents(runId: string, afterId = 0): RunEvent[] {
    return consulDb.getRunEvents(runId, afterId).map(rowToEvent);
  }

  getDelegations(runId: string): DelegationRecord[] {
    return consulDb.getDelegationsForRun(runId).map(d => ({
      delegationId: d.delegation_id,
      parentRunId: d.parent_run_id,
      parentTaskId: d.parent_task_id,
      childRunId: d.child_run_id,
      correlationId: d.correlation_id,
      status: d.status,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }));
  }

  cancel(runId: string): boolean {
    const run = this.getRun(runId);
    if (!run || ['DONE', 'FAILED', 'CANCELLED'].includes(run.status)) return false;
    this.cancelled.add(runId);
    return true;
  }

  /**
   * Called at boot: any run left QUEUED/RUNNING/WAITING by a previous process
   * is re-driven from its first non-terminal task. Tasks stuck RUNNING are
   * reset to PENDING (their side effects are unknown — idempotent re-run is
   * the executor's responsibility).
   */
  resumeOrphans(): number {
    const orphans = consulDb.getResumableRuns();
    for (const row of orphans) {
      for (const t of consulDb.getTasksForRun(row.run_id)) {
        if (t.status === 'RUNNING') {
          this.setTask(t.task_id, { status: 'PENDING', error: null });
        }
      }
      consulDb.appendRunEvent(row.run_id, null, 'run.resumed', { previousStatus: row.status });
      void this.processRun(row.run_id);
    }
    return orphans.length;
  }

  private insertTaskRow(runId: string, seq: number, spec: TaskSpec): RunTask {
    const task: RunTask = {
      taskId: `tsk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      runId,
      seq,
      kind: spec.kind,
      name: spec.name,
      status: 'PENDING',
      attempts: 0,
      maxAttempts: spec.maxAttempts ?? 1,
      input: spec.input ?? null,
      updatedAt: new Date().toISOString(),
    };
    consulDb.insertRunTask({
      task_id: task.taskId,
      run_id: runId,
      seq,
      kind: task.kind,
      name: task.name,
      status: task.status,
      attempts: task.attempts,
      max_attempts: task.maxAttempts,
      input_json: JSON.stringify(task.input),
      output_json: null,
      error: null,
      updated_at: task.updatedAt,
    });
    return task;
  }

  private setTask(taskId: string, patch: { status?: TaskStatus; attempts?: number; output?: unknown; error?: string | null }) {
    consulDb.updateRunTask(taskId, {
      status: patch.status,
      attempts: patch.attempts,
      output_json: patch.output !== undefined ? JSON.stringify(patch.output) : undefined,
      error: patch.error === undefined ? undefined : patch.error,
      updated_at: new Date().toISOString(),
    });
  }

  private setRun(runId: string, patch: { status?: RunStatus; output?: unknown; error?: string | null; startedAt?: string; finishedAt?: string }) {
    consulDb.updateRun(runId, {
      status: patch.status,
      output_json: patch.output !== undefined ? JSON.stringify(patch.output) : undefined,
      error: patch.error === undefined ? undefined : patch.error,
      started_at: patch.startedAt,
      finished_at: patch.finishedAt,
      updated_at: new Date().toISOString(),
    });
  }

  private async processRun(runId: string) {
    if (this.inFlight.has(runId)) return;
    this.inFlight.add(runId);
    try {
      const run = this.getRun(runId)!;
      if (run.status === 'QUEUED') {
        this.setRun(runId, { status: 'RUNNING', startedAt: new Date().toISOString() });
        consulDb.appendRunEvent(runId, null, 'run.started', {});
      }

      for (;;) {
        if (this.cancelled.has(runId)) {
          this.cancelled.delete(runId);
          for (const t of this.getTasks(runId)) {
            if (!TERMINAL_TASK_STATUSES.includes(t.status)) {
              this.setTask(t.taskId, { status: 'SKIPPED' });
            }
          }
          this.setRun(runId, { status: 'CANCELLED', finishedAt: new Date().toISOString() });
          consulDb.appendRunEvent(runId, null, 'run.cancelled', {});
          return;
        }

        const tasks = this.getTasks(runId);
        const next = tasks.find(t => t.status === 'PENDING');
        if (!next) {
          if (tasks.some(t => t.status === 'RUNNING')) return; // appended mid-flight? shouldn't happen sequentially
          const failed = tasks.find(t => t.status === 'FAILED');
          if (failed) {
            this.setRun(runId, { status: 'FAILED', error: `Task ${nextName(failed)} failed: ${failed.error}`, finishedAt: new Date().toISOString() });
            consulDb.appendRunEvent(runId, failed.taskId, 'run.failed', { error: failed.error });
          } else {
            // Run output defaults to the last completed task's output unless an
            // executor already wrote one (e.g. resolver.aggregate).
            const existing = this.getRun(runId);
            const lastDone = [...tasks].reverse().find(t => t.status === 'DONE');
            this.setRun(runId, {
              status: 'DONE',
              output: existing?.output ?? lastDone?.output,
              finishedAt: new Date().toISOString(),
            });
            consulDb.appendRunEvent(runId, null, 'run.done', {});
            consulDb.appendAuditEvent('run.completed', { runId, kind: existing?.kind });
            const doneRun = this.getRun(runId);
            consulBrain.remember({
              kind: 'run_summary',
              content: `Run ${doneRun?.kind} completed: ${lastDone?.name ?? ''} — ${JSON.stringify(existing?.output ?? lastDone?.output).slice(0, 500)}`,
              orgId: doneRun?.orgId || 'local',
              provenance: { source: 'run', sourceId: runId, runId, actor: doneRun?.kind },
            });
          }
          return;
        }

        const executor = this.executors.get(next.kind);
        if (!executor) {
          this.setTask(next.taskId, { status: 'FAILED', error: `No executor registered for task kind '${next.kind}'` });
          consulDb.appendRunEvent(runId, next.taskId, 'task.failed', { error: 'unregistered kind' });
          continue;
        }

        // Tool-permission gate (security model §3): the task's tool tier must
        // be inside the run's granted policy. Denial is honest — the task
        // fails with a permission event, it is never silently skipped.
        const policy = run.policy ?? defaultRunPolicy();
        const tier = resolveTaskTier(next.kind);
        if (!policy.allowedTiers.includes(tier)) {
          const err = new ToolPermissionError(next.kind, tier, policy.allowedTiers);
          this.setTask(next.taskId, { status: 'FAILED', error: err.message });
          consulDb.appendRunEvent(runId, next.taskId, 'task.permission_denied', { kind: next.kind, tier, granted: policy.allowedTiers });
          for (const t of this.getTasks(runId)) {
            if (t.status === 'PENDING') this.setTask(t.taskId, { status: 'SKIPPED' });
          }
          continue;
        }

        this.setTask(next.taskId, { status: 'RUNNING', attempts: next.attempts + 1 });
        consulDb.appendRunEvent(runId, next.taskId, 'task.started', { kind: next.kind, seq: next.seq });

        const ctx = this.buildContext(runId, next);
        try {
          const output = await executor(next.input, ctx);
          this.setTask(next.taskId, { status: 'DONE', output, error: null });
          consulDb.appendRunEvent(runId, next.taskId, 'task.done', {});
        } catch (err: any) {
          const attempts = next.attempts + 1;
          if (attempts < next.maxAttempts) {
            this.setTask(next.taskId, { status: 'PENDING', attempts, error: err.message });
            consulDb.appendRunEvent(runId, next.taskId, 'task.retry', { error: err.message, attempts });
          } else {
            this.setTask(next.taskId, { status: 'FAILED', attempts, error: err.message });
            consulDb.appendRunEvent(runId, next.taskId, 'task.failed', { error: err.message });
            for (const t of this.getTasks(runId)) {
              if (t.status === 'PENDING') this.setTask(t.taskId, { status: 'SKIPPED' });
            }
          }
        }
      }
    } finally {
      this.inFlight.delete(runId);
    }

    function nextName(t: RunTask) {
      return `'${t.name}' (${t.kind})`;
    }
  }

  private buildContext(runId: string, task: RunTask): TaskContext {
    const backend = this;
    return {
      get run() {
        return backend.getRun(runId)!;
      },
      task,
      addTasks: (specs) => {
        let seq = consulDb.getNextTaskSeq(runId);
        const created = specs.map(spec => backend.insertTaskRow(runId, seq++, spec));
        consulDb.appendRunEvent(runId, task.taskId, 'tasks.appended', { count: created.length });
        return created;
      },
      siblings: () => backend.getTasks(runId),
      emit: (type, payload) => consulDb.appendRunEvent(runId, task.taskId, type, payload),
      delegate: async (spec) => {
        const parent = backend.getRun(runId)!;
        const parentTiers = (parent.policy ?? defaultRunPolicy()).allowedTiers;
        const requestedTiers = (spec.policy ?? defaultRunPolicy()).allowedTiers;
        const childPolicy: RunPolicy = {
          allowedTiers: requestedTiers.filter(t => parentTiers.includes(t)),
          approvedVia: spec.policy?.approvedVia,
        };
        const child = await backend.submit({ ...spec, policy: childPolicy });
        const delegationId = `del_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const correlationId = `${runId}:${task.taskId}:${child.runId}`;
        consulDb.insertDelegation({
          delegation_id: delegationId,
          parent_run_id: runId,
          parent_task_id: task.taskId,
          child_run_id: child.runId,
          correlation_id: correlationId,
          status: 'DELEGATED',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        consulDb.appendRunEvent(runId, task.taskId, 'delegate.handoff', {
          delegationId,
          correlationId,
          childRunId: child.runId,
          childKind: spec.kind,
          grantedTiers: childPolicy.allowedTiers,
        });
        return { delegationId, childRunId: child.runId, correlationId };
      },
    };
  }
}

export const localBackend = new LocalBackend();

/** Poll until the run reaches a terminal state or the timeout elapses. */
export async function waitForRun(runId: string, timeoutMs = 30_000, pollMs = 75): Promise<RunRecord> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const run = localBackend.getRun(runId);
    if (!run) throw new Error(`Run ${runId} not found`);
    if (['DONE', 'FAILED', 'CANCELLED'].includes(run.status)) return run;
    if (Date.now() > deadline) return run;
    await new Promise(r => setTimeout(r, pollMs));
  }
}
