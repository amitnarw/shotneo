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
import { mix } from "./color";

export { EMPTY_TEXT_FX, hasTextFx };

export interface TextFxDefaults {
  highlight?: boolean;
  highlightColour?: string | null;
  outline?: boolean;
  outlineColour?: string | null;
  gradient?: [string, string] | null;
  emphasis?: string | null;
  emphasisColour?: string | null;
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
export function textFxFor(spec: RenderSpec, defaults: TextFxDefaults | null = null): TextFx | null {
  const own = spec.textFx ?? null;
  if (hasTextFx(own)) return fillColours(own as TextFx, spec);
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
    rotate: defaults.rotate ?? 0,
  };
  return fillColours(merged, spec);
}

/** Fill null colours from the theme; explicit hex is preserved. */
export function fillColours(fx: TextFx, spec: RenderSpec): TextFx {
  const accent = spec.theme.accent;
  return {
    ...fx,
    highlightColour: fx.highlightColour ?? mix(accent, "#ffffff", fx.gradient ? 0.2 : 0.62),
    outlineColour: fx.outlineColour ?? mix(spec.theme.bg, "#000000", 0.25),
    emphasisColour: fx.emphasisColour ?? accent,
    gradient: fx.gradient ?? null,
  };
}
