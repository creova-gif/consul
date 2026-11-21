import { Request, Response, NextFunction } from 'express';

const WINDOW_MS = 60_000;
const MAX_REQUESTS = Number(process.env.CONSUL_RATE_LIMIT_PER_MINUTE || 120);

interface WindowEntry {
  count: number;
  resetAt: number;
}

/**
 * Fixed-window per-IP rate limiter factory. In-memory and per-process —
 * sufficient for the local-first deployment; a shared store is needed
 * once the API runs multi-instance.
 */
export function createRateLimiter(opts: { windowMs?: number; maxRequests: number }) {
  const windowMs = opts.windowMs ?? WINDOW_MS;
  const hits = new Map<string, WindowEntry>();

  // Prevent unbounded map growth on long-running processes.
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (now > entry.resetAt) hits.delete(key);
    }
  }, windowMs).unref();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count++;

    res.setHeader('X-RateLimit-Limit', opts.maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, opts.maxRequests - entry.count));
    if (entry.count > opts.maxRequests) {
      return res.status(429).json({
        error: 'Rate limit exceeded',
        retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
      });
    }
    next();
  };
}

export const rateLimit = createRateLimiter({ maxRequests: MAX_REQUESTS });
