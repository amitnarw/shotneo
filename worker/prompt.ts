import type { CopyRequest } from "../src/core/ai/schema";

/**
 * The system prompt from `docs/07-copy-and-ai.md 3.3`, verbatim.
 *
 * It is copied rather than paraphrased because every line is a constraint the linter
 * also enforces; changing the wording changes model behaviour, so changes should be
 * deliberate and measured.
 */
export const SYSTEM_PROMPT = `You write App Store / Google Play screenshot headlines.

Rules:
- 3 to 5 words. Maximum 26 characters for "h" unless the profile is "ios" (then 34).
- Lead with the user's outcome, never the feature name.
- Present tense, second person is fine. No exclamation marks. No emoji.
- Never claim a ranking, price, award, or comparison. Never use "best", "#1", "free",
  "download", "top", "leading", or a competitor's name.
- Do not invent features that are not implied by the screen summaries.
- "s" (subheadline) is optional, max 60 characters, only when it adds information.
- Write for the app's category and the requested tone.
- Return ONLY JSON matching the schema. No prose, no markdown.

Schema:
{"headlines":[{"slot":number,"h":string,"s":string|null}]}`;

/**
 * The user turn. Kept to descriptor lines — no pixels, no filenames, no IDs.
 * Slot numbers are 1-based because that is what the response schema uses.
 */
export function buildUserPrompt(request: CopyRequest): string {
  const lines: string[] = [];

  lines.push(`Profile: ${request.profile}`);
  lines.push(`Tone: ${request.tone}`);
  if (request.app.name) lines.push(`App: ${request.app.name}`);
  if (request.app.category) lines.push(`Category: ${request.app.category}`);
  if (request.app.locale) lines.push(`Locale: ${request.app.locale}`);
  lines.push(`Banned words: ${request.banned.join(", ")}`);
  lines.push("");
  lines.push("Screens, in listing order:");
  for (const screen of request.screens) {
    lines.push(`${screen.slot}. ${screen.kind}: ${screen.summary}`);
  }
  lines.push("");
  lines.push(
    `Return one headline for every slot, all ${request.screens.length} of them, as JSON.`,
  );

  return lines.join("\n");
}
