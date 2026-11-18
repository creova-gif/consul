export type RunStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'WAITING_APPROVAL'
  | 'DONE'
  | 'FAILED'
  | 'CANCELLED';

export type TaskStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED' | 'SKIPPED';

export interface RunRecord {
  runId: string;
  orgId: string;
  userId: string;
  kind: string;
  status: RunStatus;
  input: unknown;
  output?: unknown;
  error?: string;
  simulated: boolean;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface RunTask {
  taskId: string;
  runId: string;
  seq: number;
  kind: string;
  name: string;
  status: TaskStatus;
  attempts: number;
  maxAttempts: number;
  input: unknown;
  output?: unknown;
  error?: string;
  updatedAt: string;
}

export interface RunEvent {
  id: number;
  runId: string;
  taskId?: string;
  type: string;
  payload: unknown;
  createdAt: string;
}

export interface TaskSpec {
  kind: string;
  name: string;
  input?: unknown;
  maxAttempts?: number;
}

export interface RunSpec {
  kind: string;
  input?: unknown;
  tasks: TaskSpec[];
  orgId?: string;
  userId?: string;
  simulated?: boolean;
}

export interface ExecutionBackend {
  submit(spec: RunSpec): Promise<RunRecord>;
  getRun(runId: string): RunRecord | null;
  getTasks(runId: string): RunTask[];
  listRuns(limit?: number): RunRecord[];
  getEvents(runId: string, afterId?: number): RunEvent[];
  cancel(runId: string): boolean;
  resumeOrphans(): number;
}
