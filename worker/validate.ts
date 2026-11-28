import { parseCopyResponse } from "../src/core/ai/schema";
import type { CopyRequest, CopyResponse } from "../src/core/ai/schema";
import { COPY_BUDGETS } from "../src/core/schema/content";
import { lintCopy, lintSet } from "../src/core/copy/lint";

/**
 * Server-side acceptance.
 *
 * The model is untrusted output. This strips fences and prose, parses the shape,
 * then applies the same claim linter and budgets the client will apply again. Doing
 * it twice is deliberate: the client's copy of the package can be older than the
 * worker's, and the worker is the only place that sees raw model text.
 *
 * Bad slots are dropped, not fatal. If nothing survives, the caller returns 204.
 */
export function sanitizeModelOutput(
  text: string,
  request: CopyRequest,
  model: string,
): CopyResponse | null {
  const unfenced = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  let parsed: unknown;
  try {
    parsed = JSON.parse(unfenced);
  } catch {
    // Some models add a sentence before the JSON. Take the outermost object.
    const start = unfenced.indexOf("{");
    const end = unfenced.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try {
      parsed = JSON.parse(unfenced.slice(start, end + 1));
    } catch {
      return null;
    }
  }

  const shape = parseCopyResponse(parsed);
  if (!shape) return null;

  const budgets = COPY_BUDGETS[request.profile];
  const allowed = new Set(request.screens.map((screen) => screen.slot));
  const seenSlots = new Set<number>();
  const seenHeadlines = new Set<string>();
  const firstWords = new Map<number, string>();
  const accepted: CopyResponse["headlines"] = [];

  for (const entry of shape.headlines) {
    if (!allowed.has(entry.slot) || seenSlots.has(entry.slot)) continue;
    seenSlots.add(entry.slot);

    const headline = entry.h.trim().replace(/\s+/g, " ");
    const lint = lintCopy(headline, request.profile, "headline");
    if (!lint.ok || headline.length > budgets.headline) continue;
    if (seenHeadlines.has(headline.toLowerCase())) continue;

    if (entry.slot <= 3) {
      const word = firstWordOf(headline);
      const clash = [...firstWords.entries()].find(([, other]) => other === word);
      if (clash) continue;
      firstWords.set(entry.slot, word);
    }

    let subhead: string | null = null;
    if (budgets.subhead > 0 && entry.s) {
      const candidate = entry.s.trim().replace(/\s+/g, " ");
      const subLint = lintCopy(candidate, request.profile, "subhead");
      if (candidate && subLint.ok && candidate.length <= budgets.subhead) subhead = candidate;
    }

    seenHeadlines.add(headline.toLowerCase());
    accepted.push({ slot: entry.slot, h: headline, s: subhead });
  }

  if (accepted.length === 0) return null;
  if (!lintSet(accepted.map((entry) => entry.h)).ok) return null;

  return {
    headlines: accepted.sort((a, b) => a.slot - b.slot),
    source: `9router:${model}`,
  };
}

function firstWordOf(text: string): string {
  return (text.trim().split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
