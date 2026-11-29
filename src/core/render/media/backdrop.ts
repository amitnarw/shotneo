/**
 * Full-bleed backdrop photo with treatment (P8).
 *
 * The photo is painted *over* an already-opaque scene background, so every
 * transform here is safe: a rotation that exposes a corner shows the preset or
 * template backdrop, never transparency.
 *
 * Duotone is a luminance → two-colour map rendered into a scratch canvas at no
 * more than 1024 px wide and cached per asset + colour pair. Running a per-pixel
 * loop over a 1320×2868 surface on every keystroke would stall the preview; the
 * map is drawn scaled instead, which is visually identical at these sizes.
 */

import type { Drawable } from "../canvas";
import type { Ctx2D } from "../frames";
import { DESIGN_WIDTH } from "../../schema/template";
import type { BackdropSetting } from "../../schema/media";

export interface BackdropGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Centre the image is rotated about. */
  cx: number;
  cy: number;
  /** Radians. */
  angle: number;
}

function clamp(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

/**
 * Pure transform maths, exported so tests can assert cover/contain, scale and
 * offset without a canvas.
 */
export function backdropRect(
  image: Drawable,
  width: number,
  height: number,
  setting: Pick<BackdropSetting, "fit" | "scale" | "offsetX" | "offsetY" | "rotate">,
): BackdropGeometry {
  const iw = Math.max(1, image.width);
  const ih = Math.max(1, image.height);
  const fitScale =
    setting.fit === "contain"
      ? Math.min(width / iw, height / ih)
      : Math.max(width / iw, height / ih);
  const scale = fitScale * clamp(setting.scale, 0.5, 3);
  const w = iw * scale;
  const h = ih * scale;
  const cx = width / 2 + clamp(setting.offsetX, -0.5, 0.5) * width;
  const cy = height / 2 + clamp(setting.offsetY, -0.5, 0.5) * height;
  return {
    x: cx - w / 2,
    y: cy - h / 2,
    w,
    h,
    cx,
    cy,
    angle: (clamp(setting.rotate, -15, 15) * Math.PI) / 180,
  };
}

function parseHex(hex: string): [number, number, number] | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return null;
  const n = Number.parseInt(match[1] as string, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

type Scratch = { canvas: OffscreenCanvas | HTMLCanvasElement; ctx: Ctx2D };

function createScratch(width: number, height: number): Scratch | null {
  try {
    if (typeof OffscreenCanvas !== "undefined") {
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext("2d") as Ctx2D | null;
      if (ctx) return { canvas, ctx };
    }
    if (typeof document !== "undefined") {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) return { canvas, ctx };
    }
  } catch {
    /* no scratch surface in this environment: fall back to the raw photo */
  }
  return null;
}

const duotoneCache = new Map<string, Drawable | null>();

/** The map is intentionally capped: previews redraw on every keystroke. */
export const DUOTONE_MAP_MAX_WIDTH = 1024;

/**
 * Luminance → [shadows, highlights] map. Cached per asset and colour pair; a
 * failed scratch surface returns `null` so the caller draws the original photo.
 */
export function duotoneMap(
  assetId: string,
  image: Drawable,
  shadows: string,
  highlights: string,
): Drawable | null {
  const key = `${assetId}|${shadows}|${highlights}`;
  if (duotoneCache.has(key)) return duotoneCache.get(key) ?? null;

  const low = parseHex(shadows);
  const high = parseHex(highlights);
  if (!low || !high || image.width < 1 || image.height < 1) {
    duotoneCache.set(key, null);
    return null;
  }

  const mapW = Math.max(1, Math.min(DUOTONE_MAP_MAX_WIDTH, Math.round(image.width)));
  const mapH = Math.max(1, Math.round((image.height * mapW) / image.width));
  const scratch = createScratch(mapW, mapH);
  if (!scratch) {
    duotoneCache.set(key, null);
    return null;
  }

  const { ctx } = scratch;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, mapW, mapH);
  ctx.drawImage(image as unknown as CanvasImageSource, 0, 0, mapW, mapH);
  let pixels: ImageData;
  try {
    pixels = ctx.getImageData(0, 0, mapW, mapH);
  } catch {
    duotoneCache.set(key, null);
    return null;
  }

  const data = pixels.data;
  const [sr, sg, sb] = low;
  const [hr, hg, hb] = high;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] as number;
    const g = data[i + 1] as number;
    const b = data[i + 2] as number;
    const raw = Math.min(1, Math.max(0, (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255));
    // A mild S-curve keeps a duotone graphic instead of muddy: midtones are
    // where a straight luminance map loses all separation.
    const lum = Math.min(1, Math.max(0, (raw - 0.5) * 1.22 + 0.5));
    data[i] = Math.round(sr + (hr - sr) * lum);
    data[i + 1] = Math.round(sg + (hg - sg) * lum);
    data[i + 2] = Math.round(sb + (hb - sb) * lum);
    // Alpha is preserved: a cutout used as a backdrop must not gain a box.
  }
  ctx.putImageData(pixels, 0, 0);

  const result = scratch.canvas as unknown as Drawable;
  duotoneCache.set(key, result);
  return result;
}

/** Test-only reset. */
export function clearDuotoneCache(): void {
  duotoneCache.clear();
}

function drawScrim(ctx: Ctx2D, width: number, height: number, strength: number): void {
  const scrim = clamp(strength, 0, 0.7);
  if (scrim <= 0) return;
  const start = height * 0.36;
  const gradient = ctx.createLinearGradient(0, start, 0, height);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(0.55, `rgba(0,0,0,${(scrim * 0.55).toFixed(3)})`);
  gradient.addColorStop(1, `rgba(0,0,0,${scrim.toFixed(3)})`);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = gradient;
  ctx.fillRect(0, start, width, height - start);
  ctx.restore();
}

/**
 * Draw the backdrop photo with cover/contain, scale, offset, rotation, opacity,
 * blur, duotone and a bottom-heavy scrim. Returns the geometry it used.
 */
export function drawBackdrop(
  ctx: Ctx2D,
  image: Drawable,
  width: number,
  height: number,
  setting: BackdropSetting,
): BackdropGeometry | null {
  if (!image || image.width < 1 || image.height < 1) return null;
  const geo = backdropRect(image, width, height, setting);

  let source: Drawable = image;
  if (setting.duotone) {
    const [shadows, highlights] = setting.duotone;
    source = duotoneMap(setting.assetId, image, shadows, highlights) ?? image;
  }

  const blur = clamp(setting.blur, 0, 40) * (width / DESIGN_WIDTH);
  const canBlur = blur > 0 && "filter" in ctx;
  const anyCtx = ctx as Ctx2D & { filter?: string };

  ctx.save();
  ctx.globalAlpha = clamp(setting.opacity, 0.1, 1);
  ctx.globalCompositeOperation = "source-over";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (canBlur) anyCtx.filter = `blur(${blur.toFixed(2)}px)`;

  if (geo.angle !== 0) {
    ctx.translate(geo.cx, geo.cy);
    ctx.rotate(geo.angle);
    ctx.drawImage(source as unknown as CanvasImageSource, -geo.w / 2, -geo.h / 2, geo.w, geo.h);
  } else {
    ctx.drawImage(source as unknown as CanvasImageSource, geo.x, geo.y, geo.w, geo.h);
  }

  if (canBlur) anyCtx.filter = "none";
  ctx.restore();

  drawScrim(ctx, width, height, setting.scrim);
  return geo;
}
