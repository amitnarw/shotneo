/**
 * Atmosphere background family.
 *
 * 8 presets: light beams, haze bands, blind shadow, lens bloom, fog,
 * crepuscular, backlight, aurora-glow. Gradients + blur, one direction per
 * preset. No additive `lighter` blending.
 */

import type { BackgroundPreset } from "./index.ts";
import { withAlpha } from "../color.ts";
import { mulberry32 } from "../rng.ts";

const SWATCHES: Record<string, string[]> = {
  "atmosphere-01": ["#3b82f6", "#2563eb", "#1d4ed8"],
  "atmosphere-02": ["#fbbf24", "#f59e0b", "#d97706"],
  "atmosphere-03": ["#1f2937", "#111827", "#030712"],
  "atmosphere-04": ["#a855f7", "#9333ea", "#7e22ce"],
  "atmosphere-05": ["#d1d5db", "#9ca3af", "#6b7280"],
  "atmosphere-06": ["#ef4444", "#dc2626", "#b91c1c"],
  "atmosphere-07": ["#0ea5e9", "#06b6d4", "#14b8a6"],
  "atmosphere-08": ["#06b6d4", "#0891b2", "#0e7490"],
};

const FALLBACKS: Record<string, string> = {
  "atmosphere-01": "#3b82f6",
  "atmosphere-02": "#fbbf24",
  "atmosphere-03": "#1f2937",
  "atmosphere-04": "#a855f7",
  "atmosphere-05": "#d1d5db",
  "atmosphere-06": "#ef4444",
  "atmosphere-07": "#0ea5e9",
  "atmosphere-08": "#06b6d4",
};

function accent(palette: string[], id: string): string {
  return palette[0] ?? FALLBACKS[id]!;
}

function mixDark(hex: string): string {
  const { r, g, b } = parseHex(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const t = 0.7;
  return `#${clamp(r + (0 - r) * t).toString(16).padStart(2, "0")}${clamp(g + (0 - g) * t).toString(16).padStart(2, "0")}${clamp(b + (0 - b) * t).toString(16).padStart(2, "0")}`;
}

function parseHex(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace("#", "");
  const n = Number.parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export const atmospherePresets: BackgroundPreset[] = [
  {
    id: "atmosphere-01",
    family: "atmosphere",
    label: "Light beams",
    swatches: SWATCHES["atmosphere-01"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "atmosphere-01");
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["atmosphere-01"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const x = random() * w;
        const width = (0.05 + random() * 0.1) * w;
        const g = ctx.createLinearGradient(x - width, 0, x + width, 0);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, withAlpha(c, 0.18 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - width, 0, width * 2, h);
      }
      ctx.restore();
    },
  },
  {
    id: "atmosphere-02",
    family: "atmosphere",
    label: "Haze bands",
    swatches: SWATCHES["atmosphere-02"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "atmosphere-02");
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["atmosphere-02"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const y = (i / 6) * h;
        const thick = (0.08 + random() * 0.1) * h;
        const g = ctx.createLinearGradient(0, y, 0, y + thick);
        g.addColorStop(0, withAlpha(c, 0.12 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, y - thick * 0.5, w, thick);
      }
      ctx.restore();
    },
  },
  {
    id: "atmosphere-03",
    family: "atmosphere",
    label: "Blind shadow",
    swatches: SWATCHES["atmosphere-03"]!,
    render(ctx, w, h, palette, _seed, _intensity) {
      const base = mixDark(accent(palette, "atmosphere-03"));
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "rgba(255,255,255,0.06)");
      g.addColorStop(0.5, "rgba(0,0,0,0)");
      g.addColorStop(1, "rgba(255,255,255,0.04)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * 0.3);
      ctx.restore();
    },
  },
  {
    id: "atmosphere-04",
    family: "atmosphere",
    label: "Lens bloom",
    swatches: SWATCHES["atmosphere-04"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "atmosphere-04");
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["atmosphere-04"]!;
      ctx.fillRect(0, 0, w, h);
      const cx = 0.3 * w + random() * 0.4 * w;
      const cy = 0.3 * h + random() * 0.4 * h;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7);
      g.addColorStop(0, withAlpha(c, 0.3 * intensity));
      g.addColorStop(0.3, withAlpha(c, 0.06 * intensity));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "atmosphere-05",
    family: "atmosphere",
    label: "Fog",
    swatches: SWATCHES["atmosphere-05"]!,
    render(ctx, w, h, _palette, _seed, intensity) {
      const c = "#f5f5f4";
      ctx.save();
      ctx.fillStyle = FALLBACKS["atmosphere-05"]!;
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, h, 0, 0);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.6, withAlpha(c, 0.16 * intensity));
      g.addColorStop(1, withAlpha(c, 0.08 * intensity));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "atmosphere-06",
    family: "atmosphere",
    label: "Crepuscular",
    swatches: SWATCHES["atmosphere-06"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "atmosphere-06");
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["atmosphere-06"]!;
      ctx.fillRect(0, 0, w, h);
      const cx = random() * w;
      const cy = random() * h;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = Math.max(w, h);
        const x2 = cx + Math.cos(a) * r;
        const y2 = cy + Math.sin(a) * r;
        const g = ctx.createLinearGradient(cx, cy, x2, y2);
        g.addColorStop(0, withAlpha(c, 0.1 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x2 * 0.5, y2 * 0.5);
        ctx.lineTo(x2, y2);
        ctx.lineTo(cx * 0.5, cy * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "atmosphere-07",
    family: "atmosphere",
    label: "Backlight",
    swatches: SWATCHES["atmosphere-07"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "atmosphere-07");
      ctx.save();
      ctx.fillStyle = FALLBACKS["atmosphere-07"]!;
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, h * 0.2, 0, h * 0.9);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(0.5, withAlpha(c, 0.16 * intensity));
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "atmosphere-08",
    family: "atmosphere",
    label: "Aurora-glow",
    swatches: SWATCHES["atmosphere-08"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "atmosphere-08");
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["atmosphere-08"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const y = (i / 4) * h + random() * 40;
        const g = ctx.createLinearGradient(0, y - 60, 0, y + 60);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.5, withAlpha(c, 0.15 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, y - 60, w, 120);
      }
      ctx.restore();
    },
  },
];


