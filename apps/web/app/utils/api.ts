'use client';

const TOKEN_KEY = 'consul_session_token';

export function apiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
}

export function getSessionToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setSessionToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearSessionToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

/**
 * fetch() that knows the Consul API base and attaches the stored session
 * token as `Authorization: Bearer <token>`. Callers still own res.ok checks.
 */
export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getSessionToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return fetch(`${apiBaseUrl()}${path}`, { ...init, headers });
}

export interface StreamedRunEvent {
  event: string;
  [key: string]: unknown;
}

/**
 * Read the run's SSE event stream (GET /runs/:id/events/stream).
 * fetch()-based because EventSource cannot set the Authorization header.
 * `onFrame(eventName, data)` fires per frame; resolves when the server
 * closes the stream (terminal frame, timeout, or client abort).
 */
export async function streamRunEvents(
  runId: string,
  onFrame: (event: string, data: Record<string, unknown>) => void,
  after = 0,
  signal?: AbortSignal
): Promise<void> {
  const res = await apiFetch(`/api/v1/runs/${runId}/events/stream?after=${after}`, { signal });
  if (!res.ok || !res.body) throw new Error(`Event stream failed (${res.status})`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    buf += decoder.decode(value, { stream: true });
    const frames = buf.split('\n\n');
    buf = frames.pop() ?? '';
    for (const frame of frames) {
      const event = /^event: (.+)$/m.exec(frame)?.[1];
      const data = /^data: (.+)$/m.exec(frame)?.[1];
      if (event && data) {
        try {
          onFrame(event, JSON.parse(data));
        } catch {
          onFrame('error', { message: 'Malformed stream frame' });
        }
      }
    }
  }
}
