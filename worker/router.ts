import type { CopyRequest } from "../src/core/ai/schema";
import { buildUserPrompt, SYSTEM_PROMPT } from "./prompt";
import type { Env, RouterResult } from "./types";

/**
 * The provider chain.
 *
 * `MODELS` is an ordered, comma-separated list; the first model that answers with a
 * 2xx wins. One retry per model on 5xx or a network error, 8 s per attempt, so the
 * worst case stays inside the client's own timeout.
 *
 * Only provider API keys belong here. OAuth-login models sold for interactive coding
 * are not licensed for third-party traffic and must not be added to this chain.
 */

const ATTEMPT_TIMEOUT = 8000;

async function attempt(input: {
  url: string;
  key: string;
  model: string;
  request: CopyRequest;
  fetchImpl: typeof fetch;
}): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT);
  try {
    const response = await input.fetchImpl(`${input.url.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${input.key}`,
      },
      body: JSON.stringify({
        model: input.model,
        temperature: 0.7,
        max_tokens: 600,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildUserPrompt(input.request) },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) return null;
    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = body.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim() ? content : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function callRouter(
  request: CopyRequest,
  env: Env,
  fetchImpl: typeof fetch = fetch,
): Promise<RouterResult | null> {
  if (!env.ROUTER_URL || !env.ROUTER_KEY || !env.MODELS) return null;

  const models = env.MODELS.split(",")
    .map((model) => model.trim())
    .filter(Boolean);

  for (const model of models) {
    for (let attemptIndex = 0; attemptIndex < 2; attemptIndex++) {
      const text = await attempt({
        url: env.ROUTER_URL,
        key: env.ROUTER_KEY,
        model,
        request,
        fetchImpl,
      });
      if (text) return { text, model };
    }
  }

  return null;
}
