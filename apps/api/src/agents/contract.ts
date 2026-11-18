/**
 * AgentContract — the uniform descriptor every Consul agent is wrapped in.
 *
 * Phase 1 scope: metadata + policy declaration for existing agents. The
 * runtime reads `executionPolicy`/`budget`; `tools`/`memoryScopes` become
 * enforced boundaries when the ToolRegistry (Phase 3) and Brain (Phase 2)
 * land. Declaring them now means agents can't quietly exceed scope later.
 */

export type AgentRole =
  | 'ANALYST'
  | 'RESOLVER'
  | 'COFOUNDER'
  | 'SCORER'
  | 'MATCHER'
  | 'VAULT'
  | 'VALIDATOR'
  | 'CAPTABLE'
  | 'COVENANTS'
  | 'DATAROOM'
  | 'ESCROW'
  | 'REGULATORY'
  | 'INVESTOR'
  | 'VERTICALS';

export type AutonomyLevel = 'ASK' | 'PLAN' | 'EXECUTE' | 'AUTONOMOUS';

export interface AgentContract {
  /** Stable versioned id, e.g. "resolver@3" */
  id: string;
  role: AgentRole;
  capabilities: string[];
  /** Tool names this agent may invoke — enforced by runtime/tool registry. */
  tools: string[];
  /** Brain partitions it may read/write — enforced when Brain lands. */
  memoryScopes: ('org' | 'project' | 'agent' | 'user')[];
  modelPolicy: {
    preferredProvider: string;
    fallbackChain: string[];
    maxTokensPerRun: number;
  };
  executionPolicy: {
    autonomy: AutonomyLevel;
    requiresApprovalAbove: 'LOW' | 'MEDIUM' | 'HIGH';
    timeoutMs: number;
    maxRetries: number;
  };
  budget: { maxTokensPerRun: number; maxCostUsdPerDay: number };
  version: string;
}

const DEFAULT_MODEL_POLICY: AgentContract['modelPolicy'] = {
  preferredProvider: 'simulation',
  fallbackChain: ['nvidia', 'gemini', 'simulation'],
  maxTokensPerRun: 8000,
};

const DEFAULT_EXECUTION: AgentContract['executionPolicy'] = {
  autonomy: 'EXECUTE',
  requiresApprovalAbove: 'MEDIUM',
  timeoutMs: 120_000,
  maxRetries: 1,
};

const DEFAULT_BUDGET: AgentContract['budget'] = {
  maxTokensPerRun: 8000,
  maxCostUsdPerDay: 5,
};

function contract(
  id: string,
  role: AgentRole,
  overrides: Partial<Omit<AgentContract, 'id' | 'role'>> & { capabilities: string[] }
): AgentContract {
  return {
    id,
    role,
    capabilities: overrides.capabilities,
    tools: overrides.tools ?? [],
    memoryScopes: overrides.memoryScopes ?? ['org'],
    modelPolicy: { ...DEFAULT_MODEL_POLICY, ...overrides.modelPolicy },
    executionPolicy: { ...DEFAULT_EXECUTION, ...overrides.executionPolicy },
    budget: { ...DEFAULT_BUDGET, ...overrides.budget },
    version: overrides.version ?? '1.0.0',
  };
}

export const agentContracts: Record<string, AgentContract> = {
  resolver: contract('resolver@1', 'RESOLVER', {
    capabilities: ['goal-decomposition', 'skill-assignment', 'executive-briefing'],
    tools: ['markdown-skill-read'],
    executionPolicy: { ...DEFAULT_EXECUTION, autonomy: 'PLAN' },
  }),
  cofounder: contract('cofounder@1', 'COFOUNDER', {
    capabilities: ['proposal-evaluation', 'red-team', 'standup-review', 'decision-records'],
    executionPolicy: { ...DEFAULT_EXECUTION, autonomy: 'ASK' },
  }),
  scorer: contract('scorer@1', 'SCORER', {
    capabilities: ['application-scoring'],
  }),
  matcher: contract('matcher@1', 'MATCHER', {
    capabilities: ['mentor-matching', 'investor-matching'],
  }),
  vault: contract('vault@1', 'VAULT', {
    capabilities: ['approval-lifecycle', 'signature-ledger'],
    executionPolicy: { ...DEFAULT_EXECUTION, autonomy: 'ASK', requiresApprovalAbove: 'LOW' },
  }),
  analyst: contract('analyst@1', 'ANALYST', {
    capabilities: ['cohort-analysis', 'metrics'],
  }),
};
