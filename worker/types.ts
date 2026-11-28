/**
 * Types for the Copilot worker.
 *
 * Deliberately not `@cloudflare/workers-types`: the worker only needs two bindings
 * and the standard Request/Response/fetch globals, and a zero-dependency worker is
 * one less thing that can break a free deployment.
 */

export interface KVLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export interface Env {
  /** OpenAI-compatible gateway root, e.g. https://router.example.com/v1 */
  ROUTER_URL?: string;
  ROUTER_KEY?: string;
  /** Comma-separated model chain, best first. */
  MODELS?: string;
  /** Cloudflare Turnstile secret. Unset means the check is skipped (local dev). */
  TURNSTILE_SECRET?: string;
  /** KV namespace for quota counters and the 30-day copy cache. */
  COPY_CACHE?: KVLike;
  /** Calls per IP per UTC day. Default 30. */
  DAILY_LIMIT?: string;
  /** Origin allowed by CORS. Default "*" because the endpoint has no credentials. */
  ALLOWED_ORIGIN?: string;
}

export interface HandlerDeps {
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

/** The model name attached to a response, so the client can log where copy came from. */
export interface RouterResult {
  text: string;
  model: string;
}
