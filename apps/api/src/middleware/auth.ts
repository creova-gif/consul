import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';

/**
 * Bearer-token guard for orchestrator routes.
 *
 * Contract: when CONSUL_API_KEY is set, every request under the guarded mount
 * must send `Authorization: Bearer <CONSUL_API_KEY>`. When unset (the default
 * local-first dev mode), requests pass through unauthenticated — the server
 * logs a loud warning at boot so the open posture is never silent.
 */
export function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.CONSUL_API_KEY;
  if (!expected) {
    return next();
  }

  const header = req.headers.authorization || '';
  const provided = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  const valid =
    provided.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));

  if (!valid) {
    return res.status(401).json({
      error: 'Unauthorized — this Consul API requires "Authorization: Bearer <CONSUL_API_KEY>".',
    });
  }
  return next();
}
