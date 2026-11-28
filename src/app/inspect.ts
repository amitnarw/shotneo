/**
 * File inspection for the standalone validator.
 *
 * Alpha is read from the PNG header, not by scanning pixels. Apple rejects the
 * *channel*, so a fully opaque RGBA export is still invalid — pixel scanning says it
 * is fine, which is exactly the wrong answer.
 *
 * Everything here is a pure function over bytes so it can be unit-tested in Node
 * without a canvas.
 */

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

export function looksLikePng(bytes: Uint8Array): boolean {
  return PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}

/**
 * PNG colour type 4 (greyscale+alpha) and 6 (truecolour+alpha) carry an alpha
 * channel; 0, 2 and 3 do not. JPEG never does.
 */
export function hasAlphaChannel(bytes: Uint8Array): boolean {
  if (!looksLikePng(bytes)) return false;
  if (bytes.length < 26) return false;
  const colourType = bytes[25];
  return colourType === 4 || colourType === 6;
}

export function aspectRatio(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 0;
  return Math.max(width, height) / Math.min(width, height);
}

/** Display form used by the table: "2.17:1". */
export function formatAspect(width: number, height: number): string {
  return `${aspectRatio(width, height).toFixed(2)}:1`;
}
