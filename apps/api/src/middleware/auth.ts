import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { consulDb, ConsulRole } from '../db/sqlite.js';
import { resolveSession, Principal } from '../auth/auth.js';

/**
 * Bearer-token guard for orchestrator routes.
 *
 * Contract: when CONSUL_API_KEY is set, every request under the guarded mount
 * must authenticate as EITHER the service credential
 * (`Authorization: Bearer <CONSUL_API_KEY>`) OR a live session token resolvable
 * to a user principal (attachPrincipal runs first on /api/v1). When unset (the
 * default local-first dev mode), requests pass through unauthenticated — the
 * server logs a loud warning at boot so the open posture is never silent.
 * Role enforcement stays with consulGuard/requireRole — reads need any
 * authenticated principal, mutations need MEMBER+.
 */
export function requireApiKey(req: Request, res: Response, next: NextFunction) {
  const expected = process.env.CONSUL_API_KEY;
  if (!expected) {
    return next();
  }

  // attachPrincipal already resolved the bearer — a session principal or the
  // service principal both satisfy this guard.
  const principal = (res.locals.principal ?? { kind: 'anonymous' }) as Principal;
  if (principal.kind !== 'anonymous') {
    return next();
  }

  // Fallback for mounts where attachPrincipal did not run: direct key match.
  const header = req.headers.authorization || '';
  const provided = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  const valid =
    provided.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));

  if (!valid) {
    return res.status(401).json({
      error: 'Unauthorized — this Consul API requires "Authorization: Bearer <CONSUL_API_KEY>" or a valid session token.',
    });
  }
  return next();
}

const ROLE_RANK: Record<ConsulRole, number> = { VIEWER: 0, MEMBER: 1, ADMIN: 2 };

/**
 * Resolves `Authorization: Bearer <token>` into a Principal on res.locals:
 * - token == CONSUL_API_KEY            -> service principal (ADMIN-equivalent)
 * - token matches a live session       -> user principal with its role
 * - anything else / absent             -> anonymous
 */
export function attachPrincipal(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';

  const apiKey = process.env.CONSUL_API_KEY;
  if (apiKey && token.length === apiKey.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(apiKey))) {
    res.locals.principal = { kind: 'service', role: 'ADMIN' } satisfies Principal;
    return next();
  }

  if (token) {
    const principal = resolveSession(token);
    if (principal) {
      res.locals.principal = principal;
      return next();
    }
  }

  res.locals.principal = { kind: 'anonymous' } satisfies Principal;
  return next();
}

/** Paths that must stay reachable without a MEMBER+ session in accounts mode. */
function isExemptPath(path: string, method: string): boolean {
  if (path === '/auth/bootstrap' && method === 'POST') return true;
  if (path === '/auth/login' && method === 'POST') return true;
  if (path === '/auth/logout' && method === 'POST') return true; // invalidating a token never requires a role
  if (path === '/auth/me' && method === 'GET') return true; // login UI needs to probe current principal
  if (path.startsWith('/webhooks/')) return true; // third-party callbacks carry their own secrets
  if (path.startsWith('/intake/')) return true; // public admissions intake — simulation-scored, tightly rate-limited, audit-provenanced
  if (path === '/billing/plans' && method === 'GET') return true; // public plan catalog for marketing/pricing page
  return false;
}

/**
 * Accounts-mode guard for /api/v1.
 *
 * - Solo mode (zero users): pass through — local single-founder use stays open.
 * - Accounts mode: reads require any authenticated principal; mutations
 *   require MEMBER+ (the service key counts as ADMIN).
 */
export function consulGuard(req: Request, res: Response, next: NextFunction) {
  if (consulDb.userCount() === 0) return next();
  if (isExemptPath(req.path, req.method)) return next();

  const principal = (res.locals.principal ?? { kind: 'anonymous' }) as Principal;
  if (principal.kind === 'anonymous') {
    return res.status(401).json({ error: 'Unauthorized — sign in or present the service API key.' });
  }
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const role = principal.kind === 'service' ? 'ADMIN' : principal.role;
  if (ROLE_RANK[role] < ROLE_RANK.MEMBER) {
    return res.status(403).json({ error: `Forbidden — role ${role} cannot perform mutations.` });
  }
  return next();
}

/** Per-route role gate (e.g. ADMIN-only user management). */
export function requireRole(minRole: ConsulRole) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const principal = (res.locals.principal ?? { kind: 'anonymous' }) as Principal;
    if (principal.kind === 'anonymous') {
      return res.status(401).json({ error: 'Unauthorized — sign in required.' });
    }
    const role = principal.kind === 'service' ? 'ADMIN' : principal.role;
    if (ROLE_RANK[role] < ROLE_RANK[minRole]) {
      return res.status(403).json({ error: `Forbidden — requires ${minRole}.` });
    }
    return next();
  };
}
