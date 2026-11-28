import { edgeDensity, rect, rowMeans, rowVariance, stats, toPlane } from "./raster";
import type { Plane, Raster } from "./raster";
import type { QualityReport, ScreenDescriptor } from "../schema/analysis";
import type { ScreenKind } from "../schema/content";

/**
 * Structural description.
 *
 * These are cheap layout signals — rows, bars, grids, bubbles, chevrons — not
 * semantic understanding. When none of them are convincing the answer is
 * "unknown", which is better than confidently captioning a map as a settings page.
 *
 * The order of the rules in `classify` is the design: unambiguous structures
 * (calendar grid, chart bars, chat bubbles) win before general ones (rows → list).
 */

export interface LayoutFeatures {
  rowCount: number;
  bars: number;
  gridLines: number;
  chevronRows: number;
  bubbles: number;
  fieldBands: number;
  photoShare: number;
  cta: boolean;
  saturation: number;
  colourClusters: number;
}

export function layoutFeatures(raster: Raster, plane: Plane = toPlane(raster)): LayoutFeatures {
  return {
    rowCount: countRows(rowMeans(plane)),
    bars: countBars(plane),
    gridLines: countGridLines(plane),
    chevronRows: countChevronRows(raster, plane),
    bubbles: countBubbleAlternation(plane),
    fieldBands: countFieldBands(plane),
    photoShare: colourfulFlatShare(raster, plane),
    cta: hasCtaBanner(raster, plane),
    saturation: meanSaturation(raster),
    colourClusters: countColourClusters(raster),
  };
}

/**
 * Cards are runs in the row-mean profile that are clearly off the page background.
 *
 * The profile is compared against the margins, not against adjacent rows: an icon
 * or a line of text inside a card makes the row *more* different, so it cannot split
 * the run the way an edge count does. Gaps between cards return to the background
 * and end the run.
 */
export function countRows(means: Float32Array): number {
  const height = means.length;
  if (height === 0) return 0;

  const margin = Math.max(2, Math.round(height * 0.02));
  let bgSum = 0;
  let bgCount = 0;
  for (let y = 0; y < margin; y++) {
    bgSum += means[y] ?? 0;
    bgCount++;
  }
  for (let y = height - margin; y < height; y++) {
    bgSum += means[y] ?? 0;
    bgCount++;
  }
  const bg = bgCount > 0 ? bgSum / bgCount : 0;

  const threshold = 0.02;
  const minRun = Math.max(6, Math.floor(height * 0.03));
  const maxRun = Math.floor(height * 0.35);

  let rows = 0;
  let runStart = -1;
  for (let y = 0; y <= height; y++) {
    const deviates = y < height && Math.abs((means[y] ?? 0) - bg) > threshold;
    if (deviates && runStart < 0) runStart = y;
    if (!deviates && runStart >= 0) {
      const length = y - runStart;
      if (length >= minRun && length <= maxRun) rows++;
      runStart = -1;
    }
  }

  return Math.min(20, rows);
}

/**
 * Chart bars: flat vertical runs that all start from the same baseline and rise to
 * different heights.
 *
 * Each column is reduced to its longest run of constant luminance offset from the
 * band's background. Glyph stems and table rows produce short runs; a bar produces
 * one long run. Requiring at least two distinct heights is what stops a row of
 * full-height cards from reading as a bar chart.
 */
function countBars(plane: Plane): number {
  const y0 = Math.floor(plane.height * 0.4);
  const y1 = Math.floor(plane.height * 0.93);
  const bandHeight = y1 - y0;
  if (bandHeight < 20) return 0;

  const bg = backgroundLuma(plane, y0);
  const minRun = Math.max(10, Math.floor(plane.height * 0.08));
  const columns: Array<{ len: number; end: number } | null> = [];

  for (let x = 0; x < plane.width; x++) {
    let runStart = y0;
    let best: { len: number; end: number } | null = null;

    const close = (from: number, to: number) => {
      const len = to - from;
      if (len < minRun) return;
      let sum = 0;
      for (let y = from; y < to; y++) sum += plane.value[y * plane.width + x] ?? 0;
      const mean = sum / len;
      if (Math.abs(mean - bg) < 0.06) return;
      if (!best || len > best.len) best = { len, end: to };
    };

    for (let y = y0 + 1; y <= y1; y++) {
      const prev = plane.value[(y - 1) * plane.width + x] ?? 0;
      const here = y < y1 ? (plane.value[y * plane.width + x] ?? 0) : prev + 1;
      if (Math.abs(here - prev) > 0.02) {
        close(runStart, y);
        runStart = y;
      }
    }
    columns.push(best);
  }

  const minWidth = Math.max(3, Math.floor(plane.width * 0.025));
  const maxWidth = Math.floor(plane.width * 0.2);
  const groups: Array<{ start: number; end: number; len: number; endRow: number }> = [];
  let start = -1;

  for (let x = 0; x <= plane.width; x++) {
    const column = x < plane.width ? columns[x] : null;
    const compatible =
      column !== null &&
      column !== undefined &&
      (start < 0 || Math.abs(column.end - (groups.length >= 0 ? lastEndRow(columns, start, x) : column.end)) < plane.height * 0.06);

    if (compatible && start < 0) start = x;
    else if (!compatible && start >= 0) {
      const groupColumns = columns.slice(start, x).filter(Boolean) as Array<{ len: number; end: number }>;
      const widths = x - start;
      if (widths >= minWidth && widths <= maxWidth) {
        const endRow = groupColumns.reduce((sum, c) => sum + c.end, 0) / groupColumns.length;
        const len = groupColumns.reduce((sum, c) => sum + c.len, 0) / groupColumns.length;
        groups.push({ start, end: x - 1, len, endRow });
      }
      start = -1;
    }
  }

  if (groups.length < 3) return 0;
  const heights = groups.map((g) => Math.round(g.len));
  const distinct = new Set(heights.map((h) => Math.round(h / 4))).size;
  return distinct >= 2 ? groups.length : 0;
}

function lastEndRow(
  columns: Array<{ len: number; end: number } | null>,
  from: number,
  to: number,
): number {
  for (let x = to - 1; x >= from; x--) {
    const c = columns[x];
    if (c) return c.end;
  }
  return 0;
}

function backgroundLuma(plane: Plane, y: number): number {
  let sum = 0;
  let count = 0;
  for (let dy = 0; dy < 4; dy++) {
    const row = Math.min(plane.height - 1, y + dy);
    for (let x = 0; x < plane.width; x++) {
      sum += plane.value[row * plane.width + x] ?? 0;
      count++;
    }
  }
  return count === 0 ? 0 : sum / count;
}

/** Long horizontal and vertical lines, the skeleton of a calendar grid. */
function countGridLines(plane: Plane): number {
  return Math.min(countLines(plane, "horizontal"), countLines(plane, "vertical"));
}

function countLines(plane: Plane, direction: "horizontal" | "vertical"): number {
  const across = direction === "horizontal" ? plane.width : plane.height;
  const along = direction === "horizontal" ? plane.height : plane.width;
  const threshold = across * 0.45;
  const lines: number[] = [];

  for (let a = 2; a < along - 2; a++) {
    let count = 0;
    for (let c = 0; c < across; c++) {
      const x = direction === "horizontal" ? c : a;
      const y = direction === "horizontal" ? a : c;
      const other = direction === "horizontal"
        ? (plane.value[(y - 2) * plane.width + x] ?? 0)
        : (plane.value[y * plane.width + (x - 2)] ?? 0);
      const value = plane.value[y * plane.width + x] ?? 0;
      if (Math.abs(value - other) > 0.06) count++;
    }
    if (count >= threshold) lines.push(a);
  }

  let groups = 0;
  let last = -5;
  for (const line of lines) {
    if (line - last > 4) groups++;
    last = line;
  }
  return groups;
}

/** Rows with a small high-contrast mark close to the right edge. */
function countChevronRows(raster: Raster, plane: Plane): number {
  const x0 = Math.floor(raster.width * 0.86);
  const x1 = Math.floor(raster.width * 0.98);
  let rows = 0;
  let inRow = false;

  for (let y = 0; y < plane.height; y++) {
    let contrast = 0;
    for (let x = x0; x < x1; x++) {
      const background = plane.value[y * plane.width + Math.max(0, x0 - 6)] ?? 0;
      const value = plane.value[y * plane.width + x] ?? 0;
      if (Math.abs(value - background) > 0.22) contrast++;
    }
    const active = contrast >= 2;
    if (active && !inRow) {
      rows++;
      inRow = true;
    } else if (!active) {
      inRow = false;
    }
  }
  return rows;
}

/** Content groups whose centre of mass alternates left and right. */
function countBubbleAlternation(plane: Plane): number {
  const startY = Math.floor(plane.height * 0.12);
  const endY = Math.floor(plane.height * 0.9);
  const sides: Array<"left" | "right"> = [];
  let y = startY;

  while (y < endY) {
    if (rowVariance(plane, y) < 0.0008) {
      y++;
      continue;
    }

    let groupEnd = y;
    while (groupEnd < endY && rowVariance(plane, groupEnd) >= 0.0008) groupEnd++;
    const groupHeight = groupEnd - y;

    if (groupHeight >= 3 && groupHeight <= plane.height * 0.12) {
      let sumX = 0;
      let weight = 0;
      for (let gy = y; gy < groupEnd; gy++) {
        for (let x = 1; x < plane.width; x++) {
          const v = Math.abs(
            (plane.value[gy * plane.width + x] ?? 0) -
              (plane.value[gy * plane.width + x - 1] ?? 0),
          );
          if (v > 0.01) {
            sumX += x * v;
            weight += v;
          }
        }
      }
      if (weight > 0) {
        const centre = sumX / weight / plane.width;
        if (centre < 0.42) sides.push("left");
        else if (centre > 0.58) sides.push("right");
      }
    }
    y = groupEnd + 1;
  }

  let alternations = 0;
  for (let i = 1; i < sides.length; i++) {
    if (sides[i] !== sides[i - 1]) alternations++;
  }
  return alternations;
}

/** Repeated horizontal outlines: form fields. */
function countFieldBands(plane: Plane): number {
  const means = rowMeans(plane);
  let bands = 0;
  for (let y = 2; y < plane.height - 2; y++) {
    const above = means[y - 2] ?? 0;
    const below = means[y + 2] ?? 0;
    const here = means[y] ?? 0;
    if (Math.abs(here - above) > 0.015 && Math.abs(here - below) > 0.015) bands++;
  }
  return bands;
}

/**
 * Share of the image covered by mid-luminance, saturated, low-detail regions —
 * photos, map tiles, album art. Dark backgrounds are excluded: an empty dark cell
 * is not a photo.
 */
function colourfulFlatShare(raster: Raster, plane: Plane): number {
  const cells = 10;
  let flat = 0;
  let total = 0;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const box = rect(plane, gx / cells, gy / cells, (gx + 1) / cells, (gy + 1) / cells);
      const cell = stats(plane, box);
      const edges = edgeDensity(plane, 0.12, box);
      const saturation = meanSaturation(raster, box);
      total++;
      if (cell.mean > 0.22 && cell.mean < 0.92 && cell.std < 0.16 && edges < 0.12 && saturation > 0.2) {
        flat++;
      }
    }
  }
  return total === 0 ? 0 : flat / total;
}

function meanSaturation(raster: Raster, box?: { x0: number; y0: number; x1: number; y1: number }): number {
  const area = box ?? { x0: 0, y0: 0, x1: raster.width, y1: raster.height };
  let sum = 0;
  let count = 0;
  for (let y = area.y0; y < area.y1; y += 2) {
    for (let x = area.x0; x < area.x1; x += 2) {
      const i = (y * raster.width + x) * 4;
      const r = raster.data[i] ?? 0;
      const g = raster.data[i + 1] ?? 0;
      const b = raster.data[i + 2] ?? 0;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max > 0) sum += (max - min) / max;
      count++;
    }
  }
  return count === 0 ? 0 : sum / count;
}

function countColourClusters(raster: Raster): number {
  const seen = new Set<number>();
  for (let i = 0; i < raster.data.length; i += 4) {
    const key =
      (((raster.data[i] ?? 0) >> 5) << 6) |
      (((raster.data[i + 1] ?? 0) >> 5) << 3) |
      ((raster.data[i + 2] ?? 0) >> 5);
    seen.add(key);
  }
  return seen.size;
}

/**
 * A primary CTA: a block of rows dominated by saturated colour, at least half the
 * width, sitting on a background of a very different tone.
 *
 * Saturated share rather than a contiguous run, because the label inside the
 * button is white and would split a run in two.
 */
function hasCtaBanner(raster: Raster, plane: Plane): boolean {
  const from = Math.floor(plane.height * 0.5);
  const to = Math.floor(plane.height * 0.92);
  const minBlock = Math.max(3, Math.floor(plane.height * 0.025));

  let blockRun = 0;
  let blockStart = from;
  for (let y = from; y < to; y++) {
    const rowMean = meanRow(plane, y);
    const above = meanRows(plane, blockStart - 6, blockStart - 2);
    const step = Math.abs(rowMean - above) > 0.08;

    let saturated = 0;
    for (let x = 0; x < plane.width; x++) {
      const i = (y * raster.width + Math.min(raster.width - 1, Math.round((x * raster.width) / plane.width))) * 4;
      const r = raster.data[i] ?? 0;
      const g = raster.data[i + 1] ?? 0;
      const b = raster.data[i + 2] ?? 0;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max > 0 && (max - min) / max > 0.3) saturated++;
    }

    if (step && saturated / plane.width > 0.4) {
      if (blockRun === 0) blockStart = y;
      blockRun++;
      if (blockRun >= minBlock) return true;
    } else {
      blockRun = 0;
      blockStart = y + 1;
    }
  }
  return false;
}

function meanRow(plane: Plane, y: number): number {
  let sum = 0;
  for (let x = 0; x < plane.width; x++) sum += plane.value[y * plane.width + x] ?? 0;
  return sum / plane.width;
}

function meanRows(plane: Plane, y0: number, y1: number): number {
  let sum = 0;
  let count = 0;
  for (let y = Math.max(0, y0); y < Math.min(plane.height, y1); y++) {
    sum += meanRow(plane, y);
    count++;
  }
  return count === 0 ? 0 : sum / count;
}

/** A row of high-contrast cells in the top half: KPI numbers. */
function detectNumbers(plane: Plane): boolean {
  const cols = 6;
  const rows = 4;
  const yLimit = 0.45;
  for (let gy = 0; gy < rows; gy++) {
    let cells = 0;
    for (let gx = 0; gx < cols; gx++) {
      const box = rect(
        plane,
        gx / cols,
        (gy * yLimit) / rows,
        (gx + 1) / cols,
        ((gy + 1) * yLimit) / rows,
      );
      const cell = stats(plane, box);
      if (cell.std > 0.16 && edgeDensity(plane, 0.15, box) < 0.4) cells++;
    }
    if (cells >= 3) return true;
  }
  return false;
}

/** The one-line explanation the UI shows. */
export function describe(
  plane: Plane,
  raster: Raster,
  quality: QualityReport,
  isDark: boolean,
): ScreenDescriptor {
  const f = layoutFeatures(raster, plane);
  const kind = classify(f, quality);
  const range = stats(plane);
  const tone: ScreenDescriptor["dominantTone"] = isDark
    ? "dark"
    : f.saturation < 0.08
      ? "monochrome"
      : f.saturation > 0.28
        ? "colourful"
        : range.mean < 0.6
          ? "monochrome"
          : "light";

  const hasNumbers = detectNumbers(plane);
  return {
    kind,
    hasChart: f.bars >= 3,
    hasMap: kind === "map",
    hasPhoto: f.photoShare > 0.22,
    hasNumbers,
    rowCount: f.rowCount,
    dominantTone: tone,
    focal: focalBand(plane),
    summary: buildSummary(kind, hasNumbers, f.rowCount, tone),
  };
}

function classify(f: LayoutFeatures, quality: QualityReport): ScreenKind {
  if (quality.hasKeyboard) return "form";
  if (quality.isSplashOrLogin) return "onboarding";
  if (f.gridLines >= 3) return "calendar";
  if (f.bars >= 3) return "chart";
  if (f.bubbles >= 3) return "chat";
  if (f.photoShare > 0.45 && f.saturation > 0.2 && f.colourClusters >= 30) return "map";
  if (f.cta && f.rowCount <= 5) return "paywall";
  if (f.photoShare > 0.3) return f.rowCount >= 2 ? "detail" : "camera";
  if (f.chevronRows >= 4 && f.rowCount >= 4) return "settings";
  if (quality.isEmpty) return "unknown";
  if (f.rowCount >= 4) return "list";
  if (f.fieldBands >= 6) return "form";
  return "unknown";
}

function focalBand(plane: Plane): ScreenDescriptor["focal"] {
  let sum = 0;
  let weight = 0;
  for (let y = 1; y < plane.height; y++) {
    for (let x = 1; x < plane.width; x++) {
      const v = Math.abs(
        (plane.value[y * plane.width + x] ?? 0) - (plane.value[y * plane.width + x - 1] ?? 0),
      );
      sum += v;
      weight += y * v;
    }
  }
  if (sum === 0) return "middle";
  const centroid = weight / sum / plane.height;
  if (centroid < 0.38) return "top";
  if (centroid > 0.62) return "bottom";
  return "middle";
}

function buildSummary(
  kind: ScreenKind,
  hasNumbers: boolean,
  rowCount: number,
  tone: ScreenDescriptor["dominantTone"],
): string {
  const parts: string[] = [kind];
  if (kind === "chart" && hasNumbers) parts.push("with KPI cards");
  else if (rowCount >= 3) parts.push(`${rowCount} rows`);
  if (tone === "dark") parts.push("dark");
  else if (tone === "colourful") parts.push("colourful");
  return parts.join(", ");
}
