import type { ScreenDescriptor } from "../schema/analysis";
import type { ContentSpec, ContentSlot, Tone } from "../schema/content";
import { COPY_BUDGETS } from "../schema/content";
import { BANNED_TERMS, lintCopy, lintSet } from "../copy/lint";
import { AI_WIRE_VERSION } from "./constants";
import type { CopyRequest, CopyResponse } from "./schema";

/**
 * Client-side Copilot contract.
 *
 * Two jobs, both deliberately dull:
 *
 *   1. `buildCopyRequest` compresses a rendered set into descriptors. Its input type
 *      only accepts `ScreenDescriptor`, so pixels are unrepresentable.
 *   2. `mergeCopy` accepts or rejects each returned slot independently. Partial
 *      success is the normal case, and a rejected slot keeps the template copy.
 */

export interface CopilotAppMeta {
  /** Omit unless the user typed it. Filename guesses must stay local. */
  name?: string;
  category?: string;
  locale?: string;
}

export interface CopilotScreenInput {
  slot: number;
  descriptor: Pick<ScreenDescriptor, "kind" | "summary">;
}

export interface BuildRequestInput {
  app: CopilotAppMeta;
  tone: Tone;
  profile: "ios" | "play";
  screens: CopilotScreenInput[];
}

export function buildCopyRequest(input: BuildRequestInput): CopyRequest {
  return {
    v: AI_WIRE_VERSION,
    app: {
      ...(input.app.name ? { name: input.app.name.slice(0, 60) } : {}),
      ...(input.app.category ? { category: input.app.category.slice(0, 60) } : {}),
      ...(input.app.locale ? { locale: input.app.locale.slice(0, 12) } : {}),
    },
    tone: input.tone,
    profile: input.profile,
    screens: input.screens
      .slice()
      .sort((a, b) => a.slot - b.slot)
      .slice(0, 8)
      .map((screen) => ({
        slot: screen.slot,
        kind: screen.descriptor.kind.slice(0, 24),
        summary: screen.descriptor.summary.slice(0, 160),
      })),
    banned: [...BANNED_TERMS],
  };
}

export type RejectReason =
  | "unknown-slot"
  | "duplicate-slot"
  | "too-long"
  | "banned"
  | "duplicate-headline"
  | "repeated-first-word"
  | "invalid";

export interface RejectedSlot {
  slot: number;
  reason: RejectReason;
  message: string;
}

export interface MergeResult {
  content: ContentSpec;
  accepted: ContentSlot[];
  rejected: RejectedSlot[];
}

function firstWordOf(text: string): string {
  return (text.trim().split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Merge a validated response into the template set, one slot at a time.
 *
 * Rules, in order, all local and all cheap:
 *   - the slot must exist in the set and may appear only once;
 *   - the headline must pass the claim linter and the profile's character budget;
 *   - it must not duplicate any headline already kept (template or AI);
 *   - within slots 1-3 it must not open with a word already used, because three
 *     "Your …" headlines in a row is the amateur tell the linter exists to catch.
 *
 * A rejected slot is not an error: the template copy stays, and the UI says so.
 */
export function mergeCopy(
  base: ContentSpec,
  response: CopyResponse,
  profile: "ios" | "play",
): MergeResult {
  const budgets = COPY_BUDGETS[profile];
  const accepted: ContentSlot[] = [];
  const rejected: RejectedSlot[] = [];
  const bySlot = new Map(base.slots.map((slot) => [slot.slot, slot]));
  const seenSlots = new Set<number>();
  const answered = new Set(response.headlines.map((entry) => entry.slot));
  // Only copy that the model is *not* replacing can collide with its answer.
  const keptHeadlines = new Set(
    base.slots
      .filter((slot) => !answered.has(slot.slot))
      .map((slot) => slot.headline.trim().toLowerCase()),
  );
  const firstWords = new Map<number, string>();

  for (const slot of base.slots) {
    if (slot.slot <= 3 && !answered.has(slot.slot)) {
      firstWords.set(slot.slot, firstWordOf(slot.headline));
    }
  }

  for (const entry of response.headlines) {
    const target = bySlot.get(entry.slot);
    if (!target) {
      rejected.push({ slot: entry.slot, reason: "unknown-slot", message: "No such slot." });
      continue;
    }
    if (seenSlots.has(entry.slot)) {
      rejected.push({
        slot: entry.slot,
        reason: "duplicate-slot",
        message: "The model answered this slot twice; the first answer was used.",
      });
      continue;
    }
    seenSlots.add(entry.slot);

    const headline = entry.h.trim().replace(/\s+/g, " ");
    const lint = lintCopy(headline, profile, "headline");
    if (!lint.ok) {
      const first = lint.violations.find((v) => v.severity === "error");
      rejected.push({
        slot: entry.slot,
        reason: first?.rule === "length" ? "too-long" : first?.rule === "empty" ? "invalid" : "banned",
        message: first?.message ?? "Rejected by the claim linter.",
      });
      continue;
    }
    if (headline.length > budgets.headline) {
      rejected.push({
        slot: entry.slot,
        reason: "too-long",
        message: `${headline.length} characters exceeds the ${budgets.headline}-character limit.`,
      });
      continue;
    }
    if (keptHeadlines.has(headline.toLowerCase())) {
      rejected.push({
        slot: entry.slot,
        reason: "duplicate-headline",
        message: "That headline is already used in this set.",
      });
      continue;
    }
    if (entry.slot <= 3) {
      const word = firstWordOf(headline);
      const clash = [...firstWords.entries()].find(
        ([otherSlot, otherWord]) => otherSlot !== entry.slot && otherWord === word,
      );
      if (clash) {
        rejected.push({
          slot: entry.slot,
          reason: "repeated-first-word",
          message: `Slot ${clash[0]} already starts with "${word}".`,
        });
        continue;
      }
      firstWords.set(entry.slot, word);
    }

    let subhead: string | null = null;
    if (budgets.subhead > 0 && entry.s) {
      const candidate = entry.s.trim().replace(/\s+/g, " ");
      const subLint = lintCopy(candidate, profile, "subhead");
      if (candidate.length > 0 && subLint.ok && candidate.length <= budgets.subhead) {
        subhead = candidate;
      }
    }

    keptHeadlines.add(headline.toLowerCase());
    accepted.push({ ...target, headline, subhead });
  }

  if (accepted.length === 0) {
    return { content: base, accepted, rejected };
  }

  const claimed = new Map(accepted.map((slot) => [slot.slot, slot]));
  const slots = base.slots.map((slot) => claimed.get(slot.slot) ?? slot);

  // Defence in depth: the merged set must itself pass the set-level linter. If it
  // does not, the merge had a bug and the safe answer is the template set.
  const setLint = lintSet(slots.map((slot) => slot.headline));
  if (!setLint.ok) {
    return { content: base, accepted: [], rejected };
  }

  return {
    content: { ...base, slots, source: "ai" },
    accepted,
    rejected,
  };
}
