import { rowVariance } from "./raster";
import type { Plane } from "./raster";

/**
 * Chrome removal.
 *
 * The OS status bar and home indicator are not part of the app, and they are the
 * two things that most obviously give away a raw screenshot. Nominal insets come
 * from the device's real proportions; the refinement only *reduces* the crop when
 * the app clearly draws into that strip (a full-bleed photo under the status bar).
 *
 * An earlier version walked inward while rows were flat, which always over-cropped
 * by the search window and ate the app's own header. Cropping must never invent
 * content loss.
 */

export interface CropInsets {
  top: number;
  bottom: number;
}

/**
 * 132 / 2556 and 102 / 2556, measured from a 1179×2556 iPhone capture. Android's
 * status bar is within a percent of the same share of height, and guessing the
 * platform from the aspect ratio is unreliable (2.17 vs 2.22), so one set is used.
 */
const TOP_SHARE = 132 / 2556;
const BOTTOM_SHARE = 102 / 2556;

export function nominalInsets(height: number): CropInsets {
  return {
    top: Math.round(height * TOP_SHARE),
    bottom: Math.round(height * BOTTOM_SHARE),
  };
}

/** Row variance above which a row is treated as content rather than chrome. */
const CONTENT_VARIANCE = 0.0009;
/** Share of the strip that must be content before we stop cropping it. */
const FULL_BLEED_SHARE = 0.5;

export interface RefineOptions {
  contentVariance?: number;
}

/**
 * Crop the nominal strip unless more than half of it is busy, which means the app
 * is drawing there and the strip is not chrome.
 */
export function refineInsets(plane: Plane, nominal: CropInsets, options: RefineOptions = {}): CropInsets {
  const threshold = options.contentVariance ?? CONTENT_VARIANCE;
  return {
    top: stripIsChrome(plane, 0, nominal.top, threshold) ? nominal.top : 0,
    bottom: stripIsChrome(
      plane,
      plane.height - nominal.bottom,
      plane.height,
      threshold,
    )
      ? nominal.bottom
      : 0,
  };
}

function stripIsChrome(plane: Plane, from: number, to: number, threshold: number): boolean {
  const start = Math.max(0, Math.min(plane.height, from));
  const end = Math.max(start, Math.min(plane.height, to));
  const rows = end - start;
  if (rows === 0) return false;

  let busy = 0;
  for (let y = start; y < end; y++) {
    if (rowVariance(plane, y) > threshold) busy++;
  }
  return busy / rows < FULL_BLEED_SHARE;
}

export function cropBox(width: number, height: number, insets: CropInsets) {
  return {
    x0: 0,
    y0: Math.min(height - 1, insets.top),
    x1: width,
    y1: Math.max(1, height - insets.bottom),
  };
}
