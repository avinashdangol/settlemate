import "server-only";

/**
 * AI assistant configuration. The API key is read on the server only and never
 * sent to the browser.
 *
 * The assistant has two modes:
 * - "ai": answers are written by Claude from the guide library (needs ANTHROPIC_API_KEY and API credit).
 * - "guides": free mode with no AI provider. Answers are the best matching guide
 *   sections, quoted word for word with a citation.
 * ASSISTANT_MODE picks one explicitly; otherwise "ai" is used when a key is set.
 */
export const DEFAULT_AI_MODEL = "claude-opus-5-5";

export type AssistantMode = "ai" | "guides";

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

export function assistantMode(): AssistantMode {
  const mode = process.env.ASSISTANT_MODE?.trim().toLowerCase();
  if (mode === "guides") return "guides";
  if (mode === "ai") return isAiConfigured() ? "ai" : "guides";
  return isAiConfigured() ? "ai" : "guides";
}

export function aiModel(): string {
  return process.env.AI_MODEL?.trim() || DEFAULT_AI_MODEL;
}
