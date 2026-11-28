import { luminance } from "../render/color";
import { resizeRaster } from "./raster";
import type { Raster } from "./raster";
import { THRESHOLDS } from "./thresholds";

/**
 * Brand palette extraction, per `docs/06-analyzer.md §4`.
 *
 * A coarse histogram seeds k-means, so the result is deterministic and needs no
 * random source. Near-white and near-black are dropped as chrome unless they
 * dominate — a white app should still have a white palette entry.
 */

export interface PaletteResult {
  /** Five hex values, sorted by cluster size; may be shorter for flat images. */
  palette: string[];
  isDark: boolean;
  /** Most saturated surviving colour, or null for greyscale apps. */
  accent: string | null;
}

interface Cluster {
  r: number;
  g: number;
  b: number;
  count: number;
}

const BUCKET_SHIFT = 3; // 5 bits per channel

export function extractPalette(raster: Raster): PaletteResult {
  const small = raster.width > THRESHOLDS.paletteSampleWidth
    ? resizeRaster(raster, THRESHOLDS.paletteSampleWidth)
    : raster;

  const buckets = new Map<number, Cluster>();
  const total = small.width * small.height;

  for (let i = 0; i < small.data.length; i += 4) {
    const r = small.data[i] ?? 0;
    const g = small.data[i + 1] ?? 0;
    const b = small.data[i + 2] ?? 0;
    const key =
      ((r >> BUCKET_SHIFT) << 10) | ((g >> BUCKET_SHIFT) << 5) | (b >> BUCKET_SHIFT);
    const entry = buckets.get(key);
    if (entry) {
      entry.r += r;
      entry.g += g;
      entry.b += b;
      entry.count++;
    } else {
      buckets.set(key, { r, g, b, count: 1 });
    }
  }

  const ordered = [...buckets.entries()]
    .map(([key, c]) => ({ key, ...c }))
    .sort((a, b) => b.count - a.count || a.key - b.key);

  const kept = ordered.filter((bucket) => {
    const hex = rgbToHex(bucket.r / bucket.count, bucket.g / bucket.count, bucket.b / bucket.count);
    const l = luminance(hex);
    const extreme = l > THRESHOLDS.whiteLuma || l < THRESHOLDS.blackLuma;
    return !extreme || bucket.count / total > THRESHOLDS.extremeShare;
  });

  const source = kept.length > 0 ? kept : ordered;
  let clusters: Cluster[] = source.slice(0, THRESHOLDS.paletteK).map((bucket) => ({
    r: bucket.r / bucket.count,
    g: bucket.g / bucket.count,
    b: bucket.b / bucket.count,
    count: bucket.count,
  }));

  const pixels: Array<[number, number, number]> = [];
  for (let i = 0; i < small.data.length; i += 4) {
    pixels.push([small.data[i] ?? 0, small.data[i + 1] ?? 0, small.data[i + 2] ?? 0]);
  }

  for (let iteration = 0; iteration < THRESHOLDS.paletteIterations; iteration++) {
    const sums = clusters.map(() => ({ r: 0, g: 0, b: 0, count: 0 }));
    for (const [r, g, b] of pixels) {
      let best = 0;
      let bestDistance = Infinity;
      for (let c = 0; c < clusters.length; c++) {
        const cluster = clusters[c] as Cluster;
        const dr = r - cluster.r;
        const dg = g - cluster.g;
        const db = b - cluster.b;
        const distance = dr * dr + dg * dg + db * db;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = c;
        }
      }
      const target = sums[best];
      if (target) {
        target.r += r;
        target.g += g;
        target.b += b;
        target.count++;
      }
    }
    clusters = clusters.map((cluster, index) => {
      const sum = sums[index];
      if (!sum || sum.count === 0) return cluster;
      return {
        r: sum.r / sum.count,
        g: sum.g / sum.count,
        b: sum.b / sum.count,
        count: sum.count,
      };
    });
  }

  clusters.sort((a, b) => b.count - a.count);

  // Merge clusters that are perceptually the same colour.
  const merged: Cluster[] = [];
  for (const cluster of clusters) {
    const hex = rgbToHex(cluster.r, cluster.g, cluster.b);
    const existing = merged.find(
      (m) => deltaE(rgbToHex(m.r, m.g, m.b), hex) < THRESHOLDS.paletteMergeDeltaE,
    );
    if (existing) {
      const count = existing.count + cluster.count;
      existing.r = (existing.r * existing.count + cluster.r * cluster.count) / count;
      existing.g = (existing.g * existing.count + cluster.g * cluster.count) / count;
      existing.b = (existing.b * existing.count + cluster.b * cluster.count) / count;
      existing.count = count;
    } else {
      merged.push({ ...cluster });
    }
  }

  const palette = merged
    .slice(0, 5)
    .map((cluster) => rgbToHex(cluster.r, cluster.g, cluster.b));

  const weightedLuma =
    merged.reduce((sum, cluster) => sum + luminance(rgbToHex(cluster.r, cluster.g, cluster.b)) * cluster.count, 0) /
    Math.max(1, merged.reduce((sum, cluster) => sum + cluster.count, 0));

  const accentCluster = [...merged]
    .sort((a, b) => saturationOf(b) - saturationOf(a) || b.count - a.count)[0];
  const accent = accentCluster && saturationOf(accentCluster) > 0.12
    ? rgbToHex(accentCluster.r, accentCluster.g, accentCluster.b)
    : null;

  return {
    palette: palette.length > 0 ? palette : ["#101016"],
    isDark: weightedLuma < THRESHOLDS.isDarkLuma,
    accent,
  };
}

function saturationOf(cluster: Cluster): number {
  const max = Math.max(cluster.r, cluster.g, cluster.b);
  const min = Math.min(cluster.r, cluster.g, cluster.b);
  return max === 0 ? 0 : (max - min) / max;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

function parseHex(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** CIE76 ΔE, via sRGB → XYZ → Lab. Only small distances matter here. */
export function deltaE(a: string, b: string): number {
  const [l1, a1, b1] = toLab(parseHex(a));
  const [l2, a2, b2] = toLab(parseHex(b));
  return Math.sqrt((l1 - l2) ** 2 + (a1 - a2) ** 2 + (b1 - b2) ** 2);
}

function toLab([r, g, b]: [number, number, number]): [number, number, number] {
  const linear = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const R = linear(r);
  const G = linear(g);
  const B = linear(b);
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
