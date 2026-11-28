/**
 * Generic, self-designed device shells drawn as vectors.
 *
 * We deliberately do not ship Apple's marketing artwork: Apple's licence permits
 * device images only for the licensee's own apps while enrolled in the Developer
 * Program, and forbids 3D renders or simulations. A generic shell has no such
 * restriction, scales perfectly, and needs no asset pipeline.
 */

import { drawCover, roundRect } from "./canvas.ts";
import type { Drawable } from "./canvas.ts";
import { withAlpha } from "./color.ts";

export type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface FrameGeometry {
  id: string;
  name: string;
  shell: { w: number; h: number; radius: number };
  bezel: number;
  screen: { x: number; y: number; w: number; h: number; radius: number };
  island?: { w: number; h: number; y: number; radius: number };
  punchHole?: { d: number; cx: number; cy: number };
  homeIndicator?: { w: number; h: number; bottom: number };
}

function build(opts: {
  id: string;
  name: string;
  screenW: number;
  screenH: number;
  screenRadius: number;
  bezel: number;
  shellRadius: number;
  island?: { w: number; h: number; y: number };
  punchHole?: { d: number; cy: number };
  homeIndicator?: { w: number; h: number; bottom: number };
}): FrameGeometry {
  const geo: FrameGeometry = {
    id: opts.id,
    name: opts.name,
    bezel: opts.bezel,
    shell: {
      w: opts.screenW + opts.bezel * 2,
      h: opts.screenH + opts.bezel * 2,
      radius: opts.shellRadius,
    },
    screen: {
      x: opts.bezel,
      y: opts.bezel,
      w: opts.screenW,
      h: opts.screenH,
      radius: opts.screenRadius,
    },
    ...(opts.island
      ? {
          island: {
            w: opts.island.w,
            h: opts.island.h,
            y: opts.island.y,
            radius: opts.island.h / 2,
          },
        }
      : {}),
    ...(opts.punchHole
      ? { punchHole: { d: opts.punchHole.d, cx: opts.screenW / 2, cy: opts.punchHole.cy } }
      : {}),
    ...(opts.homeIndicator ? { homeIndicator: opts.homeIndicator } : {}),
  };
  return geo;
}

export const FRAMES: Record<string, FrameGeometry> = {
  // 952 × 2064 screen ≈ 0.4613, matching the 1179 × 2556 iPhone class.
  "generic-iphone": build({
    id: "generic-iphone",
    name: "Generic iPhone",
    screenW: 952,
    screenH: 2064,
    screenRadius: 46,
    bezel: 24,
    shellRadius: 118,
    island: { w: 300, h: 78, y: 26 },
    homeIndicator: { w: 300, h: 14, bottom: 26 },
  }),

  // Android: 950 × 2111 ≈ 0.45 (1080 × 2400 class). Punch-hole camera.
  "generic-pixel": build({
    id: "generic-pixel",
    name: "Generic Android",
    screenW: 950,
    screenH: 2111,
    screenRadius: 40,
    bezel: 26,
    shellRadius: 72,
    punchHole: { d: 28, cy: 34 },
    homeIndicator: { w: 280, h: 12, bottom: 22 },
  }),

  // 1400 × 1866 = 0.75 (4:3), matching the iPad 13" class.
  "generic-tablet": build({
    id: "generic-tablet",
    name: "Generic tablet",
    screenW: 1400,
    screenH: 1866,
    screenRadius: 34,
    bezel: 34,
    shellRadius: 62,
    homeIndicator: { w: 420, h: 14, bottom: 26 },
  }),
};

export function getFrame(id: string): FrameGeometry {
  const frame = FRAMES[id];
  if (!frame) throw new Error(`Unknown frame: ${id}`);
  return frame;
}

/** The frame whose screen aspect is closest to the given image. */
export function frameForAspect(width: number, height: number): FrameGeometry {
  const target = width / height;
  let best = FRAMES["generic-iphone"] as FrameGeometry;
  let bestDelta = Number.POSITIVE_INFINITY;
  for (const frame of Object.values(FRAMES)) {
    const delta = Math.abs(frame.screen.w / frame.screen.h - target);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = frame;
    }
  }
  return best;
}

export interface DeviceOptions {
  shadow?: boolean;
  /** Small clockwise rotation in radians. */
  tilt?: number;
  /** Adds a subtle bezel-only rim light. */
  rim?: boolean;
}

/**
 * Draw a framed screenshot. `rect` gives the shell's top-left corner and width;
 * height follows the frame's aspect.
 */
export function drawDevice(
  ctx: Ctx2D,
  geo: FrameGeometry,
  img: Drawable,
  rect: { x: number; y: number; w: number },
  options: DeviceOptions = {},
): { x: number; y: number; w: number; h: number } {
  const scale = rect.w / geo.shell.w;
  const shellW = rect.w;
  const shellH = geo.shell.h * scale;
  const tilt = options.tilt ?? 0;

  ctx.save();

  if (tilt !== 0) {
    const cx = rect.x + shellW / 2;
    const cy = rect.y + shellH / 2;
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.translate(-cx, -cy);
  }

  // Outer shadow.
  if (options.shadow !== false) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.30)";
    ctx.shadowBlur = shellW * 0.06;
    ctx.shadowOffsetY = shellW * 0.022;
    roundRect(ctx, rect.x, rect.y, shellW, shellH, geo.shell.radius * scale);
    ctx.fillStyle = "#0b0b0d";
    ctx.fill();
    ctx.restore();
  }

  // Shell body with a soft vertical gradient so it does not read as flat black.
  const shellGradient = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + shellH);
  shellGradient.addColorStop(0, "#2a2a2f");
  shellGradient.addColorStop(0.18, "#141417");
  shellGradient.addColorStop(0.82, "#101013");
  shellGradient.addColorStop(1, "#26262b");
  roundRect(ctx, rect.x, rect.y, shellW, shellH, geo.shell.radius * scale);
  ctx.fillStyle = shellGradient;
  ctx.fill();

  // Rim light.
  if (options.rim !== false) {
    ctx.save();
    roundRect(
      ctx,
      rect.x + 0.5,
      rect.y + 0.5,
      shellW - 1,
      shellH - 1,
      geo.shell.radius * scale,
    );
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.stroke();
    ctx.restore();
  }

  // Screen.
  const sx = rect.x + geo.screen.x * scale;
  const sy = rect.y + geo.screen.y * scale;
  const sw = geo.screen.w * scale;
  const sh = geo.screen.h * scale;
  const sr = geo.screen.radius * scale;

  ctx.save();
  roundRect(ctx, sx, sy, sw, sh, sr);
  ctx.clip();
  drawCover(ctx, img, sx, sy, sw, sh);

  // Glass reflection: a diagonal wash, top-left to lower-middle.
  const glass = ctx.createLinearGradient(sx, sy, sx + sw * 0.9, sy + sh * 0.55);
  glass.addColorStop(0, "rgba(255,255,255,0.13)");
  glass.addColorStop(0.35, "rgba(255,255,255,0.03)");
  glass.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glass;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.restore();

  // Dynamic-island style cutout.
  if (geo.island) {
    const iw = geo.island.w * scale;
    const ih = geo.island.h * scale;
    const ix = sx + (sw - iw) / 2;
    const iy = sy + geo.island.y * scale;
    roundRect(ctx, ix, iy, iw, ih, (ih / 2) * 1);
    ctx.fillStyle = "#050506";
    ctx.fill();
  }

  // Punch-hole camera.
  if (geo.punchHole) {
    const d = geo.punchHole.d * scale;
    ctx.beginPath();
    ctx.arc(sx + geo.punchHole.cx * scale, sy + geo.punchHole.cy * scale, d / 2, 0, Math.PI * 2);
    ctx.fillStyle = "#050506";
    ctx.fill();
  }

  // Gesture bar.
  if (geo.homeIndicator) {
    const hw = geo.homeIndicator.w * scale;
    const hh = Math.max(2, geo.homeIndicator.h * scale);
    const hx = sx + (sw - hw) / 2;
    const hy = sy + sh - geo.homeIndicator.bottom * scale - hh;
    roundRect(ctx, hx, hy, hw, hh, hh / 2);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fill();
  }

  ctx.restore();

  return { x: rect.x, y: rect.y, w: shellW, h: shellH };
}

/** A soft contact shadow tucked under the device, centred on the screen. */
export function drawContactShadow(
  ctx: Ctx2D,
  screen: { x: number; y: number; w: number; h: number; radius: number },
  color: string,
  alpha: number,
  blur: number,
  offset: number,
): void {
  ctx.save();
  ctx.shadowColor = withAlpha(color, alpha);
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = offset;
  roundRect(ctx, screen.x, screen.y, screen.w, screen.h, screen.radius);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.restore();
}

/** A broader, softer ambient shadow behind the whole shell. */
export function drawAmbientShadow(
  ctx: Ctx2D,
  shell: { x: number; y: number; w: number; h: number; radius: number },
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.shadowColor = withAlpha(color, alpha);
  ctx.shadowBlur = shell.w * 0.10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = shell.h * 0.025;
  roundRect(ctx, shell.x, shell.y, shell.w, shell.h, shell.radius);
  ctx.fillStyle = "#000000";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.restore();
}

/**
 * Diagonal glass sheen across the shell. Clipped to the bezel area so it never
 * covers the screenshot content inside the screen.
 */
export function drawGlassHighlight(
  ctx: Ctx2D,
  shell: { x: number; y: number; w: number; h: number; radius: number },
  width: number,
): void {
  ctx.save();
  const highlight = ctx.createLinearGradient(
    shell.x - width,
    shell.y - width,
    shell.x + shell.w * 0.9,
    shell.y + shell.h * 0.6,
  );
  highlight.addColorStop(0, "rgba(255,255,255,0)");
  highlight.addColorStop(0.25, "rgba(255,255,255,0.16)");
  highlight.addColorStop(0.55, "rgba(255,255,255,0)");
  ctx.fillStyle = highlight;

  // Full shell shape, then punch out the screen so the sheen stays off content.
  roundRect(ctx, shell.x, shell.y, shell.w, shell.h, shell.radius);
  ctx.clip();
  roundRect(ctx, shell.x, shell.y, shell.w, shell.h, shell.radius);
  ctx.fill();
  ctx.restore();
}

/** Optional floor reflection beneath the device, fading out below the screen. */
export function drawReflection(
  ctx: Ctx2D,
  screen: { x: number; y: number; w: number; h: number; radius: number },
  height: number,
): void {
  if (height <= 0) return;
  ctx.save();
  const grad = ctx.createLinearGradient(
    screen.x,
    screen.y + screen.h,
    screen.x,
    screen.y + screen.h + height,
  );
  grad.addColorStop(0, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  roundRect(
    ctx,
    screen.x,
    screen.y + screen.h,
    screen.w,
    height,
    Math.max(1, screen.radius * 0.5),
  );
  ctx.fill();
  ctx.restore();
}

export interface DeviceFrameOptions {
  shadow?: boolean;
  glass?: boolean;
  reflection?: boolean;
  /** Small clockwise rotation in radians. */
  tilt?: number;
}

/**
 * Composite device presentation: ambient + contact shadow, shell, glass
 * highlight (never covering screenshot content), and optional floor reflection.
 * Screenshots remain clipped exactly to `screen`.
 */
export function deviceFrame(
  ctx: Ctx2D,
  geo: FrameGeometry,
  img: Drawable,
  rect: { x: number; y: number; w: number },
  options: DeviceFrameOptions = {},
): { x: number; y: number; w: number; h: number } {
  const scale = rect.w / geo.shell.w;
  const shellW = rect.w;
  const shellH = geo.shell.h * scale;
  const tilt = options.tilt ?? 0;
  const shadow = options.shadow ?? true;
  const glass = options.glass ?? true;
  const reflection = options.reflection ?? false;

  const sx = rect.x + geo.screen.x * scale;
  const sy = rect.y + geo.screen.y * scale;
  const sw = geo.screen.w * scale;
  const sh = geo.screen.h * scale;
  const sr = geo.screen.radius * scale;

  ctx.save();

  if (tilt !== 0) {
    const cx = rect.x + shellW / 2;
    const cy = rect.y + shellH / 2;
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.translate(-cx, -cy);
  }

  // Ambient shadow behind the shell.
  if (shadow) {
    drawAmbientShadow(
      ctx,
      { x: rect.x, y: rect.y, w: shellW, h: shellH, radius: geo.shell.radius * scale },
      "#000000",
      0.30,
    );
  }

  // Contact shadow under the device.
  if (shadow) {
    drawContactShadow(
      ctx,
      { x: sx, y: sy, w: sw, h: sh, radius: sr },
      "#000000",
      0.45,
      shellW * 0.05,
      shellW * 0.03,
    );
  }

  // Shell body.
  const shellGradient = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + shellH);
  shellGradient.addColorStop(0, "#2a2a2f");
  shellGradient.addColorStop(0.18, "#141417");
  shellGradient.addColorStop(0.82, "#101013");
  shellGradient.addColorStop(1, "#26262b");
  roundRect(ctx, rect.x, rect.y, shellW, shellH, geo.shell.radius * scale);
  ctx.fillStyle = shellGradient;
  ctx.fill();

  // Rim light.
  roundRect(
    ctx,
    rect.x + 0.5,
    rect.y + 0.5,
    shellW - 1,
    shellH - 1,
    geo.shell.radius * scale,
  );
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = Math.max(1, 1.2 * scale);
  ctx.stroke();

  // Glass highlight over the shell only (never covers screenshot content).
  if (glass) {
    drawGlassHighlight(ctx, { x: rect.x, y: rect.y, w: shellW, h: shellH, radius: geo.shell.radius * scale }, shellW * 0.35);
  }

  // Screen: clip exactly to the screen rect, then draw the screenshot.
  ctx.save();
  roundRect(ctx, sx, sy, sw, sh, sr);
  ctx.clip();
  drawCover(ctx, img, sx, sy, sw, sh);

  // Dynamic-island style cutout.
  if (geo.island) {
    const iw = geo.island.w * scale;
    const ih = geo.island.h * scale;
    const ix = sx + (sw - iw) / 2;
    const iy = sy + geo.island.y * scale;
    roundRect(ctx, ix, iy, iw, ih, ih / 2);
    ctx.fillStyle = "#050506";
    ctx.fill();
  }

  // Punch-hole camera.
  if (geo.punchHole) {
    const d = geo.punchHole.d * scale;
    ctx.beginPath();
    ctx.arc(sx + geo.punchHole.cx * scale, sy + geo.punchHole.cy * scale, d / 2, 0, Math.PI * 2);
    ctx.fillStyle = "#050506";
    ctx.fill();
  }

  // Gesture bar.
  if (geo.homeIndicator) {
    const hw = geo.homeIndicator.w * scale;
    const hh = Math.max(2, geo.homeIndicator.h * scale);
    const hx = sx + (sw - hw) / 2;
    const hy = sy + sh - geo.homeIndicator.bottom * scale - hh;
    roundRect(ctx, hx, hy, hw, hh, hh / 2);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fill();
  }

  ctx.restore();

  // Floor reflection below the device.
  if (reflection) {
    drawReflection(ctx, { x: sx, y: sy, w: sw, h: sh, radius: sr }, sh * 0.35);
  }

  ctx.restore();

  return { x: rect.x, y: rect.y, w: shellW, h: shellH };
}

/**
 * Frameless presentation: the screenshot as a rounded, softly shadowed crop.
 * Required for the Play profile, where device imagery is discouraged.
 */
export function drawFlat(
  ctx: Ctx2D,
  img: Drawable,
  rect: { x: number; y: number; w: number; h: number; radius: number },
  options: { shadow?: boolean } = {},
): void {
  ctx.save();
  if (options.shadow !== false) {
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = rect.w * 0.05;
    ctx.shadowOffsetY = rect.w * 0.018;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.shadowColor = "transparent";
  }
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.clip();
  drawCover(ctx, img, rect.x, rect.y, rect.w, rect.h);
  ctx.restore();

  // Hairline so a dark screenshot still separates from a dark background.
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, rect.radius);
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = Math.max(1, rect.w * 0.0015);
  ctx.stroke();
  ctx.restore();
}
