/**
 * Gradient background family.
 *
 * 14 presets: linear, radial, conic, aurora bands, sunrise, duotone, sunset,
 * midnight, ocean, forest, sand, rose, lavender, graphite.
 *
 * Hue-adjacent ramps on dark/light base — NO additive `lighter` mud. All
 * strokes use `source-over`.
 */

import type { BackgroundPreset } from "./index.ts";
import { mix, withAlpha } from "../color.ts";
import { mulberry32 } from "../rng.ts";

const SWATCHES: Record<string, string[]> = {
  "gradient-01": ["#d1d5db", "#9ca3af", "#6b7280"],
  "gradient-02": ["#7c3aed", "#4f46e5", "#1d4ed8"],
  "gradient-03": ["#fbbf24", "#f59e0b", "#d97706"],
  "gradient-04": ["#0ea5e9", "#06b6d4", "#14b8a6"],
  "gradient-05": ["#22c55e", "#16a34a", "#15803d"],
  "gradient-06": ["#ef4444", "#dc2626", "#b91c1c"],
  "gradient-07": ["#f59e0b", "#d97706", "#b45309"],
  "gradient-08": ["#1e293b", "#0f172a", "#020617"],
  "gradient-09": ["#3b82f6", "#2563eb", "#1d4ed8"],
  "gradient-10": ["#10b981", "#059669", "#047857"],
  "gradient-11": ["#f59e0b", "#d97706", "#b45309"],
  "gradient-12": ["#ec4899", "#db2777", "#be185d"],
  "gradient-13": ["#a855f7", "#9333ea", "#7e22ce"],
  "gradient-14": ["#374151", "#1f2937", "#111827"],
};

const FALLBACKS: Record<string, [string, string]> = {
  "gradient-01": ["#d1d5db", "#6b7280"],
  "gradient-02": ["#7c3aed", "#1d4ed8"],
  "gradient-03": ["#fbbf24", "#d97706"],
  "gradient-04": ["#0ea5e9", "#14b8a6"],
  "gradient-05": ["#22c55e", "#15803d"],
  "gradient-06": ["#ef4444", "#b91c1c"],
  "gradient-07": ["#f59e0b", "#b45309"],
  "gradient-08": ["#1e293b", "#020617"],
  "gradient-09": ["#3b82f6", "#1d4ed8"],
  "gradient-10": ["#10b981", "#047857"],
  "gradient-11": ["#f59e0b", "#b45309"],
  "gradient-12": ["#ec4899", "#be185d"],
  "gradient-13": ["#a855f7", "#7e22ce"],
  "gradient-14": ["#374151", "#111827"],
};

function randomColour(random: () => number, palette: string[], id: string): string {
  return palette[Math.floor(random() * palette.length)] ?? FALLBACKS[id]![0];
}

function two(palette: string[], id: string): [string, string] {
  const f = FALLBACKS[id]!;
  return [palette[0] ?? f[0], palette[1] ?? f[1]];
}

export const gradientPresets: BackgroundPreset[] = [
  {
    id: "gradient-01",
    family: "gradient",
    label: "Linear slate",
    swatches: SWATCHES["gradient-01"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-01");
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, mix(a, b, 0.25 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-02",
    family: "gradient",
    label: "Radial indigo",
    swatches: SWATCHES["gradient-02"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-02");
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h));
      g.addColorStop(0, mix(a, "#ffffff", 0.15 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-03",
    family: "gradient",
    label: "Conic sunrise",
    swatches: SWATCHES["gradient-03"]!,
    render(ctx, w, h, palette, _seed, _intensity) {
      const [a, b] = two(palette, "gradient-03");
      const g = ctx.createConicGradient(0, w / 2, h / 2);
      g.addColorStop(0, a);
      g.addColorStop(0.5, mix(a, b, 0.5));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-04",
    family: "gradient",
    label: "Aurora bands",
    swatches: SWATCHES["gradient-04"]!,
    render(ctx, w, h, palette, _seed, _intensity) {
      const c = palette[0] ?? "#0ea5e9";
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const stop = i / 4;
        const c2 = randomColour(random, palette, "gradient-04");
        const g = ctx.createLinearGradient(0, h * stop, 0, h * (stop + 0.3));
        g.addColorStop(0, withAlpha(c2, 0.35));
        g.addColorStop(1, withAlpha(c2, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, h * stop - h * 0.15, w, h * 0.6);
      }
      ctx.restore();
    },
  },
  {
    id: "gradient-05",
    family: "gradient",
    label: "Sunrise",
    swatches: SWATCHES["gradient-05"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-05");
      const g = ctx.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, b);
      g.addColorStop(0.5, mix(a, b, 0.5));
      g.addColorStop(1, mix(a, "#ffffff", 0.2 * intensity));
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-06",
    family: "gradient",
    label: "Duotone",
    swatches: SWATCHES["gradient-06"]!,
    render(ctx, w, h, palette, _seed, _intensity) {
      const [a, b] = two(palette, "gradient-06");
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-07",
    family: "gradient",
    label: "Sunset",
    swatches: SWATCHES["gradient-07"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-07");
      const g = ctx.createLinearGradient(w, 0, 0, h);
      g.addColorStop(0, a);
      g.addColorStop(1, mix(b, "#1e1b4b", 0.25 * intensity));
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-08",
    family: "gradient",
    label: "Midnight",
    swatches: SWATCHES["gradient-08"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-08");
      const g = ctx.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, Math.max(w, h) * 0.9);
      g.addColorStop(0, mix(a, "#ffffff", 0.1 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-09",
    family: "gradient",
    label: "Ocean",
    swatches: SWATCHES["gradient-09"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-09");
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, mix(a, "#ffffff", 0.15 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-10",
    family: "gradient",
    label: "Forest",
    swatches: SWATCHES["gradient-10"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-10");
      const g = ctx.createLinearGradient(0, h, w, 0);
      g.addColorStop(0, b);
      g.addColorStop(1, mix(a, "#ffffff", 0.15 * intensity));
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-11",
    family: "gradient",
    label: "Sand",
    swatches: SWATCHES["gradient-11"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-11");
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, mix(a, "#fef3c7", 0.3 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-12",
    family: "gradient",
    label: "Rose",
    swatches: SWATCHES["gradient-12"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-12");
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h));
      g.addColorStop(0, mix(a, "#fce7f3", 0.25 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-13",
    family: "gradient",
    label: "Lavender",
    swatches: SWATCHES["gradient-13"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-13");
      const g = ctx.createLinearGradient(w, 0, 0, h);
      g.addColorStop(0, mix(a, "#f5f3ff", 0.25 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "gradient-14",
    family: "gradient",
    label: "Graphite",
    swatches: SWATCHES["gradient-14"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const [a, b] = two(palette, "gradient-14");
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, mix(a, "#ffffff", 0.1 * intensity));
      g.addColorStop(1, b);
      ctx.save();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
];


