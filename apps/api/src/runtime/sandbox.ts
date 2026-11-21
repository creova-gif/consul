import { spawn } from 'node:child_process';

/**
 * SANDBOX_ONLY execution — real process isolation for untrusted code.
 *
 * The payload runs in a child process launched with Node's permission
 * model (--permission on Node ≥23, --experimental-permission on 20–22):
 * fs read/write, child_process, worker_threads and native addons are
 * denied at the libuv level. The harness itself is piped via stdin so
 * the permission model never needs an fs grant — nothing on disk is
 * reachable. On top of that the code evaluates inside node:vm with a
 * stripped global — no require, process, Buffer, fetch, or timers —
 * so even in-process escapes (e.g. http.get) have no handles to grab.
 *
 * Two hard limits: --max-old-space-size=64 caps heap; a wall-clock kill
 * (SIGKILL) caps time. The inner vm timeout guards the sync path.
 *
 * Honesty contract: outputs are labeled simulated-unverified — the
 * sandbox proves code ran isolated, not that its result is trusted.
 * Node's permission model does not cover raw net syscalls; the vm
 * strips the JS-level network handles as the compensating control.
 */

export interface SandboxResult {
  ok: boolean;
  /** Completion value of the evaluated script, JSON-serializable. */
  result?: unknown;
  /** Captured console.* lines. */
  logs: string[];
  error?: string;
  durationMs: number;
  timedOut: boolean;
}

const MAX_TIMEOUT_MS = 10_000;
const MAX_CODE_BYTES = 50_000;
const MAX_LOG_BYTES = 64_000;

// Runs as `node --permission -` — the program arrives via stdin, the
// payload via CONSUL_SANDBOX_PAYLOAD, so the permission model needs no
// fs grant at all.
const HARNESS_SOURCE = `'use strict';
const vm = require('node:vm');
let code = '';
try { code = JSON.parse(process.env.CONSUL_SANDBOX_PAYLOAD || '').code; } catch {}
if (!code) {
  finish({ ok: false, error: 'malformed sandbox payload', logs: [] });
} else {
  const logs = [];
  let logBytes = 0;
  const push = (...a) => { if (logBytes < 60000) { const s = a.map(String).join(' '); logBytes += s.length; logs.push(s); } };
  const console_ = { log: push, error: push, warn: push, info: push, debug: push };
  const ctx = vm.createContext({ console: console_ });
  Promise.resolve()
    .then(() => {
      const value = vm.runInContext(code, ctx, { timeout: 3000, displayErrors: true });
      return value && typeof value.then === 'function'
        ? Promise.race([value, new Promise((_, rj) => setTimeout(() => rj(new Error('async result timed out')), 2500))])
        : value;
    })
    .then(result => finish({ ok: true, result, logs }))
    .catch(err => finish({ ok: false, error: String(err && err.message ? err.message : err), logs }));
}
function finish(out) {
  let json;
  try { json = JSON.stringify(out); } catch { json = JSON.stringify({ ok: out.ok, error: 'result not serializable', logs: out.logs }); }
  process.stdout.write('__SANDBOX_RESULT__' + json + '\\n', () => process.exit(0));
}
`;

export async function runSandboxedCode(
  code: unknown,
  opts: { timeoutMs?: number } = {},
): Promise<SandboxResult> {
  const started = Date.now();
  const fail = (error: string, timedOut = false): SandboxResult => ({ ok: false, logs: [], error, durationMs: Date.now() - started, timedOut });

  if (typeof code !== 'string' || !code.trim()) return fail('sandbox.exec requires input.code to be a non-empty string');
  if (Buffer.byteLength(code) > MAX_CODE_BYTES) return fail(`code exceeds ${MAX_CODE_BYTES} bytes`);

  const timeoutMs = Math.min(Math.max(opts.timeoutMs ?? 5_000, 100), MAX_TIMEOUT_MS);

  return new Promise<SandboxResult>(resolve => {
    let child;
    try {
      // --permission stabilized in Node 23; 20–22 know it as --experimental-permission.
      const permFlag = Number(process.versions.node.split('.')[0]) >= 23 ? '--permission' : '--experimental-permission';
      child = spawn(process.execPath, [permFlag, '--max-old-space-size=64', '-'], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { CONSUL_SANDBOX_PAYLOAD: JSON.stringify({ code }) },
      });
    } catch (err) {
      resolve(fail(`sandbox spawn failed: ${err instanceof Error ? err.message : err}`));
      return;
    }

    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill('SIGKILL');
      resolve({ ok: false, logs: [], error: `sandbox timed out after ${timeoutMs}ms`, durationMs: Date.now() - started, timedOut: true });
    }, timeoutMs + 500); // small grace over the harness's own inner timeout

    child.stdout!.on('data', d => { if (stdout.length < MAX_LOG_BYTES) stdout += d; });
    child.stderr!.on('data', d => { if (stderr.length < MAX_LOG_BYTES) stderr += d; });
    child.on('error', err => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(fail(`sandbox child error: ${err.message}`));
    });
    child.on('close', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const line = stdout.split('\n').find(l => l.startsWith('__SANDBOX_RESULT__'));
      if (!line) {
        resolve({ ok: false, logs: [], error: `sandbox exited without a result${stderr ? `: ${stderr.slice(0, 300)}` : ''}`, durationMs: Date.now() - started, timedOut: false });
        return;
      }
      try {
        const out = JSON.parse(line.slice('__SANDBOX_RESULT__'.length)) as { ok: boolean; result?: unknown; error?: string; logs?: string[] };
        resolve({ ok: !!out.ok, result: out.result, logs: out.logs ?? [], error: out.error, durationMs: Date.now() - started, timedOut: false });
      } catch {
        resolve(fail('sandbox result was not parseable'));
      }
    });
    child.stdin!.end(HARNESS_SOURCE);
  });
}
