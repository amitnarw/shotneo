/**
 * Solid background family.
 *
 * 8 flat presets: paper, ink, tinted warm/cool neutrals, slate, cream,
 * charcoal, snow. Full fill first (no alpha), optional micro-noise on top.
 * No additive `lighter` blending.
 */

import type { BackgroundPreset } from "./index.ts";
import type { Ctx2D } from "../frames.ts";
import { mulberry32 } from "../rng.ts";

const SWATCHES: Record<string, string[]> = {
  "solid-01": ["#f2f1ee", "#e8e6e0", "#d9d5cb"],
  "solid-02": ["#111114", "#1a1a20", "#24242c"],
  "solid-03": ["#fdfbf7", "#f5f1e6", "#efe8d5"],
  "solid-04": ["#c8c6c4", "#b9b6b2", "#aaa7a3"],
  "solid-05": ["#3a3a40", "#333338", "#2c2c31"],
  "solid-06": ["#ffffff", "#f5f5f5", "#eaeaea"],
  "solid-07": ["#e8eef5", "#dce4ee", "#cfdbe8"],
  "solid-08": ["#4b5563", "#444c5a", "#3d4451"],
};

const FALLBACKS: Record<string, string> = {
  "solid-01": "#f2f1ee",
  "solid-02": "#111114",
  "solid-03": "#fdfbf7",
  "solid-04": "#c8c6c4",
  "solid-05": "#3a3a40",
  "solid-06": "#ffffff",
  "solid-07": "#e8eef5",
  "solid-08": "#4b5563",
};

function baseOf(palette: string[], id: string): string {
  return palette[0] ?? FALLBACKS[id]!;
}

/** Subtle grain drawn with `source-over` only — never `lighter`. */
function microNoise(ctx: Ctx2D, w: number, h: number, seed: number, alpha: number): void {
  if (typeof OffscreenCanvas === "undefined") return;
  const size = 64;
  const tile = new OffscreenCanvas(size, size);
  const t = tile.getContext("2d");
  if (!t) return;
  const random = mulberry32(seed ^ 0x5a827999);
  const img = t.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(random() * 60) + 200;
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = Math.floor(random() * 255 * alpha);
  }
  t.putImageData(img, 0, 0);
  const pattern = ctx.createPattern(tile as unknown as CanvasImageSource, "repeat");
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.35;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export const solidPresets: BackgroundPreset[] = [
  {
    id: "solid-01",
    family: "solid",
    label: "Paper",
    swatches: SWATCHES["solid-01"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-01");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
  {
    id: "solid-02",
    family: "solid",
    label: "Ink",
    swatches: SWATCHES["solid-02"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-02");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
  {
    id: "solid-03",
    family: "solid",
    label: "Cream",
    swatches: SWATCHES["solid-03"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-03");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
  {
    id: "solid-04",
    family: "solid",
    label: "Slate",
    swatches: SWATCHES["solid-04"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-04");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
  {
    id: "solid-05",
    family: "solid",
    label: "Charcoal",
    swatches: SWATCHES["solid-05"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-05");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
  {
    id: "solid-06",
    family: "solid",
    label: "Snow",
    swatches: SWATCHES["solid-06"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-06");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
  {
    id: "solid-07",
    family: "solid",
    label: "Cool neutral",
    swatches: SWATCHES["solid-07"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-07");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
  {
    id: "solid-08",
    family: "solid",
    label: "Graphite",
    swatches: SWATCHES["solid-08"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = baseOf(palette, "solid-08");
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      if (intensity > 0.05) microNoise(ctx, w, h, _seed, intensity);
      ctx.restore();
    },
  },
];


