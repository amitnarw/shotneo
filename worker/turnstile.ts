/**
 * Cloudflare Turnstile check.
 *
 * Skipped when no secret is configured, which is how the worker runs locally. In
 * production the secret is a Worker secret, never in `wrangler.toml`.
 *
 * Failure is a boolean, not an exception: every caller turns it into `204`.
 */
export async function verifyTurnstile(input: {
  token: string;
  secret?: string;
  ip?: string;
  fetchImpl?: typeof fetch;
}): Promise<boolean> {
  if (!input.secret) return true;
  if (!input.token) return false;

  const fetchImpl = input.fetchImpl ?? fetch;
  const body = new FormData();
  body.set("secret", input.secret);
  body.set("response", input.token);
  if (input.ip) body.set("remoteip", input.ip);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: unknown };
    return result.success === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
