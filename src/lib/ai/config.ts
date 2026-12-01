import "server-only";

/**
 * AI assistant configuration. The API key is read on the server only and never
 * sent to the browser. Without a key the assistant shows an honest
 * "not switched on yet" state instead of replying.
 */
export const DEFAULT_AI_MODEL = "claude-opus-5-5";

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function aiModel(): string {
  return process.env.AI_MODEL?.trim() || DEFAULT_AI_MODEL;
}
