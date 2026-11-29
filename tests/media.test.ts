import { describe, expect, it } from "vitest";
import { Canvas, createCanvas } from "@napi-rs/canvas";
import {
  MEDIA_MAX_BYTES,
  EMPTY_PANEL_MEDIA,
  defaultBackdrop,
  defaultCutout,
} from "../src/core/schema/media";
import {
  clearMediaDecodeCache,
  decodeMediaAssets,
  fitMediaSize,
  mediaDataUrlError,
  mediaFileError,
} from "../src/core/media/assets";
import { backdropRect, drawBackdrop, duotoneMap } from "../src/core/render/media/backdrop";
import { cutoutAnchorX, cutoutRect, drawCutout } from "../src/core/render/media/cutout";
import { previewTarget, resolvePanelMedia } from "../src/core/render/set";
import type { RenderTarget } from "../src/core/render/set";
import { TEMPLATES, getTemplate } from "../src/core/templates/registry";
import { themeFromPalette } from "../src/core/render/theme";
import { getFrame } from "../src/core/render/frames";
import type { Ctx2D } from "../src/core/render/frames";
import type { Drawable } from "../src/core/render/canvas";
import type { RenderSpec } from "../src/core/schema/template";
import type { PanelMedia } from "../src/core/schema/media";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

if (typeof (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas === "undefined") {
  (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = Canvas;
}

function drawable(width: number, height: number): Drawable {
  return { width, height };
}

describe("media upload validation", () => {
  it("accepts PNG, JPEG and WebP", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"]) {
      expect(mediaFileError({ name: `a.${type.split("/")[1]}`, type, size: 1024 })).toBeNull();
    }
  });

  it("rejects a file that is not an image", () => {
    const error = mediaFileError({ name: "notes.txt", type: "text/plain", size: 10 });
    expect(error).toMatch(/not an image/i);
  });

  it("rejects an image type the pipeline cannot decode", () => {
    const error = mediaFileError({ name: "sticker.gif", type: "image/gif", size: 10 });
    expect(error).toMatch(/PNG, JPEG or WebP/i);
  });

  it("rejects anything over 12 MB with a visible size", () => {
    const error = mediaFileError({
      name: "huge.jpg",
      type: "image/jpeg",
      size: MEDIA_MAX_BYTES + 1,
    });
    expect(error).toMatch(/12 MB or smaller/i);
    expect(error).toMatch(/huge\.jpg/);
  });

  it("caps the long edge at 2048 without upscaling", () => {
    expect(fitMediaSize(3000, 1500)).toEqual({ width: 2048, height: 1024 });
    expect(fitMediaSize(400, 300)).toEqual({ width: 400, height: 300 });
    expect(fitMediaSize(2048, 4096)).toEqual({ width: 1024, height: 2048 });
  });

  it("rejects non-embedded and oversized data URLs", () => {
    expect(mediaDataUrlError("https://example.com/photo.jpg")).toMatch(/embedded/i);
    expect(mediaDataUrlError("data:image/svg+xml;base64,AAAA")).toMatch(/embedded/i);
    const huge = `data:image/png;base64,${"A".repeat(12_000_100)}`;
    expect(mediaDataUrlError(huge)).toMatch(/limit is 12 MB/i);
  });

  it("skips assets that cannot be decoded instead of failing the render", async () => {
    clearMediaDecodeCache();
    // Node has no Image loader; the production browser path resolves null on a
    // broken asset for exactly the same reason.
    const map = await decodeMediaAssets([{ id: "broken", dataUrl: PNG }]);
    expect(map.size).toBe(0);
  });
});

describe("backdrop transform maths", () => {
  const image = drawable(1000, 1000);
  const base = defaultBackdrop("photo-1");

  it("cover fills the canvas and crops the overflow", () => {
    const rect = backdropRect(image, 200, 400, base);
    expect(rect.w).toBe(400);
    expect(rect.h).toBe(400);
    expect(rect.x).toBe(-100);
    expect(rect.y).toBe(0);
  });

  it("contain fits inside the canvas without cropping", () => {
    const rect = backdropRect(image, 200, 400, { ...base, fit: "contain" });
    expect(rect.w).toBe(200);
    expect(rect.h).toBe(200);
    expect(rect.x).toBe(0);
    expect(rect.y).toBe(100);
  });

  it("scale multiplies the fitted size", () => {
    const rect = backdropRect(image, 200, 400, { ...base, scale: 0.5 });
    expect(rect.w).toBe(200);
    expect(rect.h).toBe(200);
  });

  it("offsets are fractions of the canvas and move the centre", () => {
    const rect = backdropRect(image, 200, 400, {
      ...base,
      scale: 0.5,
      offsetX: 0.25,
      offsetY: -0.1,
    });
    expect(rect.cx).toBe(150);
    expect(rect.cy).toBe(160);
    expect(rect.x).toBe(50);
    expect(rect.y).toBe(60);
  });

  it("clamps rotation to the documented range", () => {
    expect(backdropRect(image, 200, 400, { ...base, rotate: 90 }).angle).toBeCloseTo(
      (15 * Math.PI) / 180,
    );
    expect(backdropRect(image, 200, 400, { ...base, rotate: -4 }).angle).toBeCloseTo(
      (-4 * Math.PI) / 180,
    );
  });

  it("renders a duotone map at no more than 1024 px wide", () => {
    const photo = createCanvas(1600, 1200);
    const ctx = photo.getContext("2d");
    ctx.fillStyle = "#888888";
    ctx.fillRect(0, 0, 1600, 1200);
    const map = duotoneMap("asset-duotone", photo as unknown as Drawable, "#101020", "#f0d0a0");
    expect(map).not.toBeNull();
    expect(map?.width).toBe(1024);
    expect(map?.height).toBe(768);
  });

  it("never leaves a transparent pixel, even rotated over a filled canvas", () => {
    const canvas = createCanvas(240, 360);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#222222";
    ctx.fillRect(0, 0, 240, 360);
    const photo = createCanvas(300, 200);
    const pctx = photo.getContext("2d");
    pctx.fillStyle = "#ff8844";
    pctx.fillRect(0, 0, 300, 200);
    drawBackdrop(
      ctx as unknown as Ctx2D,
      photo as unknown as Drawable,
      240,
      360,
      { ...base, rotate: 14, opacity: 0.6, scale: 1.4, duotone: ["#101020", "#ffe0b0"] },
    );
    const data = ctx.getImageData(0, 0, 240, 360).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] !== 255) throw new Error(`transparent pixel at ${(i - 3) / 4}`);
    }
  });
});

describe("cutout anchor maths", () => {
  const image = drawable(400, 800);
  const base = defaultCutout("cutout-1");

  it("anchors flush to each edge", () => {
    expect(cutoutAnchorX("left", 1000, 500)).toBe(0);
    expect(cutoutAnchorX("center", 1000, 500)).toBe(250);
    expect(cutoutAnchorX("right", 1000, 500)).toBe(500);
  });

  it("sizes from canvas width and preserves the image aspect", () => {
    const rect = cutoutRect(image, 1000, 2000, { ...base, width: 0.5, anchor: "left" });
    expect(rect.w).toBe(500);
    expect(rect.h).toBe(1000);
    expect(rect.x).toBe(0);
    // Bottom-anchored by default.
    expect(rect.y).toBe(1000);
  });

  it("offsetY shifts relative to the bottom edge", () => {
    const rect = cutoutRect(image, 1000, 2000, { ...base, width: 0.5, offsetY: -0.2 });
    expect(rect.y).toBe(600);
    expect(rect.cy).toBe(1100);
  });

  it("clamps width and rotation", () => {
    const rect = cutoutRect(image, 1000, 2000, { ...base, width: 3, rotate: 90 });
    expect(rect.w).toBe(1200);
    expect(rect.angle).toBeCloseTo((20 * Math.PI) / 180);
  });

  it("never leaves a transparent pixel over the composed canvas", () => {
    const canvas = createCanvas(400, 600);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#202030";
    ctx.fillRect(0, 0, 400, 600);

    const subject = createCanvas(200, 300);
    const sctx = subject.getContext("2d");
    sctx.clearRect(0, 0, 200, 300);
    sctx.fillStyle = "#66ddaa";
    sctx.beginPath();
    sctx.arc(100, 150, 90, 0, Math.PI * 2);
    sctx.fill();

    drawCutout(
      ctx as unknown as Ctx2D,
      subject as unknown as Drawable,
      400,
      600,
      { ...base, width: 0.5, rotate: 12, flip: true },
    );
    const data = ctx.getImageData(0, 0, 400, 600).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] !== 255) throw new Error(`transparent pixel at ${(i - 3) / 4}`);
    }
  });
});

describe("media plumbing", () => {
  it("returns null for a slot with no media", () => {
    expect(resolvePanelMedia(1, {}, new Map())).toBeNull();
    expect(
      resolvePanelMedia(1, { "1": EMPTY_PANEL_MEDIA }, new Map()),
    ).toBeNull();
  });

  it("carries the settings and asset map for the matching slot", () => {
    const assets = new Map<string, Drawable>([["photo-1", drawable(10, 10)]]);
    const media: PanelMedia = { ...EMPTY_PANEL_MEDIA, backdrop: defaultBackdrop("photo-1") };
    const resolved = resolvePanelMedia(2, { "2": media }, assets);
    expect(resolved?.settings).toBe(media);
    expect(resolved?.assets.get("photo-1")).toBeDefined();
    expect(resolvePanelMedia(1, { "2": media }, assets)).toBeNull();
  });

  it("previewTarget keeps the export profile and exact aspect", () => {
    const target: RenderTarget = {
      id: "iphone-6.9",
      label: "iPhone",
      width: 1320,
      height: 2868,
      profile: "ios",
    };
    const small = previewTarget(target, 420);
    expect(small.profile).toBe("ios");
    expect(small.width).toBe(420);
    expect(small.height).toBe(Math.round((420 * 2868) / 1320));
    expect(target.width).toBe(1320);
  });
});

const palettes = [
  ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"],
  ["#ffffff", "#f4f1ea", "#161514", "#c9b18a", "#8a8a8a"],
] as const;

function captionSpec(
  captions: Array<{ x: number; y: number; w: number; h: number }>,
  palette: string[],
): RenderSpec {
  const screenshot = createCanvas(660, 1432);
  const sctx = screenshot.getContext("2d");
  sctx.fillStyle = "#15151c";
  sctx.fillRect(0, 0, 660, 1432);
  return {
    width: 1080,
    height: 1920,
    profile: "play",
    headline: "Own every task",
    screenshot: screenshot as unknown as Drawable,
    palette,
    theme: themeFromPalette(palette, "auto"),
    seed: 7,
    frame: getFrame("generic-iphone"),
    captions,
  };
}

describe("P8 templates", () => {
  const ids = ["photo-01", "cutout-01"];

  it("registers both after the original twelve", () => {
    const order = TEMPLATES.map((t) => t.id);
    expect(order.slice(0, 12)).not.toContain("photo-01");
    expect(order.indexOf("photo-01")).toBeGreaterThan(11);
    expect(order.indexOf("cutout-01")).toBeGreaterThan(11);
    for (const id of ids) {
      const template = getTemplate(id);
      expect(template.scene).toBeDefined();
      expect(template.profiles).toContain("play");
    }
  });

  for (const id of ids) {
    it(`${id} reports caption boxes inside the Play 20% budget`, () => {
      for (const palette of palettes) {
        const captions: Array<{ x: number; y: number; w: number; h: number }> = [];
        const spec = captionSpec(captions, [...palette]);
        const canvas = createCanvas(spec.width, spec.height);
        getTemplate(id).render(canvas.getContext("2d") as unknown as Ctx2D, spec);
        expect(captions.length).toBeGreaterThan(0);
        const area = captions.reduce((sum, box) => sum + box.w * box.h, 0);
        expect(area / (spec.width * spec.height)).toBeLessThanOrEqual(0.2);
      }
    });
  }
});
