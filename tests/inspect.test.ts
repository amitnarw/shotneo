import { describe, expect, it } from "vitest";
import { aspectRatio, formatAspect, hasAlphaChannel, looksLikePng } from "../src/app/inspect";

/**
 * Header-level inspection.
 *
 * The important assertion is the one a pixel scan gets wrong: a PNG whose pixels are
 * all opaque still carries an alpha channel if its IHDR colour type is 6.
 */

function pngHeader(colourType: number, width = 1320, height = 2868): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13);
  bytes.set([73, 72, 68, 82], 12);
  view.setUint32(16, width);
  view.setUint32(20, height);
  bytes[24] = 8;
  bytes[25] = colourType;
  return bytes;
}

describe("hasAlphaChannel", () => {
  it("accepts the two colour types that carry alpha", () => {
    expect(hasAlphaChannel(pngHeader(6))).toBe(true);
    expect(hasAlphaChannel(pngHeader(4))).toBe(true);
  });

  it("rejects the colour types without alpha", () => {
    expect(hasAlphaChannel(pngHeader(2))).toBe(false);
    expect(hasAlphaChannel(pngHeader(0))).toBe(false);
    expect(hasAlphaChannel(pngHeader(3))).toBe(false);
  });

  it("does not decode pixels, so an opaque RGBA file is still flagged", () => {
    // Colour type 6 with no pixel data at all: exactly the case a scan would miss.
    const headerOnly = pngHeader(6);
    expect(headerOnly.length).toBe(33);
    expect(hasAlphaChannel(headerOnly)).toBe(true);
  });

  it("rejects truncated files and non-PNG bytes", () => {
    expect(hasAlphaChannel(new Uint8Array([137, 80]))).toBe(false);
    expect(hasAlphaChannel(new Uint8Array(33).fill(255))).toBe(false);
    expect(hasAlphaChannel(new Uint8Array())).toBe(false);
  });

  it("recognises the PNG signature", () => {
    expect(looksLikePng(pngHeader(2))).toBe(true);
    expect(looksLikePng(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(false);
  });
});

describe("aspect ratio", () => {
  it("always reports long side over short side", () => {
    expect(aspectRatio(1320, 2868)).toBeCloseTo(2.17, 2);
    expect(aspectRatio(2868, 1320)).toBeCloseTo(2.17, 2);
  });

  it("formats to two decimals for the table", () => {
    expect(formatAspect(1080, 1920)).toBe("1.78:1");
    expect(formatAspect(1024, 500)).toBe("2.05:1");
  });

  it("does not divide by zero", () => {
    expect(aspectRatio(0, 100)).toBe(0);
    expect(aspectRatio(100, 0)).toBe(0);
  });
});
