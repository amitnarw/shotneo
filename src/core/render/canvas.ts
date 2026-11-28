/**
 * Canvas surface creation and PNG export.
 *
 * Two invariants that App Store Connect rejects screenshots over:
 *   1. the pixel dimensions must be exactly what the store expects;
 *   2. the PNG must not have an alpha channel.
 * Both are asserted here, not trusted.
 */

export interface Surface {
  canvas: OffscreenCanvas;
  ctx: OffscreenCanvasRenderingContext2D;
}

export function createSurface(width: number, height: number): Surface {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d", {
    alpha: false,
    colorSpace: "srgb",
  }) as OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  return { canvas, ctx };
}

/** On-screen surface. `alpha: false` so exports never carry transparency. */
export function createElementSurface(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false, colorSpace: "srgb" });
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  return { canvas, ctx };
}

/** PNG colour type lives at byte 25 of the IHDR chunk. */
export function readPngColourType(bytes: Uint8Array): number {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) throw new Error("Not a PNG");
  }
  if (bytes.length < 26) throw new Error("Truncated PNG");
  return bytes[25] as number;
}

export function pngHasAlpha(bytes: Uint8Array): boolean {
  const type = readPngColourType(bytes);
  // 4 = greyscale+alpha, 6 = truecolour+alpha
  return type === 4 || type === 6;
}

export interface ExpectedSize {
  w: number;
  h: number;
}

export async function exportPng(
  canvas: OffscreenCanvas,
  expected: ExpectedSize,
): Promise<Blob> {
  if (canvas.width !== expected.w || canvas.height !== expected.h) {
    throw new Error(
      `Size drift: canvas is ${canvas.width}×${canvas.height}, expected ${expected.w}×${expected.h}`,
    );
  }
  const blob = await canvas.convertToBlob({ type: "image/png" });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (pngHasAlpha(bytes)) {
    throw new Error("Exported PNG has an alpha channel; stores reject this.");
  }
  return blob;
}

/** Same guarantees as `exportPng`, for an on-screen canvas element. */
export async function exportElementPng(
  canvas: HTMLCanvasElement,
  expected: ExpectedSize,
): Promise<Blob> {
  if (canvas.width !== expected.w || canvas.height !== expected.h) {
    throw new Error(
      `Size drift: canvas is ${canvas.width}×${canvas.height}, expected ${expected.w}×${expected.h}`,
    );
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encoding failed"))), "image/png");
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (pngHasAlpha(bytes)) {
    throw new Error("Exported PNG has an alpha channel; stores reject this.");
  }
  return blob;
}

/** Fill the whole canvas so the alpha channel is never left partial. */export function fillBackground(ctx: OffscreenCanvasRenderingContext2D, w: number, h: number, colour: string): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function roundRect(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

/** Anything with intrinsic size that can be drawn: ImageBitmap, Canvas, Image. */
export interface Drawable {
  width: number;
  height: number;
}

/**
 * Draw an image covering a rect, cropping rather than letterboxing.
 * Anchored to the top: status bars are already cropped, so keep the header and
 * crop the bottom. A letterbox instantly reads as amateur.
 */
export function drawCover(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  img: Drawable,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const target = w / h;
  const source = img.width / img.height;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (source > target) {
    sw = img.height * target;
    sx = (img.width - sw) / 2;
  } else if (source < target) {
    sh = img.width / target;
    sy = 0;
  }
  ctx.drawImage(img as unknown as CanvasImageSource, sx, sy, sw, sh, x, y, w, h);
}
