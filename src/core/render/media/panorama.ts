/**
 * Seamless-set panorama slicing (P10).
 *
 * One wide backdrop is divided into `count` vertical slices, one per panel. The
 * nominal slice for panel i is exactly `[i/n, (i+1)/n]`, so the visible source
 * regions tile 0..1 with no gap and no double-draw. The *drawn* region is
 * extended by 2% into its neighbours and mapped so the nominal part still lands
 * on the canvas exactly: the overlap is clipped outside the canvas, which hides
 * rounding and resampling seams without shifting the composition.
 *
 * The maths lives here, away from the canvas, so the slice contract is testable
 * without a DOM. `drawPanoramaSlice` is deliberately the only drawing code.
 */

import type { Drawable } from "../canvas";
import type { Ctx2D } from "../frames";

export const PANORAMA_OVERLAP = 0.02;

export interface PanoramaSlice {
  index: number;
  count: number;
  /** Nominal source range, fractions of the asset width. */
  start: number;
  end: number;
  /** Source range actually sampled, including the overlap into neighbours. */
  drawStart: number;
  drawEnd: number;
  /** Destination rect as fractions of the canvas width. */
  x: number;
  w: number;
}

function clamp(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

/** Geometry for one panel's slice. `index` is zero-based. */
export function panoramaSlice(
  index: number,
  count: number,
  overlap = PANORAMA_OVERLAP,
): PanoramaSlice {
  const n = Math.max(1, Math.round(count));
  const i = Math.min(n - 1, Math.max(0, Math.round(index)));
  const width = 1 / n;
  const start = i * width;
  const end = start + width;
  const pad = width * clamp(overlap, 0, 0.25);
  const drawStart = Math.max(0, start - pad);
  const drawEnd = Math.min(1, end + pad);
  return {
    index: i,
    count: n,
    start,
    end,
    drawStart,
    drawEnd,
    x: (drawStart - start) / width,
    w: (drawEnd - drawStart) / width,
  };
}

/**
 * Paint one panorama slice over the full canvas.
 *
 * Returns false when the asset is unusable, so the caller can fall back to the
 * ordinary per-panel backdrop instead of leaving a gap.
 */
export function drawPanoramaSlice(
  ctx: Ctx2D,
  image: Drawable | null | undefined,
  width: number,
  height: number,
  index: number,
  count: number,
  overlap = PANORAMA_OVERLAP,
): boolean {
  if (!image || image.width < 1 || image.height < 1) return false;
  const slice = panoramaSlice(index, count, overlap);
  const sx = slice.drawStart * image.width;
  const sw = Math.max(0.5, (slice.drawEnd - slice.drawStart) * image.width);
  const dx = slice.x * width;
  const dw = slice.w * width;

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image as unknown as CanvasImageSource,
    sx,
    0,
    sw,
    image.height,
    dx,
    0,
    dw,
    height,
  );
  ctx.restore();
  return true;
}
