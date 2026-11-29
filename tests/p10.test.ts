import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { TEMPLATES, getTemplate } from "../src/core/templates/registry";
import { themeFromPalette } from "../src/core/render/theme";
import { getFrame } from "../src/core/render/frames";
import type { Ctx2D } from "../src/core/render/frames";
import type { Drawable } from "../src/core/render/canvas";
import type { RenderSpec } from "../src/core/schema/template";
import { panoramaSlice, drawPanoramaSlice } from "../src/core/render/media/panorama";
import { resolvePanorama } from "../src/core/render/set";
import { EMPTY_SET_FX } from "../src/core/schema/media";
import { parseProject } from "../src/core/project/io";
import { PROJECT_KIND, PROJECT_VERSION } from "../src/core/schema/project";

const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");

function spec(width: number, height: number, profile: "ios" | "play"): RenderSpec {
  const shot = createCanvas(660, 1432);
  const sctx = shot.getContext("2d");
  sctx.fillStyle = "#17171d";
  sctx.fillRect(0, 0, 660, 1432);
  sctx.fillStyle = "#8a78f2";
  sctx.fillRect(60, 160, 540, 240);
  return {
    width,
    height,
    profile,
    headline: "Keep every moment close",
    subhead: "A calmer way to save what matters",
    screenshot: shot as unknown as Drawable,
    palette,
    theme,
    seed: 20261129,
    frame: getFrame("generic-iphone"),
    captions: [],
  };
}

describe("P10 templates", () => {
  const ids = ["collage-01", "cards-01", "split-01", "burst-01", "panorama-01"];

  it("appends all five after the existing seventeen", () => {
    const order = TEMPLATES.map((template) => template.id);
    expect(order.slice(0, 17)).not.toContain("collage-01");
    expect(order.slice(17)).toEqual(ids);
    for (const id of ids) {
      const template = getTemplate(id);
      expect(template.scene).toBeDefined();
      expect(template.scene?.base(spec(1320, 2868, "ios"))).toMatch(/^#[0-9a-f]{6}$/i);
      expect(template.profiles).toEqual(["ios", "play"]);
    }
  });

  for (const id of ids) {
    it(`${id} renders opaque with measured captions inside the Play budget`, () => {
      for (const profile of ["ios", "play"] as const) {
        const input = spec(profile === "play" ? 1080 : 1320, profile === "play" ? 1920 : 2868, profile);
        const canvas = createCanvas(input.width, input.height);
        const ctx = canvas.getContext("2d") as unknown as Ctx2D;
        ctx.fillStyle = "#101014";
        ctx.fillRect(0, 0, input.width, input.height);
        getTemplate(id).render(ctx, input);
        expect(input.captions?.length).toBeGreaterThan(0);
        const area = (input.captions ?? []).reduce((sum, box) => sum + box.w * box.h, 0);
        expect(area / (input.width * input.height)).toBeLessThanOrEqual(0.2);

        const data = ctx.getImageData(0, 0, input.width, input.height).data;
        for (let i = 3; i < data.length; i += 4) {
          if (data[i] !== 255) throw new Error(`transparent pixel in ${id}`);
        }
      }
    });
  }
});

describe("seamless panorama slices", () => {
  for (const count of [1, 2, 3, 6]) {
    it(`tiles ${count} slice(s) across 0..1 with no gap`, () => {
      const slices = Array.from({ length: count }, (_, index) => panoramaSlice(index, count));
      expect(slices[0]?.start).toBe(0);
      expect(slices[count - 1]?.end).toBeCloseTo(1, 12);

      let covered = 0;
      for (let i = 0; i < count; i++) {
        const slice = slices[i];
        expect(slice?.index).toBe(i);
        expect(slice?.end).toBeGreaterThan(slice?.start ?? 0);
        covered += (slice?.end ?? 0) - (slice?.start ?? 0);
        if (i > 0) {
          expect(slice?.start).toBeCloseTo(slices[i - 1]?.end ?? 0, 12);
          // Interior panels overlap into both neighbours.
          expect(slice?.drawStart).toBeLessThan(slice?.start ?? 0);
          expect(slices[i - 1]?.drawEnd).toBeGreaterThan(slice?.start ?? 0);
        }
        if (i < count - 1) expect(slice?.drawEnd).toBeGreaterThan(slice?.end ?? 0);
        expect(slice?.x).toBeLessThanOrEqual(0);
        expect((slice?.x ?? 0) + (slice?.w ?? 0)).toBeGreaterThanOrEqual(1);
      }
      // Nominal ranges cover the asset exactly once (no gap, no double draw).
      expect(covered).toBeCloseTo(1, 12);
    });
  }

  it("draws every slice opaquely over a filled canvas", () => {
    const image = createCanvas(1200, 800);
    const ictx = image.getContext("2d");
    const gradient = ictx.createLinearGradient(0, 0, 1200, 0);
    gradient.addColorStop(0, "#101a44");
    gradient.addColorStop(0.5, "#c26a4a");
    gradient.addColorStop(1, "#f6e6b0");
    ictx.fillStyle = gradient;
    ictx.fillRect(0, 0, 1200, 800);

    for (let index = 0; index < 3; index++) {
      const canvas = createCanvas(300, 500);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#101014";
      ctx.fillRect(0, 0, 300, 500);
      expect(
        drawPanoramaSlice(ctx as unknown as Ctx2D, image as unknown as Drawable, 300, 500, index, 3),
      ).toBe(true);
      const data = ctx.getImageData(0, 0, 300, 500).data;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] !== 255) throw new Error(`transparent pixel in slice ${index}`);
      }
    }
  });

  it("stitches adjacent panels without a visible step", () => {
    const image = createCanvas(1200, 800);
    const ictx = image.getContext("2d");
    const gradient = ictx.createLinearGradient(0, 0, 1200, 0);
    gradient.addColorStop(0, "#0d1020");
    gradient.addColorStop(1, "#f0e2c0");
    ictx.fillStyle = gradient;
    ictx.fillRect(0, 0, 1200, 800);

    const panelW = 300;
    const panelH = 500;
    const stitched = createCanvas(panelW * 3, panelH);
    const sctx = stitched.getContext("2d");
    for (let index = 0; index < 3; index++) {
      const panel = createCanvas(panelW, panelH);
      const pctx = panel.getContext("2d");
      pctx.fillStyle = "#000000";
      pctx.fillRect(0, 0, panelW, panelH);
      drawPanoramaSlice(pctx as unknown as Ctx2D, image as unknown as Drawable, panelW, panelH, index, 3);
      sctx.drawImage(panel, index * panelW, 0);
    }

    for (let seam = 1; seam < 3; seam++) {
      const left = sctx.getImageData(seam * panelW - 1, panelH / 2, 1, 1).data;
      const right = sctx.getImageData(seam * panelW, panelH / 2, 1, 1).data;
      for (let channel = 0; channel < 3; channel++) {
        expect(Math.abs((left[channel] as number) - (right[channel] as number))).toBeLessThanOrEqual(4);
      }
    }
  });

  it("resolves a panorama only when seamless is on and the asset exists", () => {
    const image = { width: 10, height: 10 };
    const assets = new Map<string, Drawable>([["pano", image]]);
    expect(resolvePanorama(null, assets)).toBeNull();
    expect(resolvePanorama({ seamless: true, panoramaAssetId: null }, assets)).toBeNull();
    expect(resolvePanorama({ seamless: false, panoramaAssetId: "pano" }, assets)).toBeNull();
    expect(resolvePanorama({ seamless: true, panoramaAssetId: "missing" }, assets)).toBeNull();
    expect(resolvePanorama({ seamless: true, panoramaAssetId: "pano" }, assets)).toBe(image);
  });
});

describe("v5 → v6 seamless-set migration", () => {
  const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

  function v5(): Record<string, unknown> {
    return {
      kind: PROJECT_KIND,
      version: 5,
      appName: "Bloom",
      store: "apple",
      template: { id: "minimal-01", name: "Air" },
      tone: "bold",
      seed: 7,
      generatedAt: "2026-11-29T12:00:00.000Z",
      sizes: [
        { id: "iphone-6.9", label: "iPhone", width: 1320, height: 2868, section: "iPhone" },
      ],
      content: {
        tone: "bold",
        source: "user",
        slots: [
          {
            slot: 1,
            type: "app",
            screenId: "shot-1",
            headline: "Know your week",
            subhead: null,
            layout: "hero",
          },
        ],
      },
      screenshots: [{ id: "shot-1", name: "Today", width: 660, height: 1432, dataUrl: PNG }],
      palette,
      taste: null,
      background: null,
      logo: null,
      mediaAssets: [],
      panelMedia: {},
    };
  }

  it("defaults seamless off and no panorama", () => {
    const result = parseProject(JSON.stringify(v5()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.version).toBe(PROJECT_VERSION);
    expect(result.doc.setFx).toEqual(EMPTY_SET_FX);
  });

  it("round-trips a seamless setting and panorama asset id", () => {
    const doc = { ...v5(), version: PROJECT_VERSION, setFx: { seamless: true, panoramaAssetId: "pano" } };
    const result = parseProject(JSON.stringify(doc));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.setFx.seamless).toBe(true);
    expect(result.doc.setFx.panoramaAssetId).toBe("pano");
  });
});
