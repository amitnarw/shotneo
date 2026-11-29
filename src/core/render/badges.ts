/**
 * Vector badges: laurel, stars, shield, new.
 * Drawn entirely with canvas primitives — no assets, no network.
 */

import { roundRect } from "./canvas";
import { mix } from "./color";
import type { Ctx2D } from "./frames";
import { badgeVisible } from "../schema/media";
import type { BadgeSetting } from "../schema/media";
import type { RenderSpec } from "../schema/template";

export type BadgeKind = "laurel" | "stars" | "shield" | "new";

export interface BadgeOpts {
  kind: BadgeKind;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  fontSize: number;
}

/** Draw a badge pill with an icon mark and centered text. */
export function drawBadge(
  ctx: Ctx2D,
  { kind, text, x, y, w, h, color, fontSize }: BadgeOpts,
): void {
  ctx.save();
  ctx.translate(x, y);

  const r = h / 2;
  const markSize = h * 0.6;
  const pad = 10;
  const textW = ctx.measureText(text).width;

  // Background pill: dark tint of the badge colour.
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.lineTo(r, h);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.14;
  ctx.fill();

  // Border.
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.lineTo(r, h);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Icon mark.
  drawBadgeMark(ctx, kind, color, markSize);

  // Text.
  const textX = markSize + pad + (w - markSize - pad * 2 - textW) / 2;
  ctx.fillStyle = color;
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;
  ctx.fillText(text, textX, h / 2);

  ctx.restore();
}

function drawBadgeMark(
  ctx: Ctx2D,
  kind: BadgeKind,
  color: string,
  size: number,
): void {
  ctx.save();
  ctx.fillStyle = color;
  const cx = size / 2;
  const cy = size / 2;

  if (kind === "laurel") {
    // Two curved leaf shapes meeting at center.
    ctx.beginPath();
    ctx.ellipse(cx, cy - size * 0.18, size * 0.28, size * 0.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.18, size * 0.28, size * 0.5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "stars") {
    for (let i = 0; i < 3; i++) {
      const angle = (i * 2 * Math.PI) / 3;
      const sx = cx + Math.cos(angle) * size * 0.3;
      const sy = cy + Math.sin(angle) * size * 0.3;
      drawStar(ctx, sx, sy, size * 0.14, size * 0.06, 5);
    }
  } else if (kind === "shield") {
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.35);
    ctx.lineTo(cx + size * 0.35, cy + size * 0.05);
    ctx.lineTo(cx - size * 0.35, cy + size * 0.05);
    ctx.closePath();
    ctx.fill();
  } else if (kind === "new") {
    ctx.beginPath();
    ctx.roundRect(cx - size * 0.25, cy - size * 0.25, size * 0.5, size * 0.5, size * 0.12);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${size * 0.5}px system-ui`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", cx, cy);
  }

  ctx.restore();
}

function drawStar(
  ctx: Ctx2D,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  points: number,
): void {
  const rot = (Math.PI / 2) * 3;
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const angleOuter = rot + (i * 2 * Math.PI) / points;
    const xOuter = cx + Math.cos(angleOuter) * rOuter;
    const yOuter = cy + Math.sin(angleOuter) * rOuter;
    const angleInner = rot + Math.PI / points + (i * 2 * Math.PI) / points;
    const xInner = cx + Math.cos(angleInner) * rInner;
    const yInner = cy + Math.sin(angleInner) * rInner;
    if (i === 0) ctx.moveTo(xOuter, yOuter);
    else ctx.lineTo(xOuter, yOuter);
    ctx.lineTo(xInner, yInner);
  }
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------------------
// P9 proof badge composer
// ---------------------------------------------------------------------------

export interface ProofBadgeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProofBadgePalette {
  ink: string;
  plate: string;
  accent: string;
}

const BADGE_FONT = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';

/** Star counts are always typed by the user; clamp to the 1–5 the row can show. */
export function starCount(value: string): number {
  const parsed = Number.parseFloat(value.trim());
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(5, Math.max(0, Math.round(parsed)));
}

/**
 * Draw a proof badge: a vector ornament plus user-typed value and label.
 * Nothing is generated: an empty value or label hides the whole block.
 */
export function drawProofBadge(
  ctx: Ctx2D,
  badge: BadgeSetting,
  rect: ProofBadgeRect,
  palette: ProofBadgePalette,
): void {
  if (!badgeVisible(badge)) return;
  const { x, y, w, h } = rect;
  const { ink, accent } = palette;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (badge.kind === "laurel") {
    drawLaurel(ctx, x + w / 2, y + h / 2, h * 0.62, accent, badge.invert ? 1 : 0.9);
    drawBadgeText(ctx, badge, x + w / 2, y + h * 0.44, w * 0.56, ink, accent);
  } else if (badge.kind === "stars") {
    drawPlate(ctx, x, y, w, h, palette.plate);
    const count = starCount(badge.value);
    const starSize = h * 0.2;
    const gap = starSize * 1.35;
    const start = x + w / 2 - (gap * (Math.max(1, count) - 1)) / 2;
    ctx.fillStyle = accent;
    for (let i = 0; i < count; i++) {
      drawStar(ctx, start + i * gap, y + h * 0.2, starSize / 2, starSize / 4.4, 5);
    }
    ctx.fillStyle = ink;
    ctx.font = `600 ${Math.max(12, h * 0.14)}px ${BADGE_FONT}`;
    ctx.fillText(badge.label, x + w / 2, y + h * (count > 0 ? 0.72 : 0.5));
  } else if (badge.kind === "ribbon") {
    drawRibbon(ctx, x, y, w, h, accent, ink);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${Math.max(14, h * 0.22)}px ${BADGE_FONT}`;
    ctx.fillText(badge.value, x + w / 2, y + h * 0.34);
    ctx.font = `600 ${Math.max(10, h * 0.13)}px ${BADGE_FONT}`;
    ctx.fillText(badge.label, x + w / 2, y + h * 0.56);
  } else {
    drawPlate(ctx, x, y, w, h, palette.plate);
    drawShield(ctx, x + w / 2, y + h * 0.42, h * 0.38, accent);
    ctx.fillStyle = ink;
    ctx.font = `800 ${Math.max(12, h * 0.16)}px ${BADGE_FONT}`;
    ctx.fillText(badge.value, x + w / 2, y + h * 0.43);
    ctx.font = `600 ${Math.max(10, h * 0.13)}px ${BADGE_FONT}`;
    ctx.fillText(badge.label, x + w / 2, y + h * 0.8);
  }

  ctx.restore();
}

function drawBadgeText(
  ctx: Ctx2D,
  badge: BadgeSetting,
  cx: number,
  cy: number,
  maxWidth: number,
  ink: string,
  accent: string,
): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  ctx.font = `800 ${Math.max(14, maxWidth * 0.15)}px ${BADGE_FONT}`;
  ctx.fillText(badge.value, cx, cy - maxWidth * 0.02, maxWidth);
  ctx.fillStyle = mix(ink, accent, 0.4);
  ctx.font = `600 ${Math.max(9, maxWidth * 0.075)}px ${BADGE_FONT}`;
  ctx.fillText(badge.label, cx, cy + maxWidth * 0.13, maxWidth);
}

/** Two curved branches of leaves, opening upward around the text. */
function drawLaurel(
  ctx: Ctx2D,
  cx: number,
  cy: number,
  radius: number,
  colour: string,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(2, radius * 0.035);
  ctx.lineCap = "round";
  for (const side of [-1, 1] as const) {
    const from = side === 1 ? Math.PI * 0.02 : Math.PI * 0.52;
    const to = side === 1 ? Math.PI * 0.48 : Math.PI * 0.98;
    ctx.beginPath();
    ctx.arc(cx, cy + radius * 0.12, radius, from, to);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const t = from + ((to - from) * (i + 0.5)) / 5;
      const bx = cx + Math.cos(t) * radius;
      const by = cy + radius * 0.12 + Math.sin(t) * radius;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(t + (side === 1 ? -0.6 : 0.6));
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.14, radius * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawPlate(ctx: Ctx2D, x: number, y: number, w: number, h: number, colour: string): void {
  ctx.save();
  ctx.fillStyle = colour;
  roundRect(ctx, x, y, w, h, h * 0.2);
  ctx.fill();
  ctx.restore();
}

function drawRibbon(
  ctx: Ctx2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  _ink: string,
): void {
  ctx.save();
  const dark = mix(accent, "#151318", 0.42);
  // Fold-over tails sit behind the banner body at each end.
  ctx.fillStyle = dark;
  for (const side of [-1, 1] as const) {
    const inner = side === 1 ? x + w * 0.86 : x + w * 0.14;
    const outer = side === 1 ? x + w : x;
    ctx.beginPath();
    ctx.moveTo(inner, y + h * 0.16);
    ctx.lineTo(outer, y + h * 0.24);
    ctx.lineTo(outer, y + h * 0.68);
    ctx.lineTo(inner, y + h * 0.78);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = accent;
  roundRect(ctx, x + w * 0.06, y + h * 0.06, w * 0.88, h * 0.64, h * 0.16);
  ctx.fill();
  ctx.restore();
}

function drawShield(ctx: Ctx2D, cx: number, cy: number, size: number, colour: string): void {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size * 0.82, cy - size * 0.62);
  ctx.lineTo(cx + size * 0.7, cy + size * 0.32);
  ctx.quadraticCurveTo(cx, cy + size * 1.05, cx, cy + size * 1.05);
  ctx.quadraticCurveTo(cx, cy + size * 1.05, cx - size * 0.7, cy + size * 0.32);
  ctx.lineTo(cx - size * 0.82, cy - size * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.3, cy - size * 0.05);
  ctx.lineTo(cx - size * 0.06, cy + size * 0.22);
  ctx.lineTo(cx + size * 0.34, cy - size * 0.28);
  ctx.stroke();
  ctx.restore();
}

/**
 * Badge layer, drawn by the render pipeline after the type and before the logo
 * so it is present on every template and panel without per-renderer copies.
 */
export function drawBadgeLayer(ctx: Ctx2D, spec: RenderSpec): ProofBadgeRect | null {
  const badge = spec.badge;
  if (!badgeVisible(badge)) return null;

  const s = spec.width / 1320;
  const marginX = Math.max(28, 72 * s);
  const marginY = Math.max(24, 64 * s);
  const w = Math.min(spec.width * 0.44, 420 * s);
  const h = w * 0.3;
  const x =
    badge.position === "top-right" ? spec.width - w - marginX : marginX;
  const y = badge.position === "bottom-left" ? spec.height - h - marginY : Math.max(24, 38 * s);
  const rect = { x, y, w, h };

  const ink = badge.invert ? "#f7f3ea" : "#17161c";
  const plate = badge.invert ? "#17161c" : "#fbf7ee";
  drawProofBadge(ctx, badge, rect, { ink, plate, accent: spec.theme.accent });
  return rect;
}
