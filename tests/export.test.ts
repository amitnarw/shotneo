import { describe, expect, it } from "vitest";
import { unzipSync } from "fflate";
import { buildZip } from "../src/core/export/zip";
import { buildManifest, slotFilename } from "../src/core/export/manifest";
import type { ExportManifest } from "../src/core/export/manifest";
import type { ExportSize, ProjectFile } from "../src/core/schema/project";
import type { RenderedAsset } from "../src/core/render/set";
import type { Store } from "../src/core/specs/types";

// ---------------------------------------------------------------- fixtures

const APPLE_SIZES: ExportSize[] = [
  {
    id: "iphone-6.9",
    label: 'iPhone 6.9" — 1320×2868',
    width: 1320,
    height: 2868,
    section: 'iPhone 6.9" Display',
  },
  {
    id: "iphone-6.1",
    label: 'iPhone 6.1" — 1179×2556',
    width: 1179,
    height: 2556,
    section: 'iPhone 6.1" Display',
  },
];

const PLAY_SIZES: ExportSize[] = [
  {
    id: "play-phone",
    label: "Play phone — 1080×1920",
    width: 1080,
    height: 1920,
    section: "Phone screenshots",
  },
];

const HEADLINES = ["Own every task", "Watch it climb", "Set it once, forget"];

function project(store: Store, sizes: ExportSize[]): ProjectFile {
  return {
    version: 1,
    appName: "Bloom",
    store,
    template: { id: "minimal-01", name: "Air" },
    tone: "bold",
    seed: 7,
    generatedAt: "2026-11-28T12:00:00.000Z",
    sizes,
    content: {
      tone: "bold",
      source: "library",
      slots: HEADLINES.map((headline, index) => ({
        slot: index + 1,
        type: "app" as const,
        screenId: `screen-${index + 1}`,
        headline,
        subhead: null,
        layout: "hero" as const,
      })),
    },
  };
}

function asset(slot: number, size: ExportSize): RenderedAsset {
  return {
    slot,
    sizeId: size.id,
    width: size.width,
    height: size.height,
    filename: `${slot}-${size.id}.png`,
    blob: new Blob([`pixels for slot ${slot} at ${size.width}x${size.height}`]),
    bytes: 40,
    hasAlpha: false,
  };
}

function appleAssets(): RenderedAsset[] {
  const sizes = APPLE_SIZES;
  const out: RenderedAsset[] = [];
  for (let slot = 1; slot <= 3; slot++) {
    for (const size of sizes) out.push(asset(slot, size));
  }
  return out;
}

async function readZip(blob: Blob): Promise<Record<string, Uint8Array>> {
  return unzipSync(new Uint8Array(await blob.arrayBuffer()));
}

function json(entries: Record<string, Uint8Array>): ExportManifest {
  const bytes = entries["manifest.json"];
  if (!bytes) throw new Error("manifest.json missing");
  return JSON.parse(new TextDecoder().decode(bytes)) as ExportManifest;
}

function text(entries: Record<string, Uint8Array>): string {
  const bytes = entries["README.txt"];
  if (!bytes) throw new Error("README.txt missing");
  return new TextDecoder().decode(bytes);
}

// -------------------------------------------------------------------- tests

describe("slot filenames", () => {
  it("marks the hero and zero-pads the rest", () => {
    expect(slotFilename(1)).toBe("01-hero.png");
    expect(slotFilename(2)).toBe("02.png");
    expect(slotFilename(9)).toBe("09.png");
    expect(slotFilename(12)).toBe("12.png");
  });
});

describe("buildZip (Apple)", () => {
  it("produces exactly the documented tree", async () => {
    const zip = await buildZip(appleAssets(), project("apple", APPLE_SIZES));
    const names = Object.keys(await readZip(zip)).sort();

    expect(names).toEqual([
      "README.txt",
      "apple/1179x2556/01-hero.png",
      "apple/1179x2556/02.png",
      "apple/1179x2556/03.png",
      "apple/1320x2868/01-hero.png",
      "apple/1320x2868/02.png",
      "apple/1320x2868/03.png",
      "manifest.json",
    ]);
  });

  it("describes every file in manifest.json", async () => {
    const zip = await buildZip(appleAssets(), project("apple", APPLE_SIZES));
    const manifest = json(await readZip(zip));

    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.generatedAt).toBe("2026-11-28T12:00:00.000Z");
    expect(manifest.app.name).toBe("Bloom");
    expect(manifest.store).toBe("apple");
    expect(manifest.template).toEqual({ id: "minimal-01", name: "Air" });
    expect(manifest.sizes).toHaveLength(2);
    expect(manifest.sizes.every((s) => s.screenshots === 3)).toBe(true);
    expect(manifest.extras).toEqual([]);

    expect(manifest.assets).toHaveLength(6);
    // Sorted by path, so each folder lists its slots in order.
    expect(
      manifest.assets.filter((a) => a.file.startsWith("apple/1320x2868")).map((a) => a.slot),
    ).toEqual([1, 2, 3]);
    expect(
      manifest.assets.filter((a) => a.file.startsWith("apple/1179x2556")).map((a) => a.slot),
    ).toEqual([1, 2, 3]);
    expect(manifest.assets[0]?.file).toBe("apple/1179x2556/01-hero.png");
    expect(manifest.assets[0]?.headline).toBe("Own every task");
    expect(manifest.assets.every((a) => a.width === 1320 || a.width === 1179)).toBe(true);
  });

  it("writes a README that names the real console sections", async () => {
    const zip = await buildZip(appleAssets(), project("apple", APPLE_SIZES));
    const readme = text(await readZip(zip));

    expect(readme).toContain("SHOTWRIGHT EXPORT");
    expect(readme).toContain("App:  Bloom");
    expect(readme).toContain("APP STORE CONNECT");
    expect(readme).toContain("Media Manager");
    expect(readme).toContain('iPhone 6.9" Display');
    expect(readme).toContain('iPhone 6.1" Display');
    expect(readme).toContain("apple/1320x2868/");
    expect(readme).toContain("01-hero.png");
    expect(readme).not.toContain("GOOGLE PLAY");
  });

  it("is reproducible byte for byte", async () => {
    const first = new Uint8Array(
      await (await buildZip(appleAssets(), project("apple", APPLE_SIZES))).arrayBuffer(),
    );
    const second = new Uint8Array(
      await (await buildZip(appleAssets(), project("apple", APPLE_SIZES))).arrayBuffer(),
    );
    expect(first).toEqual(second);
  });

  it("refuses two screenshots that would collide on one path", async () => {
    const clash = [asset(1, APPLE_SIZES[0] as ExportSize), asset(1, APPLE_SIZES[0] as ExportSize)];
    await expect(buildZip(clash, project("apple", APPLE_SIZES))).rejects.toThrow(/map to/);
  });
});

describe("buildZip (Play)", () => {
  it("adds the feature graphic and a Play README", async () => {
    const assets = [1, 2, 3].map((slot) => asset(slot, PLAY_SIZES[0] as ExportSize));
    const zip = await buildZip(assets, project("play", PLAY_SIZES), {
      featureGraphic: {
        blob: new Blob(["banner"]),
        width: 1024,
        height: 500,
      },
    });
    const entries = await readZip(zip);
    const names = Object.keys(entries).sort();

    expect(names).toEqual([
      "README.txt",
      "manifest.json",
      "play/1080x1920/01-hero.png",
      "play/1080x1920/02.png",
      "play/1080x1920/03.png",
      "play/feature-graphic.png",
    ]);

    const manifest = json(entries);
    expect(manifest.extras).toEqual([
      { file: "play/feature-graphic.png", width: 1024, height: 500, section: "Feature graphic" },
    ]);

    const readme = text(entries);
    expect(readme).toContain("GOOGLE PLAY");
    expect(readme).toContain("Main store listing");
    expect(readme).toContain("Phone screenshots (2-8 images)");
    expect(readme).toContain("play/feature-graphic.png");
    expect(readme).toContain("1024x500");
    expect(readme).not.toContain("APP STORE CONNECT");
  });

  it("omits the feature graphic when none was rendered", async () => {
    const assets = [1, 2].map((slot) => asset(slot, PLAY_SIZES[0] as ExportSize));
    const manifest = buildManifest(assets, project("play", PLAY_SIZES));
    expect(manifest.extras).toEqual([]);
    expect(manifest.sizes[0]?.folder).toBe("play/1080x1920");
  });
});

describe("manifest budget", () => {
  it("reports one size row per folder, not per file", () => {
    const manifest = buildManifest(appleAssets(), project("apple", APPLE_SIZES));
    expect(manifest.sizes.map((s) => s.folder)).toEqual([
      "apple/1320x2868",
      "apple/1179x2556",
    ]);
    expect(manifest.sizes.reduce((sum, s) => sum + s.screenshots, 0)).toBe(6);
  });
});
