import type { ScreenKind } from "./content";

/**
 * The analyzer contract from `docs/06-analyzer.md §1`.
 *
 * Everything here is derived from pixels: no OCR, no network, no model. The
 * descriptor is the only thing the Copilot ever sees, so it has to be honest about
 * what was measurable and say "unknown" when it was not.
 */
export interface QualityReport {
  hasKeyboard: boolean;
  /** Empty state / "0 items". */
  isEmpty: boolean;
  /** Red-dominant alert region. */
  hasError: boolean;
  hasDebugBanner: boolean;
  hasSystemDialog: boolean;
  hasToast: boolean;
  /** Reserved: needs OCR. Always false in v1. */
  hasPII: boolean;
  isSplashOrLogin: boolean;
  /** More than 60% of the area is text-like edges. */
  textHeavy: boolean;
  /** 0..1 mean. */
  luminance: number;
  /** Standard deviation of luminance. */
  contrast: number;
}

export interface ScreenDescriptor {
  kind: ScreenKind;
  hasChart: boolean;
  hasMap: boolean;
  hasPhoto: boolean;
  /** Large numeric KPIs. */
  hasNumbers: boolean;
  /** Approximate list rows. */
  rowCount: number;
  dominantTone: "light" | "dark" | "colourful" | "monochrome";
  focal: "top" | "middle" | "bottom";
  /** One generated line, e.g. "chart, 3 KPI cards, dark". */
  summary: string;
}

export interface ScreenAnalysis {
  id: string;
  width: number;
  height: number;
  /** Pixels removed from the top and bottom. */
  cropped: { top: number; bottom: number };
  quality: QualityReport;
  /** Five hex values, sorted by dominance. */
  palette: string[];
  isDark: boolean;
  /** 0..1 visual density score. */
  richness: number;
  /** dHash, 16 hex characters (64 bits). */
  hash: string;
  descriptors: ScreenDescriptor;
  score: number;
  /** Assigned 1..N, or null when excluded. */
  slot: number | null;
  /** Human-readable explanation, shown in the UI. */
  reasons: string[];
}

export const ANALYSIS_WIDTH = 256;

/** Hard exclusions from `docs/06-analyzer.md §6`. */
export const HARD_EXCLUSIONS = [
  "hasKeyboard",
  "hasSystemDialog",
  "hasError",
  "hasDebugBanner",
  "hasToast",
  "isSplashOrLogin",
] as const;

export type HardExclusion = (typeof HARD_EXCLUSIONS)[number];
