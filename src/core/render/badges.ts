/**
 * Vector badges: laurel, stars, shield, new.
 * Drawn entirely with canvas primitives — no assets, no network.
 */

import type { Ctx2D } from "./frames";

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
