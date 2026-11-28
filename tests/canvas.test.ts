import { describe, expect, it } from "vitest";
import { pngHasAlpha, readPngColourType } from "../src/core/render/canvas";

/** Build a minimal PNG header: signature + IHDR length/type + width/height + depth + colour type. */
function header(colourType: number): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  // IHDR length = 13
  bytes.set([0, 0, 0, 13], 8);
  // "IHDR"
  bytes.set([73, 72, 68, 82], 12);
  // width 1320, height 2868
  bytes.set([0, 0, 5, 40], 16);
  bytes.set([0, 0, 11, 52], 20);
  bytes[24] = 8; // bit depth
  bytes[25] = colourType;
  return bytes;
}

describe("PNG header", () => {
  it("reads a truecolour (no alpha) PNG", () => {
    expect(readPngColourType(header(2))).toBe(2);
    expect(pngHasAlpha(header(2))).toBe(false);
  });

  it("detects truecolour with alpha", () => {
    expect(pngHasAlpha(header(6))).toBe(true);
  });

  it("detects greyscale with alpha", () => {
    expect(pngHasAlpha(header(4))).toBe(true);
  });

  it("rejects a file that is not a PNG", () => {
    const notPng = new Uint8Array(33);
    expect(() => readPngColourType(notPng)).toThrow(/Not a PNG/);
  });

  it("rejects a truncated header", () => {
    expect(() => readPngColourType(header(2).slice(0, 10))).toThrow(/Truncated/);
  });
});
