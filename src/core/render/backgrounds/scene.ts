/**
 * Scene background compositor (P7).
 *
 * One call paints the entire backdrop before the template, panel renderer or
 * logo touches the canvas:
 *
 *   background == null  → the template's own pre-P7 background, reproduced
 *                         exactly (opaque base fill plus its legacy generator).
 *   background != null  → the selected catalogue preset, with overlays and an
 *                         optional palette-contrast scrim.
 *
 * Every path fills the canvas opaquely first. The art family preloads its WebP
 * through `src/assets/art`; if that image is unavailable the preset's swatch
 * fallback is drawn instead, so output stays opaque and deterministic offline.
 */

import { findArtAsset } from "../../../assets/art";
import type { Drawable } from "../canvas";
import { drawCover } from "../canvas";
import { luminance } from "../color";
import type { Ctx2D } from "../frames";
import type { RenderSpec, TemplateMeta } from "../../schema/template";
import { drawBackground } from "../backgrounds";
import type { BackgroundPreset, BackgroundSelection } from "./index";
import { applyOverlays } from "./overlays";
import { applyTextScrim } from "./scrim";

const artCache = new Map<string, Drawable | null>();

function fillOpaque(ctx: Ctx2D, w: number, h: number, colour: string): void {
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function loadImage(url: string): Promise<Drawable> {
  return new Promise((resolve, reject) => {
    if (typeof Image === "undefined") {
      reject(new Error("No image loader in this environment"));
      return;
    }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not decode ${url}`));
    image.src = url;
  });
}

async function loadArt(presetId: string): Promise<Drawable | null> {
  if (artCache.has(presetId)) return artCache.get(presetId) ?? null;
  const asset = findArtAsset(presetId);
  if (!asset) {
    artCache.set(presetId, null);
    return null;
  }
  try {
    const url = await asset.load();
    const image = await loadImage(url);
    artCache.set(presetId, image);
    return image;
  } catch {
    // Offline, unsupported codec or a headless runner: the preset's opaque
    // swatch fallback is the deterministic answer.
    artCache.set(presetId, null);
    return null;
  }
}

/** The exact backdrop a template painted for itself before P7. */
function drawTemplateDefault(
  ctx: Ctx2D,
  spec: RenderSpec,
  template: TemplateMeta,
  shot?: Drawable,
): void {
  const scene = template.scene;
  // backgroundBase (ColourStyle) is the user's explicit ground colour; it
  // wins over the template base only when set, so default renders are
  // pixel-identical (Batch 0 wiring of a previously dead knob).
  const userBase = spec.colour?.backgroundBase ?? null;
  const base = userBase ?? scene?.base(spec) ?? spec.theme.bg;
  fillOpaque(ctx, spec.width, spec.height, base);

  if (!scene?.legacy) return;
  const palette = scene.palette ? scene.palette(spec) : spec.palette;
  drawBackground(
    ctx,
    scene.legacy,
    spec.width,
    spec.height,
    palette,
    spec.seed,
    scene.shot === false ? undefined : shot,
    { base },
  );
}

function drawPreset(
  ctx: Ctx2D,
  spec: RenderSpec,
  selection: BackgroundSelection,
  template: TemplateMeta,
  preset: BackgroundPreset,
  art: Drawable | null | undefined,
  shot?: Drawable,
): void {
  const { width, height } = spec;
  // Opaque safety net: a preset never gets to leave the canvas transparent.
  const userBase = spec.colour?.backgroundBase ?? null;
  fillOpaque(ctx, width, height, userBase ?? template.scene?.base(spec) ?? spec.theme.bg);

  if (preset.family === "art" && art) {
    drawCover(ctx, art, 0, 0, width, height);
  } else {
    preset.render(ctx, width, height, spec.palette, selection.seed, selection.intensity, shot);
  }

  applyOverlays(ctx, width, height, selection.overlays, selection.seed, selection.intensity);

  // "Adapt to palette" keeps the template's headline legible on a preset that
  // is much lighter or darker than the app's own surface. The scrim helper is a
  // no-op when the measured contrast already passes 3:1.
  if (selection.adaptToPalette && luminance(spec.theme.fg) > 0.55) {
    applyTextScrim(
      ctx,
      width,
      height,
      spec.theme.fg,
      preset.swatches[0] ?? spec.theme.bg,
      "headline",
    );
  }
}

export async function drawSceneBackground(
  ctx: Ctx2D,
  spec: RenderSpec,
  template: TemplateMeta,
  shot?: Drawable,
): Promise<void> {
  const selection = spec.background ?? null;
  // Load the catalogue only when a preset is actually selected: a project that
  // keeps the template backdrop must not pay for 79 generators on first paint.
  const preset = selection
    ? (await import("./index")).getPreset(selection.presetId)
    : undefined;

  if (!selection || !preset) {
    // A missing preset id falls back to the template's own background rather
    // than rendering an empty canvas.
    drawTemplateDefault(ctx, spec, template, shot);
    return;
  }

  const art = preset.family === "art" ? await loadArt(preset.id) : undefined;
  drawPreset(ctx, spec, selection, template, preset, art, shot);
}
