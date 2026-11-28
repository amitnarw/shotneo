/**
 * Contrast scrim guard.
 *
 * Measures WCAG contrast between a text colour and the background behind it,
 * then adds a scrim overlay until the text meets the target ratio:
 *   - display / headline: ≥ 3:1  (WCAG large-text minimum)
 *   - body:             ≥ 4.5:1 (WCAG normal-text minimum)
 *
 * Luminance math follows WCAG 2.1 (relative luminance, sRGB linearization).
 * Deterministic: same inputs ⇒ same scrim.
 */

import { luminance } from "../color.ts";

/** WCAG contrast ratio between two colours, 1..21. */
export function contrastRatio(foreground: string, background: string): number {
  const l1 = luminance(foreground);
  const l2 = luminance(background);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseHex(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace("#", "");
  const n = Number.parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function toHex({ r, g, b }: { r: number; g: number; b: number }): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, "0")}${clamp(g).toString(16).padStart(2, "0")}${clamp(b).toString(16).padStart(2, "0")}`;
}

function blendWithBlack(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex);
  return toHex({
    r: Math.round(r * (1 - alpha)),
    g: Math.round(g * (1 - alpha)),
    b: Math.round(b * (1 - alpha)),
  });
}

/** Minimal black-scrim alpha (0..1) needed to reach a target ratio. */
export function scrimAlpha(textColor: string, bgColor: string, targetRatio: number): number {
  if (contrastRatio(textColor, bgColor) >= targetRatio) return 0;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (contrastRatio(textColor, blendWithBlack(bgColor, mid)) >= targetRatio) hi = mid;
    else lo = mid;
  }
  return Math.round(hi * 1000) / 1000;
}

export type TextClass = "headline" | "body";

/** Target contrast ratio by text class. */
export function targetRatio(textClass: TextClass): number {
  return textClass === "headline" ? 3 : 4.5;
}

/** Draw a black scrim across the full surface at the needed alpha. */
export function applyTextScrim(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  w: number,
  h: number,
  textColor: string,
  bgColor: string,
  textClass: TextClass,
): { applied: boolean; alpha: number; ratio: number } {
  const ratio = contrastRatio(textColor, bgColor);
  const target = targetRatio(textClass);
  const alpha = ratio >= target ? 0 : scrimAlpha(textColor, bgColor, target);

  ctx.save();
  if (alpha > 0) {
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  const finalRatio = contrastRatio(textColor, blendWithBlack(bgColor, alpha));
  return { applied: alpha > 0, alpha, ratio: finalRatio };
}

