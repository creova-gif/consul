import { AICompletionOptions, AICompletionResult, AIMessage, AIProviderType } from './types.js';
import { consulDb } from '../db/sqlite.js';
import { providerEgressFetch } from '../runtime/egress.js';

export class AIProviderService {
  private defaultProvider: AIProviderType;
  private runtimeKeys: Record<string, string> = {};
  private orgRuntimeKeys: Record<string, string> = {};

  constructor() {
    const configured = (process.env.AI_PROVIDER || 'simulation').toLowerCase() as AIProviderType;
    this.defaultProvider = ['nvidia', 'gemini', 'claude', 'openai', 'ollama', 'managed', 'simulation'].includes(configured)
      ? configured
      : 'simulation';
    this.loadPersistedKeys();
  }

  /** BYOK keys survive restarts: decrypt persisted keys into the runtime map. */
  private loadPersistedKeys() {
    for (const provider of ['anthropic', 'claude', 'openai', 'gemini', 'nvidia', 'ollama', 'claude_subscription', 'chatgpt_subscription']) {
      const key = consulDb.getByokKey(provider);
      if (key) this.runtimeKeys[provider] = key;
    }
    for (const k of consulDb.listOrgByokKeys()) {
      this.orgRuntimeKeys[`${k.orgId}:${k.provider}`] = k.apiKey;
    }
  }

  setRuntimeKey(provider: string, apiKey: string, orgId?: string) {
    const p = provider.toLowerCase();
    if (orgId) {
      this.orgRuntimeKeys[`${orgId}:${p}`] = apiKey;
      consulDb.setOrgByokKey(orgId, p, apiKey);
    } else {
      this.runtimeKeys[p] = apiKey;
      consulDb.setByokKey(p, apiKey);
    }
    consulDb.appendAuditEvent('byok.set', { provider: p, orgId: orgId ?? null });
  }

  removeRuntimeKey(provider: string, orgId?: string) {
    const p = provider.toLowerCase();
    let removed: boolean;
    if (orgId) {
      delete this.orgRuntimeKeys[`${orgId}:${p}`];
      removed = consulDb.removeOrgByokKey(orgId, p);
    } else {
      delete this.runtimeKeys[p];
      removed = consulDb.removeByokKey(p);
    }
    consulDb.appendAuditEvent('byok.remove', { provider: p, orgId: orgId ?? null, removed });
    return removed;
  }

  getByokStatus(orgId?: string) {
    return orgId ? consulDb.getOrgByokStatus(orgId) : consulDb.getByokStatus();
  }

  /** Which provider would actually serve completions for this org right now. */
  activeProviderFor(orgId: string): AIProviderType {
    return this.resolveProvider(this.defaultProvider, orgId);
  }

  /** Org key → global/instance key → env var, per provider (claude/anthropic aliased). */
  private keyFor(orgId: string, provider: string): string | undefined {
    const aliases = provider === 'claude' ? ['claude', 'anthropic'] : [provider];
    for (const p of aliases) {
      const org = this.orgRuntimeKeys[`${orgId}:${p}`];
      if (org) return org;
    }
    for (const p of aliases) {
      const global = this.runtimeKeys[p];
      if (global) return global;
    }
    return undefined;
  }

  private envKeyFor(provider: string): string | undefined {
    switch (provider) {
      case 'nvidia': return process.env.NVIDIA_API_KEY;
      case 'gemini': return process.env.GEMINI_API_KEY;
      case 'claude': case 'anthropic': return process.env.ANTHROPIC_API_KEY;
      case 'openai': return process.env.OPENAI_API_KEY;
      case 'ollama': return process.env.OLLAMA_API_KEY;
      default: return undefined;
    }
  }

  /**
   * Managed inference (Pro plan): operator-hosted upstream paid for by the
   * org's monthly credit allowance. Uses the instance's global keys — never
   * the org's BYOK keys — and meters spend against `managed_cost_usd`.
   */
  private managedUpstream(): 'nvidia' | 'gemini' | 'claude' | 'openai' | 'ollama' {
    const forced = (process.env.MANAGED_UPSTREAM || '').toLowerCase();
    if (['nvidia', 'gemini', 'claude', 'openai', 'ollama'].includes(forced)) {
      return forced as 'nvidia' | 'gemini' | 'claude' | 'openai' | 'ollama';
    }
    for (const p of ['nvidia', 'openai', 'gemini', 'claude'] as const) {
      if (this.envKeyFor(p) || this.runtimeKeys[p] || (p === 'claude' && this.runtimeKeys['anthropic'])) return p;
    }
    return 'ollama';
  }

  /** Operator-side credentials only — org BYOK keys must not serve managed calls. */
  private managedUpstreamConfigured(): boolean {
    const up = this.managedUpstream();
    if (up === 'ollama') return true; // keyless local upstream
    return !!(this.envKeyFor(up) || this.runtimeKeys[up] || (up === 'claude' && this.runtimeKeys['anthropic']));
  }

  private managedEntitled(orgId: string): boolean {
    return consulDb.managedCredits(orgId).entitled;
  }

  /**
   * LLM subscription credentials (Claude Pro/Max OAuth token, ChatGPT/Codex
   * OAuth token) stored encrypted alongside BYOK keys under
   * `<kind>_subscription`. Returns the parsed credential or null.
   */
  private subscriptionCredential(orgId: string, kind: 'claude' | 'chatgpt'): { token: string; accountId?: string } | null {
    const provider = kind === 'claude' ? 'claude_subscription' : 'chatgpt_subscription';
    const raw = this.keyFor(orgId, provider);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.token === 'string' && parsed.token) {
        return { token: parsed.token, accountId: typeof parsed.accountId === 'string' ? parsed.accountId : undefined };
      }
    } catch { /* plain-token legacy format */ }
    return { token: raw };
  }

  private providerUsable(provider: AIProviderType, orgId: string): boolean {
    if (provider === 'managed') {
      // Explicit requests stay "usable" even at zero credits so callManaged
      // can raise the honest exhaustion error instead of silently simulating.
      return this.managedEntitled(orgId) && this.managedUpstreamConfigured();
    }
    if (provider === 'ollama') {
      // Ollama is keyless — "configured" means a base URL was supplied or the default is assumed reachable.
      return !!(this.keyFor(orgId, 'ollama') || process.env.OLLAMA_BASE_URL || process.env.OLLAMA_API_KEY);
    }
    const subProvider = provider === 'claude' ? 'claude_subscription' : provider === 'openai' ? 'chatgpt_subscription' : null;
    return !!(this.keyFor(orgId, provider) || (subProvider && this.keyFor(orgId, subProvider)) || this.envKeyFor(provider));
  }

  /**
   * Effective provider for a completion: an explicitly requested provider wins
   * when usable; otherwise the first configured BYOK/env provider is picked so
   * per-org keys actually activate agents; managed inference (Pro credits) is
   * the next fallback; 'simulation' remains the floor.
   */
  private resolveProvider(requested: AIProviderType | undefined, orgId: string): AIProviderType {
    if (requested === 'managed') {
      // Entitled → serve (callManaged raises honest errors on exhaustion).
      // Not entitled → fall through to BYOK/simulation, never fake managed.
      if (this.managedEntitled(orgId) && this.managedUpstreamConfigured()) return 'managed';
    } else if (requested && requested !== 'simulation' && this.providerUsable(requested, orgId)) {
      return requested;
    }
    for (const p of ['claude', 'openai', 'gemini', 'nvidia', 'ollama'] as AIProviderType[]) {
      if (this.providerUsable(p, orgId)) return p;
    }
    // Managed is a fallback only while credits remain — an exhausted Pro org
    // degrades to simulation rather than erroring every agent run.
    const credits = consulDb.managedCredits(orgId);
    if (credits.entitled && credits.remainingUsd > 0 && this.managedUpstreamConfigured()) return 'managed';
    return 'simulation';
  }

  getTokenTelemetry() {
    return consulDb.getTokenTelemetrySummary();
  }

  async complete(messages: AIMessage[], options: AICompletionOptions = {}): Promise<AICompletionResult> {
    const orgId = options.orgId || 'local';
    // Per-agent budget + token clamp (B30)
    if (options.agentKey) {
      const cfg = consulDb.getAgentConfig(options.agentKey, orgId);
      // Permission matrix (B40): permissions.llm === false denies all model calls.
      if (cfg?.permissions && cfg.permissions.llm === false) {
        throw new Error(`Agent "${options.agentKey}" is not permitted to call the LLM (permissions.llm=false).`);
      }
      if (cfg?.monthlyTokenBudget != null) {
        const used = consulDb.agentMonthlyTokensUsed(options.agentKey, orgId);
        if (used >= cfg.monthlyTokenBudget) {
          throw new Error(`Agent "${options.agentKey}" monthly token budget exhausted (${used}/${cfg.monthlyTokenBudget}). Raise the budget in agent config.`);
        }
      }
      if (cfg?.maxTokensPerRun != null) {
        options = { ...options, maxTokens: Math.min(options.maxTokens ?? cfg.maxTokensPerRun, cfg.maxTokensPerRun) };
      }
    }
    const requestedProvider = options.provider || this.defaultProvider;
    const provider = this.resolveProvider(requestedProvider, orgId);
    // Model names are provider-specific — drop a pinned model when we rerouted to a different provider.
    const callOptions = provider !== requestedProvider ? { ...options, model: undefined } : options;
    let result: AICompletionResult;

    switch (provider) {
      case 'nvidia':
        result = await this.callNvidiaNIM(messages, callOptions);
        break;
      case 'gemini':
        result = await this.callGemini(messages, callOptions);
        break;
      case 'claude':
        result = await this.callClaude(messages, callOptions);
        break;
      case 'openai':
        result = await this.callOpenAI(messages, callOptions);
        break;
      case 'ollama':
        result = await this.callOllama(messages, callOptions);
        break;
      case 'managed':
        result = await this.callManaged(messages, callOptions);
        break;
      case 'simulation':
      default:
        result = await this.callSimulation(messages, callOptions);
        break;
    }

    // Log token spend to local SQLite
    const tokens = result.tokensUsed || 350;
    let costPerToken = 0;
    const rateProvider = result.upstreamProvider ?? result.provider;
    if (rateProvider === 'claude') costPerToken = 0.000003;
    else if (rateProvider === 'gemini') costPerToken = 0.000001;
    else if (rateProvider === 'nvidia') costPerToken = 0.000002;
    else if (rateProvider === 'openai') costPerToken = 0.000002;
    else if (rateProvider === 'managed') costPerToken = 0.000002;
    // Subscription credentials are flat-rate — the user pays their plan, not
    // per-token API prices, so metered cost is honestly zero.
    const costUSD = result.credentialKind === 'subscription' ? 0 : tokens * costPerToken;

    consulDb.logTokenSpend({
      provider: result.provider,
      model: result.model,
      tokensUsed: tokens,
      costUSD,
      orgId: options.orgId,
      agentKey: options.agentKey,
    });

    return result;
  }

  private async callNvidiaNIM(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const apiKey = this.keyFor(options.orgId || 'local', 'nvidia') || process.env.NVIDIA_API_KEY;
    if (!apiKey) {
      console.warn('[AIProvider] NVIDIA_API_KEY not set. Falling back to simulation mode.');
      return this.callSimulation(messages, { ...options, provider: 'simulation' });
    }

    const baseUrl = process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1';
    const model = options.model || process.env.NVIDIA_MODEL || 'meta/llama-3.1-70b-instruct';

    const response = await providerEgressFetch()(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 2048,
        response_format: options.responseFormat === 'json' ? { type: 'json_object' } : undefined,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`NVIDIA NIM API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      provider: 'nvidia',
      model,
      tokensUsed: data.usage?.total_tokens,
    };
  }

  private async callGemini(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const apiKey = this.keyFor(options.orgId || 'local', 'gemini') || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('[AIProvider] GEMINI_API_KEY not set. Falling back to simulation mode.');
      return this.callSimulation(messages, { ...options, provider: 'simulation' });
    }

    const model = options.model || process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    const systemMessage = messages.find(m => m.role === 'system');
    const userAndAssistantMessages = messages.filter(m => m.role !== 'system');

    const contents = userAndAssistantMessages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await providerEgressFetch()(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: systemMessage ? { parts: [{ text: systemMessage.content }] } : undefined,
        generationConfig: {
          temperature: options.temperature ?? 0.2,
          maxOutputTokens: options.maxTokens ?? 2048,
          responseMimeType: options.responseFormat === 'json' ? 'application/json' : 'text/plain',
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return {
      text,
      provider: 'gemini',
      model,
      tokensUsed: data.usageMetadata?.totalTokenCount,
    };
  }

  private async callClaude(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const orgId = options.orgId || 'local';
    const subscription = this.subscriptionCredential(orgId, 'claude');
    if (subscription) {
      return this.callClaudeSubscription(messages, options, subscription.token);
    }
    const apiKey = this.keyFor(orgId, 'claude') || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.warn('[AIProvider] ANTHROPIC_API_KEY not set. Falling back to simulation mode.');
      return this.callSimulation(messages, { ...options, provider: 'simulation' });
    }

    const model = options.model || process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
    const systemMessage = messages.find(m => m.role === 'system');
    const conversationMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const response = await providerEgressFetch()('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        system: systemMessage?.content,
        messages: conversationMessages,
        max_tokens: options.maxTokens ?? 2048,
        temperature: options.temperature ?? 0.2,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Claude API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    const text = data.content?.[0]?.text || '';
    return {
      text,
      provider: 'claude',
      model,
      tokensUsed: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      credentialKind: 'api-key',
    };
  }

  /**
   * Claude Pro/Max subscription inference — OAuth bearer token against the
   * same Messages API, billed to the user's flat-rate plan (no per-token
   * API charge, so telemetry records costUSD=0 upstream in complete()).
   */
  private async callClaudeSubscription(messages: AIMessage[], options: AICompletionOptions, token: string): Promise<AICompletionResult> {
    const model = options.model || process.env.CLAUDE_SUBSCRIPTION_MODEL || 'claude-sonnet-4-5';
    const systemMessage = messages.find(m => m.role === 'system');
    const conversationMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const response = await providerEgressFetch()('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'oauth-2025-04-20',
      },
      body: JSON.stringify({
        model,
        system: systemMessage?.content,
        messages: conversationMessages,
        max_tokens: options.maxTokens ?? 2048,
        temperature: options.temperature ?? 0.2,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Claude subscription error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    return {
      text: data.content?.[0]?.text || '',
      provider: 'claude',
      model,
      tokensUsed: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      credentialKind: 'subscription',
    };
  }

  private async callOpenAI(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const orgId = options.orgId || 'local';
    const chatgpt = this.subscriptionCredential(orgId, 'chatgpt');
    if (chatgpt?.accountId) {
      return this.callChatGPTSubscription(messages, options, chatgpt.token, chatgpt.accountId);
    }
    const apiKey = this.keyFor(orgId, 'openai') || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.warn('[AIProvider] OPENAI_API_KEY not set. Falling back to simulation mode.');
      return this.callSimulation(messages, { ...options, provider: 'simulation' });
    }

    const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = options.model || process.env.OPENAI_MODEL || 'gpt-4o-mini';

    const response = await providerEgressFetch()(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 2048,
        response_format: options.responseFormat === 'json' ? { type: 'json_object' } : undefined,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    return {
      text: data.choices?.[0]?.message?.content || '',
      provider: 'openai',
      model,
      tokensUsed: data.usage?.total_tokens,
      credentialKind: 'api-key',
    };
  }

  /**
   * ChatGPT subscription inference via the Codex backend (Responses API).
   * Requires the OAuth access token AND the chatgpt-account-id header value —
   * both captured when the user connects their subscription.
   */
  private async callChatGPTSubscription(messages: AIMessage[], options: AICompletionOptions, token: string, accountId: string): Promise<AICompletionResult> {
    const model = options.model || process.env.CHATGPT_SUBSCRIPTION_MODEL || 'gpt-5.1-codex';
    const systemMessage = messages.find(m => m.role === 'system');
    const input = messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        type: 'message',
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: [{ type: m.role === 'assistant' ? 'output_text' : 'input_text', text: m.content }],
      }));

    const response = await providerEgressFetch()('https://chatgpt.com/backend-api/codex/responses', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'chatgpt-account-id': accountId,
        'OpenAI-Beta': 'responses=experimental',
        'originator': 'consul',
      },
      body: JSON.stringify({
        model,
        instructions: systemMessage?.content || 'You are a helpful assistant.',
        input,
        store: false,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ChatGPT subscription error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    const message = (data.output || []).find((item: any) => item.type === 'message');
    const text = (message?.content || []).find((c: any) => c.type === 'output_text')?.text
      || (message?.content || []).map((c: any) => c.text || '').join('');
    const usage = data.usage || {};
    return {
      text,
      provider: 'openai',
      model,
      tokensUsed: (usage.total_tokens ?? ((usage.input_tokens || 0) + (usage.output_tokens || 0))) || undefined,
      credentialKind: 'subscription',
    };
  }

  private async callOllama(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const orgId = options.orgId || 'local';
    const stored = this.keyFor(orgId, 'ollama');
    // The "key" field for Ollama stores a base URL (e.g. http://localhost:11434).
    const baseUrl = (stored && stored.startsWith('http') ? stored : process.env.OLLAMA_BASE_URL || 'http://localhost:11434').replace(/\/$/, '');
    const model = options.model || process.env.OLLAMA_MODEL || 'llama3.1';

    const response = await providerEgressFetch()(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.OLLAMA_API_KEY ? { Authorization: `Bearer ${process.env.OLLAMA_API_KEY}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        // Thinking models burn the whole token budget on reasoning before
        // answering; agent loops want direct completions. Opt back in with
        // OLLAMA_THINK=true. (Native /api/chat honors this; /v1 does not.)
        think: process.env.OLLAMA_THINK === 'true',
        stream: false,
        options: {
          temperature: options.temperature ?? 0.2,
          num_predict: options.maxTokens ?? 2048,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Ollama API error (${response.status}): ${errorText}`);
    }

    const data: any = await response.json();
    return {
      text: data.message?.content || '',
      provider: 'ollama',
      model,
      tokensUsed: (data.prompt_eval_count ?? 0) + (data.eval_count ?? 0) || undefined,
    };
  }

  /**
   * Managed inference: serves the call through the operator-configured
   * upstream, billed against the org's monthly credit allowance. The upstream
   * sees a synthetic org id so per-org BYOK keys are never used — managed
   * spend is always the operator's.
   */
  private async callManaged(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const orgId = options.orgId || 'local';
    const credits = consulDb.managedCredits(orgId);
    if (!credits.entitled) {
      throw new Error('Managed inference requires a Pro subscription. Add a model provider key under Integrations, or upgrade on the billing page.');
    }
    if (credits.remainingUsd <= 0) {
      throw new Error(`Managed inference credits exhausted ($${credits.spentUsd.toFixed(2)} of $${credits.creditUsd.toFixed(2)} used this period). Add a BYOK key or wait for the next billing period.`);
    }
    const upstream = this.managedUpstream();
    const delegated = { ...options, orgId: '__managed__' };
    let result: AICompletionResult;
    switch (upstream) {
      case 'nvidia': result = await this.callNvidiaNIM(messages, delegated); break;
      case 'gemini': result = await this.callGemini(messages, delegated); break;
      case 'claude': result = await this.callClaude(messages, delegated); break;
      case 'openai': result = await this.callOpenAI(messages, delegated); break;
      case 'ollama': result = await this.callOllama(messages, delegated); break;
      default: {
        const neverUpstream: never = upstream;
        throw new Error(`Unsupported managed upstream: ${String(neverUpstream)}`);
      }
    }
    return { ...result, provider: 'managed', upstreamProvider: upstream };
  }

  private async callSimulation(messages: AIMessage[], options: AICompletionOptions): Promise<AICompletionResult> {
    const userPrompt = messages.find(m => m.role === 'user')?.content || '';
    const systemPrompt = messages.find(m => m.role === 'system')?.content || '';

    // Smart heuristic simulation based on task context
    if (systemPrompt.includes('Application Scorer') || userPrompt.includes('application')) {
      const simulatedScore = {
        overallScore: 84,
        recommendation: 'ACCEPT_TO_INTERVIEW',
        executiveSummary: 'Strong founder-market fit with clear SDG 8 alignment. Proven initial traction in emerging markets with solvable distribution bottlenecks.',
        rubricBreakdown: {
          problemGrounding: { score: 18, max: 20, rationale: 'Problem is directly anchored in informal workflow chaos (WhatsApp/Excel) in Sub-Saharan Africa and LatAm.' },
          solutionFeasibility: { score: 22, max: 25, rationale: 'Feasible cloud-native architecture combining GCP Cloud Run with lightweight agentic orchestration.' },
          teamCapability: { score: 21, max: 25, rationale: 'Domain-experienced founders with complementary tech and accelerator operations backgrounds.' },
          tractionAndMarket: { score: 14, max: 20, rationale: 'Early pilot partners confirmed, monetization model requires refinement during cohort.' },
          sdgAlignment: { score: 9, max: 10, rationale: 'High contribution to SDG 8 (Decent Work & Economic Growth) by unlocking startup employment potential.' },
        },
        strengths: [
          'High pain-point validation among existing accelerator managers',
          'Modular multi-agent architecture reduces operational headcount',
          'Direct alignment with SDG 8 decent work criteria',
        ],
        risksAndMitigations: [
          { risk: 'Accelerator customer churn between batches', mitigation: 'Offer annual retention tooling and alumni portfolio tracking.' },
          { risk: 'Resistance to replacing WhatsApp workflows', mitigation: 'Deliver WhatsApp bot interface so founders and mentors stay in-chat.' },
        ],
        suggestedInterviewQuestions: [
          'What is your acquisition strategy for mid-tier accelerators outside capital cities?',
          'How do you plan to handle mentor incentive alignment and feedback loops?',
        ],
      };

      return {
        text: JSON.stringify(simulatedScore, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 420,
      };
    }

    // Mentor and investor matching have no canned simulation output: matches
    // must come from the caller's real directory pool (see matcher.ts /
    // investor.ts, which bypass this layer entirely in simulation mode).

    if (systemPrompt.includes('Milestone & Grant Escrow') || userPrompt.includes('Milestone Title')) {
      const simulatedMilestoneAudit = {
        status: 'APPROVED',
        confidenceScore: 92,
        evaluationRationale: 'The startup submitted verifiable proof of 12 newly employed junior software engineers with compliant living-wage employment contracts.',
        sdg8DecentWorkAudit: {
          verifiedJobsCount: 12,
          wageStandardCompliance: 'COMPLIANT',
          impactNotes: 'All 12 jobs pay 35% above regional minimum wage with signed contracts, fully qualifying for SDG 8 grant release.',
        },
      };

      return {
        text: JSON.stringify(simulatedMilestoneAudit, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 360,
      };
    }

    if (systemPrompt.includes('Regulatory') || userPrompt.includes('Expansion Targets')) {
      const isAfrica = userPrompt.includes('Kenya') || userPrompt.includes('Nigeria') || userPrompt.includes('SUB_SAHARAN_AFRICA');

      const simulatedRegResult = {
        complianceReadinessScore: 78,
        regulatoryCategory: 'Fintech & Workforce Intermediary',
        dataLocalizationMandate: {
          requiresLocalDataResidency: isAfrica,
          applicableLaw: isAfrica ? 'Kenya Data Protection Act 2019 / Nigeria NDPR' : 'GDPR / CCPA',
          cloudRunArchitectureRecommendation: 'Use GCP Cloud Run us-central1 with localized in-region Cloud SQL backups and Secret Manager.',
        },
        sandboxRecommendations: [
          {
            jurisdiction: isAfrica ? 'Kenya' : 'United States',
            sandboxName: isAfrica ? 'Central Bank of Kenya (CBK) FinTech Regulatory Sandbox' : 'CFPB FinTech Sandbox',
            eligibilityStatus: 'HIGHLY_ELIGIBLE',
            rationale: 'Permits testing automated payment contracts and cross-border settlement with regulatory oversight.',
          },
        ],
        criticalRequirements: [
          {
            jurisdiction: isAfrica ? 'Kenya' : 'Delaware',
            regulatoryBody: isAfrica ? 'Office of the Data Protection Commissioner (ODPC)' : 'Delaware Division of Corporations',
            requirementTitle: isAfrica ? 'Data Controller & Processor Registration' : 'Delaware C-Corp & 83(b) Filing',
            obligationType: isAfrica ? 'DATA_RESIDENCY' : 'LICENSING',
            urgency: 'BLOCKER_BEFORE_LAUNCH',
            estimatedCostUSD: isAfrica ? 150 : 800,
            estimatedTimelineMonths: 1,
            practicalGuidance: 'File initial registration before public onboarding of customer payment credentials.',
          },
        ],
        crossBorderExpansionRoadmap: [
          'Incorporate local operating entity and file data controller registration.',
          'Apply to Central Bank Sandbox to operate mobile escrow rails.',
          'Harmonize KYC with national digital ID rails (AfCFTA mutual recognition).',
        ],
      };

      return {
        text: JSON.stringify(simulatedRegResult, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 440,
      };
    }

    if (systemPrompt.includes('Validator') || userPrompt.includes('CUSTOMER INTERVIEWS') || userPrompt.includes('Customer Discovery')) {
      const simulatedValidationResult = {
        overallPmfRealityScore: 76,
        urgencyIndex: 82,
        willingnessToPayScore: 71,
        falsePositiveComplimentRisk: 'MODERATE',
        momTestViolations: [
          'Founder asked "Would you use an automated system if we built it?" — hypothetical question yielding polite false positive.',
          'Did not ask how much money was lost during the last system outage/manual error incident.',
        ],
        behavioralEvidence: [
          {
            existingWorkaroundsObserved: [
              'Currently employing 2 full-time clerks managing 14 disparate Excel workbooks',
              'Subscribed to Zapier and manual WhatsApp groups costing $180/month in fragmented tools',
            ],
            currentBudgetSpentUSD: 2400,
            quoteEvidence: 'We spent $2,400 last quarter trying to hire a freelance developer to automate this, but it crashed on weekends.',
          },
        ],
        verticalRiskAnalysis: {
          killerTrapStatus: 'MITIGATED',
          verticalTrapSummary: 'Prospect possesses direct signing authority under $5,000 without requiring procurement committee review.',
          actionableWedgeStrategy: 'Position as a plug-and-play workflow bridge starting with a single high-error process, bypassing 6-month enterprise RFP gates.',
        },
        recommendedNextExperiment: {
          experimentName: 'Paid Pilot Letter of Intent (LOI) with $500 Setup Deposit',
          falsificationCriteria: 'If fewer than 2 of the 4 interviewed operations managers agree to sign a refundable pilot agreement within 10 days, pivot positioning.',
          executionTimeDays: 10,
        },
      };

      return {
        text: JSON.stringify(simulatedValidationResult, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 460,
      };
    }

    if (systemPrompt.includes('Data Room') || userPrompt.includes('10-slide investor pitch deck') || userPrompt.includes('Data Room')) {
      const simulatedDataRoom = {
        executiveSummary: 'TalentGrid East Africa is scaling an automated skill verification and apprenticeship marketplace for decent work, growing 22.5% MoM with $4.8k MRR.',
        investmentThesis: 'High-margin B2B workforce infrastructure directly tapping into SDG 8 in high-growth emerging tech hubs.',
        tenSlidePitchDeck: [
          {
            slideNumber: 1,
            title: 'The Hair-on-Fire Problem',
            subtitle: 'Youth unemployment vs. 4-month tech hiring drag in Africa',
            bulletPoints: [
              'Youth unemployment exceeds 35% in East and West Africa.',
              'Regional tech companies spend 4+ months screening junior candidates with 40% early turnover.',
              'Unverified resumes and lack of hands-on Git/testing assessments drain engineering productivity.',
            ],
            keyMetricOrHighlight: '4-Month Hiring Drag',
            visualGraphicType: 'TWO_COLUMN_COMPARISON',
          },
          {
            slideNumber: 2,
            title: 'The Solution: TalentGrid Copilot',
            subtitle: 'Automated skill verification and living-wage apprenticeship contracts',
            bulletPoints: [
              'Automated technical assessment testbench on GCP Cloud Run evaluating real pull requests.',
              'Living-wage milestone micro-stipends disbursed directly over M-Pesa.',
              'Guaranteed quality: Employers trial verified talent with zero hiring risk.',
            ],
            keyMetricOrHighlight: '72-Hr Placement SLA',
            visualGraphicType: 'METRIC_CALLOUT',
          },
          {
            slideNumber: 3,
            title: 'Market Opportunity',
            subtitle: 'Rapidly expanding tech workforce across Sub-Saharan Africa',
            bulletPoints: [
              'TAM: $3.8B African developer hiring and upskilling market by 2030.',
              'SAM: $520M high-growth tech hubs (Kenya, Nigeria, Rwanda, Ghana, South Africa).',
              'SOM: $45M immediate addressable beachhead across 250 verified startup employers.',
            ],
            keyMetricOrHighlight: '$3.8B TAM by 2030',
            visualGraphicType: 'TAM_PYRAMID',
          },
          {
            slideNumber: 4,
            title: 'Secret Sauce & Technical Moat',
            subtitle: 'Autonomous AI orchestration & verified SDG 8 wage escrow',
            bulletPoints: [
              'Proprietary multi-agent rubric evaluating codebase contributions automatically.',
              'Integrated mobile money smart-contracts ensuring instant, transparent wage settlement.',
              'Portable developer proof-of-work passports verified on immutable ledgers.',
            ],
            keyMetricOrHighlight: 'Autonomous Testbench',
            visualGraphicType: 'METRIC_CALLOUT',
          },
          {
            slideNumber: 5,
            title: 'Business Model & Unit Economics',
            subtitle: 'Employer placement subscription + 12% milestone take rate',
            bulletPoints: [
              'Annual employer enterprise SaaS license: $2,400 / year.',
              '12% transactional take rate on gross apprenticeship contract values.',
              '84% gross margins with LTV:CAC exceeding 4.2x.',
            ],
            keyMetricOrHighlight: '84% Gross Margin (4.2x LTV:CAC)',
            visualGraphicType: 'METRIC_CALLOUT',
          },
          {
            slideNumber: 6,
            title: 'Traction & Growth Velocity',
            subtitle: '22.5% MoM revenue expansion and 42 verified SDG 8 placements',
            bulletPoints: [
              'Current MRR: $4,800 (+22.5% MoM growth over past 4 months).',
              '1,200 vetted developers on waiting list; 42 active employer contracts.',
              '100% on-time payment track record via automated M-Pesa escrow.',
            ],
            keyMetricOrHighlight: '$4,800 MRR (+22.5% MoM)',
            visualGraphicType: 'METRIC_CALLOUT',
          },
          {
            slideNumber: 7,
            title: 'Go-To-Market & Distribution Wedge',
            subtitle: 'University tech clubs expanding into corporate tech partnerships',
            bulletPoints: [
              'Exclusive talent pipelines across 14 top regional university computer science departments.',
              'Direct integration with African tech accelerators and innovation hubs.',
              'Viral candidate referral coefficient (K-factor: 1.35).',
            ],
            keyMetricOrHighlight: '14 University Partnerships',
            visualGraphicType: 'TIMELINE_ROADMAP',
          },
          {
            slideNumber: 8,
            title: 'Competitive Moat & Defensibility',
            subtitle: 'Localized rails and verified proof-of-work reputation',
            bulletPoints: [
              'Traditional recruiters lack automated code assessment testbenches.',
              'Global platforms (Upwork, Toptal) lack localized Mobile Money payout rails and AfCFTA compliance.',
              'High network density: Top companies hire exclusively through vetted TalentGrid cohorts.',
            ],
            keyMetricOrHighlight: 'Network Density Moat',
            visualGraphicType: 'TWO_COLUMN_COMPARISON',
          },
          {
            slideNumber: 9,
            title: 'Founding Team',
            subtitle: 'Experienced operators in African tech ecosystems',
            bulletPoints: [
              'Kato Mukasa (CEO): Ex-Andela Operations Lead, 6 years building talent marketplaces.',
              'Grace Njeri (CTO): Senior ML Engineer, M.S. Computer Science, built scaled fintech pipelines.',
              'Advisory Board includes Former Techstars Managing Director and Google Africa Lead.',
            ],
            keyMetricOrHighlight: '10+ Years Combined Experience',
            visualGraphicType: 'TEAM_GRID',
          },
          {
            slideNumber: 10,
            title: 'The Ask & 18-Month Runway',
            subtitle: 'Raising $250,000 Seed Round to scale across 3 countries',
            bulletPoints: [
              '45% Engineering & Automated Code Evaluation AI models on GCP Cloud Run.',
              '35% Employer acquisition and Pan-African expansion (Kenya, Nigeria, Rwanda).',
              '20% Regulatory licensing and escrow treasury reserves.',
              'Milestone target: Reach $35k MRR and 350 active placements within 14 months.',
            ],
            keyMetricOrHighlight: '$250,000 Seed Raise',
            visualGraphicType: 'TIMELINE_ROADMAP',
          },
        ],
        dueDiligenceChecklist: [
          {
            category: 'CORPORATE_LEGAL',
            documentTitle: 'Certificate of Incorporation & Founder Stock Restriction Agreements (4-year vesting)',
            status: 'READY',
            notes: 'Delaware C-Corp parent with wholly-owned Kenyan and Rwandan operating subsidiaries.',
          },
          {
            category: 'IP_TECH',
            documentTitle: 'Proprietary IP Assignment & Code Repository Security Audit',
            status: 'READY',
            notes: 'All software, algorithms, and models owned 100% by corporate entity.',
          },
          {
            category: 'FINANCIALS',
            documentTitle: '24-Month Pro-Forma Financial Model & Cloud Unit Economics',
            status: 'READY',
            notes: 'P&L, balance sheet, and unit payback metrics audited for investor review.',
          },
          {
            category: 'REGULATORY_COMPLIANCE',
            documentTitle: 'ODPC Data Protection Controller License & NDPR Filing',
            status: 'READY',
            notes: 'Registered data controller with in-region Cloud SQL database backups.',
          },
          {
            category: 'CUSTOMER_PROOF',
            documentTitle: 'Signed Enterprise Apprenticeship Master Service Agreements (MSAs)',
            status: 'READY',
            notes: 'Executed contracts with 8 tech scale-ups guaranteeing placement demand.',
          },
        ],
        financialRunwayPlan: {
          currentMonthlyBurnUSD: 6720,
          targetRaiseUSD: 250000,
          projectedRunwayPostRaiseMonths: 18,
          capitalAllocationBreakdown: [
            { category: 'Engineering & AI Infrastructure', percentage: 45, amountUSD: 112500 },
            { category: 'Enterprise Sales & Partnerships', percentage: 35, amountUSD: 87500 },
            { category: 'Regulatory Compliance & Legal', percentage: 20, amountUSD: 50000 },
          ],
        },
        onePageMemoMarkdown: '# Investment Memo: TalentGrid East Africa\n\n**Sector:** Future of Work & HR Tech\n**Ask:** $250,000 Seed Round\n**Traction:** $4,800 MRR (+22.5% MoM)',
      };

      return {
        text: JSON.stringify(simulatedDataRoom, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 620,
      };
    }

    if (systemPrompt.includes('Autonomous Resolver') || userPrompt.includes('Chief of Staff') || userPrompt.includes('founderGoal')) {
      const simulatedResolver = {
        primaryStrategicObjective: 'Execute high-velocity customer validation, regulatory de-risking, and 18-month financial runway modeling.',
        taskDecompositionPlan: [
          {
            skillId: 'customer-discovery',
            skillName: 'The Mom Test & Problem Urgency Validator',
            assignedRole: 'Chief Customer Officer',
            markdownSkillPath: 'skills/customer-discovery.md',
            executionObjective: 'Audit problem severity, detect polite false-positive compliments, and draft a 10-day falsification pilot.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              'Target ICP: Operations directors who currently lose $2k-$5k/mo on manual Excel demurrage workarounds.',
              'Wedge: 72-hour automated invoice reconciliation that bypasses enterprise RFP procurement gates.',
              '10-Day Falsification: Require 3 prospects to sign non-binding pilot LOIs before building custom features.',
            ],
          },
          {
            skillId: 'regulatory-counsel',
            skillName: 'Cross-Border Compliance & Corporate Architect',
            assignedRole: 'General Counsel',
            markdownSkillPath: 'skills/regulatory-counsel.md',
            executionObjective: 'Map legal incorporation and data localization mandates.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              'Structure: Delaware C-Corp parent with regional operating LLCs.',
              'Data residency: Enforce regional Cloud SQL database snapshots to satisfy Kenya ODPC & Nigeria NDPR.',
              'Licensing: Apply to Central Bank FinTech Regulatory Sandbox for mobile escrow permissions.',
            ],
          },
          {
            skillId: 'cfo-treasury',
            skillName: 'Capital Efficiency & FX Shock Engine',
            assignedRole: 'Chief Financial Officer',
            markdownSkillPath: 'skills/cfo-treasury.md',
            executionObjective: 'Model burn multiple and simulate currency devaluation stress test.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              'Target Burn Multiple: Maintain < 1.5x during initial seed expansion.',
              'FX Resilience: Hedging 50% of cash reserves in USDC stablecoins to withstand regional currency shocks.',
              'Runway: 18 months projected with a $250k seed raise, achieving cash-flow breakeven by month 14.',
            ],
          },
          {
            skillId: 'venture-fundraiser',
            skillName: '10-Slide Deck & SAFE Cap Table Architect',
            assignedRole: 'Head of Capital Markets',
            markdownSkillPath: 'skills/venture-fundraiser.md',
            executionObjective: 'Synthesize standard venture narrative and model Post-Money SAFE note terms.',
            status: 'COMPLETED',
            keyInsightsOrOutput: [
              '10-Slide Deck structured with verified traction metrics and 84% gross margins.',
              'SAFE Terms: $250,000 raise at $4M post-money cap ensures founders retain >70% equity into Series A.',
            ],
          },
        ],
        executiveBriefing: 'Your Workforce Made of Markdown has resolved your high-level objective across customer discovery, legal structuring, treasury defense, and investor materials. You operate with the efficiency of a 12-person headquarters team as a Company of One.',
        sovereignWorkforceSummary: {
          skillsInvokedCount: 4,
          estimatedHumanHeadcountEquivalent: 8,
          burnSavingsMonthlyUSD: 36000,
        },
        recommendedImmediateActions: [
          'Review the 10-day customer falsification experiment in the Validation dashboard.',
          'Verify Delaware C-Corp bylaws and 83(b) election forms in the Data Room.',
          'Authorize the initial pilot tranche release via the Cryptographic Approval Vault.',
        ],
      };

      return {
        text: JSON.stringify(simulatedResolver, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 650,
      };
    }

    if (systemPrompt.includes('Standup') || systemPrompt.includes('AGENTIC_COFOUNDER_STANDUP') || userPrompt.includes('AGENTIC_COFOUNDER_STANDUP') || userPrompt.includes('Yesterday:')) {
      const simulatedStandup = {
        syncId: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        cofounderTone: 'Direct, focused, uncompromising on the North Star metric.',
        northStarDriftDetected: false,
        unforgivingFeedback: 'Good job shipping the core workflow yesterday. However, today’s plan lists 4 disparate administrative tasks. As your co-founder, I am cutting tasks 2, 3, and 4. We have 8.7 months of runway left. The ONLY thing that matters today is getting 2 customer discovery calls completed.',
        singularPriorityForToday: 'Conduct 2 customer discovery interviews focused strictly on their manual demurrage reconciliation pain point.',
        suggestedDelegations: [
          {
            role: 'Head of Growth (Markdown Skill)',
            action: 'Automate outbound sequence to 20 logistics directors while you focus on live customer interviews.',
          },
          {
            role: 'General Counsel (Markdown Skill)',
            action: 'Audit Delaware C-Corp bylaws asynchronously in the background.',
          },
        ],
      };

      return {
        text: JSON.stringify(simulatedStandup, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 490,
      };
    }

    if (systemPrompt.includes('AGENTIC_COFOUNDER_EVALUATOR') || userPrompt.includes('AGENTIC_COFOUNDER_EVALUATOR') || userPrompt.includes('FOUNDER PROPOSAL:')) {
      const simulatedEval = {
        evaluationId: `eval_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        persona: userPrompt.includes('TECHNICAL_CTO') ? 'TECHNICAL_CTO' : 'ADVERSARIAL_CHALLENGER',
        personaTitle: 'Adversarial Challenger & Co-Founder',
        proposalTitle: 'Proposal Architecture & Strategic Review',
        verdict: 'CONDITIONAL_APPROVAL',
        executiveSummary: 'This proposal solves a genuine operational friction, but the current plan risks premature engineering before validating customer willingness to pay. We should strip 60% of the planned feature scope and run a 48-hour concierge falsification test first.',
        adversarialRedFlags: [
          'Premature Optimization: Building automated self-serve workflows before manual concierge delivery proves customer retention.',
          'Runway Dilution: Estimated 3 weeks of solo engineering burns $4,500 of opportunity cost without guaranteed pipeline expansion.',
          'False Positive Feedback Risk: Over-indexing on spoken praise rather than prepaid pilot commitments or deposit receipts.',
        ],
        strategicAlignmentScore: 82,
        feasibilityRiskScore: 38,
        tradeOffAnalysis: {
          whatWeGain: [
            'Immediate clarity on whether enterprise operators actually care about the workflow bridge.',
            'Preserves 85% of engineering runway by leveraging existing APIs instead of building custom backend rails.',
          ],
          whatWeSacrifice: [
            'Polished UI polish in the first week (must accept manual spreadsheet/concierge backend workarounds).',
          ],
        },
        recommended48HourFalsificationTest: 'Offer the solution manually to 5 target prospects. Require a signed non-binding Letter of Intent (LOI) or a $250 refundable deposit before committing a single line of backend database code.',
        benchmarkStandardsCited: [
          'AgentArch Enterprise Alignment Benchmark (Multi-agent state consistency)',
          'SWE-bench Verified Architectural Rigor (Zero unnecessary code debt)',
          'Rob Fitzpatrick "The Mom Test" (Falsification over polite validation)',
        ],
      };

      return {
        text: JSON.stringify(simulatedEval, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 620,
      };
    }

    // Sourced decision analyst (Phase 5 decision loop)
    if (systemPrompt.includes('Consul decision analyst') || userPrompt.includes('FOUNDER QUESTION')) {
      const simulatedDecision = {
        recommendation:
          'Stage the entry: run a 90-day paid-pilot experiment in the higher-friction market while keeping headquarters ' +
          'in the lower-friction jurisdiction. Commit only after the pilot clears predefined traction and regulatory gates.',
        reasoning: [
          'The cited evidence does not establish product-market fit in either geography — reversible sequencing dominates irreversible commitment.',
          'Regulatory-readiness citations flag material incorporation/compliance lead time in the expansion target; a pilot de-risks this before capital is committed.',
          'Covenant and runway citations show limited tolerance for a failed full-scale launch; a bounded experiment caps downside.',
        ],
        risks: [
          'Splitting founder attention across two markets can stall both — mitigate with a single weekly decision gate.',
          'A pilot that never converts burns runway without signal — timebox it to 90 days with kill criteria set in advance.',
        ],
        nextSteps: [
          'Define pilot kill criteria and the covenant budget cap for the experiment.',
          'File the regulatory pre-assessment for the expansion jurisdiction.',
          'Update the cap-table scenario with the pilot tranche before committing.',
        ],
      };

      return {
        text: JSON.stringify(simulatedDecision, null, 2),
        provider: 'simulation',
        model: 'founderos-expert-simulator-v1',
        tokensUsed: 380,
      };
    }

    // Default portfolio analyst
    const simulatedPortfolio = {
      cohortHealthScore: 82,
      summary: 'Batch 2026-A is performing above median benchmark. 7/10 startups have achieved positive unit economics.',
      metrics: {
        totalStartups: 10,
        averageMonthlyGrowthPct: 18.4,
        averageRunwayMonths: 9.2,
        activeMentorshipHours: 142,
        sdgJobsCreated: 87,
      },
      flaggedAlerts: [
        { startup: 'DevTalentHub', level: 'WARNING', issue: 'Runway below 3.5 months; bridge financing discussion needed.' },
        { startup: 'SolarLogistics', level: 'CELEBRATION', issue: 'Crossed $10k MRR milestone 4 weeks ahead of schedule.' },
      ],
      recommendedActions: [
        'Schedule bridge investor demo day for 3 startups approaching 6-month runway.',
        'Organize mentor roundtable on cross-border payment integration.',
      ],
    };

    return {
      text: JSON.stringify(simulatedPortfolio, null, 2),
      provider: 'simulation',
      model: 'founderos-expert-simulator-v1',
      tokensUsed: 410,
    };
  }
}

export const aiProviderService = new AIProviderService();
