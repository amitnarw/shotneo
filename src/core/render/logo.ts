/**
 * App logo overlay (P7).
 *
 * Drawn once, after the template/panel, so the logo sits above the background
 * and above any device art but never inside the caption sink. The canvas is
 * opaque, so a transparent-PNG logo cannot introduce an alpha channel into the
 * export.
 *
 * Sizing keeps the mark crisp and never distorted: preserve aspect, cap the
 * height at 6% of the canvas, and cap the width so a very wide mark cannot run
 * into the composition.
 */

import type { Drawable } from "./canvas";
import type { Ctx2D } from "./frames";
import { layoutGeometry } from "./layouts";
import { DESIGN_WIDTH } from "../schema/template";
import type { RenderSpec } from "../schema/template";

const MAX_HEIGHT_RATIO = 0.06;
const MAX_WIDTH_RATIO = 0.3;
/** Breathing room between the logo and the device art, in design pixels. */
const DEVICE_GAP = 12;

/** Upload guardrails, shared by the UI and its tests. */
export const LOGO_MAX_BYTES = 8 * 1024 * 1024;
export const LOGO_MAX_EDGE = 512;
const LOGO_ACCEPTED = /^image\/(png|jpeg|webp)$/;

export interface LogoFileInfo {
  name: string;
  type: string;
  size: number;
}

/** Human-readable rejection reason, or `null` when the file is acceptable. */
export function logoFileError(file: LogoFileInfo): string | null {
  if (!file.type.startsWith("image/")) {
    return `"${file.name}" is not an image. Choose a PNG, JPEG or WebP file.`;
  }
  if (!LOGO_ACCEPTED.test(file.type)) {
    return `Choose a PNG, JPEG or WebP image. "${file.name}" is ${file.type || "unknown"}.`;
  }
  if (file.size > LOGO_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Logo must be 8 MB or smaller. "${file.name}" is ${mb} MB; nothing changed.`;
  }
  return null;
}

/** Long-edge cap that never upscales a small logo. */
export function fitLogoSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, LOGO_MAX_EDGE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

const decodeCache = new Map<string, Promise<Drawable>>();

/**
 * Decode an embedded logo once per data URL. Rendering happens on every preview
 * keystroke, so the cache matters: decoding a 512 px PNG each time is wasted work.
 */
export function decodeLogo(dataUrl: string): Promise<Drawable> {
  const cached = decodeCache.get(dataUrl);
  if (cached) return cached;

  const pending = new Promise<Drawable>((resolve, reject) => {
    if (typeof Image === "undefined") {
      reject(new Error("No image loader in this environment"));
      return;
    }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The logo could not be decoded."));
    image.src = dataUrl;
  });
  decodeCache.set(dataUrl, pending);
  // A failed decode must not poison the cache forever.
  void pending.catch(() => decodeCache.delete(dataUrl));
  return pending;
}

export interface LogoRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Top-left safe area, in canvas units, matching the templates' outer padding. */
export function logoSafeMargin(spec: RenderSpec): number {
  return Math.max(24, Math.round((spec.width / 1320) * 56));
}

/**
 * Height the logo may occupy before it would touch the device. The `device-top`
 * layouts lead with the screen at 4.5–5.5% of the canvas, so a 6% logo would sit
 * on top of it; `hero` and `split` have their media lower or to the right. Media
 * layouts are full-bleed screenshots with no device frame, so the full 6% stays
 * available.
 */
function clearance(spec: RenderSpec, margin: number): number {
  if (!spec.layout || spec.layout === "media") return spec.height * MAX_HEIGHT_RATIO;
  const scale = spec.width / DESIGN_WIDTH;
  const pad = Math.max(margin, 56 * scale);
  const { media } = layoutGeometry({
    kind: spec.layout,
    width: spec.width,
    height: spec.height,
    profile: spec.profile,
    frame: spec.frame,
    screenshot: spec.screenshot,
    scale,
    pad,
  });
  if (!media) return spec.height * MAX_HEIGHT_RATIO;
  // The logo is left-aligned; a media box that starts to its right cannot be
  // covered. Otherwise stop a gap above the media.
  const logoRightLimit = margin + spec.width * MAX_WIDTH_RATIO;
  if (media.x > logoRightLimit) return spec.height * MAX_HEIGHT_RATIO;
  return Math.max(0, media.y - margin - DEVICE_GAP);
}

/**
 * Draw `spec.logo` at the top-left safe margin. Returns the drawn rect, or
 * `null` when there is nothing to draw.
 */
export function drawLogo(ctx: Ctx2D, spec: RenderSpec): LogoRect | null {
  const logo: Drawable | null | undefined = spec.logo;
  if (!logo || logo.width <= 0 || logo.height <= 0) return null;

  const margin = logoSafeMargin(spec);
  const maxH = Math.min(spec.height * MAX_HEIGHT_RATIO, clearance(spec, margin));
  const maxW = spec.width * MAX_WIDTH_RATIO;
  if (maxH <= 0) return null;
  const scale = Math.min(maxH / logo.height, maxW / logo.width);
  const w = logo.width * scale;
  const h = logo.height * scale;
  const x = margin;
  const y = margin;

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(logo as unknown as CanvasImageSource, x, y, w, h);
  ctx.restore();

  return { x, y, w, h };
}
