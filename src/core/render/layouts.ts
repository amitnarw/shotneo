import { deviceFrame, drawFlat } from "./frames";
import type { Ctx2D, FrameGeometry } from "./frames";
import { drawCover } from "./canvas";
import type { Drawable } from "./canvas";
import { withAlpha } from "./color";
import type { LayoutKind, Profile } from "../schema/template";

/**
 * Layout = where things sit. Template = what they look like.
 *
 * T11's prerequisite: a template no longer owns its whole composition. It passes a
 * layout kind and a `drawCopy` callback; this module decides the bands, draws the
 * media in the right order, and hands the template a headline box. That is what
 * makes four layouts affordable across twelve templates instead of 48 bespoke
 * draw functions.
 *
 * All four layouts are single-screenshot by design: a second screenshot would need
 * a per-slot screen picker, which breaks the "upload once, get a set" promise.
 */

export const LAYOUT_KINDS: LayoutKind[] = ["hero", "device-top", "split", "media"];

export interface LayoutRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutSpec {
  kind: LayoutKind;
  width: number;
  height: number;
  profile: Profile;
  frame: FrameGeometry;
  screenshot: Drawable;
  /** width / 1320, the design scale every template already uses. */
  scale: number;
  /** Horizontal safe margin, already scaled. */
  pad: number;
  /** Preferred text alignment; `split` and `media` force left. */
  align?: "left" | "center";
  /** Device width as a fraction of canvas width. */
  deviceScale?: number;
  /** Passed through to the device shell. */
  tilt?: number;
  /** Corner radius for flat plates, already scaled. */
  radius?: number;
  shadow?: boolean;
  /**
   * Premium bleed: fraction of the media height the hero device is pushed
   * below its anchored position, cropping its bottom by the canvas edge.
   * 0..0.35, hero layout only. The screenshot viewport itself is never
   * cropped by more than this frame overflow (stores judge panels on the
   * app being in use, so templates keep bleed modest by default).
   */
  bleed?: number;
  /**
   * How the screenshot is shown. `device` wraps it in the hardware shell; `plate`
   * is a frameless card. Play is always `plate`, because frameless reads better
   * there; iOS templates choose.
   */
  mediaStyle?: "device" | "plate";
  /**
   * Opaque base colour for the fade behind copy on the `media` layout. The layout
   * applies its own alpha, so a light template fades through its own paper rather
   * than through grey.
   */
  scrim?: string;
}

export interface LayoutGeometry {
  kind: LayoutKind;
  align: "left" | "center";
  /** Box for the headline. Subheads go under the measured headline, inside here. */
  head: LayoutRect;
  /** Where the media went. Null on `media`, which is the whole canvas. */
  media: LayoutRect | null;
  mediaMode: "device" | "plate" | "cover";
}

/**
 * Draw one slot.
 *
 * `drawCopy` must return the y coordinate where the copy block ends, so a
 * bottom-anchored device can be pushed down instead of overlapping two lines of
 * headline. Templates that ignore the return value are still correct; the device
 * simply gets the default position.
 */
export function renderLayout(
  ctx: Ctx2D,
  spec: LayoutSpec,
  drawCopy: (geometry: LayoutGeometry) => number,
): LayoutGeometry {
  const geometry = layoutGeometry(spec);

  if (spec.kind === "media") {
    drawCover(ctx, spec.screenshot, 0, 0, spec.width, spec.height);
    drawScrim(ctx, spec, geometry);
    drawCopy(geometry);
    return geometry;
  }

  const copyBottom = drawCopy(geometry);

  if (geometry.media) {
    if (spec.kind === "hero") {
      // The device is anchored to the bottom, but it must never sit on the headline.
      geometry.media.y = Math.max(geometry.media.y, copyBottom + spec.height * 0.025);
      const bleed = Math.min(0.35, Math.max(0, spec.bleed ?? 0));
      if (bleed > 0) geometry.media.y += bleed * geometry.media.h;
    }
    drawMedia(ctx, spec, geometry.media);
  }

  return geometry;
}

/** Pure geometry, exported so tests and the UI can reason about safe areas. */
export function layoutGeometry(spec: LayoutSpec): LayoutGeometry {
  const { width: w, height: h, pad, profile, kind } = spec;
  const align: LayoutGeometry["align"] =
    kind === "split" || kind === "media" ? "left" : (spec.align ?? "left");

  return profile === "play"
    ? computePlay(spec, w, h, pad, kind, align)
    : computeIos(spec, w, h, pad, kind, align);
}

function computeIos(
  spec: LayoutSpec,
  w: number,
  h: number,
  pad: number,
  kind: LayoutKind,
  align: LayoutGeometry["align"],
): LayoutGeometry {
  const aspect = mediaAspect(spec);

  if (kind === "hero") {
    const deviceW = (spec.deviceScale ?? 0.606) * w;
    const shellH = deviceW * aspect;
    return {
      kind,
      align,
      head: { x: pad, y: h * 0.088, w: w - pad * 2, h: h * 0.30 },
      media: {
        x: (w - deviceW) / 2,
        y: h - h * 0.0586 - shellH,
        w: deviceW,
        h: shellH,
      },
      mediaMode: mediaStyle(spec),
    };
  }

  if (kind === "device-top") {
    // The media must leave room for the copy band. A plate-shaped template asks for
    // a wide screenshot; without this cap the headline lands off the canvas.
    const requestedW = (spec.deviceScale ?? 0.64) * w;
    const shellH = Math.min(requestedW * aspect, h * 0.52);
    const deviceW = shellH / aspect;
    const mediaY = h * 0.055;
    const headY = mediaY + shellH + h * 0.05;
    return {
      kind,
      align,
      head: { x: pad, y: headY, w: w - pad * 2, h: Math.max(h * 0.1, h - headY - h * 0.055) },
      media: { x: (w - deviceW) / 2, y: mediaY, w: deviceW, h: shellH },
      mediaMode: mediaStyle(spec),
    };
  }

  if (kind === "split") {
    // Split is a tight two-column composition: the copy owns the left third and the
    // media the right. A template's wider device preference is capped here, because
    // at 0.845 a plate would sit on top of the headline.
    const deviceW = Math.min(spec.deviceScale ?? 0.66, 0.66) * w;
    const shellH = Math.min(deviceW * aspect, h * 0.82);
    const actualW = shellH / aspect;
    return {
      kind,
      align: "left",
      head: { x: pad, y: h * 0.2, w: w * 0.36, h: h * 0.52 },
      media: { x: w - actualW * 0.82, y: (h - shellH) / 2, w: actualW, h: shellH },
      mediaMode: mediaStyle(spec),
    };
  }

  // media: full-bleed screenshot with copy over a scrim.
  return {
    kind,
    align: "left",
    head: { x: pad, y: h * 0.065, w: w - pad * 2, h: h * 0.30 },
    media: null,
    mediaMode: "cover",
  };
}

function computePlay(
  spec: LayoutSpec,
  w: number,
  h: number,
  pad: number,
  kind: LayoutKind,
  align: LayoutGeometry["align"],
): LayoutGeometry {
  if (kind === "hero") {
    return {
      kind,
      align,
      head: { x: pad, y: h * 0.05, w: w - pad * 2, h: h * 0.26 },
      media: { x: pad, y: h * 0.4, w: w - pad * 2, h: h - h * 0.4 - h * 0.04 },
      mediaMode: "plate",
    };
  }

  if (kind === "device-top") {
    const mediaY = h * 0.045;
    const mediaH = h * 0.5;
    const headY = mediaY + mediaH + h * 0.05;
    return {
      kind,
      align,
      head: { x: pad, y: headY, w: w - pad * 2, h: Math.max(h * 0.1, h - headY - h * 0.045) },
      media: { x: pad, y: mediaY, w: w - pad * 2, h: mediaH },
      mediaMode: "plate",
    };
  }

  if (kind === "split") {
    // Preserve the screenshot's aspect so the UI is not cropped. Fit it inside a
    // box that leaves the copy column clear: a plate anchored at 0.86 of its width
    // can start left of the headline when the screenshot is very tall.
    const shotAspect = spec.screenshot.width / Math.max(1, spec.screenshot.height);
    const maxW = w * 0.58;
    const maxH = h * 0.94;
    const plateH = Math.min(maxH, maxW / shotAspect);
    const plateW = plateH * shotAspect;
    return {
      kind,
      align: "left",
      head: { x: pad, y: h * 0.24, w: w * 0.36, h: h * 0.48 },
      media: { x: w - plateW * 0.94, y: (h - plateH) / 2, w: plateW, h: plateH },
      mediaMode: "plate",
    };
  }

  return {
    kind,
    align: "left",
    head: { x: pad, y: h * 0.06, w: w - pad * 2, h: h * 0.28 },
    media: null,
    mediaMode: "cover",
  };
}

function mediaStyle(spec: LayoutSpec): "device" | "plate" {
  if (spec.profile === "play") return "plate";
  return spec.mediaStyle ?? "device";
}

function mediaAspect(spec: LayoutSpec): number {
  if (mediaStyle(spec) === "plate") {
    return spec.screenshot.height / Math.max(1, spec.screenshot.width);
  }
  return spec.frame.shell.h / Math.max(1, spec.frame.shell.w);
}

function drawMedia(ctx: Ctx2D, spec: LayoutSpec, rect: LayoutRect): void {
  if (mediaStyle(spec) === "plate") {
    drawFlat(
      ctx,
      spec.screenshot,
      { x: rect.x, y: rect.y, w: rect.w, h: rect.h, radius: spec.radius ?? 24 * spec.scale },
      { shadow: spec.shadow ?? true },
    );
    return;
  }

  deviceFrame(
    ctx,
    spec.frame,
    spec.screenshot,
    { x: rect.x, y: rect.y, w: rect.w },
    { shadow: spec.shadow ?? true, glass: true, reflection: false, tilt: spec.tilt ?? 0 },
  );
}

function drawScrim(ctx: Ctx2D, spec: LayoutSpec, geometry: LayoutGeometry): void {
  const base = spec.scrim ?? "#000000";
  const end = geometry.head.y + geometry.head.h + spec.height * 0.05;
  const gradient = ctx.createLinearGradient(0, 0, 0, end);
  gradient.addColorStop(0, withAlpha(base, 0.92));
  gradient.addColorStop(0.62, withAlpha(base, 0.88));
  gradient.addColorStop(1, withAlpha(base, 0));
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, spec.width, end);
  ctx.restore();
}
