/**
 * Content model shared by the phrase library, the Copilot response and the renderer.
 *
 * A "slot" is one panel in the store listing. Panels can outnumber screenshots:
 * only `app` and `compare` panels need an uploaded screenshot; every other panel
 * draws copy on the theme background.
 *
 * `content.slots` keeps its name across versions: export, ZIP and plan code all
 * index off it.
 */

import type { LayoutKind } from "./template";

export type PanelType =
  | "app"
  | "statement"
  | "feature"
  | "stat"
  | "proof"
  | "compare"
  | "cta";

export interface PanelBase {
  slot: number;
  type: PanelType;
  headline: string;
  subhead: string | null;
  layout: LayoutKind;
  icon?: string | null;
}

export interface AppPanel extends PanelBase {
  type: "app";
  /** Which uploaded screen this panel uses. Null means "screenshot missing". */
  screenId: string | null;
}

export interface StatementPanel extends PanelBase { type: "statement" }
export interface FeaturePanel extends PanelBase { type: "feature" }

export interface StatPanel extends PanelBase {
  type: "stat";
  /** User-typed only, never generated or AI-written. */
  value: string;
  /** User-typed only, never generated or AI-written. */
  label: string;
}

export interface ProofPanel extends PanelBase {
  type: "proof";
  /** User-typed only. */
  quote?: string | null;
  /** User-typed only. */
  source?: string | null;
}

export interface ComparePanel extends PanelBase {
  type: "compare";
  beforeScreenId: string | null;
  afterScreenId: string | null;
  beforeLabel: string;
  afterLabel: string;
}

export interface CtaPanel extends PanelBase {
  type: "cta";
  line: string;
  sub: string | null;
}

export type ContentSlot =
  | AppPanel
  | StatementPanel
  | FeaturePanel
  | StatPanel
  | ProofPanel
  | ComparePanel
  | CtaPanel;

export interface ContentSpec {
  slots: ContentSlot[];
  tone: Tone;
  source: "library" | "ai" | "user";
}

export type Tone = "bold" | "warm" | "technical" | "playful";

/** Character budgets. Play is stricter because marketing text must stay under ~20%
 * of the image area, and long headlines force the type down. */
export const COPY_BUDGETS = {
  ios: { headline: 34, subhead: 60 },
  play: { headline: 26, subhead: 0 },
} as const;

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

export interface Phrase {
  h: string;
  s?: string;
}
