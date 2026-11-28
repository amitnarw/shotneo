import { ANALYSIS_WIDTH } from "../schema/analysis";
import type { ScreenAnalysis } from "../schema/analysis";
import { cropBox, nominalInsets, refineInsets } from "./crop";
import { describe } from "./descriptors";
import { measureQuality } from "./gates";
import { extractPalette } from "./palette";
import { dHash } from "./phash";
import { rankScreens } from "./rank";
import { colourVariance, cropRaster, edgeDensity, toPlane } from "./raster";
import type { Raster } from "./raster";

/**
 * Analyzer entry points.
 *
 * The browser wrapper decodes each screenshot once at 256 px wide, then everything
 * downstream is pure array work. That is what keeps the whole pass under the
 * 500 ms budget in `docs/06-analyzer.md §8` — full-resolution decoding is never
 * needed to decide that a screenshot has a keyboard in it.
 */

export interface AnalyzeInput {
  id: string;
  source: CanvasImageSource;
  width: number;
  height: number;
}

export interface RasterInput {
  id: string;
  raster: Raster;
  /** Original pixel size, used for the `cropped` report. */
  width?: number;
  height?: number;
}

export function analyzeRaster(input: RasterInput): ScreenAnalysis {
  const raster = input.raster;
  const fullWidth = input.width ?? raster.width;
  const fullHeight = input.height ?? raster.height;
  const scale = fullWidth / raster.width;

  const plane = toPlane(raster);
  const nominal = nominalInsets(raster.height);
  const insets = refineInsets(plane, nominal);
  const cropped = cropRaster(raster, cropBox(raster.width, raster.height, insets));
  const croppedPlane = toPlane(cropped);

  const quality = measureQuality(cropped, croppedPlane);
  const extracted = extractPalette(cropped);
  // Calibrated against the fixtures: a dense list lands near 0.5, a mostly empty
  // screen near 0.1, and a photo-heavy screen higher through colour variance.
  const richness = clamp01(
    edgeDensity(croppedPlane, 0.09) * 4 + colourVariance(cropped) * 6,
  );
  const descriptors = describe(croppedPlane, cropped, quality, extracted.isDark);

  return {
    id: input.id,
    width: fullWidth,
    height: fullHeight,
    cropped: {
      top: Math.round(insets.top * scale),
      bottom: Math.round(insets.bottom * scale),
    },
    quality,
    palette: extracted.palette,
    isDark: extracted.isDark,
    richness,
    hash: dHash(cropped, croppedPlane),
    descriptors,
    score: 0,
    slot: null,
    reasons: [],
  };
}

/** Draw a source onto a 256-wide canvas and read it back. */
export function rasterFromSource(
  source: CanvasImageSource,
  width = ANALYSIS_WIDTH,
): Raster | null {
  if (typeof document === "undefined" && typeof OffscreenCanvas === "undefined") return null;

  const sourceWidth = (source as { width?: number }).width ?? 0;
  const sourceHeight = (source as { height?: number }).height ?? 0;
  if (sourceWidth <= 0 || sourceHeight <= 0) return null;

  const height = Math.max(1, Math.round((sourceHeight * width) / sourceWidth));
  const canvas =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(width, height)
      : document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) return null;

  ctx.drawImage(source, 0, 0, width, height);
  const image = ctx.getImageData(0, 0, width, height);
  return { width, height, data: image.data };
}

/** Analyze everything, then rank and assign slots. */
export async function analyzeScreens(inputs: AnalyzeInput[]): Promise<ScreenAnalysis[]> {
  const analyses: ScreenAnalysis[] = [];

  for (const input of inputs) {
    const raster = rasterFromSource(input.source);
    if (!raster) continue;
    analyses.push(
      analyzeRaster({ id: input.id, raster, width: input.width, height: input.height }),
    );
    // Yield so a large batch does not freeze the tab while decoding.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return rankScreens(analyses);
}

/** Median top inset across a set, for the one-line "we removed X px" UI note. */
export function medianCrop(analyses: ScreenAnalysis[]): { top: number; bottom: number } {
  if (analyses.length === 0) return { top: 0, bottom: 0 };
  const tops = analyses.map((a) => a.cropped.top).sort((a, b) => a - b);
  const bottoms = analyses.map((a) => a.cropped.bottom).sort((a, b) => a - b);
  return {
    top: tops[Math.floor(tops.length / 2)] ?? 0,
    bottom: bottoms[Math.floor(bottoms.length / 2)] ?? 0,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export type { Raster };
