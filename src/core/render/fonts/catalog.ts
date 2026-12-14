/**
 * Font catalogue — the families actually bundled with the app.
 *
 * Batch 0 honesty fix (benchmark loop): the previous catalogue claimed 16
 * families whose files were 78-byte stubs that never loaded, so most pairings
 * silently rendered in a system fallback. The catalogue now lists only the
 * four OFL families shipped via @fontsource in `src/main.tsx`:
 *
 *   - Inter           body/UI voice (400/600/700/800)
 *   - Archivo         heavy grotesk display + giant wordmarks (400..900 statics)
 *   - Fraunces        editorial serif with true italics (500i/600/600i/900)
 *   - Instrument Serif delicate large-size serif, roman + italic (400)
 *
 * Every file is a Latin-subset static instance (Canvas2D cannot address
 * variable-font axes, and napi-canvas registration is descriptor-driven, so
 * statics are the deterministic path in both engines). All families are
 * SIL Open Font License 1.1; licence texts ship with the @fontsource packages.
 *
 * Projects saved with a retired pairing id resolve to the families stored in
 * their TypeStyle (labels), and `ensureFonts` falls back to the default
 * pairing for unknown ids instead of failing the render.
 */

import type { FontFamily, FontPairing } from "../../schema/style";

export const FONT_CATALOG: FontFamily[] = [
  {
    id: "inter",
    label: "Inter",
    class: "grotesk",
    weights: [400, 600, 700, 800],
    asset: "inter",
    licence: "OFL-1.1",
  },
  {
    id: "archivo",
    label: "Archivo",
    class: "grotesk",
    weights: [400, 600, 700, 800, 900],
    asset: "archivo",
    licence: "OFL-1.1",
  },
  {
    id: "fraunces",
    label: "Fraunces",
    class: "serif",
    weights: [500, 600, 900],
    asset: "fraunces",
    licence: "OFL-1.1",
  },
  {
    id: "instrument-serif",
    label: "Instrument Serif",
    class: "serif",
    weights: [400],
    asset: "instrument-serif",
    licence: "OFL-1.1",
  },
] as const;

export const FONT_BY_ID: Map<string, FontFamily> = new Map(
  FONT_CATALOG.map((f) => [f.id, f]),
);

export function fontFamily(id: string): FontFamily {
  const family = FONT_BY_ID.get(id);
  if (!family) throw new Error(`Unknown font family: ${id}`);
  return family;
}

/**
 * Bundled pairings: heading family + body family (labels, as stored in
 * TypeStyle), each with a default weight that has a real bundled file.
 */
export const PAIRINGS: FontPairing[] = [
  {
    id: "inter-instrument",
    label: "Inter / Inter",
    heading: "Inter",
    body: "Inter",
    headingWeight: 800,
    bodyWeight: 400,
  },
  {
    id: "archivo-archivo",
    label: "Archivo / Archivo",
    heading: "Archivo",
    body: "Archivo",
    headingWeight: 800,
    bodyWeight: 400,
  },
  {
    id: "fraunces-inter",
    label: "Fraunces / Inter",
    heading: "Fraunces",
    body: "Inter",
    headingWeight: 600,
    bodyWeight: 400,
  },
  {
    id: "archivo-fraunces",
    label: "Archivo / Fraunces",
    heading: "Archivo",
    body: "Fraunces",
    headingWeight: 800,
    bodyWeight: 600,
  },
] as const;

export const PAIRING_BY_ID: Map<string, FontPairing> = new Map(
  PAIRINGS.map((p) => [p.id, p]),
);

/** Default pairing for a new project. */
export const DEFAULT_PAIRING_ID = "inter-instrument";

/**
 * Lazy asset URLs for families that are NOT bundled. The current catalogue is
 * fully bundled via @fontsource (see src/main.tsx), so this map is empty:
 * `fontAssetUrl` keeps its contract for callers that probe availability, and
 * throws a "bundled" error rather than inventing a URL that would 404.
 */
export const FONT_ASSET: Record<string, Record<number, string>> = {} as const;

export function fontAssetUrl(familyId: string, weight: number): string {
  const family = FONT_BY_ID.get(familyId);
  if (!family) throw new Error(`Unknown font family: ${familyId}`);
  throw new Error(
    `Font ${familyId} ${weight} is bundled via @fontsource, not served from /assets/fonts`,
  );
}
