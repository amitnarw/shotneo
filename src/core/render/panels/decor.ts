/**
 * Shared vector decoration for the copy-only artboards.
 *
 * Every helper draws opaque, alpha-free pixels onto an already-filled canvas.
 * Decoration is geometry only — no text — so Play's marketing-text budget
 * (which is measured from `captionSink` boxes) is unaffected.
 */

import { withAlpha } from "../color";
import { drawIcon } from "../../icons/lucide";
import type { Ctx2D } from "../frames";
import type { RenderSpec } from "../../schema/template";

/** Opaque background plus a full-height tint field. */
export function fillArtboard(ctx: Ctx2D, spec: RenderSpec): void {
  const { width, height, theme } = spec;
  // A project background preset is painted by `drawSceneBackground` before the
  // panel; only write the theme plate when the template owns the backdrop. A
  // P8 backdrop photo is the backdrop, so the plate must not cover it.
  if (spec.background == null && !spec.backdrop && !spec.panorama) {
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);
  }

  // A copy-only panel can place type anywhere, so a full-height contrast guard
  // backs it when a photo or panorama is the backdrop. The photo's own scrim is
  // bottom-heavy and tuned for the photo templates.
  if (spec.backdrop || spec.panorama) {
    ctx.fillStyle = withAlpha(theme.bg, 0.42);
    ctx.fillRect(0, 0, width, height);
  }

  const field = ctx.createLinearGradient(0, 0, width * 0.6, height);
  field.addColorStop(0, withAlpha(theme.accent, 0.05));
  field.addColorStop(0.45, withAlpha(theme.fg, 0.045));
  field.addColorStop(1, withAlpha(theme.accent, 0.1));
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, width, height);
}

/** A long, quiet rule that anchors a composition without adding copy. */
export function rule(
  ctx: Ctx2D,
  spec: RenderSpec,
  y: number,
  x1: number,
  x2: number,
  alpha = 0.16,
): void {
  ctx.save();
  ctx.strokeStyle = withAlpha(themeFg(spec), alpha);
  ctx.lineWidth = Math.max(2, (spec.width / 1320) * 3);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

export function ring(
  ctx: Ctx2D,
  spec: RenderSpec,
  cx: number,
  cy: number,
  radius: number,
  alpha = 0.18,
): void {
  ctx.save();
  ctx.strokeStyle = withAlpha(spec.theme.accent, alpha);
  ctx.lineWidth = Math.max(3, (spec.width / 1320) * 8);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Two filled circles with tails: an oversized opening quote mark, drawn as paths. */
export function quoteMark(
  ctx: Ctx2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  for (const offset of [-0.29, 0.29]) {
    const x = cx + size * offset;
    ctx.beginPath();
    ctx.arc(x, cy - size * 0.16, size * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + size * 0.19, cy - size * 0.06);
    ctx.lineTo(x + size * 0.19, cy + size * 0.06);
    ctx.lineTo(x - size * 0.24, cy + size * 0.52);
    ctx.lineTo(x - size * 0.3, cy + size * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function starRow(
  ctx: Ctx2D,
  spec: RenderSpec,
  cx: number,
  cy: number,
  size: number,
  count = 5,
): void {
  const gap = size * 1.5;
  const start = cx - (gap * (count - 1)) / 2 - size / 2;
  ctx.save();
  ctx.globalAlpha = 0.9;
  for (let i = 0; i < count; i++) {
    drawIcon(ctx, "star", size, spec.theme.accent, start + i * gap, cy - size / 2);
  }
  ctx.restore();
}

/** Rounded, filled vector pill used as a CTA badge (no text inside). */
export function pill(
  ctx: Ctx2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  const r = h / 2;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Small diamonds at the canvas edges — quiet ink without copy. */
export function edgeMarks(ctx: Ctx2D, spec: RenderSpec): void {
  const s = spec.width / 1320;
  const size = 14 * s;
  ctx.save();
  ctx.fillStyle = withAlpha(spec.theme.accent, 0.5);
  for (const x of [spec.width * 0.16, spec.width * 0.84]) {
    for (const y of [spec.height * 0.075, spec.height * 0.925]) {
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size, y);
      ctx.lineTo(x, y + size);
      ctx.lineTo(x - size, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function themeFg(spec: RenderSpec): string {
  return spec.theme.fg;
}
