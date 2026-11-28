/**
 * Mesh background family.
 *
 * 8 presets: soft-field, spotlight, bloom, corner glow, moody, dawn, dusk, ember.
 * Dark base, restrained accent, proper vignette. Focal contrast: edges quieter
 * than center. No additive `lighter` blending.
 */

import type { BackgroundPreset } from "./index.ts";
import type { Ctx2D } from "../frames.ts";
import { mix, withAlpha } from "../color.ts";
import { mulberry32 } from "../rng.ts";

const SWATCHES: Record<string, string[]> = {
  "mesh-01": ["#d1d5db", "#9ca3af", "#6b7280"],
  "mesh-02": ["#fbbf24", "#f59e0b", "#d97706"],
  "mesh-03": ["#3b82f6", "#2563eb", "#1d4ed8"],
  "mesh-04": ["#a855f7", "#9333ea", "#7e22ce"],
  "mesh-05": ["#1f2937", "#111827", "#030712"],
  "mesh-06": ["#fbbf24", "#f59e0b", "#d97706"],
  "mesh-07": ["#f59e0b", "#d97706", "#b45309"],
  "mesh-08": ["#ef4444", "#dc2626", "#b91c1c"],
};

const FALLBACKS: Record<string, string> = {
  "mesh-01": "#d1d5db",
  "mesh-02": "#fbbf24",
  "mesh-03": "#3b82f6",
  "mesh-04": "#a855f7",
  "mesh-05": "#1f2937",
  "mesh-06": "#fbbf24",
  "mesh-07": "#f59e0b",
  "mesh-08": "#ef4444",
};

function accent(palette: string[], id: string): string {
  return palette[0] ?? FALLBACKS[id]!;
}

function vignette(ctx: Ctx2D, w: number, h: number, strength: number): void {
  const maxSide = Math.max(w, h);
  const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, maxSide * 0.9);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${0.45 * strength})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export const meshPresets: BackgroundPreset[] = [
  {
    id: "mesh-01",
    family: "mesh",
    label: "Soft field",
    swatches: SWATCHES["mesh-01"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = mix(accent(palette, "mesh-01"), "#0b0b0d", 0.55);
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const random = mulberry32(_seed);
      for (let i = 0; i < 3; i++) {
        const c = palette[i % palette.length] ?? accent(palette, "mesh-01");
        const cx = random() * w;
        const cy = random() * h;
        const r = (0.25 + random() * 0.35) * Math.max(w, h);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, withAlpha(c, 0.18 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      vignette(ctx, w, h, intensity);
      ctx.restore();
    },
  },
  {
    id: "mesh-02",
    family: "mesh",
    label: "Spotlight",
    swatches: SWATCHES["mesh-02"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = "#0b0b0d";
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const random = mulberry32(_seed);
      const c = accent(palette, "mesh-02");
      const cx = 0.45 * w + random() * 0.2 * w;
      const cy = 0.4 * h + random() * 0.25 * h;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.5);
      g.addColorStop(0, withAlpha(c, 0.5 * intensity));
      g.addColorStop(0.4, withAlpha(c, 0.08 * intensity));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      vignette(ctx, w, h, intensity);
      ctx.restore();
    },
  },
  {
    id: "mesh-03",
    family: "mesh",
    label: "Bloom",
    swatches: SWATCHES["mesh-03"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = "#0b0b0d";
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const random = mulberry32(_seed);
      for (let i = 0; i < 4; i++) {
        const c = palette[i % palette.length] ?? accent(palette, "mesh-03");
        const cx = random() * w;
        const cy = random() * h;
        const r = (0.3 + random() * 0.4) * Math.max(w, h);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, withAlpha(c, 0.12 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      vignette(ctx, w, h, intensity);
      ctx.restore();
    },
  },
  {
    id: "mesh-04",
    family: "mesh",
    label: "Corner glow",
    swatches: SWATCHES["mesh-04"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = "#0b0b0d";
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const c = accent(palette, "mesh-04");
      const corners = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: 0, y: h },
        { x: w, y: h },
      ];
      for (const { x, y } of corners) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.6);
        g.addColorStop(0, withAlpha(c, 0.14 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      vignette(ctx, w, h, intensity);
      ctx.restore();
    },
  },
  {
    id: "mesh-05",
    family: "mesh",
    label: "Moody",
    swatches: SWATCHES["mesh-05"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = mix(accent(palette, "mesh-05"), "#020617", 0.6);
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const c = accent(palette, "mesh-05");
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, withAlpha(c, 0.1 * intensity));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      vignette(ctx, w, h, intensity * 1.4);
      ctx.restore();
    },
  },
  {
    id: "mesh-06",
    family: "mesh",
    label: "Dawn",
    swatches: SWATCHES["mesh-06"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = "#0f172a";
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const c = accent(palette, "mesh-06");
      const g = ctx.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, withAlpha(c, 0.35 * intensity));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      vignette(ctx, w, h, intensity);
      ctx.restore();
    },
  },
  {
    id: "mesh-07",
    family: "mesh",
    label: "Dusk",
    swatches: SWATCHES["mesh-07"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = "#1e1b4b";
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const c = accent(palette, "mesh-07");
      const cx = w * 0.7;
      const cy = h * 0.3;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
      g.addColorStop(0, withAlpha(c, 0.3 * intensity));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      vignette(ctx, w, h, intensity);
      ctx.restore();
    },
  },
  {
    id: "mesh-08",
    family: "mesh",
    label: "Ember",
    swatches: SWATCHES["mesh-08"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const base = "#020617";
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const random = mulberry32(_seed);
      const c = accent(palette, "mesh-08");
      for (let i = 0; i < 3; i++) {
        const cx = random() * w;
        const cy = random() * h;
        const r = (0.2 + random() * 0.3) * Math.max(w, h);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, withAlpha(c, 0.2 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      vignette(ctx, w, h, intensity * 1.5);
      ctx.restore();
    },
  },
];


