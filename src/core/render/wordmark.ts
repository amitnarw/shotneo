/**
 * Giant background wordmark — the app's own name as environment, behind the
 * device (Kresna/Teletask move from the premium references).
 *
 * Source is always the user-supplied app name (`spec.wordmark`); empty hides
 * the layer entirely. Drawn at ~1.15x canvas width, cropped by the edges, at
 * whisper alpha in the theme's ink pole, so it reads as texture, not copy.
 *
 * Set behaviour: with panelCount > 1 the word is sized for the whole set
 * width and sliced per panel (like the panorama backdrop), so a set reads as
 * one poster. Templates call this inside their copy callback — before the
 * device is drawn — and must skip it on the full-bleed `media` layout.
 *
 * Compliance accounting (see docs/24 research): Google publishes no counting
 * method for its 20% tagline guidance. The caption gate (headline/subhead/
 * chips/badges, summed boxes) stays as-is; this layer additionally exposes
 * `wordmarkMetrics` so callers can budget its alpha-weighted ink coverage
 * (target: ink well under ~5% of canvas) instead of evading the box rule.
 */

import type { RenderSpec } from "../schema/template";
import type { Ctx2D } from "./frames";
import { withAlpha } from "./color";
import { FONT_ARCHIVO } from "./fonts";

export interface WordmarkMetrics {
  fontSize: number;
  textW: number;
  /** Alpha-weighted ink coverage estimate (0..1 of canvas area). */
  inkRatio: number;
  /** Bounding-box ratio estimate (0..1), the strictest possible reading. */
  aabbRatio: number;
}

export interface WordmarkOptions {
  /** Ink alpha 0..1. Default 0.08 light / 0.09 dark. */
  alpha?: number;
  /** Centre y in canvas px. Default: 60% of canvas height. */
  centerY?: number;
  /** Slice one word across the whole set. Default true when panelCount > 1. */
  sliced?: boolean;
  /** Font stack for the word. Default Archivo (heavy grotesk). */
  family?: string;
  /** Font weight for the word. Default 900. */
  weight?: number;
}

/** Caps density of a heavy grotesk word; used only for ink estimation. */
const INK_FILL = 0.34;

export function wordmarkMetrics(
  word: string,
  canvasW: number,
  canvasH: number,
  alpha: number,
  measure: (fontSize: number, text: string) => number,
  slicedWidth: number,
): WordmarkMetrics {
  const targetW = slicedWidth * 1.15;
  const maxH = canvasH * 0.32;
  let lo = 8;
  let hi = Math.floor(maxH * 1.6);
  let best = lo;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (measure(mid, word) <= targetW) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  const fontSize = Math.max(8, Math.min(best, Math.floor(maxH)));
  const textW = measure(fontSize, word);
  const perPanelW = Math.min(textW, slicedWidth);
  const aabbRatio = (perPanelW * fontSize * 0.82) / (canvasW * canvasH);
  const inkRatio = aabbRatio * INK_FILL * alpha * (slicedWidth / canvasW > 1 ? canvasW / slicedWidth : 1);
  return { fontSize, textW, inkRatio, aabbRatio };
}

export function drawWordmark(ctx: Ctx2D, spec: RenderSpec, options: WordmarkOptions = {}): boolean {
  const word = spec.wordmark?.trim();
  if (!word) return false;

  const { width, height } = spec;
  const weight = options.weight ?? 900;
  const family = options.family ?? FONT_ARCHIVO;
  const sliced = options.sliced ?? (spec.panelCount ?? 1) > 1;
  const panelCount = Math.max(1, spec.panelCount ?? 1);
  const panelIndex = spec.panelIndex ?? 0;
  const slicedWidth = sliced ? width * panelCount : width;
  const alpha = options.alpha ?? (spec.theme.isDark ? 0.09 : 0.08);
  const centerY = options.centerY ?? height * 0.6;

  ctx.save();
  ctx.font = `${weight} 100px ${family}`;
  const measure = (size: number, text: string) => {
    ctx.font = `${weight} ${size}px ${family}`;
    return ctx.measureText(text).width;
  };
  const metrics = wordmarkMetrics(word, width, height, alpha, measure, slicedWidth);
  ctx.font = `${weight} ${metrics.fontSize}px ${family}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = withAlpha(spec.theme.fg, alpha);
  const x = sliced
    ? (slicedWidth - metrics.textW) / 2 - panelIndex * width
    : (width - Math.min(metrics.textW, width * 1.15)) / 2;
  ctx.fillText(word, x, centerY);
  ctx.restore();
  return true;
}
