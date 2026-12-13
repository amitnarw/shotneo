import { describe, expect, it } from "vitest";
import {
  APPLE_RULES,
  APPLE_SIZES,
  PLAY_FEATURE_GRAPHIC,
  PLAY_RULES,
  findSize,
  textAreaRatio,
  validateAsset,
  validateSet,
  validateTextArea,
} from "../src/core/specs";
import type { AssetMeta, Store } from "../src/core/specs";

const MB = 1024 * 1024;

function asset(
  store: Store,
  width: number,
  height: number,
  extra: Partial<AssetMeta> = {},
): AssetMeta {
  return { store, width, height, bytes: 200_000, hasAlpha: false, ...extra };
}

function codes(issues: { code: string }[]): string[] {
  return issues.map((i) => i.code);
}

describe("spec data", () => {
  it("exposes the required Dynamic Island medium class", () => {
    const medium = APPLE_SIZES.filter((s) => s.group === "apple.iphone.di-medium");
    expect(medium.map((s) => `${s.width}x${s.height}`)).toEqual(["1179x2556", "1206x2622"]);
    expect(APPLE_RULES.requiredGroups).toContain("apple.iphone.di-medium");
  });

  it("includes the iPhone Duo sizes", () => {
    expect(findSize("apple", 1398, 2034)?.group).toBe("apple.iphone.duo");
    expect(findSize("apple", 2007, 2853)?.group).toBe("apple.iphone.duo");
  });

  it("has a 1024x500 Play feature graphic", () => {
    expect(PLAY_FEATURE_GRAPHIC.width).toBe(1024);
    expect(PLAY_FEATURE_GRAPHIC.height).toBe(500);
  });
});

describe("Apple validation", () => {
  it("accepts a 1320x2868 screenshot", () => {
    expect(validateAsset(asset("apple", 1320, 2868))).toEqual([]);
  });

  it("accepts a legacy 1242x2688 screenshot", () => {
    expect(validateAsset(asset("apple", 1242, 2688))).toEqual([]);
  });

  it("rejects a size that is off by one pixel and names the nearest", () => {
    const issues = validateAsset(asset("apple", 1178, 2556));
    expect(codes(issues)).toContain("size");
    expect(issues[0]?.message).toContain("1179×2556");
  });

  it("accepts Face ID medium and landscape sizes from the current Apple spec", () => {
    expect(validateAsset(asset("apple", 1170, 2532))).toEqual([]);
    expect(validateAsset(asset("apple", 1125, 2436))).toEqual([]);
    expect(validateAsset(asset("apple", 1080, 2340))).toEqual([]);
    expect(validateAsset(asset("apple", 750, 1334))).toEqual([]);
    expect(validateAsset(asset("apple", 2868, 1320))).toEqual([]);
    expect(validateAsset(asset("apple", 2752, 2064))).toEqual([]);
    expect(findSize("apple", 1668, 2224)?.group).toBe("apple.ipad.10");
  });

  it("rejects transparency", () => {
    const issues = validateAsset(asset("apple", 1320, 2868, { hasAlpha: true }));
    expect(codes(issues)).toContain("alpha");
    expect(issues[0]?.severity).toBe("error");
  });

  it("warns when the required medium class is missing but the set is otherwise valid", () => {
    const result = validateSet([asset("apple", 1320, 2868)], "apple");
    expect(result.ok).toBe(true);
    expect(result.issues.map((i) => i.severity)).toContain("warning");
    expect(codes(result.issues)).toContain("required");
  });
});

describe("Play validation", () => {
  it("accepts a 1242x2688 phone screenshot", () => {
    expect(validateAsset(asset("play", 1242, 2688))).toEqual([]);
  });

  it("rejects a side below 320 px", () => {
    expect(codes(validateAsset(asset("play", 300, 600)))).toContain("size");
  });

  it("rejects a side above 3840 px", () => {
    expect(codes(validateAsset(asset("play", 4000, 7000)))).toContain("size");
  });

  it("rejects an aspect ratio above 2.3", () => {
    expect(codes(validateAsset(asset("play", 3840, 1200)))).toContain("aspect");
  });

  it("rejects a file over 8 MB", () => {
    expect(codes(validateAsset(asset("play", 1080, 1920, { bytes: 9 * MB })))).toContain("bytes");
  });

  it("requires at least two screenshots", () => {
    const result = validateSet([asset("play", 1080, 1920)], "play");
    expect(result.ok).toBe(false);
    expect(codes(result.issues)).toContain("count");
  });

  it("allows at most eight screenshots", () => {
    const nine = Array.from({ length: 9 }, () => asset("play", 1080, 1920));
    expect(codes(validateSet(nine, "play").issues)).toContain("count");
  });

  it("accepts a valid eight-screenshot set", () => {
    const eight = Array.from({ length: 8 }, () => asset("play", 1080, 1920));
    expect(validateSet(eight, "play").ok).toBe(true);
  });

  it("still allows transparency on Play phone screenshots", () => {
    expect(validateAsset(asset("play", 1080, 1920, { hasAlpha: true }))).toEqual([]);
  });

  it("rejects transparency on the feature graphic", () => {
    const issues = validateAsset(asset("play", 1024, 500, { hasAlpha: true }));
    expect(codes(issues)).toContain("alpha");
  });
});

describe("text area", () => {
  const canvas = { w: 1000, h: 2000 };

  it("computes the caption fraction", () => {
    expect(textAreaRatio([{ x: 0, y: 0, w: 1000, h: 200 }], canvas)).toBeCloseTo(0.1);
  });

  it("blocks 25% caption coverage on Play", () => {
    const issues = validateTextArea([{ x: 0, y: 0, w: 1000, h: 500 }], canvas, "play");
    expect(codes(issues)).toContain("textArea");
  });

  it("allows 25% caption coverage on iOS", () => {
    expect(validateTextArea([{ x: 0, y: 0, w: 1000, h: 500 }], canvas, "ios")).toEqual([]);
  });

  it("allows 10% caption coverage on Play", () => {
    expect(validateTextArea([{ x: 0, y: 0, w: 1000, h: 200 }], canvas, "play")).toEqual([]);
  });
});

describe("rules", () => {
  it("documents when the specs were last verified", () => {
    expect(APPLE_RULES.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(PLAY_RULES.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
