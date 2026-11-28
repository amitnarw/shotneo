import { describe, expect, it } from "vitest";
import { describe as describeScreen } from "../src/core/analyze/descriptors";
import { countRows } from "../src/core/analyze/descriptors";
import { cropBox, nominalInsets, refineInsets } from "../src/core/analyze/crop";
import { measureQuality, detectKeyboard, detectError } from "../src/core/analyze/gates";
import { deltaE, extractPalette, rgbToHex } from "../src/core/analyze/palette";
import { dHash, hamming } from "../src/core/analyze/phash";
import { rankScreens, usableScreens } from "../src/core/analyze/rank";
import { toPlane } from "../src/core/analyze/raster";
import type { Raster } from "../src/core/analyze/raster";
import type { ScreenAnalysis, ScreenDescriptor } from "../src/core/schema/analysis";
import type { ScreenKind } from "../src/core/schema/content";

// ---------------------------------------------------------------- raster helpers

function blank(width: number, height: number, fill = "#ffffff"): Raster {
  const [r, g, b] = parse(fill);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  }
  return { width, height, data };
}

function fillRect(
  raster: Raster,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
): void {
  const [r, g, b] = parse(colour);
  for (let y = Math.max(0, y0); y < Math.min(raster.height, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(raster.width, x1); x++) {
      const i = (y * raster.width + x) * 4;
      raster.data[i] = r;
      raster.data[i + 1] = g;
      raster.data[i + 2] = b;
    }
  }
}

function parse(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

const W = 256;
const H = 555;

/** Five stacked cards, the canonical list screen. */
function listRaster(): Raster {
  const raster = blank(W, H, "#101016");
  for (let i = 0; i < 5; i++) {
    const y = 60 + i * 90;
    fillRect(raster, 16, y, W - 16, y + 76, "#1c1c24");
    fillRect(raster, 28, y + 12, 48, y + 32, "#7c6cf0");
  }
  return raster;
}

/** A header, three KPI cards and four bars on a baseline. */
function chartRaster(): Raster {
  const raster = blank(W, H, "#ffffff");
  fillRect(raster, 24, 40, 150, 60, "#111118");
  for (let i = 0; i < 3; i++) {
    const x = 16 + i * 78;
    fillRect(raster, x, 100, x + 70, 170, "#f1f1f5");
    fillRect(raster, x + 12, 120, x + 48, 140, "#111118");
  }
  const heights = [60, 90, 130, 80];
  heights.forEach((height, index) => {
    const x = 40 + index * 48;
    fillRect(raster, x, 400 - height, x + 26, 400, "#c9c9d4");
  });
  return raster;
}

/** A keypad: six full-width key boundaries in the bottom third. */
function keyboardRaster(): Raster {
  const raster = blank(W, H, "#ffffff");
  fillRect(raster, 0, 370, W, H, "#d3d6db");
  for (let i = 0; i < 7; i++) {
    const y = 385 + i * 24;
    fillRect(raster, 8, y, W - 8, y + 2, "#ffffff");
  }
  return raster;
}

function emptyRaster(): Raster {
  const raster = blank(W, H, "#fbfbfd");
  fillRect(raster, 113, 260, 143, 290, "#e4e4ec");
  return raster;
}

function errorRaster(): Raster {
  const raster = blank(W, H, "#ffffff");
  fillRect(raster, 40, 120, 210, 260, "#e02424");
  return raster;
}

function ctaRaster(): Raster {
  const raster = blank(W, H, "#ffffff");
  fillRect(raster, 30, 350, 226, 410, "#7c6cf0");
  return raster;
}

// ---------------------------------------------------------------------- hashing

describe("dHash", () => {
  it("is all zeroes for a flat image and stable across calls", () => {
    const raster = blank(W, H);
    const hash = dHash(raster);
    expect(hash).toHaveLength(16);
    expect(hash).toBe("0000000000000000");
    expect(dHash(raster)).toBe(hash);
  });

  it("separates different layouts and matches identical ones", () => {
    const list = dHash(listRaster());
    const chart = dHash(chartRaster());
    expect(hamming(list, list)).toBe(0);
    expect(hamming(list, chart)).toBeGreaterThan(6);
  });

  it("refuses to compare hashes of different lengths", () => {
    expect(() => hamming("0000", "00")).toThrow();
  });
});

// --------------------------------------------------------------------- palette

describe("extractPalette", () => {
  it("reads a dark app as dark and a light one as light", () => {
    const dark = extractPalette(blank(W, H, "#101016"));
    expect(dark.isDark).toBe(true);
    expect(dark.palette[0]).toBe("#101016");

    const light = extractPalette(blank(W, H, "#fafafa"));
    expect(light.isDark).toBe(false);
    expect(light.palette[0]).toBe("#fafafa");
  });

  it("keeps the accent colour out of the chrome", () => {
    const raster = blank(W, H, "#ffffff");
    fillRect(raster, 20, 300, 236, 460, "#7c6cf0");
    const result = extractPalette(raster);
    expect(result.accent).toBe("#7c6cf0");
  });

  it("round-trips hex and measures colour distance", () => {
    expect(rgbToHex(124, 108, 240)).toBe("#7c6cf0");
    expect(deltaE("#7c6cf0", "#7c6cf0")).toBe(0);
    expect(deltaE("#000000", "#ffffff")).toBeGreaterThan(90);
  });
});

// ---------------------------------------------------------------------- gates

describe("quality gates", () => {
  it("flags an open keyboard", () => {
    expect(detectKeyboard(toPlane(keyboardRaster()))).toBe(true);
    expect(detectKeyboard(toPlane(listRaster()))).toBe(false);
  });

  it("flags a red alert block but not incidental brand colour", () => {
    expect(detectError(errorRaster())).toBe(true);
    expect(detectError(listRaster())).toBe(false);
  });

  it("distinguishes empty states from busy screens", () => {
    expect(measureQuality(emptyRaster()).isEmpty).toBe(true);
    expect(measureQuality(chartRaster()).isEmpty).toBe(false);
    expect(measureQuality(listRaster()).isEmpty).toBe(false);
  });

  it("does not call a keypad screen empty", () => {
    expect(measureQuality(keyboardRaster()).isEmpty).toBe(false);
  });

  it("reports luminance and contrast", () => {
    const light = measureQuality(blank(W, H, "#ffffff"));
    expect(light.luminance).toBeCloseTo(1, 2);
    expect(light.contrast).toBeCloseTo(0, 2);

    const split = blank(W, H, "#ffffff");
    fillRect(split, 0, 0, W / 2, H, "#000000");
    expect(measureQuality(split).contrast).toBeGreaterThan(0.4);
  });
});

// ---------------------------------------------------------------------- crop

describe("crop", () => {
  it("uses device proportions for the nominal inset", () => {
    expect(nominalInsets(2556)).toEqual({ top: 132, bottom: 102 });
    expect(nominalInsets(2400)).toEqual({ top: 124, bottom: 96 });
  });

  it("crops a plain status-bar strip", () => {
    const raster = blank(W, H, "#101016");
    fillRect(raster, 30, 8, 60, 14, "#8b8b96");
    const plane = toPlane(raster);
    const insets = refineInsets(plane, { top: 29, bottom: 22 });
    expect(insets.top).toBe(29);
    expect(cropBox(W, H, insets).y0).toBe(29);
  });

  it("does not crop a full-bleed header", () => {
    const raster = blank(W, H, "#ffffff");
    for (let x = 0; x < W; x += 16) fillRect(raster, x, 0, x + 8, 30, "#000000");
    const insets = refineInsets(toPlane(raster), { top: 29, bottom: 22 });
    expect(insets.top).toBe(0);
  });
});

// ------------------------------------------------------------------ structure

describe("layout features", () => {
  it("counts stacked cards", () => {
    const plane = toPlane(listRaster());
    const rows = countRows(
      (() => {
        const means = new Float32Array(plane.height);
        for (let y = 0; y < plane.height; y++) {
          let sum = 0;
          for (let x = 0; x < plane.width; x++) sum += plane.value[y * plane.width + x] ?? 0;
          means[y] = sum / plane.width;
        }
        return means;
      })(),
    );
    expect(rows).toBeGreaterThanOrEqual(4);
    expect(rows).toBeLessThanOrEqual(6);
  });

  it("classifies a chart and a list differently", () => {
    const chart = describeScreen(toPlane(chartRaster()), chartRaster(), measureQuality(chartRaster()), false);
    expect(chart.kind).toBe("chart");
    expect(chart.hasChart).toBe(true);

    const list = describeScreen(toPlane(listRaster()), listRaster(), measureQuality(listRaster()), true);
    expect(list.kind).toBe("list");
    expect(list.dominantTone).toBe("dark");
  });

  it("sees a paywall CTA", () => {
    const raster = ctaRaster();
    const descriptor = describeScreen(toPlane(raster), raster, measureQuality(raster), false);
    expect(descriptor.kind).toBe("paywall");
  });
});

// --------------------------------------------------------------------- ranking

function descriptor(kind: ScreenKind, overrides: Partial<ScreenDescriptor> = {}): ScreenDescriptor {
  return {
    kind,
    hasChart: kind === "chart",
    hasMap: kind === "map",
    hasPhoto: false,
    hasNumbers: false,
    rowCount: 5,
    dominantTone: "light",
    focal: "middle",
    summary: kind,
    ...overrides,
  };
}

function analysis(
  id: string,
  hash: string,
  kind: ScreenKind,
  overrides: Partial<ScreenAnalysis> = {},
): ScreenAnalysis {
  return {
    id,
    width: 1179,
    height: 2556,
    cropped: { top: 132, bottom: 102 },
    quality: {
      hasKeyboard: false,
      isEmpty: false,
      hasError: false,
      hasDebugBanner: false,
      hasSystemDialog: false,
      hasToast: false,
      hasPII: false,
      isSplashOrLogin: false,
      textHeavy: false,
      luminance: 0.8,
      contrast: 0.2,
    },
    palette: ["#ffffff"],
    isDark: false,
    richness: 0.5,
    hash,
    descriptors: descriptor(kind),
    score: 0,
    slot: null,
    reasons: [],
    ...overrides,
  };
}

describe("rankScreens", () => {
  it("excludes a keyboard screenshot and explains why", () => {
    const keyboard = analysis("kbd", "5555555555555555", "form", {
      quality: { ...analysis("x", "0", "form").quality, hasKeyboard: true },
    });
    const ranked = rankScreens([
      analysis("list", "0000000000000000", "list"),
      analysis("chart", "ffffffffffffffff", "chart"),
      keyboard,
    ]);

    const excluded = ranked.find((a) => a.id === "kbd");
    expect(excluded?.slot).toBeNull();
    expect(excluded?.reasons[0]).toMatch(/keyboard/i);
    expect(ranked.filter((a) => a.slot !== null)).toHaveLength(2);
  });

  it("always assigns confluent slots starting at 1", () => {
    const ranked = rankScreens([
      analysis("a", "0000000000000000", "list"),
      analysis("b", "ffffffffffffffff", "chart"),
      analysis("c", "0f0f0f0f0f0f0f0f", "map"),
    ]);
    const slots = ranked
      .filter((a) => a.slot !== null)
      .map((a) => a.slot)
      .sort((x, y) => (x ?? 0) - (y ?? 0));
    expect(slots).toEqual([1, 2, 3]);
    expect(usableScreens(ranked)).toHaveLength(3);
  });

  it("keeps the first two slots from the same kind", () => {
    const ranked = rankScreens([
      analysis("list1", "0000000000000000", "list"),
      analysis("list2", "00000000000000ff", "list"),
      analysis("chart", "ffffffffffffffff", "chart"),
    ]);
    const usable = usableScreens(ranked);
    expect(usable[0]?.descriptors.kind).not.toBe(usable[1]?.descriptors.kind);
  });

  it("drops a near duplicate", () => {
    const ranked = rankScreens([
      analysis("a", "0000000000000000", "list"),
      analysis("b", "0000000000000001", "list"),
      analysis("c", "ffffffffffffffff", "chart"),
    ]);
    const excluded = ranked.filter((a) => a.slot === null);
    expect(excluded).toHaveLength(1);
    expect(excluded[0]?.reasons.join(" ")).toMatch(/duplicate/i);
  });

  it("keeps the least problematic screen when everything is flagged", () => {
    const quality = { ...analysis("x", "0", "form").quality, hasKeyboard: true };
    const ranked = rankScreens([
      analysis("a", "0000000000000000", "form", { quality }),
      analysis("b", "ffffffffffffffff", "form", {
        quality: { ...quality, hasError: true },
      }),
    ]);
    expect(ranked.some((a) => a.slot === 1)).toBe(true);
    expect(ranked.find((a) => a.slot === 1)?.reasons.join(" ")).toMatch(/kept anyway/i);
  });

  it("prefers the richer screen for the hero", () => {
    const ranked = rankScreens([
      analysis("flat", "0000000000000000", "list", { richness: 0.1 }),
      analysis("rich", "ffffffffffffffff", "list", { richness: 0.9 }),
    ]);
    expect(usableScreens(ranked)[0]?.id).toBe("rich");
  });

  it("returns an empty array for no input", () => {
    expect(rankScreens([])).toEqual([]);
  });
});
