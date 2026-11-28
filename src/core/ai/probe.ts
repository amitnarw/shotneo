import { PROBE_TIMEOUT, fetchWithTimeout } from "./http";
import type { CopilotOptions } from "./http";

/** Ask the worker whether it is configured. Never throws. */
export async function probeCopilot(
  options: Pick<CopilotOptions, "endpoint" | "fetchImpl" | "timeoutMs">,
): Promise<boolean> {
  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchWithTimeout(
      fetchImpl,
      options.endpoint,
      { method: "GET", headers: { accept: "application/json" } },
      options.timeoutMs ?? PROBE_TIMEOUT,
    );
    if (response.status !== 200) return false;
    const body = (await response.json()) as { ok?: unknown };
    return body?.ok === true;
  } catch {
    return false;
  }
}

