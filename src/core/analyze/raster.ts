/**
 * Small raster helpers shared by the analyzer.
 *
 * Deliberately plain: `Uint8ClampedArray` RGBA plus a normalised luminance plane.
 * That keeps every heuristic a pure function over numbers, which is the only reason
 * the analyzer can be unit-tested in Node without a canvas.
 */

export interface Raster {
  width: number;
  height: number;
  /** RGBA, row-major. */
  data: Uint8ClampedArray;
}

export interface Plane {
  width: number;
  height: number;
  /** 0..1, row-major. */
  value: Float32Array;
}

export function toPlane(raster: Raster): Plane {
  const { width, height, data } = raster;
  const value = new Float32Array(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    value[p] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }
  return { width, height, value };
}

export function pixel(plane: Plane, x: number, y: number): number {
  const xi = clampInt(x, 0, plane.width - 1);
  const yi = clampInt(y, 0, plane.height - 1);
  return plane.value[yi * plane.width + xi] ?? 0;
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Mean and standard deviation in one pass. */
export function stats(plane: Plane, rect?: Rect): { mean: number; std: number } {
  const box = rect ?? { x0: 0, y0: 0, x1: plane.width, y1: plane.height };
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = box.y0; y < box.y1; y++) {
    for (let x = box.x0; x < box.x1; x++) {
      const v = plane.value[y * plane.width + x] ?? 0;
      sum += v;
      sumSq += v * v;
      count++;
    }
  }
  if (count === 0) return { mean: 0, std: 0 };
  const mean = sum / count;
  return { mean, std: Math.sqrt(Math.max(0, sumSq / count - mean * mean)) };
}

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Rect in normalised coordinates, clamped to the image. */
export function rect(plane: Plane, x0: number, y0: number, x1: number, y1: number): Rect {
  return {
    x0: Math.max(0, Math.floor(x0 * plane.width)),
    y0: Math.max(0, Math.floor(y0 * plane.height)),
    x1: Math.min(plane.width, Math.ceil(x1 * plane.width)),
    y1: Math.min(plane.height, Math.ceil(y1 * plane.height)),
  };
}

/** Fraction of pixels whose gradient exceeds `level`. */
export function edgeDensity(plane: Plane, level: number, box?: Rect): number {
  const area = box ?? { x0: 0, y0: 0, x1: plane.width, y1: plane.height };
  let edges = 0;
  let count = 0;
  for (let y = area.y0; y < area.y1; y++) {
    for (let x = area.x0; x < area.x1; x++) {
      const dx = Math.abs(pixel(plane, x + 1, y) - pixel(plane, x - 1, y));
      const dy = Math.abs(pixel(plane, x, y + 1) - pixel(plane, x, y - 1));
      if (dx + dy > level) edges++;
      count++;
    }
  }
  return count === 0 ? 0 : edges / count;
}

/** Horizontal gradient energy per row — text and key rows light up. */
export function rowEnergy(plane: Plane): Float32Array {
  const out = new Float32Array(plane.height);
  for (let y = 0; y < plane.height; y++) {
    let sum = 0;
    for (let x = 1; x < plane.width; x++) {
      sum += Math.abs((plane.value[y * plane.width + x] ?? 0) - (plane.value[y * plane.width + x - 1] ?? 0));
    }
    out[y] = sum / Math.max(1, plane.width - 1);
  }
  return out;
}

/** Variance of a single row around its own mean. */
export function rowVariance(plane: Plane, y: number): number {
  const { width, value } = plane;
  let sum = 0;
  for (let x = 0; x < width; x++) sum += value[y * width + x] ?? 0;
  const mean = sum / width;
  let sq = 0;
  for (let x = 0; x < width; x++) {
    const d = (value[y * width + x] ?? 0) - mean;
    sq += d * d;
  }
  return sq / width;
}

/** Vertical gradient energy per column — chart bars and calendar grids. */
export function columnEnergy(plane: Plane): Float32Array {
  const out = new Float32Array(plane.width);
  for (let x = 0; x < plane.width; x++) {
    let sum = 0;
    for (let y = 1; y < plane.height; y++) {
      sum += Math.abs((plane.value[y * plane.width + x] ?? 0) - (plane.value[(y - 1) * plane.width + x] ?? 0));
    }
    out[x] = sum / Math.max(1, plane.height - 1);
  }
  return out;
}

/** Mean luminance per row, used for layout structure. */
export function rowMeans(plane: Plane): Float32Array {
  const out = new Float32Array(plane.height);
  for (let y = 0; y < plane.height; y++) {
    let sum = 0;
    for (let x = 0; x < plane.width; x++) sum += plane.value[y * plane.width + x] ?? 0;
    out[y] = sum / plane.width;
  }
  return out;
}

/** Mean luminance per column. */
export function columnMeans(plane: Plane): Float32Array {
  const out = new Float32Array(plane.width);
  for (let x = 0; x < plane.width; x++) {
    let sum = 0;
    for (let y = 0; y < plane.height; y++) sum += plane.value[y * plane.width + x] ?? 0;
    out[x] = sum / plane.height;
  }
  return out;
}

/** HSV saturation 0..1 from 0..255 channels. */
export function saturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

/** Mean per-channel variance across a region, normalised 0..1. */
export function colourVariance(raster: Raster, box?: Rect): number {
  const area = box ?? { x0: 0, y0: 0, x1: raster.width, y1: raster.height };
  const sums = [0, 0, 0];
  const sumsSq = [0, 0, 0];
  let count = 0;
  for (let y = area.y0; y < area.y1; y++) {
    for (let x = area.x0; x < area.x1; x++) {
      const i = (y * raster.width + x) * 4;
      for (let c = 0; c < 3; c++) {
        const v = (raster.data[i + c] ?? 0) / 255;
        sums[c] = (sums[c] ?? 0) + v;
        sumsSq[c] = (sumsSq[c] ?? 0) + v * v;
      }
      count++;
    }
  }
  if (count === 0) return 0;
  let total = 0;
  for (let c = 0; c < 3; c++) {
    const mean = (sums[c] ?? 0) / count;
    total += Math.max(0, (sumsSq[c] ?? 0) / count - mean * mean);
  }
  return total / 3;
}

export function cropRaster(raster: Raster, box: Rect): Raster {
  const width = Math.max(1, box.x1 - box.x0);
  const height = Math.max(1, box.y1 - box.y0);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const srcRow = (box.y0 + y) * raster.width;
    const dstRow = y * width;
    for (let x = 0; x < width; x++) {
      const si = (srcRow + box.x0 + x) * 4;
      const di = (dstRow + x) * 4;
      data[di] = raster.data[si] ?? 0;
      data[di + 1] = raster.data[si + 1] ?? 0;
      data[di + 2] = raster.data[si + 2] ?? 0;
      data[di + 3] = 255;
    }
  }
  return { width, height, data };
}

/**
 * Nearest-neighbour downscale to a fixed width. The browser normally hands us an
 * already-small raster; this exists for palette sampling and for fixtures.
 */
export function resizeRaster(raster: Raster, width: number): Raster {
  const height = Math.max(1, Math.round((raster.height * width) / raster.width));
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const sy = Math.min(raster.height - 1, Math.floor((y * raster.height) / height));
    for (let x = 0; x < width; x++) {
      const sx = Math.min(raster.width - 1, Math.floor((x * raster.width) / width));
      const si = (sy * raster.width + sx) * 4;
      const di = (y * width + x) * 4;
      data[di] = raster.data[si] ?? 0;
      data[di + 1] = raster.data[si + 1] ?? 0;
      data[di + 2] = raster.data[si + 2] ?? 0;
      data[di + 3] = 255;
    }
  }
  return { width, height, data };
}

/** Fraction of pixels in a region that are "saturated red". */
export function redShare(raster: Raster, box?: Rect): number {
  const area = box ?? { x0: 0, y0: 0, x1: raster.width, y1: raster.height };
  let red = 0;
  let count = 0;
  for (let y = area.y0; y < area.y1; y++) {
    for (let x = area.x0; x < area.x1; x++) {
      const i = (y * raster.width + x) * 4;
      const r = raster.data[i] ?? 0;
      const g = raster.data[i + 1] ?? 0;
      const b = raster.data[i + 2] ?? 0;
      if (isRed(r, g, b)) red++;
      count++;
    }
  }
  return count === 0 ? 0 : red / count;
}

export function isRed(r: number, g: number, b: number): boolean {
  if (r < 100 || r < g * 1.4 || r < b * 1.4) return false;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max > 0 && (max - min) / max > 0.55;
}
