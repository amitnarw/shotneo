import { Canvas, GlobalFonts, createCanvas, loadImage } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";
import { TEMPLATES } from "../src/core/templates/registry";
import { themeFromPalette } from "../src/core/render/theme";
import { getFrame } from "../src/core/render/frames";
import { drawSceneBackground } from "../src/core/render/backgrounds/scene";
import { PRESETS } from "../src/core/render/backgrounds/index";
import type { BackgroundSelection } from "../src/core/render/backgrounds/index";
import { drawLogo } from "../src/core/render/logo";
import { P7_BASELINE_PIXELS } from "./fixtures/background-baseline";
import type { Ctx2D } from "../src/core/render/frames";
import type { Drawable } from "../src/core/render/canvas";
import type { RenderSpec, TemplateMeta } from "../src/core/schema/template";

if (typeof (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas === "undefined") {
  (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = Canvas;
}

GlobalFonts.registerFromPath(
  "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff",
);

const W = 660;
const H = 1434;
const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");

function shot(): Drawable {
  const canvas = createCanvas(330, 716);
  const ctx = canvas.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 330, 716);
  g.addColorStop(0, "#15151c");
  g.addColorStop(1, "#2c2c36");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 330, 716);
  ctx.fillStyle = "#7c6cf0";
  ctx.fillRect(30, 100, 270, 150);
  ctx.fillStyle = "#f3f3f0";
  ctx.fillRect(30, 40, 150, 24);
  return canvas;
}

function spec(background: BackgroundSelection | null): RenderSpec {
  const screenshot = shot();
  return {
    width: W,
    height: H,
    profile: "ios",
    headline: "Build the streak",
    subhead: "Two taps a day, every day",
    screenshot,
    palette,
    theme,
    seed: 12345,
    frame: getFrame("generic-iphone"),
    background,
  };
}

async function render(
  template: TemplateMeta,
  background: BackgroundSelection | null,
  logo?: Drawable | null,
): Promise<Canvas> {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const s = spec(background);
  await drawSceneBackground(ctx as unknown as Ctx2D, s, template, s.screenshot);
  template.render(ctx as unknown as Ctx2D, s);
  if (logo) drawLogo(ctx as unknown as Ctx2D, { ...s, logo });
  return canvas;
}

async function hash(canvas: Canvas): Promise<string> {
  // Round-trip through PNG the same way the baselines were decoded, so colour
  // conversion and premultiplication are identical on both sides.
  const image = await loadImage(canvas.toBuffer("image/png"));
  const decoded = createCanvas(image.width, image.height);
  const ctx = decoded.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, decoded.width, decoded.height).data;
  let h = 0x811c9dc5 >>> 0;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i]!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

const gradient: BackgroundSelection = {
  presetId: "gradient-04",
  seed: 7,
  intensity: 0.5,
  overlays: [],
  adaptToPalette: false,
};

describe("scene background", () => {
  it("reproduces every template's pre-P7 pixels when no background is selected", async () => {
    // P8 added two templates after the baseline was recorded. They have no
    // pre-P7 pixels to preserve; every template that did must still match.
    const baselineIds = Object.keys(P7_BASELINE_PIXELS);
    expect(baselineIds.length).toBe(12);
    for (const template of TEMPLATES) {
      const expected = P7_BASELINE_PIXELS[template.id];
      if (expected === undefined) continue;
      const canvas = await render(template, null);
      expect((await hash(canvas)), `${template.id} drifted`).toBe(expected);
    }
  });

  it("draws nothing extra for an absent logo", async () => {
    for (const template of TEMPLATES) {
      const expected = P7_BASELINE_PIXELS[template.id];
      if (expected === undefined) continue;
      const absent = await hash(await render(template, null));
      expect(absent).toBe(expected);
    }
  });

  it("is deterministic for the same preset and seed", async () => {
    const template = TEMPLATES[0]!;
    const a = await hash(await render(template, gradient));
    const b = await hash(await render(template, { ...gradient }));
    expect(a).toBe(b);

    const c = await hash(await render(template, { ...gradient, seed: 8 }));
    expect(c).not.toBe(a);
  });

  it("fills the whole canvas opaquely for all presets through the scene helper", async () => {
    const template = TEMPLATES[0]!;
    const small = 64;
    for (const preset of PRESETS) {
      const canvas = createCanvas(small, small);
      const ctx = canvas.getContext("2d");
      const s: RenderSpec = {
        ...spec({ ...gradient, presetId: preset.id }),
        width: small,
        height: small,
        screenshot: undefined as unknown as Drawable,
      };
      await drawSceneBackground(ctx as unknown as Ctx2D, s, template);
      const data = ctx.getImageData(0, 0, small, small).data;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] !== 255) {
          throw new Error(`${preset.id} left a transparent pixel at ${(i - 3) / 4}`);
        }
      }
    }
    expect(PRESETS.length).toBe(79);
  });

  it("falls back to the template backdrop for an unknown preset id", async () => {
    const template = TEMPLATES[0]!;
    const canvas = await render(template, { ...gradient, presetId: "not-a-preset" });
    expect(await hash(canvas)).toBe(P7_BASELINE_PIXELS[template.id]);
  });

  it("draws the logo top-left, 6% max height, without distortion", () => {
    const canvas = createCanvas(1320, 2868);
    const ctx = canvas.getContext("2d");
    const logo = new Canvas(200, 100);
    const logoCtx = logo.getContext("2d");
    logoCtx.fillStyle = "#ff0000";
    logoCtx.fillRect(0, 0, 200, 100);

    const rect = drawLogo(ctx as unknown as Ctx2D, { ...spec(null), logo });
    expect(rect).not.toBeNull();
    if (!rect) return;
    expect(rect.h).toBeLessThanOrEqual(2868 * 0.06 + 0.001);
    expect(rect.w / rect.h).toBeCloseTo(2, 5);
    expect(rect.x).toBeLessThan(200);
    expect(rect.y).toBeLessThan(200);
  });
});
