import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { buildPanels } from "../src/core/copy/select";
import { renderPanel } from "../src/core/render/panels";
import { themeFromPalette } from "../src/core/render/theme";
import { getFrame } from "../src/core/render/frames";
import type { Ctx2D } from "../src/core/render/frames";
import type { ContentSlot } from "../src/core/schema/content";
import type { PanelType } from "../src/core/schema/content";
import type { RenderSpec } from "../src/core/schema/template";
import { validatePanelTextArea } from "../src/core/specs/validate";

const W = 1320;
const H = 2868;
const PLAY_W = 1080;
const PLAY_H = 1920;
const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");
const frame = getFrame("generic-iphone");

// `app` panels are owned by the templates (rendered via `template.render`), not by
// `renderPanel`, so they are exercised by `tests/templates.test.ts` instead.
const renderableTypes: PanelType[] = [
  "statement",
  "feature",
  "stat",
  "proof",
  "compare",
  "cta",
];

function shot(): { width: number; height: number } {
  const canvas = createCanvas(660, 1432);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#15151c";
  ctx.fillRect(0, 0, 660, 1432);
  ctx.fillStyle = "#7c6cf0";
  ctx.fillRect(60, 200, 540, 300);
  return canvas as unknown as { width: number; height: number };
}

function buildPanel(type: PanelType): ContentSlot {
  const content = buildPanels({
    kinds: [type],
    screenIds: ["screen-1"],
    screenKinds: ["list"],
    tone: "bold",
    profile: "play",
    seed: 7,
  });
  return content.slots[0] as ContentSlot;
}

function renderPanelToData(
  panel: ContentSlot,
  width: number,
  height: number,
): {
  data: Uint8ClampedArray;
  captions: Array<{ x: number; y: number; w: number; h: number }>;
} {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D context");
  const captions: Array<{ x: number; y: number; w: number; h: number }> = [];

  const spec: RenderSpec = {
    width,
    height,
    profile: "play",
    headline: panel.headline,
    screenshot: shot(),
    palette,
    theme,
    seed: 7,
    frame,
    layout: "hero",
    captions,
  };

  renderPanel(ctx as unknown as Ctx2D, spec, panel, null);

  const data = ctx.getImageData(0, 0, width, height).data;
  return { data, captions };
}

function hasNonBackgroundPixel(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  bg: string,
): boolean {
  const r = Number.parseInt(bg.slice(1, 3), 16);
  const g = Number.parseInt(bg.slice(3, 5), 16);
  const b = Number.parseInt(bg.slice(5, 7), 16);
  // Scan a sparse grid; any pixel that differs from the background means ink.
  for (let y = 0; y < height; y += 17) {
    for (let x = 0; x < width; x += 23) {
      const i = (y * width + x) * 4;
      if (data[i] !== r || data[i + 1] !== g || data[i + 2] !== b) {
        return true;
      }
    }
  }
  return false;
}

function isFullyOpaque(data: Uint8ClampedArray): boolean {
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] !== 255) return false;
  }
  return true;
}

/**
 * Ink geometry for the U3 coverage assertion: the vertical span of pixels that
 * differ from the theme background, plus the vertical centre of mass of that ink.
 * Sampling keeps six 1320×2868 canvases cheap enough for the normal test run.
 */
function inkGeometry(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  bg: string,
): { span: number; centre: number } {
  const r = Number.parseInt(bg.slice(1, 3), 16);
  const g = Number.parseInt(bg.slice(3, 5), 16);
  const b = Number.parseInt(bg.slice(5, 7), 16);
  const yStep = Math.max(2, Math.floor(height / 300));
  const xStep = Math.max(2, Math.floor(width / 120));
  let first = height;
  let last = -1;
  let weighted = 0;
  let weight = 0;

  for (let y = 0; y < height; y += yStep) {
    let rowInk = 0;
    for (let x = 0; x < width; x += xStep) {
      const i = (y * width + x) * 4;
      if (
        Math.abs((data[i] ?? 0) - r) > 3 ||
        Math.abs((data[i + 1] ?? 0) - g) > 3 ||
        Math.abs((data[i + 2] ?? 0) - b) > 3
      ) {
        rowInk++;
      }
    }
    if (rowInk > 0) {
      first = Math.min(first, y);
      last = Math.max(last, y);
      weighted += y * rowInk;
      weight += rowInk;
    }
  }

  return {
    span: last < first ? 0 : (last - first) / height,
    centre: weight === 0 ? 0.5 : weighted / weight / height,
  };
}

describe("panel rendering", () => {
  for (const type of renderableTypes) {
    for (const [width, height] of [
      [W, H],
      [PLAY_W, PLAY_H],
    ] as [number, number][]) {
      it(`renders ${type} at ${width}×${height} with ink, no alpha, and within the Play text budget`, () => {
        const panel = buildPanel(type);
        const { data, captions } = renderPanelToData(panel, width, height);

        expect(hasNonBackgroundPixel(data, width, height, theme.bg), `${type} ${width}x${height} is blank`).toBe(true);
        expect(
          isFullyOpaque(data),
          `${type} ${width}x${height} has transparent pixels`,
        ).toBe(true);

        const result = validatePanelTextArea(panel, width, height, captions);
        expect(result.ratio).toBeLessThanOrEqual(0.2);
        expect(result.ok, `${type} ${width}x${height} exceeds the Play 20% text budget`).toBe(true);
      });
    }
  }
});

describe("panel artboard coverage", () => {
  for (const type of renderableTypes) {
    for (const [width, height] of [
      [W, H],
      [PLAY_W, PLAY_H],
    ] as [number, number][]) {
      it(`fills the canvas for ${type} at ${width}×${height}`, () => {
        const panel = buildPanel(type);
        const { data } = renderPanelToData(panel, width, height);
        const { span, centre } = inkGeometry(data, width, height, theme.bg);
        expect(
          span >= 0.55 || (centre >= 0.45 && centre <= 0.55),
          `${type} ${width}x${height}: ink span ${(span * 100).toFixed(1)}%, centre ${(centre * 100).toFixed(1)}%`,
        ).toBe(true);
      });
    }
  }
});
