import type { AiStatus, Provider } from "./types";

export const PROVIDERS = {
  gemini: {
    label: "Google Gemini",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    // On the free tier gemini-3.8-flash took ~200s per reply, and gemini-3.6-flash allows only
    // 20 requests a day. The lite model answers in seconds with a bigger free allowance.
    defaultModel: "gemini-3.5-flash-lite",
  },
  openrouter: {
    label: "OpenRouter",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    defaultModel: "anthropic/claude-sonnet-5.5",
  },
} as const satisfies Record<Provider, unknown>;

export class AIError extends Error {}

/**
 * The AI key lives on the server only, set as environment variables
 * (in `.env.local` on this PC, or in the Vercel project settings online):
 *   GEMINI_API_KEY, optional GEMINI_MODEL
 *   or AI_PROVIDER=openrouter with OPENROUTER_API_KEY, optional OPENROUTER_MODEL
 */
export function serverAi() {
  const provider: Provider = process.env.AI_PROVIDER === "openrouter" ? "openrouter" : "gemini";
  return provider === "gemini"
    ? { provider, apiKey: process.env.GEMINI_API_KEY ?? "", model: process.env.GEMINI_MODEL || PROVIDERS.gemini.defaultModel }
    : { provider, apiKey: process.env.OPENROUTER_API_KEY ?? "", model: process.env.OPENROUTER_MODEL || PROVIDERS.openrouter.defaultModel };
}

export function aiStatus(): AiStatus {
  const { provider, apiKey, model } = serverAi();
  return { ready: Boolean(apiKey), provider: PROVIDERS[provider].label, model };
}

interface ChatOptions {
  system: string;
  user: string;
  maxTokens?: number;
}

/** Send one prompt to the configured AI provider and return the reply text, with plain-English errors. */
export async function chat({ system, user, maxTokens = 2000 }: ChatOptions): Promise<string> {
  const { provider, apiKey, model } = serverAi();
  const name = PROVIDERS[provider].label;
  if (!apiKey) throw new AIError("AI isn't set up on this site yet. The site owner needs to add an AI key.");

  const send = () =>
    fetch(PROVIDERS[provider].endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(provider === "openrouter" && { "HTTP-Referer": "http://localhost:3000", "X-Title": "Job Tracker" }),
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        // Gemini counts its hidden "thinking" against max_tokens, which can cut answers short,
        // so leave its length open and keep thinking light for speed.
        ...(provider === "gemini" ? { reasoning_effort: "low" } : { max_tokens: maxTokens }),
      }),
      // Stay under Vercel's 60-second limit for free-plan functions.
      signal: AbortSignal.timeout(50_000),
    });

  let res: Response;
  try {
    res = await send();
    // Free plans allow only a few requests a minute; one short wait often gets through.
    if (res.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      res = await send();
    }
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new AIError(
        `${name} took too long to answer. Please try again in a minute.`,
      );
    }
    throw new AIError(`Couldn't reach ${name}. Check your internet connection and try again.`);
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const error = Array.isArray(data) ? data[0]?.error : data?.error;
    const detail: string = error?.message ?? "";
    if (res.status === 401 || res.status === 403 || (res.status === 400 && /api[ _]?key/i.test(detail))) {
      throw new AIError(`The ${name} key this site uses isn't valid. The site owner needs to replace it.`);
    }
    if (res.status === 402) {
      throw new AIError("Your OpenRouter account is out of credits. Add credits at openrouter.ai/credits.");
    }
    if (res.status === 429) {
      throw new AIError(
        provider === "gemini"
          ? "You've reached Google's free usage limit for now. Wait a minute and try again. If it keeps happening, the daily limit is used up, so try again tomorrow."
          : "OpenRouter is busy right now (too many requests). Wait a minute and try again.",
      );
    }
    if ((res.status === 400 || res.status === 404) && /model/i.test(detail)) {
      throw new AIError(`${name} doesn't recognise the model "${model}". The site owner needs to change the model setting.`);
    }
    throw new AIError(`${name} returned an error${detail ? `: ${detail}` : ` (${res.status})`}.`);
  }

  const text: string | undefined = data?.choices?.[0]?.message?.content;
  if (!text?.trim()) throw new AIError("The AI returned an empty answer. Please try again.");
  return text.trim();
}

/** Pull the first JSON object out of a model reply (tolerates code fences or chatter around it). */
export function parseJsonObject<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new AIError("The AI's answer wasn't in the expected format. Please try again.");
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    throw new AIError("The AI's answer wasn't in the expected format. Please try again.");
  }
}
