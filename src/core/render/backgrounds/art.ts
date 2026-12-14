/**
 * Art background family.
 *
 * 14 abstract, non-representational presets: glass / painted texture /
 * iridescent / ore forms. NO text, NO logos, NO trademarks, NO faces.
 *
 * Generation provenance: each `src/assets/art/art-*.webp` was produced by
 * `scripts/generate-art.mjs` — a deterministic seeded soft-field composition
 * plus low-alpha grain at 1320×2868, WebP quality 0.82 (~215 KB each). The
 * assets are abstract colour fields only; no third-party artwork, brand
 * marks, or likenesses are used.
 *
 * `src` URLs are resolved via `new URL()` — Vite turns these into resolved
 * public asset URLs at build time, and constructing a URL never reads the
 * file, so Node-based tests and the critical bundle are unaffected until the
 * image is actually fetched/drawn. `ART_ASSETS` (see src/assets/art/index.ts)
 * exposes lazy `load()` functions for preloading.
 *
 * Render is synchronous, so `render` paints the dominant swatch as a clean,
 * opaque placeholder until the picker/compositor preloads the WebP via
 * `ART_ASSETS` and draws it through the regular image path.
 */

import type { BackgroundPreset } from "./index.ts";
import { ART_URLS } from "../../../assets/art/index.ts";

const ART_IDS = [
  "art-01", "art-02", "art-03", "art-04", "art-05", "art-06", "art-07",
  "art-08", "art-09", "art-10", "art-11", "art-12", "art-13", "art-14",
];

const LABELS: Record<string, string> = {
  "art-01": "Glass swell",
  "art-02": "Iridescent foil",
  "art-03": "Painted plaster",
  "art-04": "Deep swell",
  "art-05": "Sand drift",
  "art-06": "Ink wash",
  "art-07": "Pearlescent",
  "art-08": "Graphite haze",
  "art-09": "Amber glow",
  "art-10": "Deep forest",
  "art-11": "Dusty rose",
  "art-12": "Slate mist",
  "art-13": "Lavender drift",
  "art-14": "Midnight ore",
};

const SWATCHES: Record<string, string[]> = {
  "art-01": ["#0f172a", "#1e293b", "#334155"],
  "art-02": ["#7c3aed", "#a855f7", "#c084fc"],
  "art-03": ["#f8fafc", "#f1f5f9", "#e2e8f0"],
  "art-04": ["#020617", "#0f172a", "#1e293b"],
  "art-05": ["#f5f3e4", "#e7e5ce", "#d9d3a2"],
  "art-06": ["#111827", "#1f2937", "#374151"],
  "art-07": ["#fce7f3", "#fbcfe8", "#f9a8d4"],
  "art-08": ["#374151", "#4b5563", "#6b7280"],
  "art-09": ["#f59e0b", "#d97706", "#b45309"],
  "art-10": ["#064e3b", "#065f46", "#0f766e"],
  "art-11": ["#fda4af", "#fb7185", "#f43f5e"],
  "art-12": ["#4b5563", "#6b7280", "#9ca3af"],
  "art-13": ["#e9d5ff", "#d8b4fe", "#c4b5fd"],
  "art-14": ["#1e1b4b", "#312e81", "#4338ca"],
};

function srcUrl(file: string): string {
  // Batch 0 fix: the old `new URL('./<file>', import.meta.url)` pointed at
  // this folder (backgrounds/) where no webp files live. Resolve through the
  // static asset map in src/assets/art instead.
  const id = file.replace(/\.webp$/, "");
  return ART_URLS[id] ?? id;
}

const SRC_BY_ID: Record<string, string> = {
  "art-01": srcUrl("art-01.webp"),
  "art-02": srcUrl("art-02.webp"),
  "art-03": srcUrl("art-03.webp"),
  "art-04": srcUrl("art-04.webp"),
  "art-05": srcUrl("art-05.webp"),
  "art-06": srcUrl("art-06.webp"),
  "art-07": srcUrl("art-07.webp"),
  "art-08": srcUrl("art-08.webp"),
  "art-09": srcUrl("art-09.webp"),
  "art-10": srcUrl("art-10.webp"),
  "art-11": srcUrl("art-11.webp"),
  "art-12": srcUrl("art-12.webp"),
  "art-13": srcUrl("art-13.webp"),
  "art-14": srcUrl("art-14.webp"),
};

function swatch(id: string): string {
  return SWATCHES[id]![0]!;
}

export const ART_PRESETS: BackgroundPreset[] = ART_IDS.map((id) => ({
  id,
  family: "art",
  label: LABELS[id]!,
  swatches: SWATCHES[id]!,
  src: SRC_BY_ID[id]!,
  render(ctx, w, h, _palette, _seed, _intensity) {
    // Opaque placeholder fill until the WebP is preloaded and drawn externally.
    ctx.save();
    ctx.fillStyle = swatch(id);
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  },
}));

