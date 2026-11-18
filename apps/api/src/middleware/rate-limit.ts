import { Request, Response, NextFunction } from 'express';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = Number(process.env.CONSUL_RATE_LIMIT_PER_MINUTE || 120);

interface WindowEntry {
  count: number;
  resetAt: number;
}

const hits = new Map<string, WindowEntry>();

// Prevent unbounded map growth on long-running processes.
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of hits) {
    if (now > entry.resetAt) hits.delete(key);
  }
}, WINDOW_MS).unref();

/**
 * Fixed-window per-IP rate limiter for /api/v1. In-memory and per-process —
 * sufficient for the local-first deployment; a shared store is needed once
 * the API runs multi-instance.
 */
export function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  let entry = hits.get(key);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    hits.set(key, entry);
  }
  entry.count++;

  res.setHeader('X-RateLimit-Limit', MAX_REQUESTS);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, MAX_REQUESTS - entry.count));
  if (entry.count > MAX_REQUESTS) {
    return res.status(429).json({
      error: 'Rate limit exceeded',
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    });
  }
  next();
}
