/**
 * Shared resolution for P9 type treatments.
 *
 * Templates and panel renderers call `textFxFor(spec)` once and pass the result
 * to `drawFitted`. Null colours are filled from the theme so a template never
 * has to invent a highlight or outline colour; explicit user colours win.
 *
 * This module is the single place the treatment defaults live. Keeping it here
 * rather than in the seven copy-only renderers is what makes a new treatment
 * appear everywhere at once.
 */

import type { TextFx } from "../schema/media";
import { EMPTY_TEXT_FX, hasTextFx } from "../schema/media";
import type { RenderSpec } from "../schema/template";
import { ensureContrast, harmoniseGradient, luminance } from "./color";

export { EMPTY_TEXT_FX, hasTextFx };

export interface TextFxDefaults {
  highlight?: boolean;
  highlightColour?: string | null;
  outline?: boolean;
  outlineColour?: string | null;
  gradient?: [string, string] | null;
  emphasis?: string | null;
  emphasisColour?: string | null;
  emphasisFamily?: string | null;
  chip?: boolean;
  chipRotate?: number;
  rotate?: number;
}

/**
 * Resolve the panel's treatments for this render.
 *
 * `defaults` lets a template own a look (Sticker always has highlight slabs)
 * without overriding a user who has switched a treatment on or off. A panel
 * with no explicit treatment returns the template defaults; a panel with any
 * treatment returns exactly what the user chose.
 */
export function textFxFor(
  spec: RenderSpec,
  defaults: TextFxDefaults | null = null,
  ink: string | null = null,
): TextFx | null {
  const own = spec.textFx ?? null;
  if (hasTextFx(own)) return fillColours(own as TextFx, spec, ink);
  if (!defaults) return null;
  const merged: TextFx = {
    ...EMPTY_TEXT_FX,
    highlight: defaults.highlight ?? false,
    highlightColour: defaults.highlightColour ?? null,
    outline: defaults.outline ?? false,
    outlineColour: defaults.outlineColour ?? null,
    gradient: defaults.gradient ?? null,
    emphasis: defaults.emphasis ?? null,
    emphasisColour: defaults.emphasisColour ?? null,
    emphasisFamily: defaults.emphasisFamily ?? null,
    chip: defaults.chip ?? false,
    chipRotate: defaults.chipRotate ?? EMPTY_TEXT_FX.chipRotate,
    rotate: defaults.rotate ?? 0,
  };
  return fillColours(merged, spec, ink);
}

/** Fill null colours from the theme; explicit hex is preserved when legible.
 *
 * Taste rules, enforced here rather than trusted to every template:
 *  - a gradient is one hue family (see `harmoniseGradient`);
 *  - a highlight slab comes from the accent and reaches 4.5:1 against the
 *    panel's ink, so it can never become a decorative yellow bar;
 *  - an outline is a light-on-dark or dark-on-light edge, never a second
 *    saturated fill.
 */
export function fillColours(fx: TextFx, spec: RenderSpec, inkOverride: string | null = null): TextFx {
  const accent = spec.theme.accent;
  const ink = inkOverride ?? spec.theme.fg;
  const ground = spec.theme.bg;
  const outlineBase =
    fx.outlineColour ?? (luminance(ground) > 0.5 ? "#17161c" : "#f7f3ea");
  return {
    ...fx,
    highlightColour: ensureContrast(fx.highlightColour ?? accent, ink, 4.5),
    outlineColour: ensureContrast(outlineBase, ground, 3),
    // Emphasis is display text on the ground: the accent fallback must clear
    // 3:1 against it, or a dark palette accent renders the word invisible.
    // An explicit emphasisColour (user or template) is preserved as-is.
    emphasisColour: fx.emphasisColour ?? ensureContrast(accent, ground, 3),
    gradient: fx.gradient ? harmoniseGradient(fx.gradient) : null,
  };
}
