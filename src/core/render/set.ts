import { createElementSurface, exportElementPng, pngHasAlpha } from "./canvas";
import type { Drawable } from "./canvas";
import { frameForAspect } from "./frames";
import { themeFromPalette } from "./theme";
import type { ContentSpec } from "../schema/content";
import type { LayoutKind, Profile, TemplateMeta } from "../schema/template";

/** One output size the user asked for. */
export interface RenderTarget {
  id: string;
  label: string;
  width: number;
  height: number;
  profile: Profile;
}

export interface RenderedAsset {
  slot: number;
  sizeId: string;
  width: number;
  height: number;
  filename: string;
  blob: Blob;
  bytes: number;
  /** True when the PNG header declares an alpha channel. Apple rejects those. */
  hasAlpha: boolean;
}

export interface PlannedAsset {
  slot: number;
  sizeId: string;
  width: number;
  height: number;
  filename: string;
}

export function assetFilename(slot: number, sizeId: string, width: number, height: number): string {
  return `${String(slot).padStart(2, "0")}-${sizeId}-${width}x${height}.png`;
}

/**
 * The full render plan, before any pixels are drawn.
 *
 * Exposed separately so the cost of a download is knowable up front (asset count,
 * and therefore how long the progress bar will be visible).
 */
export function planAssets(content: ContentSpec, targets: RenderTarget[]): PlannedAsset[] {
  const plan: PlannedAsset[] = [];
  for (const slot of content.slots) {
    for (const target of targets) {
      plan.push({
        slot: slot.slot,
        sizeId: target.id,
        width: target.width,
        height: target.height,
        filename: assetFilename(slot.slot, target.id, target.width, target.height),
      });
    }
  }
  return plan;
}

export interface RenderOneInput {
  template: TemplateMeta;
  headline: string;
  subhead: string | null;
  screenshot: Drawable;
  target: RenderTarget;
  palette: string[];
  seed: number;
  layout?: LayoutKind;
}

/**
 * Render a single asset. Exported separately because interactive previews need
 * exactly this and nothing else.
 */
export async function renderOne(input: RenderOneInput): Promise<Blob> {
  const { target } = input;
  const { canvas, ctx } = createElementSurface(target.width, target.height);
  const theme = themeFromPalette(input.palette, "auto");

  try {
    input.template.render(ctx, {
      width: target.width,
      height: target.height,
      profile: target.profile,
      headline: input.headline,
      ...(input.subhead ? { subhead: input.subhead } : {}),
      screenshot: input.screenshot,
      palette: input.palette,
      theme,
      seed: input.seed,
      frame: frameForAspect(input.screenshot.width, input.screenshot.height),
      layout: input.layout ?? "hero",
    });
    return await exportElementPng(canvas, { w: target.width, h: target.height });
  } finally {
    // Free the backing store immediately; a set can hold ten 1320x2868 surfaces.
    canvas.width = 0;
    canvas.height = 0;
  }
}

export interface RenderSetInput {
  template: TemplateMeta;
  content: ContentSpec;
  /** Keyed by ContentSlot.screenId. */
  screens: Map<string, Drawable>;
  targets: RenderTarget[];
  palette: string[];
  seed: number;
  onProgress?: (done: number, total: number) => void;
}

/**
 * Render every slot at every target, sequentially.
 *
 * Sequential on purpose: ten parallel 1320x2868 canvases would exhaust memory on a
 * mid-range phone, and this work is entirely local so there is nothing to gain.
 */
export async function renderSet(input: RenderSetInput): Promise<RenderedAsset[]> {
  const plan = planAssets(input.content, input.targets);
  const assets: RenderedAsset[] = [];

  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    if (!item) continue;

    const slot = input.content.slots.find((s) => s.slot === item.slot);
    const target = input.targets.find((t) => t.id === item.sizeId);
    if (!slot || !target) continue;

    const screenshot =
      input.screens.get(slot.screenId) ??
      input.screens.values().next().value ??
      missingScreenshot();

    const blob = await renderOne({
      template: input.template,
      headline: slot.headline,
      subhead: slot.subhead,
      screenshot,
      target,
      palette: input.palette,
      seed: input.seed,
      layout: slot.layout,
    });

    assets.push({
      slot: item.slot,
      sizeId: item.sizeId,
      width: item.width,
      height: item.height,
      filename: item.filename,
      blob,
      bytes: blob.size,
      hasAlpha: await blobHasAlpha(blob),
    });

    input.onProgress?.(i + 1, plan.length);
    // Yield to the event loop so progress paints and the tab stays responsive.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return assets;
}

function missingScreenshot(): Drawable {
  if (typeof document === "undefined") throw new Error("No screenshot supplied");
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#222";
    ctx.fillRect(0, 0, 2, 2);
  }
  return canvas;
}

/**
 * Read the IHDR colour type from a blob. Only the first 33 bytes are needed, so this
 * costs one tiny slice per asset rather than re-buffering a megabyte of PNG.
 */
export async function blobHasAlpha(blob: Blob): Promise<boolean> {
  try {
    return pngHasAlpha(new Uint8Array(await blob.slice(0, 33).arrayBuffer()));
  } catch {
    return false;
  }
}

/** Small helper for the preview tiles: keep the aspect, fix the width. */
export function previewTarget(target: RenderTarget, width: number): RenderTarget {
  return {
    ...target,
    id: `${target.id}-preview`,
    width,
    height: Math.round((width * target.height) / target.width),
  };
}
