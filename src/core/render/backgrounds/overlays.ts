/**
 * Background overlays.
 *
 * Stackable on any preset: `grain`, `halftone`, `scanlines`, `vignette`.
 * All deterministic: same w/h/seed ⇒ identical pixels. Drawn with
 * `source-over` only — never `lighter`.
 */

import type { Ctx2D } from "../frames.ts";
import { mulberry32 } from "../rng.ts";

export type Overlay = "grain" | "halftone" | "scanlines" | "vignette";

export const OVERLAYS: Overlay[] = ["grain", "halftone", "scanlines", "vignette"];

function grainTile(seed: number, size = 96): OffscreenCanvas | null {
  if (typeof OffscreenCanvas === "undefined") return null;
  const tile = new OffscreenCanvas(size, size);
  const t = tile.getContext("2d");
  if (!t) return null;
  const random = mulberry32(seed ^ 0x243f6a88);
  const image = t.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.floor(random() * 255);
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  t.putImageData(image, 0, 0);
  return tile;
}

/** Fine monochrome grain, subtle. */
export function applyGrain(
  ctx: Ctx2D,
  w: number,
  h: number,
  seed: number,
  amount = 0.5,
): void {
  const tile = grainTile(seed);
  if (!tile) return;
  const pattern = ctx.createPattern(tile as unknown as CanvasImageSource, "repeat");
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = 0.06 * amount;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** CMYK-style halftone dots. */
export function applyHalftone(
  ctx: Ctx2D,
  w: number,
  h: number,
  seed: number,
  amount = 0.5,
): void {
  const cell = 14;
  const random = mulberry32(seed ^ 0x811c9dc5);
  ctx.save();
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const s = Math.sin(x * 0.03 + y * 0.03 + seed * 0.1);
      const r = Math.max(0, s) * 7 * amount;
      if (r > 0.5) {
        const hue = Math.floor(random() * 360);
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue},70%,45%,${0.35 * amount})`;
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/** Horizontal scanlines. */
export function applyScanlines(ctx: Ctx2D, w: number, h: number, amount = 0.5): void {
  const pitch = 4;
  ctx.save();
  for (let y = 0; y < h; y += pitch * 2) {
    ctx.fillStyle = `rgba(0,0,0,${0.18 * amount})`;
    ctx.fillRect(0, y, w, pitch);
  }
  ctx.restore();
}

/** Radial vignette, edges darker than the center (focal contrast). */
export function applyVignette(ctx: Ctx2D, w: number, h: number, amount = 0.5): void {
  const maxSide = Math.max(w, h);
  const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, maxSide * 0.95);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${0.5 * amount})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function applyOverlay(
  ctx: Ctx2D,
  w: number,
  h: number,
  overlay: Overlay,
  seed: number,
  amount = 0.5,
): void {
  switch (overlay) {
    case "grain":
      applyGrain(ctx, w, h, seed, amount);
      return;
    case "halftone":
      applyHalftone(ctx, w, h, seed, amount);
      return;
    case "scanlines":
      applyScanlines(ctx, w, h, amount);
      return;
    case "vignette":
      applyVignette(ctx, w, h, amount);
      return;
  }
}

export function applyOverlays(
  ctx: Ctx2D,
  w: number,
  h: number,
  overlays: string[],
  seed: number,
  amount = 0.5,
): void {
  for (const overlay of overlays) {
    if ((OVERLAYS as readonly string[]).includes(overlay)) {
      applyOverlay(ctx, w, h, overlay as Overlay, seed, amount);
    }
  }
}

