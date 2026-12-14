/**
 * Fonts module public surface.
 *
 * `FONT_TEXT` / `FONT_SERIF` and `ensureFonts` are re-exported here so existing
 * callers (`SetBuilder.tsx`, `TasteFlow.tsx`, `feature.ts`) keep working.
 * `ensureFonts` now takes a `pairingId` — old zero-arg callers should be updated
 * to pass the active pairing id.
 */

export {
  FONT_CATALOG,
  FONT_BY_ID,
  fontFamily,
  PAIRINGS,
  PAIRING_BY_ID,
  DEFAULT_PAIRING_ID,
  FONT_ASSET,
  fontAssetUrl,
} from "./catalog";
export { ensureFonts, resetFontCache } from "./loader";

/** Bundled Inter stack (always available). */
export const FONT_TEXT = '"Inter", system-ui, -apple-system, "Segoe UI", sans-serif';

/** Bundled Instrument Serif stack (always available). */
export const FONT_SERIF = '"Instrument Serif", Georgia, "Times New Roman", serif';

/** Bundled Archivo stack — heavy display grotesk and giant wordmarks. */
export const FONT_ARCHIVO = '"Archivo", "Inter", system-ui, sans-serif';

/** Bundled Fraunces stack — editorial serif. */
export const FONT_FRAUNCES = '"Fraunces", Georgia, "Times New Roman", serif';

/** Fraunces stack for mixed-voice emphasis words (drawn italic 600 by the renderer). */
export const FONT_FRAUNCES_ITALIC = '"Fraunces", Georgia, "Times New Roman", serif';
