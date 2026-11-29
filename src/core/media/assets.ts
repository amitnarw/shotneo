/**
 * Media asset upload pipeline (P8).
 *
 * Everything is local: the file is decoded with `createImageBitmap`, downscaled
 * so the long edge is at most 2048 px, and re-encoded into a data URL that can
 * live inside the project file. Photos become JPEG 0.86 (small, and photography
 * has no alpha); cutouts stay PNG so the transparent background survives.
 *
 * The decode cache exists for the export path: ten panels may reuse one photo,
 * and decoding a 2048 px image per panel is wasted work. A failed decode removes
 * itself from the cache and the renderer skips that layer instead of failing.
 */

import type { Drawable } from "../render/canvas";
import { MEDIA_MAX_BYTES, MEDIA_MAX_EDGE, MEDIA_MAX_DATA_URL } from "../schema/media";
import type { MediaAsset, MediaKind } from "../schema/media";

export const MEDIA_ACCEPTED = /^image\/(png|jpeg|webp)$/;
export const MEDIA_RIGHTS_KEY = "shotwright.media.rights.v1";

export interface MediaFileInfo {
  name: string;
  type: string;
  size: number;
}

/** Human-readable rejection reason, or `null` when the file is acceptable. */
export function mediaFileError(file: MediaFileInfo): string | null {
  if (!file.type.startsWith("image/")) {
    return `"${file.name}" is not an image. Choose a PNG, JPEG or WebP file.`;
  }
  if (!MEDIA_ACCEPTED.test(file.type)) {
    return `Choose a PNG, JPEG or WebP image. "${file.name}" is ${file.type || "unknown"}.`;
  }
  if (file.size > MEDIA_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `Images must be 12 MB or smaller. "${file.name}" is ${mb} MB; nothing changed.`;
  }
  return null;
}

/** Long-edge cap that never upscales a small image. */
export function fitMediaSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MEDIA_MAX_EDGE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Rejection reason for an already-encoded asset, used by project import/tests. */
export function mediaDataUrlError(dataUrl: string): string | null {
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(dataUrl)) {
    return "Media must be an embedded PNG, JPEG or WebP data URL.";
  }
  if (dataUrl.length > MEDIA_MAX_DATA_URL) {
    return `A media image is ${(dataUrl.length / (1024 * 1024)).toFixed(1)} MB encoded; the limit is 12 MB.`;
  }
  return null;
}

export interface DecodedMediaFile {
  width: number;
  height: number;
  dataUrl: string;
}

/**
 * Decode, downscale and re-encode one file. Throws a person-readable error when
 * the browser cannot read it; the caller shows that message and changes nothing.
 */
export async function encodeMediaFile(
  file: File,
  kind: MediaKind,
): Promise<DecodedMediaFile> {
  const rejection = mediaFileError(file);
  if (rejection) throw new Error(rejection);

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(
      `"${file.name}" could not be read as an image. Choose a different PNG, JPEG or WebP.`,
    );
  }

  try {
    if (bitmap.width < 1 || bitmap.height < 1) {
      throw new Error(`"${file.name}" has no readable pixels. Nothing changed.`);
    }
    const { width, height } = fitMediaSize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (kind === "photo") {
      // JPEG has no alpha; fill first so a transparent source cannot turn black.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    const dataUrl =
      kind === "photo"
        ? canvas.toDataURL("image/jpeg", 0.86)
        : canvas.toDataURL("image/png");
    const problem = mediaDataUrlError(dataUrl);
    if (problem) throw new Error(problem);
    return { width, height, dataUrl };
  } finally {
    bitmap.close();
  }
}

/**
 * A readable, unique id. Uniqueness beats reproducibility here: ids are cache
 * keys and project references, never pixels, so the render determinism rule is
 * unaffected by the time component.
 */
let assetCounter = 0;
export function mediaAssetId(kind: MediaKind, name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  assetCounter += 1;
  return `${kind}-${slug || "image"}-${Date.now().toString(36)}-${assetCounter}`;
}

// ---------------------------------------------------------------------------
// Decode cache
// ---------------------------------------------------------------------------

const decodeCache = new Map<string, Promise<Drawable | null>>();

function decodeDataUrl(dataUrl: string): Promise<Drawable | null> {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = dataUrl;
  });
}

/**
 * Decode one asset by id. The cache is keyed by id, so a set render decodes a
 * reused photo once. Failure resolves to `null`: a broken layer is skipped and
 * the rest of the screenshot still renders.
 */
export function decodeMediaAsset(asset: Pick<MediaAsset, "id" | "dataUrl">): Promise<Drawable | null> {
  const cached = decodeCache.get(asset.id);
  if (cached) return cached;
  const pending = decodeDataUrl(asset.dataUrl).catch(() => null);
  decodeCache.set(asset.id, pending);
  void pending.then((value) => {
    if (!value) decodeCache.delete(asset.id);
  });
  return pending;
}

/** Decode every asset, silently skipping anything that cannot be read. */
export async function decodeMediaAssets(
  assets: readonly Pick<MediaAsset, "id" | "dataUrl">[],
): Promise<Map<string, Drawable>> {
  const map = new Map<string, Drawable>();
  await Promise.all(
    assets.map(async (asset) => {
      const image = await decodeMediaAsset(asset);
      if (image) map.set(asset.id, image);
    }),
  );
  return map;
}

/** Test-only reset. */
export function clearMediaDecodeCache(): void {
  decodeCache.clear();
}
