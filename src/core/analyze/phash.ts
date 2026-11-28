import { toPlane } from "./raster";
import type { Plane, Raster } from "./raster";

/**
 * dHash: 9×8 greyscale, one bit per horizontal neighbour comparison.
 *
 * Hamming distance is used both for duplicate detection and uniqueness scoring, so
 * the hash must be stable across the two downscale steps (256-wide analysis and
 * the 9×8 grid). Block averaging rather than point sampling keeps it stable.
 */

export function dHash(raster: Raster, plane: Plane = toPlane(raster)): string {
  const cells = new Float32Array(9 * 8);
  for (let gy = 0; gy < 8; gy++) {
    const y0 = Math.floor((gy * plane.height) / 8);
    const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * plane.height) / 8));
    for (let gx = 0; gx < 9; gx++) {
      const x0 = Math.floor((gx * plane.width) / 9);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * plane.width) / 9));
      let sum = 0;
      let count = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          sum += plane.value[y * plane.width + x] ?? 0;
          count++;
        }
      }
      cells[gy * 9 + gx] = count > 0 ? sum / count : 0;
    }
  }

  let bits = "";
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      const left = cells[gy * 9 + gx] ?? 0;
      const right = cells[gy * 9 + gx + 1] ?? 0;
      bits += left > right ? "1" : "0";
    }
  }

  let hex = "";
  for (let i = 0; i < 64; i += 4) {
    hex += Number.parseInt(bits.slice(i, i + 4).padEnd(4, "0"), 2).toString(16);
  }
  return hex;
}

export function hamming(a: string, b: string): number {
  if (a.length !== b.length) throw new Error("Hashes must be the same length");
  let distance = 0;
  for (let i = 0; i < a.length; i++) {
    let x = Number.parseInt(a[i] ?? "0", 16) ^ Number.parseInt(b[i] ?? "0", 16);
    while (x) {
      distance += x & 1;
      x >>= 1;
    }
  }
  return distance;
}
