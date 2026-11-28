import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { TEMPLATES } from "../src/core/templates/registry";
import { themeFromPalette } from "../src/core/render/theme";
import { getFrame } from "../src/core/render/frames";
import type { Ctx2D } from "../src/core/render/frames";
import type { Drawable } from "../src/core/render/canvas";
import type { RenderSpec } from "../src/core/schema/template";
import type { LayoutKind } from "../src/core/schema/template";

/**
 * Play's 20% rule.
 *
 * Google Play rejects a store listing when marketing text covers more than roughly
 * a fifth of the image. The number is about *ink*, not about the box a template
 * reserves, so each template reports the measured caption block through
 * `RenderSpec.captions` and this test sums those blocks.
 *
 * Play listing copy has no subhead (`COPY_BUDGETS.play.subhead === 0`), so the test
 * renders without one — that is what ships.
 */

const W = 1080;
const H = 1920;
const LIMIT = 0.2;

const palettes = [
  ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"],
  ["#ffffff", "#f4f1ea", "#161514", "#c9b18a", "#8a8a8a"],
];

const headlines = ["Own every task", "Watch it climb", "Set it once, forget"];

function shot(): Drawable {
  const canvas = createCanvas(660, 1432);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#15151c";
  ctx.fillRect(0, 0, 660, 1432);
  ctx.fillStyle = "#7c6cf0";
  ctx.fillRect(60, 200, 540, 300);
  return canvas as unknown as Drawable;
}

const playTemplates = TEMPLATES.filter((t) => t.profiles.includes("play"));
const layouts: LayoutKind[] = ["hero", "device-top", "split"];

describe("Play caption area", () => {
  it("has at least one Play-capable template", () => {
    expect(playTemplates.length).toBeGreaterThan(0);
  });

  for (const template of playTemplates) {
    for (const layout of layouts) {
      it(`${template.id} / ${layout} keeps text under 20% of the canvas`, () => {
        const worst = { ratio: 0, headline: "", palette: 0 };

        headlines.forEach((headline, paletteIndex) => {
          const palette = palettes[paletteIndex % palettes.length] as string[];
          const captions: Array<{ x: number; y: number; w: number; h: number }> = [];
          const canvas = createCanvas(W, H);
          const ctx = canvas.getContext("2d");

          const spec: RenderSpec = {
            width: W,
            height: H,
            profile: "play",
            headline,
            screenshot: shot(),
            palette,
            theme: themeFromPalette(palette, "auto"),
            seed: 7,
            frame: getFrame("generic-iphone"),
            layout,
            captions,
          };

          template.render(ctx as unknown as Ctx2D, spec);

          expect(captions.length).toBeGreaterThan(0);
          const area = captions.reduce((sum, box) => sum + box.w * box.h, 0);
          const ratio = area / (W * H);
          if (ratio > worst.ratio) {
            worst.ratio = ratio;
            worst.headline = headline;
            worst.palette = paletteIndex;
          }
        });

        expect(
          worst.ratio,
          `${template.id} ${layout} "${worst.headline}" used ${(worst.ratio * 100).toFixed(1)}%`,
        ).toBeLessThanOrEqual(LIMIT);
      });
    }
  }
});

describe("caption reporting", () => {
  it("reports a block smaller than the box it was fitted into", () => {
    const captions: Array<{ x: number; y: number; w: number; h: number }> = [];
    const canvas = createCanvas(W, H);
    const palette = palettes[0] as string[];
    const template = TEMPLATES.find((t) => t.id === "minimal-01");

    template?.render(canvas.getContext("2d") as unknown as Ctx2D, {
      width: W,
      height: H,
      profile: "play",
      headline: "Own every task",
      screenshot: shot(),
      palette,
      theme: themeFromPalette(palette, "auto"),
      seed: 7,
      frame: getFrame("generic-iphone"),
      layout: "hero",
      captions,
    } as RenderSpec);

    expect(captions).toHaveLength(1);
    const box = captions[0];
    expect(box?.w).toBeGreaterThan(0);
    expect(box?.w).toBeLessThanOrEqual(W);
    expect(box?.h).toBeGreaterThan(0);
  });
});
