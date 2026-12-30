/**
 * Egress policy — the enforcement arm of EXTERNAL_READ. Every outbound
 * HTTP call must run through a scoped fetch whose allowlist is declared
 * by the caller, not inferred. Fail closed: an undeclared host is denied
 * and the denial propagates as an ordinary error (recorded, never hidden).
 *
 * Allowlist sources:
 *  - SettlementAdapter.allowedHosts — each rail declares its endpoints
 *    (stripe → api.stripe.com). The vault injects the scoped fetch into
 *    settle(); an adapter without declarations cannot call out at all.
 *  - Model providers — EXTERNAL_READ_ALLOWLIST (comma-separated hosts,
 *    '*.example.com' wildcards) is the sole authority when set; unset,
 *    the built-in provider endpoints + any NVIDIA_BASE_URL host apply.
 */
export class EgressDeniedError extends Error {
  constructor(host: string, allowed: string[]) {
    super(
      `Egress denied: host '${host}' is not allowlisted [${allowed.join(', ') || 'none'}]. ` +
      `Declare it on the adapter's allowedHosts or in EXTERNAL_READ_ALLOWLIST.`
    );
    this.name = 'EgressDeniedError';
  }
}

export function hostAllowed(host: string, allowed: string[]): boolean {
  const h = host.toLowerCase();
  return allowed.some(raw => {
    const e = raw.toLowerCase().trim();
    if (e.startsWith('*.')) {
      const suffix = e.slice(1); // '.example.com'
      return h === e.slice(2) || h.endsWith(suffix);
    }
    return h === e;
  });
}

export function createScopedFetch(allowedHosts: string[]): typeof fetch {
  return async (input, init) => {
    const raw =
      typeof input === 'string' ? input : input instanceof URL ? input.href : (input as { url: string }).url;
    let host: string;
    try {
      host = new URL(raw).hostname;
    } catch {
      throw new EgressDeniedError(raw, allowedHosts);
    }
    if (!hostAllowed(host, allowedHosts)) throw new EgressDeniedError(host, allowedHosts);
    return fetch(input, init);
  };
}

const PROVIDER_DEFAULT_HOSTS = [
  'integrate.api.nvidia.com',
  'generativelanguage.googleapis.com',
  'api.anthropic.com',
  'api.openai.com',
  'chatgpt.com',
];

/** Scoped fetch for model-provider calls. Env allowlist overrides defaults entirely. */
export function providerEgressFetch(): typeof fetch {
  const env = process.env.EXTERNAL_READ_ALLOWLIST;
  if (env !== undefined) {
    return createScopedFetch(env.split(',').map(s => s.trim()).filter(Boolean));
  }
  const allowed = [...PROVIDER_DEFAULT_HOSTS];
  if (process.env.NVIDIA_BASE_URL) {
    try {
      allowed.push(new URL(process.env.NVIDIA_BASE_URL).hostname);
    } catch {
      /* malformed base URL — the provider call will fail honestly downstream */
    }
  }
  // Ollama defaults to localhost:11434; a remote instance is declared via
  // OLLAMA_BASE_URL (same pattern as NVIDIA_BASE_URL above).
  try {
    allowed.push(new URL(process.env.OLLAMA_BASE_URL || 'http://localhost:11434').hostname);
  } catch {
    /* malformed base URL — the provider call will fail honestly downstream */
  }
  return createScopedFetch(allowed);
}
