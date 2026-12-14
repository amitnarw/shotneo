/**
 * Font loading.
 *
 * Every catalogue family is bundled via @fontsource CSS imports in
 * `src/main.tsx` (Batch 0: the old lazy `/assets/fonts/*.woff2` files were
 * 78-byte stubs that 404'd and silently fell back to system-ui). So there is
 * nothing to fetch per pairing anymore: `ensureFonts` resolves the pairing
 * (unknown ids — e.g. retired pairings in saved projects — fall back to the
 * default pairing instead of failing the render), warms the document font
 * cache for the faces this render path needs (including the serif italics
 * used by mixed-voice emphasis), and awaits `document.fonts.ready` so the
 * first canvas draw uses real metrics in both Chrome and headless runs.
 *
 * In Node (tests, asset scripts) there is no document: registration is the
 * caller's job via @napi-rs/canvas, and this resolves immediately.
 */

import { DEFAULT_PAIRING_ID, PAIRING_BY_ID } from "./catalog";

/** Faces canvas code can ask for; warmed opportunistically, never fatal. */
const WARM_FACES = [
  '800 40px Inter',
  '400 40px Inter',
  '600 40px Inter',
  '700 40px Archivo',
  '800 40px Archivo',
  '900 40px Archivo',
  '600 40px Fraunces',
  '900 40px Fraunces',
  'italic 500 40px Fraunces',
  'italic 600 40px Fraunces',
  '400 40px "Instrument Serif"',
  'italic 400 40px "Instrument Serif"',
] as const;

export async function ensureFonts(pairingId: string): Promise<void> {
  const pairing = PAIRING_BY_ID.get(pairingId) ?? PAIRING_BY_ID.get(DEFAULT_PAIRING_ID);
  void pairing;

  if (typeof document === "undefined" || !document.fonts) return;

  // Opportunistic warm-up: failures here must never fail a render (the faces
  // are bundled; a slow device simply draws on the next frame with them).
  await Promise.allSettled(WARM_FACES.map((face) => document.fonts.load(face)));
  await document.fonts.ready;
}

/** Reset the load cache (tests only). Kept for API compatibility. */
export function resetFontCache(): void {
  // No lazy cache anymore — bundled faces are registered by @fontsource CSS.
}
