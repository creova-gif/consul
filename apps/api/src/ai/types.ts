export type AIProviderType = 'nvidia' | 'gemini' | 'claude' | 'openai' | 'ollama' | 'simulation';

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
}
