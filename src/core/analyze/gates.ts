import { THRESHOLDS } from "./thresholds";
import {
  colourVariance,
  edgeDensity,
  isRed,
  rect,
  rowMeans,
  rowVariance,
  stats,
  toPlane,
} from "./raster";
import type { Plane, Raster } from "./raster";
import { countRows } from "./descriptors";
import type { QualityReport } from "../schema/analysis";

/**
 * Quality gates, all measured on the normalised luminance plane and the small RGBA
 * raster. Each rule here exists to catch a screenshot that would embarrass the
 * listing: a keyboard, an error dialog, a splash screen, a debug banner.
 *
 * The gate that matters most in practice is `hasKeyboard`: it is the single most
 * common bad upload, because people take screenshots while typing.
 */

export function measureQuality(raster: Raster, plane: Plane = toPlane(raster)): QualityReport {
  const overall = stats(plane);
  const centre = rect(plane, 0.2, 0.2, 0.8, 0.8);
  const centreEdges = edgeDensity(plane, THRESHOLDS.edgeLevel, centre);

  const isEmpty =
    centreEdges < THRESHOLDS.emptyEdgeDensity &&
    colourVariance(raster, centre) < THRESHOLDS.emptyColourVariance &&
    edgeDensity(plane, THRESHOLDS.edgeLevel) < THRESHOLDS.emptyOverallEdgeDensity &&
    countRows(rowMeans(plane)) <= 2;

  return {
    hasKeyboard: detectKeyboard(plane),
    isEmpty,
    hasError: detectError(raster),
    hasDebugBanner: detectDebugBanner(raster, plane),
    hasSystemDialog: detectSystemDialog(plane),
    hasToast: detectToast(plane),
    hasPII: false,
    isSplashOrLogin: detectSplash(raster, plane, isEmpty),
    textHeavy: edgeDensity(plane, THRESHOLDS.edgeLevel) > THRESHOLDS.textHeavyEdgeDensity,
    luminance: overall.mean,
    contrast: overall.std,
  };
}

/**
 * Keyboards are made of horizontal lines that span most of the width: one above
 * and below every key row, plus the suggestion strip. Counting those full-width
 * boundaries is far more stable than counting "texty rows", which every app has.
 */
export function detectKeyboard(plane: Plane): boolean {
  const from = Math.floor(plane.height * 0.68);
  const boundaries: number[] = [];

  for (let y = from; y < plane.height - 2; y++) {
    let covered = 0;
    for (let x = 0; x < plane.width; x++) {
      const above = plane.value[(y - 2) * plane.width + x] ?? 0;
      const here = plane.value[y * plane.width + x] ?? 0;
      if (Math.abs(here - above) > 0.06) covered++;
    }
    if (covered / plane.width > 0.35) boundaries.push(y);
  }

  let groups = 0;
  let last = -10;
  for (const y of boundaries) {
    if (y - last > 4) groups++;
    last = y;
  }
  return groups >= 6;
}

/**
 * A red-dominant alert: enough red overall, and clustered into at least one block
 * rather than scattered brand colour.
 */
export function detectError(raster: Raster): boolean {
  const share = redShareOf(raster);
  if (share < THRESHOLDS.errorRedShare) return false;

  const blocksX = 8;
  const blocksY = 16;
  let maxBlock = 0;
  for (let by = 0; by < blocksY; by++) {
    for (let bx = 0; bx < blocksX; bx++) {
      const x0 = Math.floor((bx * raster.width) / blocksX);
      const x1 = Math.floor(((bx + 1) * raster.width) / blocksX);
      const y0 = Math.floor((by * raster.height) / blocksY);
      const y1 = Math.floor(((by + 1) * raster.height) / blocksY);
      let red = 0;
      let count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * raster.width + x) * 4;
          if (isRed(raster.data[i] ?? 0, raster.data[i + 1] ?? 0, raster.data[i + 2] ?? 0)) red++;
          count++;
        }
      }
      if (count > 0) maxBlock = Math.max(maxBlock, red / count);
    }
  }
  return maxBlock > 0.3;
}

function redShareOf(raster: Raster): number {
  let red = 0;
  const total = raster.width * raster.height;
  for (let i = 0; i < raster.data.length; i += 4) {
    if (isRed(raster.data[i] ?? 0, raster.data[i + 1] ?? 0, raster.data[i + 2] ?? 0)) red++;
  }
  return total === 0 ? 0 : red / total;
}

/** A saturated full-width strip in the top 12%. */
export function detectDebugBanner(raster: Raster, plane: Plane): boolean {
  const box = rect(plane, 0, 0, 1, 0.12);
  let saturated = 0;
  let count = 0;
  for (let y = box.y0; y < box.y1; y++) {
    for (let x = box.x0; x < box.x1; x++) {
      const i = (y * raster.width + x) * 4;
      const r = raster.data[i] ?? 0;
      const g = raster.data[i + 1] ?? 0;
      const b = raster.data[i + 2] ?? 0;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max > 40 && (max - min) / max > 0.35) saturated++;
      count++;
    }
  }
  if (count === 0) return false;
  const share = saturated / count;
  return share > 0.8 && edgeDensity(plane, THRESHOLDS.edgeLevel * 1.5, box) > 0.02;
}

/**
 * A modal: a large flat centre, a flat border, and a strong step between them —
 * i.e. a scrim with a dialog on top of it.
 */
export function detectSystemDialog(plane: Plane): boolean {
  const centre = stats(plane, rect(plane, 0.18, 0.28, 0.82, 0.72));
  const border = meanOfBands(plane);
  const centreArea = 0.64 * 0.44;

  return (
    centreArea > 0.3 &&
    centreArea < 0.65 &&
    centre.std < 0.05 &&
    border.std < 0.08 &&
    Math.abs(centre.mean - border.mean) > 0.3
  );
}

function meanOfBands(plane: Plane): { mean: number; std: number } {
  const left = stats(plane, rect(plane, 0, 0.3, 0.1, 0.7));
  const right = stats(plane, rect(plane, 0.9, 0.3, 1, 0.7));
  const top = stats(plane, rect(plane, 0.3, 0, 0.7, 0.06));
  const bottom = stats(plane, rect(plane, 0.3, 0.94, 0.7, 1));
  const samples = [left, right, top, bottom];
  const mean = samples.reduce((sum, s) => sum + s.mean, 0) / samples.length;
  const std = samples.reduce((sum, s) => sum + s.std, 0) / samples.length;
  return { mean, std };
}

/**
 * A toast is a short, flat, high-contrast pill over the lower third with a shadow
 * underneath. The width constraint is what separates it from a full-width card.
 */
export function detectToast(plane: Plane): boolean {
  const from = Math.floor(plane.height * 0.55);
  const to = Math.floor(plane.height * 0.88);

  for (let y = from; y < to; y++) {
    const band = stats(plane, {
      x0: 0,
      y0: y,
      x1: plane.width,
      y1: Math.min(plane.height, y + 1),
    });
    const rowStd = band.std;
    if (rowStd > 0.008) continue;

    const above = stats(plane, {
      x0: 0,
      y0: Math.max(0, y - 3),
      x1: plane.width,
      y1: y,
    });
    if (Math.abs(above.mean - band.mean) < 0.25) continue;

    const mid = plane.value[y * plane.width + Math.floor(plane.width / 2)] ?? 0;
    let run = 0;
    for (let x = 0; x < plane.width; x++) {
      if (Math.abs((plane.value[y * plane.width + x] ?? 0) - mid) < 0.05) run++;
    }
    const share = run / plane.width;
    if (share > 0.35 && share < 0.9) {
      // Shadow: the next rows are darker than the pill itself.
      const below = stats(plane, {
        x0: 0,
        y0: Math.min(plane.height - 1, y + 2),
        x1: plane.width,
        y1: Math.min(plane.height, y + 5),
      });
      if (below.mean < band.mean - 0.03) return true;
    }
  }
  return false;
}

/**
 * Splash/login: one or two flat colour regions, almost no edges, and content that
 * occupies a small band — a logo on white. An empty state looks similar, which is
 * why the caller passes `isEmpty` and splash yields to it.
 */
export function detectSplash(
  raster: Raster,
  plane: Plane,
  isEmpty: boolean,
): boolean {
  if (isEmpty) return false;
  // A splash is one flat field; repeated blocks are a list or a dashboard.
  if (countRows(rowMeans(plane)) > 2) return false;
  const clusters = dominantBucketCount(raster);
  if (clusters > THRESHOLDS.splashClusters) return false;

  const overall = edgeDensity(plane, THRESHOLDS.edgeLevel);
  if (overall > 0.03) return false;

  let contentRows = 0;
  for (let y = 0; y < plane.height; y++) {
    if (rowVariance(plane, y) > 0.0012) contentRows++;
  }
  return contentRows / plane.height < 0.3;
}

/** Buckets holding at least 10% of pixels, quantised to 4 bits per channel. */
export function dominantBucketCount(raster: Raster): number {
  const counts = new Map<number, number>();
  const total = raster.width * raster.height;
  for (let i = 0; i < raster.data.length; i += 4) {
    const key =
      (((raster.data[i] ?? 0) >> 4) << 8) |
      (((raster.data[i + 1] ?? 0) >> 4) << 4) |
      ((raster.data[i + 2] ?? 0) >> 4);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let dominant = 0;
  for (const count of counts.values()) if (count / total >= 0.1) dominant++;
  return dominant;
}
