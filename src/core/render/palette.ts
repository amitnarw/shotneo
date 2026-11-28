import { luminance } from "./color";

/**
 * Coarse palette extraction: quantise to 4 bits per channel, histogram, take the
 * most frequent distinct buckets. Good enough to derive a brand theme; the full
 * k-means version lives in the analyzer (see docs/06-analyzer.md).
 */
export function samplePalette(source: CanvasImageSource, sampleSize = 64): string[] {
  const canvas =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(sampleSize, sampleSize)
      : document.createElement("canvas");
  canvas.width = sampleSize;
  canvas.height = sampleSize;

  const ctx = canvas.getContext("2d") as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) return [];

  ctx.drawImage(source, 0, 0, sampleSize, sampleSize);
  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

  const counts = new Map<number, number>();
  for (let i = 0; i < data.length; i += 4) {
    const r = (data[i] as number) >> 4;
    const g = (data[i + 1] as number) >> 4;
    const b = (data[i + 2] as number) >> 4;
    const key = (r << 8) | (g << 4) | b;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const colours: string[] = [];

  for (const [key] of ranked) {
    const r = (((key >> 8) & 15) * 17).toString(16).padStart(2, "0");
    const g = (((key >> 4) & 15) * 17).toString(16).padStart(2, "0");
    const b = ((key & 15) * 17).toString(16).padStart(2, "0");
    const hex = `#${r}${g}${b}`;

    // Keep the list visually distinct and skip near-identical neighbours.
    const tooClose = colours.some((existing) => distance(existing, hex) < 24);
    if (!tooClose) colours.push(hex);
    if (colours.length >= 5) break;
  }

  return colours;
}

function distance(a: string, b: string): number {
  const pa = parse(a);
  const pb = parse(b);
  return Math.abs(pa[0] - pb[0]) + Math.abs(pa[1] - pb[1]) + Math.abs(pa[2] - pb[2]);
}

function parse(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** True when the sampled image is mostly dark. */
export function paletteIsDark(palette: string[]): boolean {
  if (palette.length === 0) return false;
  const mean = palette.reduce((sum, c) => sum + luminance(c), 0) / palette.length;
  return mean < 0.42;
}
