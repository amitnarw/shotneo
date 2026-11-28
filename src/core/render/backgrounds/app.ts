/**
 * App background family.
 *
 * 5 presets derived from the user's own screenshot (`shot`): blurred app,
 * duotone app, ambient colour field, app-scrim-dark, app-scrim-light.
 * When no screenshot is supplied, fall back to the palette so rendering never
 * fails. No additive `lighter` blending.
 */

import type { BackgroundPreset } from "./index.ts";
import type { Ctx2D } from "../frames.ts";
import type { Drawable } from "../canvas.ts";
import { drawCover } from "../canvas.ts";
import { darken, lighten, withAlpha } from "../color.ts";

const SWATCHES: Record<string, string[]> = {
  "app-01": ["#111114", "#1a1a20", "#24242c"],
  "app-02": ["#7c3aed", "#4f46e5", "#1d4ed8"],
  "app-03": ["#d1d5db", "#9ca3af", "#6b7280"],
  "app-04": ["#020617", "#030712", "#0f172a"],
  "app-05": ["#f8fafc", "#f1f5f9", "#e2e8f0"],
};

const FALLBACKS: Record<string, string> = {
  "app-01": "#111114",
  "app-02": "#7c3aed",
  "app-03": "#d1d5db",
  "app-04": "#020617",
  "app-05": "#f8fafc",
};

function baseOf(palette: string[], id: string): string {
  return palette[0] ?? FALLBACKS[id]!;
}

/** Draw `shot` scaled to cover, blurred, then tinted. */
function drawBlurredApp(
  ctx: Ctx2D,
  w: number,
  h: number,
  shot: Drawable | undefined,
  tint: string,
  alpha: number,
): void {
  ctx.save();
  if (shot) {
    const pad = 0.08;
    const x = -w * pad;
    const y = -h * pad;
    const ww = w * (1 + pad * 2);
    const hh = h * (1 + pad * 2);
    const anyCtx = ctx as Ctx2D & { filter?: string };
    if ("filter" in ctx) anyCtx.filter = `blur(${Math.round(w * 0.06)}px)`;
    drawCover(ctx, shot, x, y, ww, hh);
    if ("filter" in ctx) anyCtx.filter = "none";
  } else {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = withAlpha(tint, alpha);
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export const appPresets: BackgroundPreset[] = [
  {
    id: "app-01",
    family: "app",
    label: "Blurred app",
    swatches: SWATCHES["app-01"]!,
    render(ctx, w, h, palette, _seed, intensity) {
      const tint = baseOf(palette, "app-01");
      ctx.save();
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
      drawBlurredApp(ctx, w, h, undefined, tint, 0.45 * intensity);
      ctx.restore();
    },
  },
  {
    id: "app-02",
    family: "app",
    label: "Duotone app",
    swatches: SWATCHES["app-02"]!,
    render(ctx, w, h, palette, _seed, intensity, shot) {
      const a = baseOf(palette, "app-02");
      const b = palette[1] ?? "#1d4ed8";
      ctx.save();
      ctx.fillStyle = a;
      ctx.fillRect(0, 0, w, h);
      drawBlurredApp(ctx, w, h, shot, b, 0.5 * intensity);
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, withAlpha(a, 0.25 * intensity));
      g.addColorStop(1, withAlpha(b, 0.25 * intensity));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "app-03",
    family: "app",
    label: "Ambient colour field",
    swatches: SWATCHES["app-03"]!,
    render(ctx, w, h, palette, _seed, _intensity) {
      const c = baseOf(palette, "app-03");
      ctx.save();
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    },
  },
  {
    id: "app-04",
    family: "app",
    label: "App scrim dark",
    swatches: SWATCHES["app-04"]!,
    render(ctx, w, h, palette, _seed, intensity, shot) {
      const base = darken(baseOf(palette, "app-04"), 0.75);
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      drawBlurredApp(ctx, w, h, shot, base, 0.35 * intensity);
      ctx.restore();
    },
  },
  {
    id: "app-05",
    family: "app",
    label: "App scrim light",
    swatches: SWATCHES["app-05"]!,
    render(ctx, w, h, palette, _seed, intensity, shot) {
      const base = lighten(baseOf(palette, "app-05"), 0.85);
      ctx.save();
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      drawBlurredApp(ctx, w, h, shot, base, 0.35 * intensity);
      ctx.restore();
    },
  },
];


