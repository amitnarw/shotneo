import type { SizeSpec, StoreRules } from "./types";

/**
 * Google Play screenshot rules.
 *
 * Verified against Play Console Help, November 2026.
 * Re-verify before launch: https://support.google.com/googleplay/android-developer/
 *
 * Play does not require exact pixel sizes for phone screenshots, it constrains
 * them: 320-3840 px per side, longest:shortest <= 2.3, <= 8 MB, 2-8 files.
 * The entries below are the recommended sizes we render, not a whitelist.
 */

const lastVerified = "2026-12-13";

function spec(
  id: string,
  group: string,
  deviceClass: string,
  label: string,
  width: number,
  height: number,
  note?: string,
): SizeSpec {
  return { id, store: "play", group, deviceClass, label, width, height, ...(note ? { note } : {}) };
}

export const PLAY_SIZES: SizeSpec[] = [
  spec("play.phone.1080x1920", "play.phone", "Phone", "Phone (portrait)", 1080, 1920, "Recommended: >= 1080 px"),
  spec("play.phone.1920x1080", "play.phone", "Phone", "Phone (landscape)", 1920, 1080),
  spec("play.tablet.2560x1600", "play.tablet", "10\" tablet", "10\" tablet", 2560, 1600, "Tablets need at least 4 screenshots"),
  spec("play.tablet.1600x2560", "play.tablet", "10\" tablet", "10\" tablet (portrait)", 1600, 2560, "Tablets need at least 4 screenshots"),
  spec("play.foldable.inner.1x1", "play.foldable", "Foldable (inner)", "Foldable inner 1:1", 1600, 1600),
  spec("play.foldable.landscape.4x3", "play.foldable", "Foldable (landscape)", "Foldable landscape 4:3", 1600, 1200),
  spec("play.foldable.folded.10x16", "play.foldable", "Foldable (folded)", "Foldable folded 10:16", 1000, 1600),
];

export const PLAY_FEATURE_GRAPHIC: SizeSpec = {
  id: "play.feature-graphic",
  store: "play",
  group: "play.feature",
  deviceClass: "Feature graphic",
  label: "Feature graphic",
  width: 1024,
  height: 500,
  note: "Required. No alpha channel.",
};

export const PLAY_RULES: StoreRules = {
  store: "play",
  minCount: 2,
  maxCount: 8,
  allowAlpha: true,
  maxBytes: 8 * 1024 * 1024,
  minSide: 320,
  maxSide: 3840,
  maxAspect: 2.3,
  exactSizes: false,
  requiredGroups: [],
  featuredAsset: PLAY_FEATURE_GRAPHIC,
  lastVerified,
};
