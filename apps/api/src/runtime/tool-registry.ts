import { RunPolicy, ToolTier } from './types.js';

/**
 * Tool registry — every capability the runtime can invoke declares a
 * permission tier (CONSUL_SECURITY_MODEL §3). The LocalBackend refuses to
 * dispatch a task whose tier is outside the run's granted policy.
 *
 * Tiers:
 *   READ           — inspect memory/files; fully autonomous
 *   WRITE_LOCAL    — persist artifacts/memories; autonomous, logged
 *   EXTERNAL_READ  — external calls (model providers, APIs); autonomous + budgeted
 *   CONSEQUENTIAL  — move money/mutate external state; needs vault approval
 *   SANDBOX_ONLY   — code execution; isolated, labeled simulated-unverified
 *
 * Task kinds not listed default to WRITE_LOCAL — autonomous and logged.
 * Consequential *tools* (vault, BYOK) are registered so any future
 * executor that wraps them inherits the gate automatically.
 */
export const TIER_RANK: Record<ToolTier, number> = {
  READ: 0,
  WRITE_LOCAL: 1,
  EXTERNAL_READ: 2,
  CONSEQUENTIAL: 3,
  SANDBOX_ONLY: 4,
};

export interface ToolDescriptor {
  tier: ToolTier;
  description: string;
}

export const TOOL_REGISTRY: Record<string, ToolDescriptor> = {
  'resolver.decompose': { tier: 'EXTERNAL_READ', description: 'Decompose a founder goal into a skill plan (model call).' },
  'resolver.execute_skill': { tier: 'EXTERNAL_READ', description: 'Execute one markdown skill through the model gateway.' },
  'resolver.aggregate': { tier: 'EXTERNAL_READ', description: 'Aggregate executed skill outputs into a resolution (model call).' },
  'agent.invoke': { tier: 'EXTERNAL_READ', description: 'Invoke an orchestrator agent method (model call).' },
  'decision.analyze': { tier: 'EXTERNAL_READ', description: 'Analyze a founder question against cited evidence (model call).' },
  'brain.remember': { tier: 'WRITE_LOCAL', description: 'Persist a cited memory record.' },
  'brain.correct': { tier: 'WRITE_LOCAL', description: 'Correct/upsert a memory record in place.' },
  'brain.search': { tier: 'READ', description: 'Search tenant-scoped memories.' },
  'vault.propose': { tier: 'WRITE_LOCAL', description: 'Create a pending consequential-action request (proposal only).' },
  'vault.sign': { tier: 'CONSEQUENTIAL', description: 'Cryptographically approve a consequential action.' },
  'vault.execute': { tier: 'CONSEQUENTIAL', description: 'Hand an approved action to a settlement adapter.' },
  'vault.confirm': { tier: 'CONSEQUENTIAL', description: 'Attest external settlement and write the transaction reference.' },
  'byok.set': { tier: 'CONSEQUENTIAL', description: 'Store a provider API key (encrypted).' },
  'byok.remove': { tier: 'CONSEQUENTIAL', description: 'Delete a provider API key.' },
  'delegate.run': { tier: 'WRITE_LOCAL', description: 'Spawn a correlated child run and await its result (policy clamped to parent).' },
  'supervisor.collect': { tier: 'WRITE_LOCAL', description: 'Fold delegated child outputs into a cited synthesis.' },
  'sandbox.exec': { tier: 'SANDBOX_ONLY', description: 'Run untrusted code in a permission-isolated child process (simulated-unverified).' },
};

export function resolveTaskTier(taskKind: string): ToolTier {
  return TOOL_REGISTRY[taskKind]?.tier ?? 'WRITE_LOCAL';
}

/** Standard agentic work: read, write locally, call models. Nothing consequential. */
export function defaultRunPolicy(): RunPolicy {
  return { allowedTiers: ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ'] };
}

export class ToolPermissionError extends Error {
  constructor(taskKind: string, tier: ToolTier, granted: ToolTier[]) {
    super(`Task '${taskKind}' requires ${tier} permission — run policy grants [${granted.join(', ')}]. CONSEQUENTIAL tasks need vault approval.`);
    this.name = 'ToolPermissionError';
  }
}
