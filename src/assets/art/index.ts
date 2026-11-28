/**
 * Lazy import map for abstract art WebP assets.
 *
 * Each entry returns a Promise resolving to the resolved WebP URL (Vite
 * converts `*.webp` imports into URL strings at build time). Importing here is
 * intentionally deferred so the art family does not bloat the critical bundle;
 * callers consume `load()` only when an art preset is actually selected.
 */

export interface ArtAsset {
  id: string;
  label: string;
  load: () => Promise<string>;
}

function lazy(id: string): () => Promise<string> {
  return async () => {
    const mod = await import(`./${id}.webp`);
    return (mod as { default: string }).default;
  };
}

export const ART_ASSETS: ArtAsset[] = [
  { id: "art-01", label: "Glass swell", load: lazy("art-01") },
  { id: "art-02", label: "Iridescent foil", load: lazy("art-02") },
  { id: "art-03", label: "Painted plaster", load: lazy("art-03") },
  { id: "art-04", label: "Deep swell", load: lazy("art-04") },
  { id: "art-05", label: "Sand drift", load: lazy("art-05") },
  { id: "art-06", label: "Ink wash", load: lazy("art-06") },
  { id: "art-07", label: "Pearlescent", load: lazy("art-07") },
  { id: "art-08", label: "Graphite haze", load: lazy("art-08") },
  { id: "art-09", label: "Amber glow", load: lazy("art-09") },
  { id: "art-10", label: "Deep forest", load: lazy("art-10") },
  { id: "art-11", label: "Dusty rose", load: lazy("art-11") },
  { id: "art-12", label: "Slate mist", load: lazy("art-12") },
  { id: "art-13", label: "Lavender drift", load: lazy("art-13") },
  { id: "art-14", label: "Midnight ore", load: lazy("art-14") },
];

export function findArtAsset(id: string): ArtAsset | undefined {
  return ART_ASSETS.find((a) => a.id === id);
}
