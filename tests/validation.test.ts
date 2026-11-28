import { describe, expect, it } from "vitest";
import {
  errorCount,
  needsAcknowledgement,
  validateExport,
  warningCount,
} from "../src/app/exportGate";
import type { RenderedAsset } from "../src/core/render/set";

function asset(overrides: Partial<RenderedAsset> = {}): RenderedAsset {
  return {
    slot: 1,
    sizeId: "iphone-6.9",
    width: 1320,
    height: 2868,
    filename: "01-hero.png",
    blob: new Blob(["pixels"]),
    bytes: 1024,
    hasAlpha: false,
    ...overrides,
  };
}

function appleSet(count = 3): RenderedAsset[] {
  return Array.from({ length: count }, (_, i) =>
    asset({ slot: i + 1, filename: `0${i + 1}-hero.png` }),
  );
}

describe("validateExport (Apple)", () => {
  it("passes a clean set", () => {
    const validation = validateExport({ assets: appleSet(), store: "apple" });
    expect(validation.ok).toBe(true);
    expect(errorCount(validation)).toBe(0);
    expect(needsAcknowledgement(validation)).toBe(false);
  });

  it("reports a transparent asset as an error with its filename", () => {
    const assets = appleSet();
    assets[1] = { ...assets[1]!, hasAlpha: true, filename: "02-hero.png" };

    const validation = validateExport({ assets, store: "apple" });
    expect(validation.ok).toBe(false);
    expect(needsAcknowledgement(validation)).toBe(true);

    const alpha = validation.issues.find((issue) => issue.code === "alpha");
    expect(alpha?.severity).toBe("error");
    expect(alpha?.assetId).toBe("02-hero.png");
    expect(alpha?.message).toMatch(/alpha channel/i);
  });

  it("counts screenshots per size folder, not per archive", () => {
    // Eight screens exported at two sizes is 16 files but 8 per console slot, which is
    // inside Apple's 3-10 limit. Counting the archive would reject this set.
    const assets = [
      ...Array.from({ length: 8 }, (_, i) =>
        asset({ slot: i + 1, filename: `0${i + 1}-hero.png` }),
      ),
      ...Array.from({ length: 8 }, (_, i) =>
        asset({
          slot: i + 1,
          filename: `0${i + 1}-hero.png`,
          sizeId: "iphone-6.1",
          width: 1179,
          height: 2556,
        }),
      ),
    ];
    const validation = validateExport({ assets, store: "apple" });
    expect(validation.issues.some((issue) => issue.code === "count")).toBe(false);
    expect(validation.ok).toBe(true);
  });

  it("still rejects too many screenshots in one size folder", () => {
    const assets = Array.from({ length: 11 }, (_, i) =>
      asset({ slot: (i % 10) + 1, filename: `${i}-shot.png` }),
    );
    const validation = validateExport({ assets, store: "apple" });
    expect(validation.ok).toBe(false);
    expect(validation.issues.find((issue) => issue.code === "count")?.message).toMatch(/at most 10/);
  });

  it("keeps a missing required size a warning, not a gate", () => {
    const validation = validateExport({ assets: appleSet(), store: "apple" });
    expect(validation.issues.some((issue) => issue.code === "required")).toBe(true);
    expect(warningCount(validation)).toBeGreaterThan(0);
    expect(needsAcknowledgement(validation)).toBe(false);
  });
});

describe("validateExport (Play)", () => {
  const playShot = (slot: number): RenderedAsset =>
    asset({
      slot,
      filename: `0${slot}-hero.png`,
      sizeId: "play-phone",
      width: 1080,
      height: 1920,
    });

  it("passes two clean screenshots", () => {
    const validation = validateExport({ assets: [playShot(1), playShot(2)], store: "play" });
    expect(validation.ok).toBe(true);
  });

  it("rejects an alpha feature graphic", () => {
    const validation = validateExport({
      assets: [playShot(1), playShot(2)],
      store: "play",
      featureGraphic: {
        id: "play/feature-graphic.png",
        width: 1024,
        height: 500,
        bytes: 2048,
        hasAlpha: true,
      },
    });

    expect(validation.ok).toBe(false);
    const issue = validation.issues.find((i) => i.code === "alpha");
    expect(issue?.assetId).toBe("play/feature-graphic.png");
    expect(issue?.message).toMatch(/feature graphic/i);
  });

  it("does not count the feature graphic as a screenshot", () => {
    const withFeature = validateExport({
      assets: [playShot(1), playShot(2)],
      store: "play",
      featureGraphic: {
        id: "play/feature-graphic.png",
        width: 1024,
        height: 500,
        bytes: 2048,
        hasAlpha: false,
      },
    });
    expect(withFeature.issues.some((issue) => issue.code === "count")).toBe(false);
  });
});
