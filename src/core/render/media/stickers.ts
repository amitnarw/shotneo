/**
 * Vector sticker set (P9).
 *
 * Twenty-four primitives drawn entirely with canvas paths: no emoji fonts, no
 * bundled art, no brand marks. Every glyph is authored in a unit square centred
 * on (0, 0), so the caller can translate/rotate/scale it without the glyph
 * knowing anything about the canvas.
 *
 * `stickerStyle` draws the glyph twice: a slightly larger white "paper" pass
 * with a soft shadow, then the colour pass on top. That is what makes a flat
 * vector read as a physical sticker.
 */

import type { Ctx2D } from "../frames";
import type { StickerSetting } from "../../schema/media";
import { clampStickers, MEDIA_MAX_STICKERS } from "../../schema/media";
import { mix } from "../color";
import type { RenderSpec } from "../../schema/template";

export const STICKER_GLYPHS = [
  "star",
  "sparkle",
  "heart",
  "arrow-right",
  "arrow-curved",
  "underline-scribble",
  "circle-burst",
  "speech-bubble",
  "pill",
  "tape",
  "torn-edge",
  "dot-grid",
  "plus",
  "lightning",
  "check",
  "crown",
  "leaf",
  "flame",
  "sun",
  "moon",
  "wave",
  "triangle",
  "squiggle",
  "confetti-cluster",
] as const;

export type StickerGlyphId = (typeof STICKER_GLYPHS)[number];

/** Human labels for the picker; accessible names are built from these. */
export const STICKER_LABELS: Record<StickerGlyphId, string> = {
  star: "Star",
  sparkle: "Sparkle",
  heart: "Heart",
  "arrow-right": "Arrow right",
  "arrow-curved": "Curved arrow",
  "underline-scribble": "Scribble underline",
  "circle-burst": "Burst",
  "speech-bubble": "Speech bubble",
  pill: "Pill",
  tape: "Tape",
  "torn-edge": "Torn edge",
  "dot-grid": "Dot grid",
  plus: "Plus",
  lightning: "Lightning",
  check: "Check",
  crown: "Crown",
  leaf: "Leaf",
  flame: "Flame",
  sun: "Sun",
  moon: "Moon",
  wave: "Wave",
  triangle: "Triangle",
  squiggle: "Squiggle",
  "confetti-cluster": "Confetti",
};

export function stickerLabel(glyph: string): string {
  return STICKER_LABELS[glyph as StickerGlyphId] ?? glyph;
}

export interface StickerPaint {
  fill: string;
  accent: string;
  stroke: string;
  lineWidth: number;
}

type Glyph = (ctx: Ctx2D, paint: StickerPaint) => void;

function unitStar(ctx: Ctx2D, cx: number, cy: number, outer: number, inner: number, points = 5): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const radius = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function fill(ctx: Ctx2D, paint: StickerPaint): void {
  ctx.fillStyle = paint.fill;
  ctx.fill();
}

function stroke(ctx: Ctx2D, paint: StickerPaint): void {
  ctx.strokeStyle = paint.stroke;
  ctx.lineWidth = paint.lineWidth;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

const GLYPHS: Record<StickerGlyphId, Glyph> = {
  star(ctx, paint) {
    unitStar(ctx, 0, 0, 0.48, 0.21);
    fill(ctx, paint);
  },

  sparkle(ctx, paint) {
    // Four-point concave sparkle.
    ctx.beginPath();
    ctx.moveTo(0, -0.5);
    ctx.quadraticCurveTo(0.08, -0.08, 0.5, 0);
    ctx.quadraticCurveTo(0.08, 0.08, 0, 0.5);
    ctx.quadraticCurveTo(-0.08, 0.08, -0.5, 0);
    ctx.quadraticCurveTo(-0.08, -0.08, 0, -0.5);
    ctx.closePath();
    fill(ctx, paint);
    // A smaller companion sparkle keeps the glyph from looking like a cross.
    ctx.save();
    ctx.translate(0.34, -0.32);
    ctx.scale(0.34, 0.34);
    ctx.beginPath();
    ctx.moveTo(0, -0.5);
    ctx.quadraticCurveTo(0.08, -0.08, 0.5, 0);
    ctx.quadraticCurveTo(0.08, 0.08, 0, 0.5);
    ctx.quadraticCurveTo(-0.08, 0.08, -0.5, 0);
    ctx.quadraticCurveTo(-0.08, -0.08, 0, -0.5);
    ctx.closePath();
    fill(ctx, paint);
    ctx.restore();
  },

  heart(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(0, 0.44);
    ctx.bezierCurveTo(-0.62, 0.02, -0.42, -0.5, 0, -0.22);
    ctx.bezierCurveTo(0.42, -0.5, 0.62, 0.02, 0, 0.44);
    ctx.closePath();
    fill(ctx, paint);
  },

  "arrow-right"(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.44, 0);
    ctx.lineTo(0.3, 0);
    ctx.moveTo(0.06, -0.26);
    ctx.lineTo(0.34, 0);
    ctx.lineTo(0.06, 0.26);
    stroke(ctx, paint);
  },

  "arrow-curved"(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.44, 0.32);
    ctx.quadraticCurveTo(-0.1, -0.34, 0.3, -0.2);
    ctx.strokeStyle = paint.stroke;
    ctx.lineWidth = paint.lineWidth;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.1, -0.34);
    ctx.lineTo(0.36, -0.18);
    ctx.lineTo(0.18, 0.06);
    stroke(ctx, paint);
  },

  "underline-scribble"(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.5, 0.04);
    ctx.bezierCurveTo(-0.28, -0.2, -0.1, 0.18, 0.1, -0.02);
    ctx.bezierCurveTo(0.26, -0.18, 0.36, 0.14, 0.5, -0.06);
    stroke(ctx, paint);
    ctx.beginPath();
    ctx.moveTo(-0.38, 0.26);
    ctx.quadraticCurveTo(0, 0.16, 0.38, 0.24);
    stroke(ctx, paint);
  },

  "circle-burst"(ctx, paint) {
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const inner = 0.32;
      const outer = i % 2 === 0 ? 0.5 : 0.42;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.strokeStyle = paint.accent;
      ctx.lineWidth = paint.lineWidth * 0.9;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 0.25, 0, Math.PI * 2);
    fill(ctx, paint);
  },

  "speech-bubble"(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.42, -0.34);
    ctx.quadraticCurveTo(-0.5, -0.34, -0.5, -0.24);
    ctx.lineTo(-0.5, 0.16);
    ctx.quadraticCurveTo(-0.5, 0.26, -0.4, 0.26);
    ctx.lineTo(-0.06, 0.26);
    ctx.lineTo(-0.14, 0.46);
    ctx.lineTo(0.1, 0.26);
    ctx.lineTo(0.4, 0.26);
    ctx.quadraticCurveTo(0.5, 0.26, 0.5, 0.16);
    ctx.lineTo(0.5, -0.24);
    ctx.quadraticCurveTo(0.5, -0.34, 0.4, -0.34);
    ctx.closePath();
    fill(ctx, paint);
    // Three dots in the accent colour.
    ctx.fillStyle = paint.accent;
    for (const dx of [-0.2, 0, 0.2]) {
      ctx.beginPath();
      ctx.arc(dx, -0.04, 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  pill(ctx, paint) {
    const r = 0.24;
    const w = 0.94;
    const h = 0.48;
    const x = -w / 2;
    const y = -h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
    fill(ctx, paint);
    ctx.fillStyle = paint.accent;
    ctx.beginPath();
    ctx.arc(-0.24, 0, 0.1, 0, Math.PI * 2);
    ctx.fill();
  },

  tape(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.46, -0.18);
    ctx.lineTo(0.46, -0.26);
    ctx.lineTo(0.42, 0.2);
    ctx.lineTo(-0.5, 0.28);
    ctx.closePath();
    fill(ctx, paint);
    // Two quiet crease lines, no text.
    ctx.strokeStyle = paint.accent;
    ctx.lineWidth = paint.lineWidth * 0.55;
    for (const dx of [-0.2, 0.14]) {
      ctx.beginPath();
      ctx.moveTo(dx, -0.2);
      ctx.lineTo(dx + 0.06, 0.24);
      ctx.stroke();
    }
  },

  "torn-edge"(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.5, -0.28);
    for (let i = 0; i <= 8; i++) {
      const x = -0.5 + i * 0.125;
      ctx.lineTo(x, -0.28 + (i % 2 === 0 ? 0 : 0.08));
    }
    ctx.lineTo(0.5, 0.28);
    for (let i = 8; i >= 0; i--) {
      const x = -0.5 + i * 0.125;
      ctx.lineTo(x, 0.28 - (i % 2 === 0 ? 0 : 0.07));
    }
    ctx.closePath();
    fill(ctx, paint);
  },

  "dot-grid"(ctx, paint) {
    ctx.fillStyle = paint.fill;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.beginPath();
        ctx.arc(-0.32 + col * 0.32, -0.32 + row * 0.32, 0.085, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  plus(ctx, paint) {
    const arm = 0.17;
    const len = 0.48;
    ctx.beginPath();
    ctx.moveTo(-arm, -len);
    ctx.lineTo(arm, -len);
    ctx.lineTo(arm, -arm);
    ctx.lineTo(len, -arm);
    ctx.lineTo(len, arm);
    ctx.lineTo(arm, arm);
    ctx.lineTo(arm, len);
    ctx.lineTo(-arm, len);
    ctx.lineTo(-arm, arm);
    ctx.lineTo(-len, arm);
    ctx.lineTo(-len, -arm);
    ctx.lineTo(-arm, -arm);
    ctx.closePath();
    fill(ctx, paint);
  },

  lightning(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(0.1, -0.5);
    ctx.lineTo(-0.3, 0.06);
    ctx.lineTo(-0.02, 0.06);
    ctx.lineTo(-0.12, 0.5);
    ctx.lineTo(0.32, -0.1);
    ctx.lineTo(0.02, -0.1);
    ctx.closePath();
    fill(ctx, paint);
  },

  check(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.44, 0.02);
    ctx.lineTo(-0.12, 0.32);
    ctx.lineTo(0.48, -0.32);
    stroke(ctx, paint);
  },

  crown(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.48, 0.28);
    ctx.lineTo(-0.4, -0.28);
    ctx.lineTo(-0.16, -0.02);
    ctx.lineTo(0, -0.4);
    ctx.lineTo(0.16, -0.02);
    ctx.lineTo(0.4, -0.28);
    ctx.lineTo(0.48, 0.28);
    ctx.closePath();
    fill(ctx, paint);
    ctx.fillStyle = paint.accent;
    for (const x of [-0.28, 0, 0.28]) {
      ctx.beginPath();
      ctx.arc(x, 0.14, 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  leaf(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(-0.38, 0.38);
    ctx.quadraticCurveTo(-0.5, -0.34, 0.34, -0.42);
    ctx.quadraticCurveTo(0.48, 0.24, -0.38, 0.38);
    ctx.closePath();
    fill(ctx, paint);
    ctx.beginPath();
    ctx.moveTo(-0.32, 0.32);
    ctx.quadraticCurveTo(0, 0, 0.3, -0.34);
    ctx.strokeStyle = paint.accent;
    ctx.lineWidth = paint.lineWidth * 0.7;
    ctx.stroke();
  },

  flame(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(0, -0.5);
    ctx.bezierCurveTo(0.28, -0.24, 0.42, -0.04, 0.32, 0.2);
    ctx.bezierCurveTo(0.24, 0.4, 0.08, 0.5, 0, 0.5);
    ctx.bezierCurveTo(-0.08, 0.5, -0.24, 0.4, -0.32, 0.2);
    ctx.bezierCurveTo(-0.42, -0.04, -0.24, -0.2, -0.06, -0.34);
    ctx.bezierCurveTo(-0.02, -0.28, 0, -0.4, 0, -0.5);
    ctx.closePath();
    fill(ctx, paint);
    ctx.beginPath();
    ctx.moveTo(0, 0.02);
    ctx.bezierCurveTo(0.14, 0.12, 0.16, 0.26, 0, 0.36);
    ctx.bezierCurveTo(-0.16, 0.26, -0.14, 0.12, 0, 0.02);
    ctx.closePath();
    ctx.fillStyle = paint.accent;
    ctx.fill();
  },

  sun(ctx, paint) {
    ctx.fillStyle = paint.fill;
    ctx.beginPath();
    ctx.arc(0, 0, 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = paint.fill;
    ctx.lineWidth = paint.lineWidth;
    ctx.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 0.34, Math.sin(angle) * 0.34);
      ctx.lineTo(Math.cos(angle) * 0.5, Math.sin(angle) * 0.5);
      ctx.stroke();
    }
  },

  moon(ctx, paint) {
    // Crescent built as an outer arc plus a reversed inner arc, so it needs no
    // composite operation and stays opaque.
    const outer = 0.46;
    const inner = 0.34;
    const offset = 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, outer, -Math.PI / 2, Math.PI / 2);
    ctx.arc(offset, 0, inner, Math.PI / 2, -Math.PI / 2, true);
    ctx.closePath();
    fill(ctx, paint);
    ctx.fillStyle = paint.accent;
    for (const [x, y, r] of [
      [-0.16, -0.18, 0.05],
      [-0.26, 0.08, 0.035],
    ] as const) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  wave(ctx, paint) {
    ctx.strokeStyle = paint.stroke;
    ctx.lineWidth = paint.lineWidth;
    ctx.lineCap = "round";
    for (const row of [-0.18, 0.14]) {
      ctx.beginPath();
      ctx.moveTo(-0.48, row);
      for (let i = 0; i <= 12; i++) {
        const x = -0.48 + (i / 12) * 0.96;
        ctx.lineTo(x, row + Math.sin(i * 0.9) * 0.11);
      }
      ctx.stroke();
    }
  },

  triangle(ctx, paint) {
    ctx.beginPath();
    ctx.moveTo(0, -0.46);
    ctx.lineTo(0.5, 0.36);
    ctx.lineTo(-0.5, 0.36);
    ctx.closePath();
    fill(ctx, paint);
    ctx.fillStyle = paint.accent;
    ctx.beginPath();
    ctx.arc(0, 0.06, 0.11, 0, Math.PI * 2);
    ctx.fill();
  },

  squiggle(ctx, paint) {
    ctx.strokeStyle = paint.stroke;
    ctx.lineWidth = paint.lineWidth;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-0.5, 0);
    for (let i = 0; i <= 16; i++) {
      const x = -0.5 + (i / 16);
      const y = Math.sin(i * 1.25) * 0.24;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  },

  "confetti-cluster"(ctx, paint) {
    const bits: Array<[number, number, number, number, "fill" | "stroke"]> = [
      [-0.28, -0.3, 0.1, 0.4, "fill"],
      [0.05, -0.38, 0.09, -0.2, "stroke"],
      [0.32, -0.16, 0.09, 0.2, "fill"],
      [-0.38, 0.14, 0.08, 0.2, "stroke"],
      [0.0, 0.08, 0.1, 0.3, "fill"],
      [0.3, 0.32, 0.08, -0.1, "stroke"],
    ];
    for (const [x, y, r, rot, kind] of bits) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      if (kind === "fill") {
        ctx.fillStyle = paint.fill;
        ctx.fillRect(-r / 2, -r, r, r * 2);
      } else {
        ctx.strokeStyle = paint.accent;
        ctx.lineWidth = paint.lineWidth * 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        ctx.stroke();
      }
      ctx.restore();
    }
  },
};

export interface StickerDrawOptions {
  /** Canvas width in px. Sticker size/position are fractions of this. */
  width: number;
  height: number;
  /** Palette accent, used when the sticker has no explicit colour. */
  accent: string;
  /** Ground colour, used for the paper rim when the accent is very light. */
  paper?: string;
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

/** Draw one sticker. Positions are fractions of the canvas; size is a fraction
 * of its width. Rotation is degrees. */
export function drawSticker(
  ctx: Ctx2D,
  sticker: StickerSetting,
  options: StickerDrawOptions,
): void {
  const glyph = GLYPHS[sticker.glyph as StickerGlyphId];
  if (!glyph) return;

  const x = clamp(sticker.x, 0, 1, 0.5) * options.width;
  const y = clamp(sticker.y, 0, 1, 0.5) * options.height;
  const size = clamp(sticker.size, 0.03, 0.4, 0.16) * options.width;
  const angle = (clamp(sticker.rotate, -180, 180, 0) * Math.PI) / 180;
  const fill = sticker.colour ?? options.accent;
  const accent = mix(fill, "#ffffff", 0.48);
  const paper = options.paper ?? "#ffffff";

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);

  if (sticker.stickerStyle) {
    ctx.save();
    ctx.scale(1.14, 1.14);
    ctx.shadowColor = "rgba(0,0,0,0.28)";
    ctx.shadowBlur = 0.22;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0.08;
    const halo: StickerPaint = {
      fill: paper,
      accent: paper,
      stroke: paper,
      lineWidth: 0.14,
    };
    glyph(ctx, halo);
    ctx.restore();
  }

  const paint: StickerPaint = {
    fill,
    accent,
    stroke: fill,
    lineWidth: 0.09,
  };
  glyph(ctx, paint);
  ctx.restore();
}

/**
 * Draw every sticker on a panel, clamped to the documented 0..8. Called by
 * templates at the point in their stack where decoration belongs (after the
 * device and cutout, before the type).
 */
export function drawStickerLayer(ctx: Ctx2D, spec: RenderSpec): number {
  const stickers = clampStickers(spec.stickers);
  if (stickers.length === 0) return 0;
  const accent = spec.theme.accent;
  const paper = spec.theme.isDark ? "#f6f2ea" : "#ffffff";
  for (const sticker of stickers) {
    drawSticker(ctx, sticker, {
      width: spec.width,
      height: spec.height,
      accent,
      paper,
    });
  }
  return Math.min(stickers.length, MEDIA_MAX_STICKERS);
}
