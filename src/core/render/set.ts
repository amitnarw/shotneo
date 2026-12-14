import { createElementSurface, exportElementPng, pngHasAlpha } from "./canvas";
import type { Drawable } from "./canvas";
import { frameForAspect } from "./frames";
import { themeFromPalette } from "./theme";
import type { ContentSpec, ContentSlot } from "../schema/content";
import type { ColourStyle, PanelStyleOverride, TypeStyle } from "../schema/style";
import type { LayoutKind, Profile, RenderSpec, ResolvedBackdrop, ResolvedCutout, TemplateMeta } from "../schema/template";
import type { BackgroundSelection } from "./backgrounds/index";
import { drawSceneBackground } from "./backgrounds/scene";
import { drawLogo } from "./logo";
import { drawBadgeLayer } from "./badges";
import { drawMediaBehind, drawMediaFront } from "./media/layers";
import { renderPanel } from "./panels";
import type { PanelMedia, SetFx } from "../schema/media";
import { clampStickers, hasDecoration, hasMedia, hasTextFx } from "../schema/media";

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
  /** Measured caption boxes for this asset, populated by templates and panel renderers. */
  captions?: Array<{ x: number; y: number; w: number; h: number }>;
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

export interface MediaLayerInput {
  /** Which layer the panel asked for (may contain nulls). */
  settings: PanelMedia;
  /** Decoded assets, keyed by `MediaAsset.id`. Missing ids are skipped. */
  assets: Map<string, Drawable>;
}

/**
 * Pick the media settings for one slot. Returns `null` when the slot has no
 * media, so the renderer does no extra work and draws no empty layers.
 * Exported because the set planner is tested without a DOM.
 */
export function resolvePanelMedia(
  slot: number,
  panelMedia: Record<string, PanelMedia> | null | undefined,
  assets: Map<string, Drawable> | null | undefined,
): MediaLayerInput | null {
  const settings = panelMedia?.[String(slot)];
  if (!settings) return null;
  if (!hasMedia(settings) && !hasDecoration(settings)) return null;
  // Decoration needs no image; an empty map is a valid input.
  return { settings, assets: assets ?? new Map() };
}

export interface RenderOneInput {
  template: TemplateMeta;
  headline: string;
  subhead: string | null;
  /** App name for the giant background wordmark; null hides the layer. */
  wordmark?: string | null;
  screenshot: Drawable;
  target: RenderTarget;
  palette: string[];
  seed: number;
  layout?: LayoutKind;
  /** The panel being rendered. When set and not `app`, the panel renderer
   * draws instead of the template. */
  panel?: ContentSlot | null;
  /** Optional per-panel style override. */
  style?: PanelStyleOverride | null;
  /** Optional per-panel colour override. */
  colour?: ColourStyle | null;
  /** Project background preset. `null`/absent keeps the template's own backdrop. */
  background?: BackgroundSelection | null;
  /** Decoded app logo, drawn above everything after the panel/template. */
  logo?: Drawable | null;
  /** Backdrop/cutout for this panel. Absent means no media layer. */
  media?: MediaLayerInput | null;
  /** Resolved backdrop override (takes precedence over `media.settings.backdrop`). */
  backdrop?: ResolvedBackdrop | null;
  /** Resolved cutout override (takes precedence over `media.settings.cutout`). */
  cutout?: ResolvedCutout | null;
  /** Caption boxes are collected here by the renderer. */
  captions?: Array<{ x: number; y: number; w: number; h: number }>;
  /** Zero-based position of this panel in the set. */
  panelIndex?: number;
  /** Total panels in the set. */
  panelCount?: number;
  /** Shared panorama for a seamless set; only this panel's slice is drawn. */
  panorama?: Drawable | null;
}

/**
 * Render a single asset. Exported separately because interactive previews need
 * exactly this and nothing else.
 */
export async function renderOne(input: RenderOneInput): Promise<Blob> {
  const { target } = input;
  const { canvas, ctx } = createElementSurface(target.width, target.height);
  const theme = themeFromPalette(input.palette, "auto");
  const captions = input.captions ?? [];

  // Resolve the media once: settings stay data, images stay decoded drawables.
  // Explicit resolved layers win, so callers can pre-compose without an asset map.
  const backdropSetting = input.backdrop?.settings ?? input.media?.settings.backdrop ?? null;
  const cutoutSetting = input.cutout?.settings ?? input.media?.settings.cutout ?? null;
  const backdropImage =
    input.backdrop?.image ??
    (backdropSetting ? (input.media?.assets.get(backdropSetting.assetId) ?? null) : null);
  const cutoutImage =
    input.cutout?.image ??
    (cutoutSetting ? (input.media?.assets.get(cutoutSetting.assetId) ?? null) : null);
  const settings = input.media?.settings ?? null;
  const textFx = settings && hasTextFx(settings.textFx) ? settings.textFx : null;
  const stickers = settings ? clampStickers(settings.stickers) : [];

  try {
    const spec: RenderSpec = {
      width: target.width,
      height: target.height,
      profile: target.profile,
      headline: input.headline,
      ...(input.subhead ? { subhead: input.subhead } : {}),
      wordmark: input.wordmark ?? null,
      screenshot: input.screenshot,
      palette: input.palette,
      theme,
      seed: input.seed,
      frame: frameForAspect(input.screenshot.width, input.screenshot.height),
      layout: input.layout ?? "hero",
      captions,
      style: input.style?.type ?? null,
      colour: input.colour ?? null,
      background: input.background ?? null,
      logo: input.logo ?? null,
      backdrop: backdropImage && backdropSetting ? { image: backdropImage, settings: backdropSetting } : null,
      cutout: cutoutImage && cutoutSetting ? { image: cutoutImage, settings: cutoutSetting } : null,
      textFx,
      stickers,
      badge: settings?.badge ?? null,
      panelIndex: input.panelIndex,
      panelCount: input.panelCount,
      panorama: input.panorama ? { image: input.panorama } : null,
    };

    await drawSceneBackground(ctx, spec, input.template, input.screenshot);
    drawMediaBehind(ctx, spec);

    if (input.panel && input.panel.type !== "app") {
      renderPanel(ctx, spec, input.panel, input.style ?? null);
    } else {
      input.template.render(ctx, spec);
    }

    drawMediaFront(ctx, spec);
    drawBadgeLayer(ctx, spec);
    drawLogo(ctx, spec);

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
  /** App name for the giant background wordmark on every panel; null hides it. */
  wordmark?: string | null;
  /** Keyed by ContentSlot.screenId. */
  screens: Map<string, Drawable>;
  targets: RenderTarget[];
  palette: string[];
  seed: number;
  onProgress?: (done: number, total: number) => void;
  /** Project-level typography default. */
  style?: TypeStyle | null;
  /** Project-level colour default. */
  colour?: ColourStyle | null;
  /** Project background preset. `null`/absent keeps the template's own backdrop. */
  background?: BackgroundSelection | null;
  /** Decoded app logo, shared by every asset in the set. */
  logo?: Drawable | null;
  /** Per-panel media settings, keyed by slot number as a string. */
  panelMedia?: Record<string, PanelMedia> | null;
  /** Decoded media assets, keyed by `MediaAsset.id`. */
  mediaAssets?: Map<string, Drawable> | null;
  /** Set-level panorama settings. `seamless` off leaves every panel unchanged. */
  setFx?: SetFx | null;
}

/**
 * The panorama image a set should share, or null when seamless is off, no
 * asset was chosen, or the chosen asset is missing from the decoded library.
 * A missing asset is a silent fallback to the normal backdrop, never a crash.
 */
export function resolvePanorama(
  setFx: SetFx | null | undefined,
  assets: Map<string, Drawable> | null | undefined,
): Drawable | null {
  if (!setFx?.seamless || !setFx.panoramaAssetId) return null;
  return assets?.get(setFx.panoramaAssetId) ?? null;
}

/**
 * Render every slot at every target, sequentially.
 *
 * Sequential on purpose: ten parallel 1320x2868 canvases would exhaust memory on a
 * mid-range phone, and this work is entirely local so there is nothing to gain.
 *
 * Screenshot lookup only happens for `app` and `compare` panels; every other panel
 * renders without a screenshot, so panels can outnumber screenshots.
 */
export async function renderSet(input: RenderSetInput): Promise<RenderedAsset[]> {
  const plan = planAssets(input.content, input.targets);
  const assets: RenderedAsset[] = [];
  const fallback = input.screens.values().next().value;
  const panorama = resolvePanorama(input.setFx, input.mediaAssets);
  const panelCount = input.content.slots.length;

  for (let i = 0; i < plan.length; i++) {
    const item = plan[i];
    if (!item) continue;

    const slotIndex = input.content.slots.findIndex((s) => s.slot === item.slot);
    const slot = input.content.slots[slotIndex];
    const target = input.targets.find((t) => t.id === item.sizeId);
    if (!slot || !target) continue;

    let screenshot: Drawable | undefined;
    if (slot.type === "app" || slot.type === "compare") {
      const screenId = slot.type === "app" ? slot.screenId : slot.beforeScreenId;
      screenshot =
        input.screens.get(screenId ?? "") ??
        fallback ??
        missingScreenshot();
    } else {
      screenshot = missingScreenshot();
    }

    const captions: Array<{ x: number; y: number; w: number; h: number }> = [];

    const blob = await renderOne({
      template: input.template,
      headline: slot.headline,
      subhead: slot.subhead,
      wordmark: input.wordmark ?? null,
      screenshot,
      target,
      palette: input.palette,
      seed: input.seed,
      layout: slot.layout,
      panel: slot,
      style: input.style ? { type: input.style, colour: input.colour ?? undefined } : null,
      background: input.background ?? null,
      logo: input.logo ?? null,
      media: resolvePanelMedia(slot.slot, input.panelMedia, input.mediaAssets),
      captions,
      panelIndex: slotIndex,
      panelCount,
      panorama,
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
      captions,
    });

    input.onProgress?.(i + 1, plan.length);
    // Yield to the event loop so progress paints and the tab stays responsive.
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return assets;
}

function missingScreenshot(): Drawable {
  if (typeof document === "undefined") {
    // Node / test environment: return a minimal drawable. Callers that actually
    // draw the screenshot (compare) must supply a real canvas.
    return { width: 2, height: 2 };
  }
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

export type { PanelStyleOverride } from "../schema/style";
