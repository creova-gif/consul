export type AIProviderType = 'nvidia' | 'gemini' | 'claude' | 'openai' | 'ollama' | 'managed' | 'simulation';

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AICompletionOptions {
  provider?: AIProviderType;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: 'json' | 'text';
  orgId?: string;
  agentKey?: string;
}

export interface AICompletionResult {
  text: string;
  provider: AIProviderType;
  model: string;
  tokensUsed?: number;
  /** 'subscription' = user's own Claude/ChatGPT plan (flat-rate, no per-token API bill). */
  credentialKind?: 'api-key' | 'subscription';
  /** Set when provider='managed' — the upstream that actually served the call. */
  upstreamProvider?: AIProviderType;
}
