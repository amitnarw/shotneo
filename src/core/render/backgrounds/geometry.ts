/**
 * Geometry background family.
 *
 * 12 presets: rays/burst, dot grid, halftone, diagonal stripes, concentric arcs,
 * contour lines, blueprint grid, waves, tessellation, pinstripe, crosshatch,
 * moire-lite. Vector drawing, no assets. No additive `lighter` blending.
 */

import type { BackgroundPreset } from "./index.ts";
import { mix, withAlpha } from "../color.ts";
import { mulberry32 } from "../rng.ts";

const SWATCHES: Record<string, string[]> = {
  "geometry-01": ["#3b82f6", "#2563eb", "#1d4ed8"],
  "geometry-02": ["#d1d5db", "#9ca3af", "#6b7280"],
  "geometry-03": ["#ef4444", "#dc2626", "#b91c1c"],
  "geometry-04": ["#f59e0b", "#d97706", "#b45309"],
  "geometry-05": ["#a855f7", "#9333ea", "#7e22ce"],
  "geometry-06": ["#10b981", "#059669", "#047857"],
  "geometry-07": ["#0ea5e9", "#06b6d4", "#14b8a6"],
  "geometry-08": ["#ec4899", "#db2777", "#be185d"],
  "geometry-09": ["#14b8a6", "#0d9488", "#0f766e"],
  "geometry-10": ["#6b7280", "#4b5563", "#374151"],
  "geometry-11": ["#8b5cf6", "#7c3aed", "#6d28d9"],
  "geometry-12": ["#f97316", "#ea580c", "#c2410c"],
};

const FALLBACKS: Record<string, string> = {
  "geometry-01": "#3b82f6",
  "geometry-02": "#d1d5db",
  "geometry-03": "#ef4444",
  "geometry-04": "#f59e0b",
  "geometry-05": "#a855f7",
  "geometry-06": "#10b981",
  "geometry-07": "#0ea5e9",
  "geometry-08": "#ec4899",
  "geometry-09": "#14b8a6",
  "geometry-10": "#6b7280",
  "geometry-11": "#8b5cf6",
  "geometry-12": "#f97316",
};

function accent(palette: string[], id: string): string {
  return palette[0] ?? FALLBACKS[id]!;
}

export const geometryPresets: BackgroundPreset[] = [
  {
    id: "geometry-01",
    family: "geometry",
    label: "Rays burst",
    swatches: SWATCHES["geometry-01"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-01");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      const count = 24;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const r = Math.max(w, h);
        const x2 = Math.cos(a) * r;
        const y2 = Math.sin(a) * r;
        const g = ctx.createLinearGradient(0, 0, x2, y2);
        g.addColorStop(0, withAlpha(c, 0.14 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(x2 * 0.35, y2 * 0.35);
        ctx.lineTo(x2, y2);
        ctx.lineTo(-x2 * 0.35, -y2 * 0.35);
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-02",
    family: "geometry",
    label: "Dot grid",
    swatches: SWATCHES["geometry-02"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-02");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const spacing = 34;
      ctx.fillStyle = withAlpha(c, 0.25 * intensity);
      for (let y = 0; y < h; y += spacing) {
        for (let x = 0; x < w; x += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, 2.5 * intensity, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-03",
    family: "geometry",
    label: "Halftone",
    swatches: SWATCHES["geometry-03"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-03");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const cell = 16;
      for (let y = 0; y < h; y += cell) {
        for (let x = 0; x < w; x += cell) {
          const s = Math.sin((x + y) * 0.02 + _seed * 0.1);
          const r = Math.max(0, s) * 8 * intensity;
          if (r > 0.5) {
            ctx.beginPath();
            ctx.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2);
            ctx.fillStyle = c;
            ctx.fill();
          }
        }
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-04",
    family: "geometry",
    label: "Diagonal stripes",
    swatches: SWATCHES["geometry-04"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-04");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const pitch = 40;
      ctx.rotate(Math.PI / 6);
      const span = Math.max(w, h) * 1.5;
      for (let i = -span; i < span; i += pitch) {
        const g = ctx.createLinearGradient(i, 0, i + pitch * 0.5, 0);
        g.addColorStop(0, withAlpha(c, 0.22 * intensity));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(i - span, -span, pitch * 2, span * 2);
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-05",
    family: "geometry",
    label: "Concentric arcs",
    swatches: SWATCHES["geometry-05"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-05");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      const maxR = Math.max(w, h) * 1.2;
      const step = maxR / 14;
      for (let r = step; r <= maxR; r += step) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI);
        ctx.strokeStyle = withAlpha(c, 0.1 * intensity);
        ctx.lineWidth = 2 * intensity;
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-06",
    family: "geometry",
    label: "Contour lines",
    swatches: SWATCHES["geometry-06"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-06");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const random = mulberry32(_seed);
      for (let i = 0; i < 12; i++) {
        const cx = random() * w;
        const cy = random() * h;
        const r = (0.15 + random() * 0.5) * Math.max(w, h);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = withAlpha(c, 0.08 * intensity);
        ctx.lineWidth = 1.5 * intensity;
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-07",
    family: "geometry",
    label: "Blueprint grid",
    swatches: SWATCHES["geometry-07"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-07");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const spacing = 60;
      ctx.strokeStyle = withAlpha(c, 0.16 * intensity);
      ctx.lineWidth = 1 * intensity;
      for (let x = 0; x <= w; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-08",
    family: "geometry",
    label: "Waves",
    swatches: SWATCHES["geometry-08"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-08");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const random = mulberry32(_seed);
      for (let i = 0; i < 6; i++) {
        const amp = (0.03 + random() * 0.04) * h;
        const freq = (0.5 + random()) * 0.002;
        const phase = random() * Math.PI * 2;
        const yOffset = random() * h;
        ctx.beginPath();
        ctx.moveTo(0, yOffset);
        for (let x = 0; x <= w; x += 4) {
          ctx.lineTo(x, yOffset + Math.sin(x * freq + phase) * amp);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fillStyle = withAlpha(c, 0.12 * intensity);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-09",
    family: "geometry",
    label: "Tessellation",
    swatches: SWATCHES["geometry-09"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-09");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const size = 48;
      for (let y = -size; y < h; y += size * 1.5) {
        const offset = (y / size) % 2 === 0 ? size / 2 : 0;
        for (let x = -size + offset; x < w; x += size) {
          ctx.beginPath();
          ctx.moveTo(x + size / 2, y);
          ctx.lineTo(x + size, y + (size * Math.sqrt(3)) / 2);
          ctx.lineTo(x + size / 2, y + size * Math.sqrt(3));
          ctx.lineTo(x, y + (size * Math.sqrt(3)) / 2);
          ctx.closePath();
          ctx.strokeStyle = withAlpha(c, 0.14 * intensity);
          ctx.lineWidth = 1.5 * intensity;
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-10",
    family: "geometry",
    label: "Pinstripe",
    swatches: SWATCHES["geometry-10"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-10");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const pitch = 10;
      for (let x = 0; x < w; x += pitch * 2) {
        ctx.fillStyle = withAlpha(c, 0.18 * intensity);
        ctx.fillRect(x, 0, pitch, h);
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-11",
    family: "geometry",
    label: "Crosshatch",
    swatches: SWATCHES["geometry-11"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-11");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const pitch = 28;
      ctx.strokeStyle = withAlpha(c, 0.12 * intensity);
      ctx.lineWidth = 1 * intensity;
      for (let x = 0; x <= w; x += pitch) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += pitch) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  {
    id: "geometry-12",
    family: "geometry",
    label: "Moire lite",
    swatches: SWATCHES["geometry-12"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const c = accent(palette, "geometry-12");
      ctx.save();
      ctx.fillStyle = mix(c, "#000000", 0.45);
      ctx.fillRect(0, 0, w, h);
      const pitch = 20;
      const maxSide = Math.max(w, h);
      ctx.save();
      ctx.translate(w / 2, h / 2);
      for (let r = pitch; r < maxSide; r += pitch) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = withAlpha(c, 0.07 * intensity);
        ctx.lineWidth = 1 * intensity;
        ctx.stroke();
      }
      for (let y = -maxSide; y < maxSide; y += pitch * 0.6) {
        ctx.beginPath();
        ctx.moveTo(-maxSide, y);
        ctx.lineTo(maxSide, y);
        ctx.strokeStyle = withAlpha(c, 0.05 * intensity);
        ctx.lineWidth = 1 * intensity;
        ctx.stroke();
      }
      ctx.restore();
    },
  },
];


