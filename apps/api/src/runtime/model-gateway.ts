import { aiProviderService } from '../ai/provider.js';
import { AICompletionOptions, AICompletionResult, AIMessage } from '../ai/types.js';

const MAX_CALLS_PER_RUN = Number(process.env.CONSUL_MODEL_MAX_CALLS_PER_RUN || 50);

export class ModelBudgetExceededError extends Error {
  constructor(runId: string, calls: number) {
    super(`Model budget exceeded for run ${runId}: ${calls} calls (limit ${MAX_CALLS_PER_RUN})`);
    this.name = 'ModelBudgetExceededError';
  }
}

/**
 * Policy layer in front of aiProviderService: per-run call budgets,
 * provider→simulation fallback when a live provider fails, and validated
 * JSON output. Local-first: budgets are per-process counters; a shared
 * store is required once execution fans out across workers.
 */
export class ModelGateway {
  private callsByRun = new Map<string, number>();

  async complete(
    runId: string,
    messages: AIMessage[],
    options: AICompletionOptions = {}
  ): Promise<AICompletionResult & { fellBackToSimulation?: boolean }> {
    const calls = (this.callsByRun.get(runId) || 0) + 1;
    if (calls > MAX_CALLS_PER_RUN) throw new ModelBudgetExceededError(runId, calls - 1);
    this.callsByRun.set(runId, calls);

    const provider = options.provider || 'simulation';
    try {
      return await aiProviderService.complete(messages, options);
    } catch (err: any) {
      if (provider === 'simulation') throw err;
      console.warn(
        `[ModelGateway] Provider '${provider}' failed for run ${runId} (${err.message}); ` +
        'falling back to simulation — result will be degraded, not fabricated.'
      );
      const fallback = await aiProviderService.complete(messages, { ...options, provider: 'simulation' });
      return { ...fallback, fellBackToSimulation: true };
    }
  }

  /**
   * Complete expecting JSON; throws on unparseable output or when any
   * required key is missing — structured-output validation without a zod dep.
   */
  async completeJson<T extends Record<string, unknown>>(
    runId: string,
    messages: AIMessage[],
    requiredKeys: (keyof T & string)[],
    options: AICompletionOptions = {}
  ): Promise<{ data: T; raw: AICompletionResult; fellBackToSimulation?: boolean }> {
    const result = await this.complete(runId, messages, { ...options, responseFormat: 'json' });
    let parsed: unknown;
    try {
      parsed = JSON.parse(result.text);
    } catch {
      throw new Error(`Model returned non-JSON output for run ${runId}: ${result.text.slice(0, 200)}`);
    }
    const missing = requiredKeys.filter(k => !(k in (parsed as object)));
    if (missing.length) {
      throw new Error(`Model output missing required keys ${missing.join(', ')} for run ${runId}`);
    }
    return { data: parsed as T, raw: result, fellBackToSimulation: result.fellBackToSimulation };
  }

  clearRun(runId: string) {
    this.callsByRun.delete(runId);
  }
}

export const modelGateway = new ModelGateway();
