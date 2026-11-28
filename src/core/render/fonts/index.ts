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
