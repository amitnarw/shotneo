/**
 * Where the Copilot lives.
 *
 * Same-origin `/ai/copy` by default, because that is how a Cloudflare Pages site
 * routes to its Worker. Two escape hatches, both local:
 *
 *   - `VITE_COPILOT_URL` at build time;
 *   - `globalThis.__SHOTWRIGHT_COPILOT_URL__` before the app boots, which is what the
 *     headless checks use to point at a stand-in server.
 *
 * There is no UI to enter a URL: an endpoint the user can type is an endpoint that
 * can be used to exfiltrate their descriptors somewhere else.
 */
export function copilotEndpoint(): string {
  const injected = (globalThis as { __SHOTWRIGHT_COPILOT_URL__?: unknown })
    .__SHOTWRIGHT_COPILOT_URL__;
  if (typeof injected === "string" && injected.trim()) return injected.trim();

  const fromEnv = import.meta.env.VITE_COPILOT_URL;
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim();

  return "/ai/copy";
}
