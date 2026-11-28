/**
 * Lazy font loading.
 *
 * `ensureFonts(pairingId)` loads exactly the two families + two weights a pairing
 * needs, via `FontFace`, then awaits `document.fonts.ready`. The main bundle keeps
 * only Inter + Instrument Serif (bundled by @fontsource); everything else is
 * fetched on demand. Idempotent: calling twice for the same pairing is a no-op.
 */

import { FONT_ASSET, PAIRING_BY_ID } from "./catalog";

const loaded = new Set<string>();

/** Cache key: "family@weight". */
function cacheKey(family: string, weight: number): string {
  return `${family}@${weight}`;
}

/** Load a single @font-face into the document, then wait for it to be ready. */
async function loadFamily(family: string, weight: number): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const key = cacheKey(family, weight);
  if (loaded.has(key)) return;

  const url = FONT_ASSET[family]?.[weight];
  if (!url) throw new Error(`No font asset for ${family} weight ${weight}`);

  const face = new FontFace(family, `url(${url})`, {
    style: "normal",
    weight: String(weight),
    display: "swap",
  });

  await face.load();
  document.fonts.add(face);
  loaded.add(key);
}

/**
 * Load both families + both weights for a pairing, then await
 * `document.fonts.ready` so the first render uses real metrics.
 */
export async function ensureFonts(pairingId: string): Promise<void> {
  const pairing = PAIRING_BY_ID.get(pairingId);
  if (!pairing) throw new Error(`Unknown pairing: ${pairingId}`);

  const families = new Set([pairing.heading, pairing.body]);
  const weights = new Set<number>([pairing.headingWeight, pairing.bodyWeight]);

  const loadPromises = Array.from(families).flatMap((family) =>
    Array.from(weights).map((weight) => loadFamily(family, weight)),
  );

  // Headless Chrome can be slow or unresponsive with FontFace. Never let font
  // loading block a render indefinitely: after 5s we proceed with fallback
  // fonts. Metrics may differ slightly, but the render never hangs.
  await Promise.all([
    Promise.all(loadPromises).catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 5000)),
  ]);

  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }
}

/** Reset the load cache (tests only). */
export function resetFontCache(): void {
  loaded.clear();
}
