/**
 * Background catalogue — P2 (Creative Layer).
 *
 * Curated presets across 8 families: solid, gradient, mesh, geometry, organic,
 * atmosphere, app, art. Every generator is deterministic: same palette + seed
 * ⇒ identical pixels. Output is always fully opaque (alpha-free).
 *
 * Old `src/core/render/backgrounds.ts` is left untouched until Agent A integrates
 * this catalogue into `drawBackground`. Nothing here imports from `io.ts` or
 * `template.ts`.
 */

import type { Ctx2D } from "../frames";
import type { Drawable } from "../canvas";
import { solidPresets } from "./solid";
import { gradientPresets } from "./gradient";
import { meshPresets } from "./mesh";
import { geometryPresets } from "./geometry";
import { organicPresets } from "./organic";
import { atmospherePresets } from "./atmosphere";
import { appPresets } from "./app";
import { ART_PRESETS } from "./art";

export type BackgroundFamily =
  | "solid"
  | "gradient"
  | "mesh"
  | "geometry"
  | "organic"
  | "atmosphere"
  | "app"
  | "art";

export interface BackgroundPreset {
  id: string; // e.g. "gradient-04"
  family: BackgroundFamily;
  label: string;
  swatches: string[]; // cheap UI thumbnails (hex colors)
  render(ctx: Ctx2D, w: number, h: number, palette: string[], seed: number, intensity: number, shot?: Drawable): void;
  src?: string; // art family only — lazy WebP URL
}

export interface BackgroundSelection {
  presetId: string;
  seed: number;
  intensity: number;
  overlays: string[];
  adaptToPalette: boolean;
}

export const PRESETS: BackgroundPreset[] = [
  ...solidPresets,
  ...gradientPresets,
  ...meshPresets,
  ...geometryPresets,
  ...organicPresets,
  ...atmospherePresets,
  ...appPresets,
  ...ART_PRESETS,
];

const byId = new Map<string, BackgroundPreset>();
for (const preset of PRESETS) byId.set(preset.id, preset);

export function getPreset(id: string): BackgroundPreset | undefined {
  return byId.get(id);
}

export function presetsByFamily(family: BackgroundFamily): BackgroundPreset[] {
  return PRESETS.filter((p) => p.family === family);
}

export const DEFAULT_SELECTION: BackgroundSelection = {
  presetId: "solid-01",
  seed: 1,
  intensity: 0.5,
  overlays: [],
  adaptToPalette: false,
};
