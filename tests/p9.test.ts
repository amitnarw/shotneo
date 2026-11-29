import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { drawFitted, emphasisRanges } from "../src/core/render/text";
import type { TextCtx } from "../src/core/render/text";
import type { TextFx } from "../src/core/schema/media";
import {
  EMPTY_PANEL_MEDIA,
  EMPTY_TEXT_FX,
  MEDIA_MAX_STICKERS,
  badgeVisible,
  clampStickers,
  defaultSticker,
  hasTextFx,
  normaliseTextFx,
} from "../src/core/schema/media";
import { themeFromPalette } from "../src/core/render/theme";
import { getFrame } from "../src/core/render/frames";
import type { Ctx2D } from "../src/core/render/frames";
import type { RenderSpec } from "../src/core/schema/template";
import type { Drawable } from "../src/core/render/canvas";
import { drawBadgeLayer, LAUREL_ASPECT, starCount } from "../src/core/render/badges";
import { STICKER_GLYPHS, drawStickerLayer } from "../src/core/render/media/stickers";
import { textFxFor } from "../src/core/render/text-fx";
import { contrastRatio, harmoniseGradient, hueDistance } from "../src/core/render/color";
import { parseProject } from "../src/core/project/io";
import { PROJECT_KIND, PROJECT_VERSION } from "../src/core/schema/project";
import { getTemplate } from "../src/core/templates/registry";

const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");

function canvas2d(width: number, height: number, bg = "#000000") {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  return { canvas, ctx };
}

function parse(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

interface CanvasLike {
  width: number;
  height: number;
  getContext(type: "2d"): {
    getImageData(
      x: number,
      y: number,
      w: number,
      h: number,
    ): { data: Uint8ClampedArray };
  };
}

function pixelAt(canvas: unknown, x: number, y: number): [number, number, number] {
  const c = canvas as CanvasLike;
  const data = c.getContext("2d").getImageData(Math.round(x), Math.round(y), 1, 1).data;
  return [data[0] as number, data[1] as number, data[2] as number];
}

function countNear(
  canvas: unknown,
  hex: string,
  tol = 10,
  region: { x0?: number; y0?: number; x1?: number; y1?: number } = {},
): number {
  const c = canvas as CanvasLike;
  const [r, g, b] = parse(hex);
  const x0 = region.x0 ?? 0;
  const y0 = region.y0 ?? 0;
  const x1 = region.x1 ?? c.width;
  const y1 = region.y1 ?? c.height;
  const data = c.getContext("2d").getImageData(x0, y0, x1 - x0, y1 - y0).data;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (
      Math.abs((data[i] as number) - r) <= tol &&
      Math.abs((data[i + 1] as number) - g) <= tol &&
      Math.abs((data[i + 2] as number) - b) <= tol
    ) {
      count++;
    }
  }
  return count;
}

function countNotNear(canvas: unknown, hex: string, tol = 10): number {
  const c = canvas as CanvasLike;
  return c.width * c.height - countNear(canvas, hex, tol);
}

function digest(data: Uint8ClampedArray): number {
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) {
    hash ^= data[i] as number;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function near(a: [number, number, number], hex: string, tol = 4): boolean {
  const [r, g, b] = parse(hex);
  return Math.abs(a[0] - r) <= tol && Math.abs(a[1] - g) <= tol && Math.abs(a[2] - b) <= tol;
}

const style = {
  family: "sans-serif",
  weight: 800,
  fontSize: 60,
  lineHeight: 1.1,
  align: "left" as const,
};

function fx(overrides: Partial<TextFx> = {}): TextFx {
  return { ...EMPTY_TEXT_FX, ...overrides };
}

describe("v4 → v5 migration", () => {
  const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

  function v4Doc() {
    return {
      kind: PROJECT_KIND,
      version: 4,
      appName: "Bloom",
      store: "apple",
      template: { id: "minimal-01", name: "Air" },
      tone: "bold",
      seed: 7,
      generatedAt: "2026-11-29T00:00:00.000Z",
      sizes: [{ id: "iphone-6.9", label: "iPhone", width: 1320, height: 2868, section: "iPhone" }],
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
      panelMedia: {
        "1": {
          backdrop: null,
          cutout: {
            assetId: "cutout-1",
            placement: "front",
            anchor: "center",
            width: 0.72,
            offsetY: 0,
            flip: false,
            rotate: 0,
            shadow: true,
          },
        },
      },
    };
  }

  it("defaults text treatments, stickers and badge to empty", () => {
    const result = parseProject(JSON.stringify(v4Doc()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.version).toBe(PROJECT_VERSION);
    const media = result.doc.panelMedia["1"];
    expect(media?.textFx).toEqual(EMPTY_TEXT_FX);
    expect(media?.stickers).toEqual([]);
    expect(media?.badge).toBeNull();
    // The P8 layers survive untouched.
    expect(media?.cutout?.placement).toBe("front");
  });

  it("round-trips a v5 panel with every treatment", () => {
    const doc = v4Doc();
    const treated = {
      ...doc,
      version: PROJECT_VERSION,
      panelMedia: {
        "1": {
          backdrop: null,
          cutout: null,
          textFx: fx({
            highlight: true,
            highlightColour: "#ffd166",
            radius: 0.4,
            outline: true,
            outlineColour: "#141018",
            outlineWidth: 8,
            gradient: ["#00e5ff", "#ff2d95"],
            emphasis: "week",
            emphasisColour: "#3cff8f",
            rotate: 8,
          }),
          stickers: [defaultSticker("star")],
          badge: {
            kind: "laurel",
            value: "12k",
            label: "reviews",
            position: "top-right",
            invert: true,
          },
        },
      },
    };
    const result = parseProject(JSON.stringify(treated));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.panelMedia["1"]?.textFx.emphasis).toBe("week");
    expect(result.doc.panelMedia["1"]?.textFx.gradient).toEqual(["#00e5ff", "#ff2d95"]);
    expect(result.doc.panelMedia["1"]?.stickers[0]?.glyph).toBe("star");
    expect(result.doc.panelMedia["1"]?.badge?.value).toBe("12k");
  });
});

describe("type treatments", () => {
  it("reports one highlight-capable box per wrapped line and paints a slab there", () => {
    const { canvas, ctx } = canvas2d(400, 400);
    let lineBoxes: Array<{ x: number; y: number; w: number; h: number }> = [];
    const result = drawFitted(
      ctx as unknown as Ctx2D,
      "alpha bravo charlie delta",
      style,
      { x: 20, y: 20, w: 240, h: 260 },
      {
        min: 20,
        max: 70,
        maxLines: 4,
        color: "#ffffff",
        fx: fx({ highlight: true, highlightColour: "#ffd166", radius: 0.4 }),
        onLines: (lines) => {
          lineBoxes = lines;
        },
      },
    );
    expect(lineBoxes.length).toBeGreaterThan(1);
    expect(lineBoxes).toHaveLength(result.lines.length);
    const padX = result.fontSize * 0.16;
    for (const box of lineBoxes) {
      const sample = pixelAt(canvas, box.x - padX * 0.5, box.y + box.h * 0.15);
      expect(near(sample, "#ffd166", 6), `line slab at ${JSON.stringify(box)}`).toBe(true);
    }
  });

  it("keeps the caption box as the text box, not the padded slab", () => {
    let plain: { w: number; h: number } | null = null;
    let highlighted: { w: number; h: number } | null = null;
    drawFitted(ctxOf(), "One crisp line", style, { x: 20, y: 20, w: 500, h: 200 }, {
      min: 20,
      max: 80,
      maxLines: 1,
      color: "#ffffff",
      onMeasure: (box) => {
        plain = box;
      },
    });
    drawFitted(ctxOf(), "One crisp line", style, { x: 20, y: 20, w: 500, h: 200 }, {
      min: 20,
      max: 80,
      maxLines: 1,
      color: "#ffffff",
      fx: fx({ highlight: true, highlightColour: "#ffd166" }),
      onMeasure: (box) => {
        highlighted = box;
      },
    });
    expect(highlighted).toEqual(plain);
  });

  it("strokes an outline under the glyph fill", () => {
    const { canvas, ctx } = canvas2d(700, 260);
    drawFitted(ctx as unknown as Ctx2D, "Outline", style, { x: 30, y: 40, w: 620, h: 180 }, {
      min: 40,
      max: 120,
      maxLines: 1,
      color: "#ffffff",
      fx: fx({ outline: true, outlineColour: "#ff2d95", outlineWidth: 8 }),
    });
    expect(countNear(canvas, "#ff2d95")).toBeGreaterThan(500);
    expect(countNear(canvas, "#ffffff")).toBeGreaterThan(500);
  });

  it("reaches both gradient stops across the ink block", () => {
    const { canvas, ctx } = canvas2d(800, 260);
    drawFitted(ctx as unknown as Ctx2D, "GRADIENT", { ...style, weight: 800 }, { x: 40, y: 40, w: 720, h: 180 }, {
      min: 60,
      max: 160,
      maxLines: 1,
      color: "#ffffff",
      fx: fx({ gradient: ["#6d28d9", "#a78bfa"] }),
    });
    expect(countNear(canvas, "#6d28d9", 14)).toBeGreaterThan(80);
    expect(countNear(canvas, "#a78bfa", 14)).toBeGreaterThan(80);
  });

  it("keeps a two-hue gradient in one family and leaves a single-hue pair alone", () => {
    const harmonised = harmoniseGradient(["#00e5ff", "#ff2d95"]);
    expect(hueDistance(harmonised[0], harmonised[1])).toBeLessThanOrEqual(40);
    expect(harmonised[0]).toBe("#00e5ff");
    expect(harmonised[1]).not.toBe("#ff2d95");
    const same = harmoniseGradient(["#6d28d9", "#a78bfa"]);
    expect(same).toEqual(["#6d28d9", "#a78bfa"]);
    // A white stop is a tint of the hue, not a second colour.
    expect(harmoniseGradient(["#ffffff", "#a78bfa"])).toEqual(["#ffffff", "#a78bfa"]);
    // A grey pair has no hue to harmonise, so it survives untouched.
    expect(harmoniseGradient(["#111111", "#dddddd"])).toEqual(["#111111", "#dddddd"]);
  });

  it("paints only the emphasis run in its own colour", () => {
    const { canvas, ctx } = canvas2d(760, 240);
    drawFitted(ctx as unknown as Ctx2D, "Hello world", style, { x: 30, y: 40, w: 700, h: 160 }, {
      min: 40,
      max: 130,
      maxLines: 1,
      color: "#ffffff",
      fx: fx({ emphasis: "world", emphasisColour: "#3cff8f" }),
    });
    expect(countNear(canvas, "#3cff8f")).toBeGreaterThan(80);
    expect(countNear(canvas, "#ffffff")).toBeGreaterThan(80);
  });

  it("changes the measured bounding box when rotated", () => {
    let flat: { w: number; h: number } | null = null;
    let tilted: { w: number; h: number } | null = null;
    drawFitted(ctxOf(), "Rotate me", style, { x: 50, y: 50, w: 600, h: 200 }, {
      min: 20,
      max: 90,
      maxLines: 1,
      color: "#ffffff",
      onMeasure: (box) => {
        flat = box;
      },
    });
    drawFitted(ctxOf(), "Rotate me", style, { x: 50, y: 50, w: 600, h: 200 }, {
      min: 20,
      max: 90,
      maxLines: 1,
      color: "#ffffff",
      fx: fx({ rotate: 12 }),
      onMeasure: (box) => {
        tilted = box;
      },
    });
    expect(flat && tilted).toBeTruthy();
    expect(tilted!.h).toBeGreaterThan(flat!.h);
  });

  it("is deterministic for the same inputs", () => {
    const render = () => {
      const { ctx } = canvas2d(600, 300);
      drawFitted(ctx as unknown as Ctx2D, "Same pixels", style, { x: 20, y: 30, w: 560, h: 200 }, {
        min: 30,
        max: 100,
        maxLines: 1,
        color: "#ffffff",
        fx: fx({
          highlight: true,
          highlightColour: "#ffd166",
          outline: true,
          outlineColour: "#141018",
          gradient: ["#00e5ff", "#ff2d95"],
          emphasis: "pixels",
          emphasisColour: "#3cff8f",
          rotate: 6,
        }),
      });
      return digest(ctx.getImageData(0, 0, 600, 300).data);
    };
    expect(render()).toBe(render());
  });

  it("normalises hostile values", () => {
    const hostile = normaliseTextFx({
      radius: 9,
      outlineWidth: 99,
      rotate: -400,
      highlightColour: "not-a-colour",
      gradient: ["#ffffff", "#000000"],
    });
    expect(hostile.radius).toBe(1);
    expect(hostile.outlineWidth).toBe(12);
    expect(hostile.rotate).toBe(-15);
    expect(hostile.highlightColour).toBeNull();
  });
});

function ctxOf(): TextCtx {
  const { ctx } = canvas2d(600, 300);
  return ctx as unknown as TextCtx;
}

describe("textFxFor", () => {
  it("returns null when the panel and the template have nothing to add", () => {
    const spec = specOf();
    expect(textFxFor(spec)).toBeNull();
  });

  it("uses template defaults only when the user has not set a treatment", () => {
    const spec = specOf();
    const defaults = textFxFor(spec, { highlight: true, highlightColour: "#ffe066" });
    expect(defaults?.highlight).toBe(true);
    // A requested colour is kept when legible and repaired when it is not.
    expect(defaults?.highlightColour).toMatch(/^#[0-9a-f]{6}$/i);
    expect(contrastRatio(defaults?.highlightColour ?? "#000000", spec.theme.fg)).toBeGreaterThanOrEqual(4.5);
    const user = textFxFor({ ...spec, textFx: fx({ outline: true }) }, { highlight: true });
    expect(user?.outline).toBe(true);
    expect(user?.highlight).toBe(false);
  });

  it("repairs a highlight and an outline that fail contrast", () => {
    const spec = specOf();
    const resolved = textFxFor({
      ...spec,
      textFx: fx({ highlight: true, highlightColour: "#fefefe", outline: true, outlineColour: "#eeeeee" }),
    });
    expect(contrastRatio(resolved?.highlightColour ?? "#000000", spec.theme.fg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(resolved?.outlineColour ?? "#000000", spec.theme.bg)).toBeGreaterThanOrEqual(3);
  });

  it("ignores a phrase or a whole line as emphasis", () => {
    expect(emphasisRanges("Track every bite", "every bite")).toEqual([]);
    expect(emphasisRanges("Track every bite", "Track every bite")).toEqual([]);
    expect(emphasisRanges("Track every bite", "every")).toEqual([[6, 11]]);
    expect(emphasisRanges("Category theory", "cat")).toEqual([]);
    expect(emphasisRanges("Calm, daily", "calm")).toEqual([[0, 4]]);
  });

  it("fills missing colours from the theme", () => {
    const spec = specOf();
    const resolved = textFxFor({ ...spec, textFx: fx({ highlight: true, outline: true }) });
    expect(resolved?.highlightColour).toMatch(/^#[0-9a-f]{6}$/i);
    expect(resolved?.outlineColour).toMatch(/^#[0-9a-f]{6}$/i);
  });
});

describe("stickers", () => {
  it("clamps a list to eight and bounds each field", () => {
    const many = Array.from({ length: 12 }, () => ({ ...defaultSticker("star"), x: 9, size: 4 }));
    const clamped = clampStickers(many);
    expect(clamped).toHaveLength(MEDIA_MAX_STICKERS);
    for (const sticker of clamped) {
      expect(sticker.x).toBe(1);
      expect(sticker.size).toBe(0.4);
    }
  });

  it("has 24 vector glyphs", () => {
    expect(STICKER_GLYPHS).toHaveLength(24);
    expect(new Set(STICKER_GLYPHS).size).toBe(24);
  });

  it("draws every glyph as visible paths", () => {
    for (const glyph of STICKER_GLYPHS) {
      const { canvas } = canvas2d(240, 240);
      const ctx = canvas.getContext("2d");
      const spec = {
        ...specOf(),
        width: 240,
        height: 240,
        stickers: [{ ...defaultSticker(glyph), x: 0.5, y: 0.5, size: 0.4, colour: "#ff8844" }],
      } as RenderSpec;
      expect(drawStickerLayer(ctx as unknown as Ctx2D, spec)).toBe(1);
      expect(countNear(canvas, "#000000", 2), `${glyph} drew nothing`).toBeLessThan(240 * 240);
    }
  });
});

describe("proof badge", () => {
  function badgeSpec(value: string, label: string): RenderSpec {
    return {
      ...specOf(),
      width: 1320,
      height: 2868,
      badge: { kind: "laurel", value, label, position: "top-left", invert: false },
    };
  }

  it("hides an empty badge and draws a filled one", () => {
    expect(badgeVisible(badgeSpec("", "reviews").badge)).toBe(false);
    expect(badgeVisible(badgeSpec("12k", "").badge)).toBe(false);
    const blank = canvas2d(1320, 300, "#ffffff");
    expect(drawBadgeLayer(blank.ctx as unknown as Ctx2D, badgeSpec("", "reviews"))).toBeNull();
    expect(countNotNear(blank.canvas, "#ffffff", 2)).toBe(0);

    const drawn = canvas2d(1320, 300, "#ffffff");
    const rect = drawBadgeLayer(drawn.ctx as unknown as Ctx2D, badgeSpec("12k", "reviews"));
    expect(rect).not.toBeNull();
    expect(countNotNear(drawn.canvas, "#ffffff", 2)).toBeGreaterThan(500);
  });

  it("clamps star counts to the row it can draw", () => {
    expect(starCount("5")).toBe(5);
    expect(starCount("9")).toBe(5);
    expect(starCount("0")).toBe(0);
    expect(starCount("not a number")).toBe(0);
  });

  it("keeps the laurel lockup at a fixed aspect ratio", () => {
    const drawn = canvas2d(1320, 300, "#ffffff");
    const rect = drawBadgeLayer(drawn.ctx as unknown as Ctx2D, badgeSpec("4.8", "sample rating"));
    expect(rect).not.toBeNull();
    if (!rect) return;
    expect(rect.w / rect.h).toBeCloseTo(LAUREL_ASPECT, 5);
  });
});

describe("captions with treatments", () => {
  it("keeps a Play panel under the 20% budget with typeFx on", () => {
    const captions: Array<{ x: number; y: number; w: number; h: number }> = [];
    const canvas = createCanvas(1080, 1920);
    const ctx = canvas.getContext("2d");
    const spec: RenderSpec = {
      ...specOf(),
      width: 1080,
      height: 1920,
      profile: "play",
      headline: "Learn a new language today",
      captions,
      textFx: fx({ highlight: true, highlightColour: "#ffe066", rotate: 4 }),
    } as RenderSpec;
    getTemplate("sticker-01").render(ctx as unknown as Ctx2D, spec);
    expect(captions.length).toBeGreaterThan(0);
    const area = captions.reduce((sum, box) => sum + box.w * box.h, 0);
    expect(area / (1080 * 1920)).toBeLessThanOrEqual(0.2);
  });
});

function specOf(): RenderSpec {
  const shot = createCanvas(660, 1432) as unknown as Drawable;
  return {
    width: 1320,
    height: 2868,
    profile: "ios",
    headline: "Know your week",
    screenshot: shot,
    palette,
    theme,
    seed: 7,
    frame: getFrame("generic-iphone"),
  };
}

// Type-level guard: the empty panel really has the P9 groups.
void (EMPTY_PANEL_MEDIA.textFx.highlight && hasTextFx(EMPTY_TEXT_FX));
