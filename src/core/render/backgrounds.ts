import { darken, withAlpha } from "./color";
import { drawCover } from "./canvas";
import type { Drawable } from "./canvas";
import type { Ctx2D } from "./frames";
import { mulberry32 } from "./rng";

export type BackgroundKind = "solid" | "mesh" | "blurApp" | "grain";

export interface BackgroundOptions {
  /** Base colour for `solid`; otherwise derived from the palette. */
  base?: string;
}

/**
 * All generators are deterministic: same palette + seed => identical pixels.
 */
export function drawBackground(
  ctx: Ctx2D,
  kind: BackgroundKind,
  w: number,
  h: number,
  palette: string[],
  seed: number,
  shot?: Drawable,
  options: BackgroundOptions = {},
): void {
  const base = options.base ?? darken(palette[0] ?? "#111114", 0.62);

  // Always fill the whole surface first: the PNG must have no transparent pixels.
  ctx.save();
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  switch (kind) {
    case "solid":
      return;

    case "mesh":
      drawMesh(ctx, w, h, palette, seed, base);
      return;

    case "grain":
      drawMesh(ctx, w, h, palette, seed, base);
      drawGrain(ctx, w, h, seed);
      return;

    case "blurApp":
      if (shot) drawBlurredApp(ctx, w, h, shot);
      return;
  }
}

function drawMesh(
  ctx: Ctx2D,
  w: number,
  h: number,
  palette: string[],
  seed: number,
  base: string,
): void {
  const random = mulberry32(seed);
  const colours = palette.length > 0 ? palette : [base];
  const blobs = 4;
  const maxSide = Math.max(w, h);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < blobs; i++) {
    const colour = colours[i % colours.length] as string;
    const cx = random() * w;
    const cy = random() * h;
    const radius = (0.38 + random() * 0.42) * maxSide;

    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, withAlpha(colour, 0.55));
    gradient.addColorStop(0.45, withAlpha(colour, 0.18));
    gradient.addColorStop(1, withAlpha(colour, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();

  // Vignette keeps the centre readable under large type.
  const vignette = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, maxSide * 0.85);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.42)");
  ctx.save();
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawGrain(ctx: Ctx2D, w: number, h: number, seed: number): void {
  // Needs OffscreenCanvas to build a tile. In non-browser test runners we skip
  // the grain rather than fail the render.
  if (typeof OffscreenCanvas === "undefined") return;

  const size = 192;
  const tile = new OffscreenCanvas(size, size);
  const tileCtx = tile.getContext("2d");
  if (!tileCtx) return;

  const random = mulberry32(seed ^ 0x9e3779b9);
  const image = tileCtx.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.floor(random() * 255);
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  tileCtx.putImageData(image, 0, 0);

  const pattern = ctx.createPattern(tile as unknown as CanvasImageSource, "repeat");
  if (!pattern) return;

  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.globalCompositeOperation = "overlay";
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawBlurredApp(ctx: Ctx2D, w: number, h: number, shot: Drawable): void {
  const anyCtx = ctx as Ctx2D & { filter?: string };
  const canBlur = "filter" in ctx;

  ctx.save();
  // Scale up slightly so the blur does not pull transparent edges inward.
  const pad = 0.08;
  const x = -w * pad;
  const y = -h * pad;
  const ww = w * (1 + pad * 2);
  const hh = h * (1 + pad * 2);

  if (canBlur) anyCtx.filter = `blur(${Math.round(w * 0.055)}px)`;
  drawCover(ctx, shot, x, y, ww, hh);
  if (canBlur) anyCtx.filter = "none";

  ctx.fillStyle = "rgba(6,6,8,0.45)";
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
