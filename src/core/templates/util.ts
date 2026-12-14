import type { RenderSpec } from "../schema/template";

/**
 * Shared helpers for the template shelf.
 *
 * Tiny on purpose: templates are meant to differ in colour, type and decoration,
 * not in plumbing. Anything larger than this belongs in `render/layouts.ts`.
 */

/** Collector for a caption's measured ink box (see `RenderSpec.captions`). */
export function captionSink(spec: RenderSpec, x: number, y: number) {
  return (measured: { w: number; h: number }) => {
    spec.captions?.push({ x, y, w: measured.w, h: measured.h });
  };
}

/**
 * Per-panel seed: decor that should vary across a set (confetti, bubbles)
 * derives from this instead of the project seed alone, which is identical on
 * every panel. Template-side by design so `set.ts`'s seed flow (and the P7
 * scene seeds) stay untouched; single renders (no panelIndex) get a stable
 * offset of the project seed.
 */
export function panelSeed(spec: RenderSpec, salt: number): number {
  const index = spec.panelIndex ?? 0;
  return spec.seed + index * 7919 + salt;
}

/**
 * Last alphabetic word of the headline — the deterministic emphasis target
 * flagship templates use for their default chip/mixed-voice word. Returns
 * null for one-word headlines (emphasis must never be the whole line).
 */
export function lastWord(text: string): string | null {
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
  if (words.length < 2) return null;
  return words[words.length - 1] as string;
}

/** A warm paper tint pulled toward the app's accent. */
export function paperTone(accent: string, amount = 0.06): string {
  return mixHex("#faf7f1", accent, amount);
}

/** Small hex mix, kept local so templates do not import the render internals. */
export function mixHex(a: string, b: string, t: number): string {
  const parse = (hex: string) => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const to = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  return `#${to(r1 + (r2 - r1) * t)}${to(g1 + (g2 - g1) * t)}${to(b1 + (b2 - b1) * t)}`;
}
