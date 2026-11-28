/**
 * Content model shared by the phrase library, the Copilot response and the renderer.
 *
 * A "slot" is one screenshot position in the store listing. Slot 1 is the hero and
 * carries the decision, so its copy matters most.
 */

import type { LayoutKind } from "./template";

export type Tone = "bold" | "warm" | "technical" | "playful";

export type ScreenKind =
  | "list"
  | "chart"
  | "map"
  | "camera"
  | "form"
  | "detail"
  | "settings"
  | "paywall"
  | "onboarding"
  | "calendar"
  | "player"
  | "chat"
  | "unknown";

/** The screenshots ordered as they will appear in the store listing. */
export interface ContentSlot {
  slot: number;
  /** Which uploaded screen this slot uses. */
  screenId: string;
  headline: string;
  subhead: string | null;
  /** Composition for this slot. Slots in a set deliberately differ. */
  layout: LayoutKind;
}

export interface ContentSpec {
  slots: ContentSlot[];
  tone: Tone;
  source: "library" | "ai" | "user";
}

export interface Phrase {
  h: string;
  s?: string;
}

/**
 * Character budgets. Play is stricter because marketing text must stay under ~20%
 * of the image area, and long headlines force the type down.
 */
export const COPY_BUDGETS = {
  ios: { headline: 34, subhead: 60 },
  play: { headline: 26, subhead: 0 },
} as const;
