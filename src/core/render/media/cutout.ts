/**
 * Cutout layer: a transparent PNG (person, product, mascot) composited over the
 * device or behind it (P8).
 *
 * Placement is deliberately bottom-anchored: a cutout of a person or product
 * should stand on the bottom edge, not float in the middle. `offsetY` shifts it
 * relative to that edge. Rotation and flip happen about the cutout's own centre,
 * so the anchor does not drift when the user turns it.
 */

import type { Drawable } from "../canvas";
import type { Ctx2D } from "../frames";
import type { CutoutSetting } from "../../schema/media";

export interface CutoutGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  /** Radians. */
  angle: number;
}

function clamp(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

/** Pure anchor maths, exported for tests. */
export function cutoutAnchorX(
  anchor: CutoutSetting["anchor"],
  canvasWidth: number,
  cutoutWidth: number,
): number {
  if (anchor === "left") return 0;
  if (anchor === "center") return (canvasWidth - cutoutWidth) / 2;
  return canvasWidth - cutoutWidth;
}

/** Pure geometry, exported so tests can assert anchor and scaling. */
export function cutoutRect(
  image: Drawable,
  width: number,
  height: number,
  setting: Pick<CutoutSetting, "anchor" | "width" | "offsetY" | "rotate">,
): CutoutGeometry {
  const iw = Math.max(1, image.width);
  const ih = Math.max(1, image.height);
  const w = clamp(setting.width, 0.2, 1.2) * width;
  const h = (w * ih) / iw;
  const x = cutoutAnchorX(setting.anchor, width, w);
  const y = height - h + clamp(setting.offsetY, -0.5, 0.5) * height;
  return {
    x,
    y,
    w,
    h,
    cx: x + w / 2,
    cy: y + h / 2,
    angle: (clamp(setting.rotate, -20, 20) * Math.PI) / 180,
  };
}

/**
 * Draw the cutout with an optional soft drop shadow. The canvas is already
 * opaque, so even a rotated cutout can only reveal the composition underneath.
 */
export function drawCutout(
  ctx: Ctx2D,
  image: Drawable,
  width: number,
  height: number,
  setting: CutoutSetting,
): CutoutGeometry | null {
  if (!image || image.width < 1 || image.height < 1) return null;
  const geo = cutoutRect(image, width, height, setting);

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (setting.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.34)";
    ctx.shadowBlur = Math.max(8, geo.w * 0.045);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(4, geo.h * 0.012);
  }

  if (geo.angle !== 0 || setting.flip) {
    ctx.translate(geo.cx, geo.cy);
    if (geo.angle !== 0) ctx.rotate(geo.angle);
    if (setting.flip) ctx.scale(-1, 1);
    ctx.drawImage(image as unknown as CanvasImageSource, -geo.w / 2, -geo.h / 2, geo.w, geo.h);
  } else {
    ctx.drawImage(image as unknown as CanvasImageSource, geo.x, geo.y, geo.w, geo.h);
  }

  ctx.restore();
  return geo;
}
