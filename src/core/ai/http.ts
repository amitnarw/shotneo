/**
 * Shared request plumbing. No Zod here: this module is in the main bundle, and the
 * validator must stay in the lazily loaded AI chunk.
 */

export interface CopilotOptions {
  endpoint: string;
  /** Injected in tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  /** Cloudflare Turnstile token, when the host page solved a challenge. */
  turnstileToken?: string;
}

export const DEFAULT_TIMEOUT = 9000;
export const PROBE_TIMEOUT = 2500;

export async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
