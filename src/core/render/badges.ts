/**
 * Vector badges: laurel, stars, shield, new.
 * Drawn entirely with canvas primitives — no assets, no network.
 */

import { roundRect } from "./canvas";
import { contrastRatio, ensureContrast, mix } from "./color";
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
  /** The panel ground, used to guarantee a 4:1 mark on an open badge. */
  ground?: string;
}

const BADGE_FONT = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';

/** Laurel lockups are landscape; the badge rect uses this fixed ratio. */
export const LAUREL_ASPECT = 2.8;

/** Pick the pole (light/dark) with the most contrast against `ground`. */
export function badgeInk(ground: string, preferInvert: boolean): string {
  const light = "#f7f3ea";
  const dark = "#17161c";
  const preferred = preferInvert ? light : dark;
  if (contrastRatio(preferred, ground) >= 4) return preferred;
  return contrastRatio(light, ground) >= contrastRatio(dark, ground) ? light : dark;
}

/** Shrink a string to fit a width with a given weight, bottoming out at 8px. */
function fitFont(
  ctx: Ctx2D,
  text: string,
  weight: number,
  maxSize: number,
  maxWidth: number,
): number {
  let size = Math.max(8, maxSize);
  ctx.font = `${weight} ${size}px ${BADGE_FONT}`;
  while (size > 8 && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    ctx.font = `${weight} ${size}px ${BADGE_FONT}`;
  }
  return size;
}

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
    drawLaurel(ctx, badge, rect, palette);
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
    const labelSize = fitFont(ctx, badge.label, 600, Math.max(12, h * 0.14), w * 0.86);
    ctx.font = `600 ${labelSize}px ${BADGE_FONT}`;
    ctx.fillText(badge.label, x + w / 2, y + h * (count > 0 ? 0.72 : 0.5));
  } else if (badge.kind === "ribbon") {
    drawRibbon(ctx, x, y, w, h, accent, ink);
    const ribbonInk =
      contrastRatio("#ffffff", accent) >= 4 ? "#ffffff" : badgeInk(accent, false);
    const valueSize = fitFont(ctx, badge.value, 800, Math.max(14, h * 0.26), w * 0.74);
    ctx.fillStyle = ribbonInk;
    ctx.font = `800 ${valueSize}px ${BADGE_FONT}`;
    ctx.fillText(badge.value, x + w / 2, y + h * 0.34);
    const labelSize = fitFont(ctx, badge.label, 600, Math.max(10, h * 0.13), w * 0.7);
    ctx.font = `600 ${labelSize}px ${BADGE_FONT}`;
    ctx.fillText(badge.label, x + w / 2, y + h * 0.56);
  } else if (badge.kind === "stamp") {
    drawStamp(ctx, badge, rect, palette);
  } else {
    drawPlate(ctx, x, y, w, h, palette.plate);
    drawShield(ctx, x + w / 2, y + h * 0.42, h * 0.38, accent);
    ctx.fillStyle = palette.ink;
    const valueSize = fitFont(ctx, badge.value, 800, Math.max(12, h * 0.16), w * 0.7);
    ctx.font = `800 ${valueSize}px ${BADGE_FONT}`;
    ctx.fillText(badge.value, x + w / 2, y + h * 0.43);
    const labelSize = fitFont(ctx, badge.label, 600, Math.max(10, h * 0.13), w * 0.8);
    ctx.font = `600 ${labelSize}px ${BADGE_FONT}`;
    ctx.fillText(badge.label, x + w / 2, y + h * 0.8);
  }

  ctx.restore();
}

/**
 * Laurel: two curved branches flanking the whole lockup.
 *
 * The branches occupy the outer thirds and open outward, so the value and label
 * have a clean central column. Text is fitted to that column, making overlap
 * impossible regardless of how long the user-typed value is.
 */
function drawLaurel(
  ctx: Ctx2D,
  badge: BadgeSetting,
  rect: ProofBadgeRect,
  palette: ProofBadgePalette,
): void {
  const { x, y, w, h } = rect;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const ground = palette.ground ?? palette.plate;
  let ink = badgeInk(ground, badge.invert);
  // An open badge on a mid-tone ground cannot always reach 4:1. Fall back to a
  // quiet plate rather than shipping low-contrast proof.
  if (contrastRatio(ink, ground) < 4) {
    ctx.save();
    ctx.fillStyle = palette.plate;
    roundRect(ctx, x, y, w, h, h * 0.18);
    ctx.fill();
    ctx.restore();
    ink = badgeInk(palette.plate, badge.invert);
  }

  drawLaurelBranch(ctx, cx, cy, w, h, -1, ensureContrast(palette.accent, ground, 3));
  drawLaurelBranch(ctx, cx, cy, w, h, 1, ensureContrast(palette.accent, ground, 3));

  const column = w * 0.5;
  const valueSize = fitFont(ctx, badge.value, 800, h * 0.4, column);
  ctx.fillStyle = ink;
  ctx.font = `800 ${valueSize}px ${BADGE_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badge.value, cx, cy - h * 0.14);

  const labelSize = fitFont(ctx, badge.label, 600, h * 0.15, w * 0.64);
  ctx.fillStyle = mix(ink, palette.accent, 0.35);
  ctx.font = `600 ${labelSize}px ${BADGE_FONT}`;
  ctx.fillText(badge.label, cx, cy + h * 0.23);
}

/** One branch: a quadratic spine with leaves fanning away from the text. */
function drawLaurelBranch(
  ctx: Ctx2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  side: -1 | 1,
  colour: string,
): void {
  const inner = w * 0.29;
  const outer = w * 0.45;
  const start = { x: cx + side * inner, y: cy + h * 0.34 };
  const control = { x: cx + side * outer, y: cy + h * 0.02 };
  const end = { x: cx + side * (inner + w * 0.04), y: cy - h * 0.4 };

  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(2, h * 0.028);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(control.x, control.y, end.x, end.y);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const t = (i + 0.65) / 6.4;
    const mt = 1 - t;
    const px = mt * mt * start.x + 2 * mt * t * control.x + t * t * end.x;
    const py = mt * mt * start.y + 2 * mt * t * control.y + t * t * end.y;
    // Tangent of the quadratic, used to orient each leaf along the branch.
    const tx = 2 * mt * (control.x - start.x) + 2 * t * (end.x - control.x);
    const ty = 2 * mt * (control.y - start.y) + 2 * t * (end.y - control.y);
    const angle = Math.atan2(ty, tx);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + side * 0.95);
    ctx.beginPath();
    ctx.ellipse(0, 0, h * 0.105, h * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Circular stamp: a rotated seal with the user-typed value inside and the
 * label beneath it. Frame only — the claim text always comes from the user,
 * and the whole block hides when either field is empty (badgeVisible).
 */
function drawStamp(
  ctx: Ctx2D,
  badge: BadgeSetting,
  rect: ProofBadgeRect,
  palette: ProofBadgePalette,
): void {
  const { x, y, w, h } = rect;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) / 2;
  const ground = palette.ground ?? palette.plate;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.translate(-cx, -cy);

  // Seal plate + ring.
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = palette.plate;
  ctx.fill();
  ctx.strokeStyle = ensureContrast(palette.accent, ground, 3);
  ctx.lineWidth = Math.max(2, r * 0.045);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(1.5, r * 0.022);
  ctx.globalAlpha = 0.55;
  ctx.stroke();
  ctx.globalAlpha = 1;

  const ink = badgeInk(palette.plate, badge.invert);
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const valueSize = fitFont(ctx, badge.value, 800, Math.max(14, r * 0.52), r * 1.25);
  ctx.font = `800 ${valueSize}px ${BADGE_FONT}`;
  ctx.fillText(badge.value, cx, cy - r * 0.16);

  // Separator ticks either side of the label.
  ctx.fillStyle = ensureContrast(palette.accent, ground, 3);
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    ctx.arc(cx + side * r * 0.42, cy + r * 0.3, Math.max(2, r * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }

  const labelSize = fitFont(ctx, badge.label.toUpperCase(), 600, Math.max(10, r * 0.24), r * 1.3);
  ctx.fillStyle = mix(ink, palette.accent, 0.3);
  ctx.font = `600 ${labelSize}px ${BADGE_FONT}`;
  ctx.fillText(badge.label.toUpperCase(), cx, cy + r * 0.32);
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
/**
 * The rect the badge layer will occupy for this spec, or null when no badge
 * is visible. Templates call this to reserve the slot (yield their own decor)
 * instead of colliding with pipeline-drawn proof.
 */
export function badgeRect(spec: RenderSpec): ProofBadgeRect | null {
  const badge = spec.badge;
  if (!badgeVisible(badge)) return null;

  const s = spec.width / 1320;
  const marginX = Math.max(28, 72 * s);
  const marginY = Math.max(24, 64 * s);
  const w = Math.min(spec.width * 0.42, 420 * s);
  // A laurel is a wide lockup; a fixed aspect keeps the branches and the value
  // optically the same at every output size. A stamp is near-circular.
  const h =
    badge.kind === "laurel" ? w / LAUREL_ASPECT : badge.kind === "stamp" ? w * 0.72 : w * 0.3;
  const right = badge.position === "top-right" || badge.position === "bottom-right";
  const x = right ? spec.width - w - marginX : marginX;
  const y =
    badge.position === "bottom-left" || badge.position === "bottom-right"
      ? spec.height - h - marginY
      : Math.max(24, 38 * s);
  return { x, y, w, h };
}

export function drawBadgeLayer(ctx: Ctx2D, spec: RenderSpec): ProofBadgeRect | null {
  const badge = spec.badge;
  if (!badgeVisible(badge)) return null;

  const rect = badgeRect(spec);
  if (!rect) return null;

  const plate = badge.invert ? "#17161c" : "#fbf7ee";
  const ink = badge.kind === "laurel" ? badgeInk(spec.theme.bg, badge.invert) : badgeInk(plate, badge.invert);
  drawProofBadge(ctx, badge, rect, {
    ink,
    plate,
    accent: spec.theme.accent,
    ground: spec.theme.bg,
  });
  return rect;
}
