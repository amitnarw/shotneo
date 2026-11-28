/**
 * Organic background family.
 *
 * 10 presets: soft blob clusters, ribbons, liquid marble, scattered rounded
 * tiles, sticker scatter, cells, foam, pebbles, drift, tide. Layered shapes +
 * blur + grain. No additive `lighter` blending.
 */

import type { BackgroundPreset } from "./index.ts";
import type { Ctx2D } from "../frames.ts";
import { withAlpha } from "../color.ts";
import { mulberry32 } from "../rng.ts";

const SWATCHES: Record<string, string[]> = {
  "organic-01": ["#d1d5db", "#9ca3af", "#6b7280"],
  "organic-02": ["#ec4899", "#db2777", "#be185d"],
  "organic-03": ["#a855f7", "#9333ea", "#7e22ce"],
  "organic-04": ["#f59e0b", "#d97706", "#b45309"],
  "organic-05": ["#3b82f6", "#2563eb", "#1d4ed8"],
  "organic-06": ["#10b981", "#059669", "#047857"],
  "organic-07": ["#0ea5e9", "#06b6d4", "#14b8a6"],
  "organic-08": ["#6b7280", "#4b5563", "#374151"],
  "organic-09": ["#ef4444", "#dc2626", "#b91c1c"],
  "organic-10": ["#fbbf24", "#f59e0b", "#d97706"],
};

const FALLBACKS: Record<string, string> = {
  "organic-01": "#d1d5db",
  "organic-02": "#ec4899",
  "organic-03": "#a855f7",
  "organic-04": "#f59e0b",
  "organic-05": "#3b82f6",
  "organic-06": "#10b981",
  "organic-07": "#0ea5e9",
  "organic-08": "#6b7280",
  "organic-09": "#ef4444",
  "organic-10": "#fbbf24",
};

function randomColour(random: () => number, palette: string[], id: string): string {
  return palette[Math.floor(random() * palette.length)] ?? FALLBACKS[id]!;
}

function blob(ctx: Ctx2D, cx: number, cy: number, rx: number, ry: number, rotation: number): void {
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(rotation) * rx, cy + Math.sin(rotation) * ry);
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    const a = rotation + (i / steps) * Math.PI * 2;
    const r = 0.75 + Math.sin(i * 0.7) * 0.25;
    ctx.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r);
  }
  ctx.closePath();
}

export const organicPresets: BackgroundPreset[] = [
  {
    id: "organic-01",
    family: "organic",
    label: "Soft blob clusters",
    swatches: SWATCHES["organic-01"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-01"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const c = randomColour(random, palette, "organic-01");
        const cx = random() * w;
        const cy = random() * h;
        const rx = (0.12 + random() * 0.18) * w;
        const ry = (0.12 + random() * 0.18) * h;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
        g.addColorStop(0, withAlpha(c, 0.16 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        blob(ctx, cx, cy, rx, ry, random() * Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-02",
    family: "organic",
    label: "Ribbons",
    swatches: SWATCHES["organic-02"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-02"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        const c = randomColour(random, palette, "organic-02");
        const x = random() * w;
        const y = random() * h;
        const len = (0.15 + random() * 0.25) * w;
        const thick = (0.015 + random() * 0.025) * h;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(random() * Math.PI);
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, withAlpha(c, 0.2 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, -thick / 2, len, thick);
        ctx.restore();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-03",
    family: "organic",
    label: "Liquid marble",
    swatches: SWATCHES["organic-03"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-03"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const c = randomColour(random, palette, "organic-03");
        const cx = random() * w;
        const cy = random() * h;
        const r = (0.08 + random() * 0.15) * Math.max(w, h);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, withAlpha(c, 0.14 * intensity));
        g.addColorStop(0.5, withAlpha(c, 0.04 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-04",
    family: "organic",
    label: "Scattered rounded tiles",
    swatches: SWATCHES["organic-04"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-04"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) {
        const c = randomColour(random, palette, "organic-04");
        const x = random() * w;
        const y = random() * h;
        const s = (0.04 + random() * 0.08) * Math.min(w, h);
        ctx.beginPath();
        ctx.roundRect(x, y, s, s, s * 0.35);
        ctx.fillStyle = withAlpha(c, 0.16 * intensity);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-05",
    family: "organic",
    label: "Sticker scatter",
    swatches: SWATCHES["organic-05"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-05"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) {
        const c = randomColour(random, palette, "organic-05");
        const x = random() * w;
        const y = random() * h;
        const s = (0.05 + random() * 0.1) * Math.min(w, h);
        ctx.beginPath();
        ctx.roundRect(x, y, s, s, s * 0.5);
        ctx.fillStyle = withAlpha(c, 0.13 * intensity);
        ctx.fill();
        ctx.strokeStyle = withAlpha(c, 0.06 * intensity);
        ctx.lineWidth = 1.5 * intensity;
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-06",
    family: "organic",
    label: "Cells",
    swatches: SWATCHES["organic-06"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-06"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 12; i++) {
        const c = randomColour(random, palette, "organic-06");
        const cx = random() * w;
        const cy = random() * h;
        const r = (0.04 + random() * 0.07) * Math.min(w, h);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(c, 0.15 * intensity);
        ctx.fill();
        ctx.strokeStyle = withAlpha(c, 0.08 * intensity);
        ctx.lineWidth = 1 * intensity;
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-07",
    family: "organic",
    label: "Foam",
    swatches: SWATCHES["organic-07"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-07"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 20; i++) {
        const c = randomColour(random, palette, "organic-07");
        const cx = random() * w;
        const cy = random() * h;
        const r = (0.02 + random() * 0.04) * Math.min(w, h);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(c, 0.11 * intensity);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-08",
    family: "organic",
    label: "Pebbles",
    swatches: SWATCHES["organic-08"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-08"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const c = randomColour(random, palette, "organic-08");
        const cx = random() * w;
        const cy = random() * h;
        const rx = (0.025 + random() * 0.05) * w;
        const ry = (0.015 + random() * 0.035) * h;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, random() * Math.PI, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(c, 0.14 * intensity);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-09",
    family: "organic",
    label: "Drift",
    swatches: SWATCHES["organic-09"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-09"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        const c = randomColour(random, palette, "organic-09");
        const x = random() * w;
        const y = random() * h;
        const len = (0.12 + random() * 0.18) * w;
        const amp = (0.03 + random() * 0.05) * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let t = 0; t <= len; t += 6) {
          ctx.lineTo(x + t, y + Math.sin(t * 0.02 + _seed) * amp);
        }
        ctx.lineTo(x + len, y + h * 0.05);
        ctx.lineTo(x, y + h * 0.05);
        ctx.closePath();
        ctx.fillStyle = withAlpha(c, 0.16 * intensity);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "organic-10",
    family: "organic",
    label: "Tide",
    swatches: SWATCHES["organic-10"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const random = mulberry32(_seed);
      ctx.save();
      ctx.fillStyle = FALLBACKS["organic-10"]!;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        const c = randomColour(random, palette, "organic-10");
        const y = (i / 5) * h;
        const amp = (0.04 + random() * 0.06) * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 8) {
          ctx.lineTo(x, y + Math.sin(x * 0.003 + i) * amp);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = withAlpha(c, 0.14 * intensity);
        ctx.fill();
      }
      ctx.restore();
    },
  },
];


