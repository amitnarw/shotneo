import type { ContentSpec } from "../schema/content";
import { mergeCopy } from "./descriptor";
import type { MergeResult } from "./descriptor";
import { DEFAULT_TIMEOUT, fetchWithTimeout } from "./http";
import type { CopilotOptions } from "./http";
import { parseCopyResponse } from "./schema";
import type { CopyRequest, CopyResponse } from "./schema";

/**
 * Browser side of the Copilot.
 *
 * The worker answers `204` for every failure — quota, no provider, timeout, bad
 * model output — so this client has exactly one job: turn "anything other than a
 * perfect answer" into a silent fallback. It never throws at the UI, because the
 * Studio path must be indistinguishable from the Copilot being present.
 *
 * This module imports Zod, so the UI loads it with `import()` on first use. The
 * readiness probe lives in `probe.ts` and stays in the main bundle.
 */

export type CopilotOutcome =
  | { status: "ok"; response: CopyResponse; merged: MergeResult }
  | { status: "rejected"; merged: MergeResult }
  | { status: "invalid" }
  | { status: "unavailable" };

/**
 * Generate copy and merge it slot by slot into `base`.
 *
 * `base` is the template set that is already on screen; only slots the model
 * answered and that pass the local linter are replaced.
 */
export async function generateCopy(
  request: CopyRequest,
  base: ContentSpec,
  options: CopilotOptions,
): Promise<CopilotOutcome> {
  const fetchImpl = options.fetchImpl ?? fetch;

  let response: Response;
  try {
    response = await fetchWithTimeout(
      fetchImpl,
      options.endpoint,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          ...(options.turnstileToken ? { "x-turnstile-token": options.turnstileToken } : {}),
        },
        body: JSON.stringify(request),
      },
      options.timeoutMs ?? DEFAULT_TIMEOUT,
    );
  } catch {
    return { status: "unavailable" };
  }

  // 204 is the worker's universal "not today". Also treat any non-200 as absent
  // rather than surfacing a store error the user cannot act on.
  if (response.status === 204 || !response.ok) return { status: "unavailable" };

  let raw: unknown;
  try {
    raw = await response.json();
  } catch {
    return { status: "invalid" };
  }

  const parsed = parseCopyResponse(raw);
  if (!parsed) return { status: "invalid" };

  const merged = mergeCopy(base, parsed, request.profile);
  if (merged.accepted.length === 0) return { status: "rejected", merged };
  return { status: "ok", response: parsed, merged };
}
