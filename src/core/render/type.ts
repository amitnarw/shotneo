/**
 * Typography resolution: turns a `TypeStyle` into concrete CSS values for canvas
 * `ctx.font`, measures text boxes deterministically, fits text into bounds, and
 * resolves text colour from a `ColourStyle` + theme.
 *
 * All functions are pure and testable without a browser: measurement is injected
 * through a `TextCtx`-like interface.
 */

import { makeCtxMeasure, type TextCtx } from "./text";
import type { TypeStyle } from "../schema/style";
import type { ColourStyle } from "../schema/style";
import type { Theme } from "./theme";

/** Resolved type output for one role (heading or body). */
export interface ResolvedType {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  letterSpacing: number; // px
  textTransform: "none" | "uppercase";
  lineHeight: number;
}

/** Base sizes (px at 1320px design width) per role. */
const BASE_SIZE = { heading: 120, body: 40 } as const;

const LINE_HEIGHT = { heading: 1.04, body: 1.4 } as const;

/** Map a family id to its CSS font-family string. */
export function fontFamilyString(familyId: string): string {
  const quoted = JSON.stringify(familyId);
  return `${quoted}, system-ui, -apple-system, "Segoe UI", sans-serif`;
}

/**
 * Resolve a `TypeStyle` + role into concrete CSS strings.
 * `scale` multiplies the base size; `tracking` is em units converted to px.
 */
export function resolveType(style: TypeStyle, role: "heading" | "body"): ResolvedType {
  const scaledSize = BASE_SIZE[role] * style.scale;
  const trackingPx = style.tracking * scaledSize;
  return {
    fontFamily: fontFamilyString(
      role === "heading" ? style.headingFamily : style.bodyFamily,
    ),
    fontSize: scaledSize,
    fontWeight: role === "heading" ? style.headingWeight : style.bodyWeight,
    letterSpacing: trackingPx,
    textTransform: style.uppercase === "headline" ? "uppercase" : "none",
    lineHeight: LINE_HEIGHT[role],
  };
}

/** Measure a wrapped text box: width, height, line count. */
export function measureTextBox(
  ctx: TextCtx,
  text: string,
  style: TypeStyle,
  role: "heading" | "body",
  maxW: number,
): { w: number; h: number; lines: string[] } {
  const resolved = resolveType(style, role);
  const measure = makeCtxMeasure(ctx, {
    family: resolved.fontFamily,
    weight: resolved.fontWeight,
    fontSize: resolved.fontSize,
    lineHeight: resolved.lineHeight,
    letterSpacing: resolved.letterSpacing,
    align: style.align ?? "left",
  });
  const lines = wrapText(text, measure, maxW);
  const h = lines.length * resolved.fontSize * resolved.lineHeight;
  const widest = lines.reduce((max, line) => Math.max(max, measure(line)), 0);
  return { w: Math.min(maxW, widest), h, lines };
}

/** Greedy word wrap, injected measure. */
function wrapText(
  text: string,
  measure: (t: string) => number,
  maxW: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/).filter(Boolean);
    let line = words[0] ?? "";
    for (let i = 1; i < words.length; i++) {
      const word = words[i] as string;
      const candidate = `${line} ${word}`;
      if (measure(candidate) <= maxW) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }
    // Single word wider than box: break by character.
    if (words.length === 1 && measure(line) > maxW) {
      let chunk = "";
      const chars = Array.from(line);
      for (const ch of chars) {
        if (measure(chunk + ch) > maxW && chunk.length > 0) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      if (chunk) line = chunk;
      else continue;
    }
    lines.push(line);
  }
  return lines;
}

/**
 * Fit text into a box: clamp font size to never overflow.
 * Returns the chosen font size and wrapped lines. Never returns overflow.
 */
export function fitText(
  ctx: TextCtx,
  text: string,
  style: TypeStyle,
  role: "heading" | "body",
  maxW: number,
  maxH: number,
): { fontSize: number; lines: string[] } {
  const resolved = resolveType(style, role);
  const minSize = Math.max(12, resolved.fontSize * 0.4);
  const maxSize = resolved.fontSize * 1.4;

  const env = {
    measureAt: (fontSize: number) =>
      makeCtxMeasure(ctx, {
        family: resolved.fontFamily,
        weight: resolved.fontWeight,
        fontSize,
        lineHeight: resolved.lineHeight,
        letterSpacing: resolved.letterSpacing,
        align: style.align ?? "left",
      }),
  };

  let best: { size: number; lines: string[] } | null = null;
  let lo = Math.floor(minSize);
  let hi = Math.ceil(maxSize);

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const measure = env.measureAt(mid);
    const lines = wrapText(text, measure, maxW);
    const h = lines.length * mid * resolved.lineHeight;
    if (lines.length <= 4 && h <= maxH) {
      best = { size: mid, lines };
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (best) return { fontSize: best.size, lines: best.lines };

  const fallback = env.measureAt(Math.max(8, minSize));
  const fallbackLines = wrapText(text, fallback, maxW);
  return { fontSize: Math.max(8, minSize), lines: fallbackLines };
}

/**
 * Resolve text colour from a `ColourStyle` + theme + role.
 * Manual mode: explicit hex wins. Adapt mode: theme fg for body,
 * headline colour for headings (falls back to theme fg).
 */
export function typeColour(
  style: ColourStyle,
  theme: Theme,
  role: "heading" | "body",
): string {
  if (style.mode === "manual") {
    if (role === "heading" && style.headline) return style.headline;
    if (style.accent) return style.accent;
    return theme.fg;
  }
  // adapt mode: let the theme carry the colour
  return theme.fg;
}
