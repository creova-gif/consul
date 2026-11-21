import { ExecutionMode, RunPolicy, ToolTier } from './types.js';
import { defaultRunPolicy } from './tool-registry.js';

/**
 * Execution modes — a mode is an executionPolicy preset + tool scope +
 * prompt assembly. It is NOT a new agent (Phase 4 roadmap item).
 *
 * Tier ceilings per mode:
 *   ask      — answer from what's here; model calls allowed, no side effects
 *   research — gather + cite; same ceiling as ask, evidence-oriented prompt
 *   plan     — produce plans/proposals; consequential actions only as proposals
 *   execute  — ceiling rises to CONSEQUENTIAL, but only when the run carries
 *              a vault grant (policy.approvedVia). Without the grant the
 *              ceiling is identical to plan — the preset is a ceiling, the
 *              vault approval is the authority. SANDBOX_ONLY is granted by
 *              no mode — code execution is an explicit per-run policy opt-in
 *              (allowedTiers includes it at submit time), never implicit.
 */
export interface ModePreset {
  mode: ExecutionMode;
  label: string;
  description: string;
  /** Tier ceiling when no vault approval is attached. */
  allowedTiers: ToolTier[];
  /** Extra tier granted to `execute` runs carrying policy.approvedVia. */
  approvalTier?: ToolTier;
  promptDirectives: string[];
}

const BASE_TIERS: ToolTier[] = ['READ', 'WRITE_LOCAL', 'EXTERNAL_READ'];

export const MODE_PRESETS: Record<ExecutionMode, ModePreset> = {
  ask: {
    mode: 'ask',
    label: 'Ask',
    description: 'Answer directly from available context and memory.',
    allowedTiers: BASE_TIERS,
    promptDirectives: [
      'MODE: ASK. Answer the founder directly and concisely.',
      'Prefer recalling existing knowledge over generating new plans.',
      'Keep the decomposition minimal — only the skills needed to answer.',
    ],
  },
  research: {
    mode: 'research',
    label: 'Research',
    description: 'Gather evidence across skills and cite sources.',
    allowedTiers: BASE_TIERS,
    promptDirectives: [
      'MODE: RESEARCH. Prioritize evidence gathering and source citation.',
      'Every material claim should trace to a skill output or memory record.',
    ],
  },
  plan: {
    mode: 'plan',
    label: 'Plan',
    description: 'Produce a structured plan; consequential steps as proposals only.',
    allowedTiers: BASE_TIERS,
    promptDirectives: [
      'MODE: PLAN. Produce an ordered, dependency-aware execution plan.',
      'Consequential actions (spend, external mutation) must be expressed as proposals awaiting approval — never as completed work.',
    ],
  },
  execute: {
    mode: 'execute',
    label: 'Execute',
    description: 'Carry out approved work; consequential steps need a vault grant.',
    allowedTiers: BASE_TIERS,
    approvalTier: 'CONSEQUENTIAL',
    promptDirectives: [
      'MODE: EXECUTE. Bias toward concrete deliverables over analysis.',
      'Consequential actions still require an attached approval grant — propose them, do not perform them.',
    ],
  },
};

export const EXECUTION_MODES = Object.keys(MODE_PRESETS) as ExecutionMode[];

export function isExecutionMode(value: unknown): value is ExecutionMode {
  return typeof value === 'string' && value in MODE_PRESETS;
}

/**
 * Resolve a mode to the run's effective policy. `execute` adds the
 * CONSEQUENTIAL ceiling ONLY when a vault grant is attached — callers pass
 * `approvedVia` when submitting a run authorized by an approved action.
 */
export function resolveModePolicy(mode: ExecutionMode, approvedVia?: string): RunPolicy {
  const preset = MODE_PRESETS[mode];
  const tiers = [...preset.allowedTiers];
  if (preset.approvalTier && approvedVia && !tiers.includes(preset.approvalTier)) {
    tiers.push(preset.approvalTier);
  }
  return { allowedTiers: tiers, approvedVia };
}

/** Default mode for runs that don't declare one — preserves today's behavior. */
export function defaultMode(): RunPolicy {
  return defaultRunPolicy();
}
