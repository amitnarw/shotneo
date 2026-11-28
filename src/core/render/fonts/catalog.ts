/**
 * Font catalogue — 16 OFL families with weights and asset URLs.
 *
 * Main bundle only embeds Inter + Instrument Serif (via @fontsource). Every other
 * family is lazy-loaded on demand through `ensureFonts`, so a project that never
 * touches them pays nothing.
 *
 * All families are SIL Open Font License (OFL). Licence text lives under
 * `src/assets/fonts/<family>/OFL.txt`.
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
    id: "manrope",
    label: "Manrope",
    class: "geometric",
    weights: [400, 600, 700, 800],
    asset: "manrope",
    licence: "OFL-1.1",
  },
  {
    id: "outfit",
    label: "Outfit",
    class: "geometric",
    weights: [400, 600, 700, 800],
    asset: "outfit",
    licence: "OFL-1.1",
  },
  {
    id: "plus-jakarta-sans",
    label: "Plus Jakarta Sans",
    class: "geometric",
    weights: [400, 600, 700, 800],
    asset: "plus-jakarta-sans",
    licence: "OFL-1.1",
  },
  {
    id: "space-grotesk",
    label: "Space Grotesk",
    class: "geometric",
    weights: [400, 600, 700, 800],
    asset: "space-grotesk",
    licence: "OFL-1.1",
  },
  {
    id: "sora",
    label: "Sora",
    class: "geometric",
    weights: [400, 600, 700, 800],
    asset: "sora",
    licence: "OFL-1.1",
  },
  {
    id: "archivo",
    label: "Archivo",
    class: "grotesk",
    weights: [400, 600, 700, 800],
    asset: "archivo",
    licence: "OFL-1.1",
  },
  {
    id: "bricolage-grotesque",
    label: "Bricolage Grotesque",
    class: "grotesk",
    weights: [400, 600, 700, 800],
    asset: "bricolage-grotesque",
    licence: "OFL-1.1",
  },
  {
    id: "anton",
    label: "Anton",
    class: "grotesk",
    weights: [400],
    asset: "anton",
    licence: "OFL-1.1",
  },
  {
    id: "bebas-neue",
    label: "Bebas Neue",
    class: "grotesk",
    weights: [400],
    asset: "bebas-neue",
    licence: "OFL-1.1",
  },
  {
    id: "instrument-serif",
    label: "Instrument Serif",
    class: "serif",
    weights: [400, 600],
    asset: "instrument-serif",
    licence: "OFL-1.1",
  },
  {
    id: "fraunces",
    label: "Fraunces",
    class: "serif",
    weights: [400, 600, 700],
    asset: "fraunces",
    licence: "OFL-1.1",
  },
  {
    id: "playfair-display",
    label: "Playfair Display",
    class: "serif",
    weights: [400, 600, 700, 800],
    asset: "playfair-display",
    licence: "OFL-1.1",
  },
  {
    id: "lora",
    label: "Lora",
    class: "serif",
    weights: [400, 600],
    asset: "lora",
    licence: "OFL-1.1",
  },
  {
    id: "nunito",
    label: "Nunito",
    class: "rounded",
    weights: [400, 600],
    asset: "nunito",
    licence: "OFL-1.1",
  },
  {
    id: "dm-sans",
    label: "DM Sans",
    class: "rounded",
    weights: [400, 600, 700],
    asset: "dm-sans",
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
 * 8 curated pairings: heading family + body family, each with a default weight.
 */
export const PAIRINGS: FontPairing[] = [
  {
    id: "inter-instrument",
    label: "Inter / Instrument Serif",
    heading: "Inter",
    body: "Inter",
    headingWeight: 800,
    bodyWeight: 400,
  },
  {
    id: "manrope-manrope",
    label: "Manrope / Manrope",
    heading: "Manrope",
    body: "Manrope",
    headingWeight: 800,
    bodyWeight: 400,
  },
  {
    id: "outfit-outfit",
    label: "Outfit / Outfit",
    heading: "Outfit",
    body: "Outfit",
    headingWeight: 700,
    bodyWeight: 400,
  },
  {
    id: "jakarta-jakarta",
    label: "Plus Jakarta Sans / Plus Jakarta Sans",
    heading: "Plus Jakarta Sans",
    body: "Plus Jakarta Sans",
    headingWeight: 700,
    bodyWeight: 400,
  },
  {
    id: "sora-sora",
    label: "Sora / Sora",
    heading: "Sora",
    body: "Sora",
    headingWeight: 700,
    bodyWeight: 600,
  },
  {
    id: "archivo-archivo",
    label: "Archivo / Archivo",
    heading: "Archivo",
    body: "Archivo",
    headingWeight: 700,
    bodyWeight: 400,
  },
  {
    id: "anton-anton",
    label: "Anton / Inter",
    heading: "Anton",
    body: "Inter",
    headingWeight: 400,
    bodyWeight: 400,
  },
  {
    id: "bebas-instrument",
    label: "Bebas Neue / Instrument Serif",
    heading: "Bebas Neue",
    body: "Instrument Serif",
    headingWeight: 400,
    bodyWeight: 400,
  },
] as const;

export const PAIRING_BY_ID: Map<string, FontPairing> = new Map(
  PAIRINGS.map((p) => [p.id, p]),
);

/** Default pairing for a new project. */
export const DEFAULT_PAIRING_ID = "inter-instrument";

/**
 * Font family → weight → public asset URL. Assets live under
 * /assets/fonts/<family>/<weight>.woff2 and are copied to dist at build time.
 */
export const FONT_ASSET: Record<string, Record<number, string>> = {
  inter: { 400: "/assets/fonts/inter/400.woff2", 600: "/assets/fonts/inter/600.woff2", 700: "/assets/fonts/inter/700.woff2", 800: "/assets/fonts/inter/800.woff2" },
  manrope: { 400: "/assets/fonts/manrope/400.woff2", 600: "/assets/fonts/manrope/600.woff2", 700: "/assets/fonts/manrope/700.woff2", 800: "/assets/fonts/manrope/800.woff2" },
  outfit: { 400: "/assets/fonts/outfit/400.woff2", 600: "/assets/fonts/outfit/600.woff2", 700: "/assets/fonts/outfit/700.woff2", 800: "/assets/fonts/outfit/800.woff2" },
  "plus-jakarta-sans": {
    400: "/assets/fonts/plus-jakarta-sans/400.woff2",
    600: "/assets/fonts/plus-jakarta-sans/600.woff2",
    700: "/assets/fonts/plus-jakarta-sans/700.woff2",
    800: "/assets/fonts/plus-jakarta-sans/800.woff2",
  },
  "space-grotesk": {
    400: "/assets/fonts/space-grotesk/400.woff2",
    600: "/assets/fonts/space-grotesk/600.woff2",
    700: "/assets/fonts/space-grotesk/700.woff2",
    800: "/assets/fonts/space-grotesk/800.woff2",
  },
  sora: { 400: "/assets/fonts/sora/400.woff2", 600: "/assets/fonts/sora/600.woff2", 700: "/assets/fonts/sora/700.woff2", 800: "/assets/fonts/sora/800.woff2" },
  archivo: { 400: "/assets/fonts/archivo/400.woff2", 600: "/assets/fonts/archivo/600.woff2", 700: "/assets/fonts/archivo/700.woff2", 800: "/assets/fonts/archivo/800.woff2" },
  "bricolage-grotesque": {
    400: "/assets/fonts/bricolage-grotesque/400.woff2",
    600: "/assets/fonts/bricolage-grotesque/600.woff2",
    700: "/assets/fonts/bricolage-grotesque/700.woff2",
    800: "/assets/fonts/bricolage-grotesque/800.woff2",
  },
  anton: { 400: "/assets/fonts/anton/400.woff2" },
  "bebas-neue": { 400: "/assets/fonts/bebas-neue/400.woff2" },
  "instrument-serif": { 400: "/assets/fonts/instrument-serif/400.woff2", 600: "/assets/fonts/instrument-serif/600.woff2" },
  fraunces: { 400: "/assets/fonts/fraunces/400.woff2", 600: "/assets/fonts/fraunces/600.woff2", 700: "/assets/fonts/fraunces/700.woff2" },
  "playfair-display": {
    400: "/assets/fonts/playfair-display/400.woff2",
    600: "/assets/fonts/playfair-display/600.woff2",
    700: "/assets/fonts/playfair-display/700.woff2",
    800: "/assets/fonts/playfair-display/800.woff2",
  },
  lora: { 400: "/assets/fonts/lora/400.woff2", 600: "/assets/fonts/lora/600.woff2" },
  nunito: { 400: "/assets/fonts/nunito/400.woff2", 600: "/assets/fonts/nunito/600.woff2" },
  "dm-sans": { 400: "/assets/fonts/dm-sans/400.woff2", 600: "/assets/fonts/dm-sans/600.woff2", 700: "/assets/fonts/dm-sans/700.woff2" },
} as const;

export function fontAssetUrl(familyId: string, weight: number): string {
  const byWeight = FONT_ASSET[familyId];
  if (!byWeight) throw new Error(`Unknown font family: ${familyId}`);
  const url = byWeight[weight];
  if (!url) throw new Error(`Weight ${weight} not available for ${familyId}`);
  return url;
}
