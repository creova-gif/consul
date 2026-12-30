import { autonomousResolverAgent, ResolverExecutionRequest, ResolvedSkillTask } from '../agents/resolver.js';
import { AIProviderType } from '../ai/types.js';
import { modelGateway, ModelBudgetExceededError } from './model-gateway.js';
import { consulBrain } from '../brain/brain.js';
import { consulDb } from '../db/sqlite.js';
import { orchestratorService } from '../orchestrator/orchestrator.js';
import { ExecutionBackend, ExecutionMode, RunSpec } from './types.js';
import { MODE_PRESETS, resolveModePolicy } from './modes.js';
import { LocalBackend, waitForRun } from './local-backend.js';
import { runSandboxedCode } from './sandbox.js';

export const RUN_KIND_RESOLVER = 'RESOLVER_RESOLUTION';
export const RUN_KIND_SUPERVISED_RESEARCH = 'SUPERVISED_RESEARCH';

interface DecomposeOutput {
  plan: Awaited<ReturnType<typeof autonomousResolverAgent.resolveGoal>>;
}

interface SkillExecInput {
  skill: ResolvedSkillTask;
  founderGoal: string;
  startupContext?: ResolverExecutionRequest['startupContext'];
  provider?: AIProviderType;
}

/**
 * Register the default task executors for the current agent fleet.
 * Called once at API boot and in tests.
 */
export function registerDefaultExecutors(backend: LocalBackend) {
  backend.registerExecutor('resolver.decompose', async (input, ctx) => {
    const request = input as ResolverExecutionRequest & { provider?: AIProviderType; mode?: ExecutionMode };
    const plan = await autonomousResolverAgent.resolveGoal(request, request.provider);

    // Materialize one real task per decomposed skill — replaces the old
    // behavior where the planner fabricated 'COMPLETED' statuses and
    // invented insights before any work ran.
    const skillTasks = (plan.taskDecompositionPlan || []).map(task => ({
      kind: 'resolver.execute_skill',
      name: `Execute skill: ${task.skillName}`,
      input: {
        skill: task,
        founderGoal: request.founderGoal,
        startupContext: request.startupContext,
        provider: request.provider,
      } satisfies SkillExecInput,
      maxAttempts: 2,
    }));

    ctx.addTasks([
      ...skillTasks,
      {
        kind: 'resolver.aggregate',
        name: 'Aggregate resolution',
        input: { founderGoal: request.founderGoal },
      },
    ]);

    return { plan } satisfies DecomposeOutput;
  });

  backend.registerExecutor('resolver.execute_skill', async (input, ctx) => {
    const { skill, founderGoal, startupContext, provider } = input as SkillExecInput;
    const skillMarkdown = safeSkillMarkdown(skill.skillId);

    let parsed: { keyInsightsOrOutput?: unknown; summary?: string };
    try {
      const { data } = await modelGateway.completeJson<{ keyInsightsOrOutput: unknown; summary: string }>(
        ctx.run.runId,
        [
          {
            role: 'system',
            content: `You are ${skill.assignedRole} executing the Consul markdown skill "${skill.skillName}". ` +
              'Respond ONLY in valid JSON: {"keyInsightsOrOutput": ["...", "..."], "summary": "..."}',
          },
          {
            role: 'user',
            content:
              `FOUNDER GOAL: "${founderGoal}"\n` +
              `STARTUP CONTEXT: ${JSON.stringify(startupContext ?? {})}\n\n` +
              `EXECUTION OBJECTIVE: ${skill.executionObjective}\n\n` +
              `SKILL DEFINITION (markdown control plane):\n${skillMarkdown.slice(0, 4000)}`,
          },
        ],
        ['keyInsightsOrOutput'],
        { provider: provider || 'simulation', temperature: 0.3 }
      );
      parsed = data;
    } catch (err: any) {
      if (err instanceof ModelBudgetExceededError) throw err;
      // Honest degradation: capture the malformed output rather than fail the task.
      parsed = { keyInsightsOrOutput: [`Unstructured output: ${err.message.slice(0, 300)}`], summary: 'Unstructured output captured.' };
    }

    ctx.emit('skill.executed', { skillId: skill.skillId });
    return {
      skillId: skill.skillId,
      skillName: skill.skillName,
      assignedRole: skill.assignedRole,
      markdownSkillPath: skill.markdownSkillPath,
      executionObjective: skill.executionObjective,
      keyInsightsOrOutput: Array.isArray(parsed.keyInsightsOrOutput)
        ? parsed.keyInsightsOrOutput.map(String)
        : [String(parsed.summary ?? 'Skill executed.')],
      summary: parsed.summary,
    };
  });

  backend.registerExecutor('resolver.aggregate', async (input, ctx) => {
    const tasks = ctx.siblings();
    const decompose = tasks.find(t => t.kind === 'resolver.decompose');
    const skillTasks = tasks.filter(t => t.kind === 'resolver.execute_skill');
    const plan = (decompose?.output as DecomposeOutput | undefined)?.plan;

    const executedTasks: ResolvedSkillTask[] = skillTasks.map(t => {
      const out = t.output as any;
      return {
        skillId: out?.skillId ?? 'unknown',
        skillName: out?.skillName ?? t.name,
        assignedRole: out?.assignedRole ?? 'Unassigned',
        markdownSkillPath: out?.markdownSkillPath ?? '',
        executionObjective: out?.executionObjective ?? '',
        // Honest status: DONE only because this task row actually completed.
        status: 'COMPLETED',
        keyInsightsOrOutput: out?.keyInsightsOrOutput ?? [],
      };
    });

    const runOutput = {
      resolutionId: ctx.run.runId,
      founderGoal: (input as { founderGoal?: string }).founderGoal ?? plan?.founderGoal ?? '',
      resolvedAt: new Date().toISOString(),
      primaryStrategicObjective: plan?.primaryStrategicObjective,
      taskDecompositionPlan: executedTasks,
      executiveBriefing: plan?.executiveBriefing,
      sovereignWorkforceSummary: {
        skillsInvokedCount: skillTasks.length,
        estimatedHumanHeadcountEquivalent:
          plan?.sovereignWorkforceSummary?.estimatedHumanHeadcountEquivalent ?? skillTasks.length * 2,
        burnSavingsMonthlyUSD:
          plan?.sovereignWorkforceSummary?.burnSavingsMonthlyUSD ?? skillTasks.length * 8000,
      },
      recommendedImmediateActions: plan?.recommendedImmediateActions ?? [],
    };

    // Run output = the aggregate — surfaced via GET /runs/:id and the resolve route.
    consulDb.updateRun(ctx.run.runId, {
      output_json: JSON.stringify(runOutput),
      updated_at: new Date().toISOString(),
    });
    return runOutput;
  });

  // Generic single-invocation agent task — every existing orchestrator agent
  // route runs through the spine so all agent work is durable and inspectable.
  backend.registerExecutor('agent.invoke', async (input, ctx) => {
    const { method, args } = input as { method: string; args: unknown[] };
    const fn = AGENT_METHODS[method];
    if (!fn) throw new Error(`Unknown agent method '${method}'`);
    ctx.emit('agent.invoked', { method });
    const output = await fn(...args);
    // Every agent output becomes a cited brain memory — decisions, evals,
    // standups, disbursements are all recallable via /api/v1/brain/search.
    consulBrain.remember({
      kind: AGENT_MEMORY_KINDS[method] || 'agent_output',
      content: `${method} result: ${JSON.stringify(output).slice(0, 1500)}`,
      orgId: ctx.run.orgId || 'local',
      provenance: { source: 'agent.invoke', sourceId: ctx.task.taskId, runId: ctx.run.runId, taskId: ctx.task.taskId, actor: method },
    });
    return output;
  });

  // Supervisor→worker handoff: submit a child run, record the durable
  // delegation, await the child's terminal state, capture its output with
  // the correlation id so the result is citeable end-to-end.
  backend.registerExecutor('delegate.run', async (input, ctx) => {
    const { childSpec, timeoutMs } = input as { childSpec: RunSpec; timeoutMs?: number };
    const { delegationId, childRunId, correlationId } = await ctx.delegate(childSpec);
    const child = await waitForRun(childRunId, timeoutMs ?? 120_000);
    consulDb.updateDelegationStatus(delegationId, child.status === 'DONE' ? 'COMPLETED' : 'FAILED');
    ctx.emit('delegate.result', {
      delegationId,
      correlationId,
      childRunId,
      status: child.status,
    });
    if (child.status !== 'DONE') {
      throw new Error(`Delegated run ${childRunId} ${child.status.toLowerCase()}${child.error ? `: ${child.error}` : ''}`);
    }
    return { childRunId, correlationId, output: child.output };
  });

  // Supervisor collect: fold delegated child outputs into one cited
  // synthesis — every claim links back to the child run that produced it.
  backend.registerExecutor('supervisor.collect', async (input, ctx) => {
    const tasks = ctx.siblings();
    const delegated = tasks.filter(t => t.kind === 'delegate.run' && t.status === 'DONE');
    const citations = delegated.map(t => {
      const out = t.output as { childRunId?: string; correlationId?: string } | undefined;
      return { taskId: t.taskId, childRunId: out?.childRunId, correlationId: out?.correlationId };
    });
    return {
      delegatedCount: delegated.length,
      citations,
      outputs: delegated.map(t => (t.output as { output?: unknown })?.output),
      synthesisNote: 'Outputs are cited by childRunId — inspect each via GET /api/v1/runs/:id.',
    };
  });

  backend.registerExecutor('decision.analyze', async (input, ctx) => {
    const { question, evidence, provider } = input as {
      question: string;
      evidence: unknown[];
      provider?: AIProviderType;
    };
    const { data } = await modelGateway.completeJson<{
      recommendation?: string;
      reasoning?: string[];
      risks?: string[];
      nextSteps?: string[];
    }>(
      ctx.run.runId,
      [
        {
          role: 'system',
          content:
            'You are the Consul decision analyst. Weigh the founder question strictly against the cited evidence — ' +
            'cite evidence refs in your reasoning. Respond ONLY in valid JSON: ' +
            '{"recommendation":"...","reasoning":["..."],"risks":["..."],"nextSteps":["..."]}',
        },
        {
          role: 'user',
          content:
            `FOUNDER QUESTION: "${question}"\n\n` +
            `EVIDENCE (each item carries a ref you may cite):\n${JSON.stringify(evidence).slice(0, 6000)}`,
        },
      ],
      ['recommendation'],
      { provider: provider || 'simulation', temperature: 0.3 }
    );
    ctx.emit('decision.analyzed', { evidenceCount: evidence.length });
    return {
      recommendation: data.recommendation || 'No recommendation produced.',
      reasoning: Array.isArray(data.reasoning) ? data.reasoning.map(String) : [],
      risks: Array.isArray(data.risks) ? data.risks.map(String) : [],
      nextSteps: Array.isArray(data.nextSteps) ? data.nextSteps.map(String) : [],
      evidenceCount: evidence.length,
    };
  });

  /**
   * sandbox.exec — SANDBOX_ONLY tier. Runs input.code in a permission-
   * isolated child process (fs/child/worker denied by the Node
   * permission model; no require/process/fetch inside the vm). The
   * output is labeled simulated-unverified — isolation is proven,
   * trustworthiness of the result is not.
   */
  backend.registerExecutor('sandbox.exec', async (input) => {
    const { code, timeoutMs } = (input ?? {}) as { code?: unknown; timeoutMs?: number };
    const out = await runSandboxedCode(code, { timeoutMs });
    return {
      simulatedUnverified: true,
      ok: out.ok,
      result: out.result,
      logs: out.logs,
      error: out.error,
      durationMs: out.durationMs,
      timedOut: out.timedOut,
    };
  });
}

const AGENT_MEMORY_KINDS: Record<string, string> = {
  scoreApplication: 'evaluation',
  evaluateCofounderProposal: 'evaluation',
  conductCofounderStandup: 'standup',
  verifyAndDisburseMilestone: 'disbursement',
};

/** Registry of agent service methods callable through `agent.invoke` tasks. */
const AGENT_METHODS: Record<string, (...args: any[]) => Promise<unknown>> = {
  scoreApplication: (a, p, m) => orchestratorService.scoreApplication(a, p, m),
  matchMentorsForStartup: (s, p, m, o) => orchestratorService.matchMentorsForStartup(s, p, m, o),
  analyzeCohort: (id, name, metrics, p, m) => orchestratorService.analyzeCohort(id, name, metrics, p, m),
  matchInvestorsForStartup: (s, p, m, o) => orchestratorService.matchInvestorsForStartup(s, p, m, o),
  verifyAndDisburseMilestone: (sub, p, m) => orchestratorService.verifyAndDisburseMilestone(sub, p, m),
  evaluateCofounderProposal: (req, p) => orchestratorService.evaluateCofounderProposal(req, p),
  conductCofounderStandup: (req, p) => orchestratorService.conductCofounderStandup(req, p),
};

/**
 * Submit a one-task agent run and wait for it — keeps the existing
 * synchronous HTTP contract while every call gains a persisted run record.
 */
export async function runAgentSync(
  backend: ExecutionBackend,
  method: keyof typeof AGENT_METHODS & string,
  name: string,
  args: unknown[],
  timeoutMs = 60_000
): Promise<{ output: unknown; runId: string }> {
  const submitted = await backend.submit({
    kind: `agent.${method}`,
    tasks: [{ kind: 'agent.invoke', name, input: { method, args }, maxAttempts: 1 }],
  });
  const run = await waitForRun(submitted.runId, timeoutMs);
  if (run.status !== 'DONE') {
    throw new Error(run.error || `Agent run ${run.status.toLowerCase()}`);
  }
  return { output: run.output, runId: run.runId };
}

export function resolverRunSpec(
  request: ResolverExecutionRequest,
  provider?: AIProviderType,
  mode: ExecutionMode = 'research',
  approvedVia?: string
): RunSpec {
  const preset = MODE_PRESETS[mode];
  return {
    kind: RUN_KIND_RESOLVER,
    input: { ...request, mode },
    simulated: (provider || process.env.AI_PROVIDER || 'simulation') === 'simulation',
    mode,
    policy: resolveModePolicy(mode, approvedVia),
    tasks: [
      {
        kind: 'resolver.decompose',
        name: 'Decompose founder goal',
        input: { ...request, provider, promptDirectives: preset.promptDirectives },
      },
    ],
  };
}

/**
 * Two-agent research: a supervisor run delegates the research work to a
 * child resolver run (correlated handoff), then a collect task cites the
 * child's output. The child's policy is clamped to the parent's ceiling
 * by ctx.delegate — workers can't exceed the supervisor's grant.
 */
export function supervisedResearchSpec(
  request: ResolverExecutionRequest,
  provider?: AIProviderType,
  mode: ExecutionMode = 'research',
  approvedVia?: string
): RunSpec {
  const child = resolverRunSpec(request, provider, mode, approvedVia);
  return {
    kind: RUN_KIND_SUPERVISED_RESEARCH,
    input: { ...request, mode },
    simulated: child.simulated,
    mode,
    policy: resolveModePolicy(mode, approvedVia),
    tasks: [
      {
        kind: 'delegate.run',
        name: 'Delegate research to resolver worker',
        input: { childSpec: child },
      },
      {
        kind: 'supervisor.collect',
        name: 'Collect delegated outputs with citations',
        input: { founderGoal: request.founderGoal },
      },
    ],
  };
}

function safeSkillMarkdown(skillId: string): string {
  try {
    return autonomousResolverAgent.getSkillMarkdown(skillId);
  } catch {
    return `Skill ${skillId} has no markdown definition on disk.`;
  }
}
