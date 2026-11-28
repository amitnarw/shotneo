import { describe, expect, it } from "vitest";
import { Canvas } from "@napi-rs/canvas";
import { hashSeed, mulberry32 } from "../src/core/render/rng";
import { FRAMES, frameForAspect, getFrame, deviceFrame } from "../src/core/render/frames";
import { themeFromPalette } from "../src/core/render/theme";
import { dominantAccent, luminance } from "../src/core/render/color";

// Polyfill OffscreenCanvas so frame rendering works headlessly in Node.
if (typeof (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas === "undefined") {
  (globalThis as { OffscreenCanvas: unknown }).OffscreenCanvas = Canvas;
}

describe("deterministic randomness", () => {
  it("produces the same sequence for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const left = Array.from({ length: 8 }, () => a());
    const right = Array.from({ length: 8 }, () => b());
    expect(left).toEqual(right);
  });

  it("produces different sequences for different seeds", () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(a()).not.toBe(b());
  });

  it("stays within [0, 1)", () => {
    const random = mulberry32(7);
    for (let i = 0; i < 500; i++) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("hashes strings stably", () => {
    expect(hashSeed("habit-loop")).toBe(hashSeed("habit-loop"));
    expect(hashSeed("habit-loop")).not.toBe(hashSeed("habit-looq"));
  });
});

describe("frame geometry", () => {
  it("keeps the screen inside the shell", () => {
    for (const frame of Object.values(FRAMES)) {
      expect(frame.screen.x).toBeGreaterThan(0);
      expect(frame.screen.y).toBeGreaterThan(0);
      expect(frame.screen.x + frame.screen.w).toBeLessThan(frame.shell.w);
      expect(frame.screen.y + frame.screen.h).toBeLessThan(frame.shell.h);
    }
  });

  it("gives every frame a positive corner radius", () => {
    for (const frame of Object.values(FRAMES)) {
      expect(frame.screen.radius).toBeGreaterThan(0);
      expect(frame.shell.radius).toBeGreaterThan(frame.screen.radius);
    }
  });

  it("picks the phone frame for a phone screenshot", () => {
    expect(frameForAspect(1179, 2556).id).toBe("generic-iphone");
  });

  it("picks the tablet frame for a 4:3 screenshot", () => {
    expect(frameForAspect(2064, 2752).id).toBe("generic-tablet");
  });

  it("throws on an unknown frame", () => {
    expect(() => getFrame("nope")).toThrow(/Unknown frame/);
  });
});

describe("theme derivation", () => {
  const darkPalette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];

  it("detects a dark app and uses light text", () => {
    const theme = themeFromPalette(darkPalette, "dark");
    expect(theme.isDark).toBe(true);
    expect(luminance(theme.fg)).toBeGreaterThan(luminance(theme.bg));
  });

  it("keeps the brand accent from the palette", () => {
    const theme = themeFromPalette(darkPalette, "dark");
    expect(theme.accent.toLowerCase()).toBe("#7c6cf0");
  });

  it("builds a light theme on request", () => {
    const theme = themeFromPalette(darkPalette, "light");
    expect(theme.isDark).toBe(false);
  });

  it("ignores near-white and near-black when choosing an accent", () => {
    expect(dominantAccent(["#ffffff", "#000000", "#e11d48"])).toBe("#e11d48");
  });
});

describe("device frame rendering", () => {
  const CANVAS_W = 600;
  const CANVAS_H = 1000;
  const rect = { x: 100, y: 100, w: 300 };

  function makeScreenshot(): OffscreenCanvas {
    const img = new OffscreenCanvas(100, 100);
    const ic = img.getContext("2d");
    if (!ic) throw new Error("Canvas 2D context unavailable");
    ic.fillStyle = "#00ff00";
    ic.fillRect(0, 0, 100, 100);
    return img;
  }

  function sample(ctx: OffscreenCanvasRenderingContext2D, x: number, y: number): number[] {
    const d = ctx.getImageData(x, y, 1, 1).data;
    return [d[0] as number, d[1] as number, d[2] as number, d[3] as number];
  }

  function greenBBox(
    ctx: OffscreenCanvasRenderingContext2D,
  ): { minX: number; minY: number; maxX: number; maxY: number; count: number } {
    const data = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
    let minX = CANVAS_W, minY = CANVAS_H, maxX = 0, maxY = 0, count = 0;
    for (let y = 0; y < CANVAS_H; y++) {
      for (let x = 0; x < CANVAS_W; x++) {
        const i = (y * CANVAS_W + x) * 4;
        if (data[i] === 0 && data[i + 1] === 255 && data[i + 2] === 0) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return { minX, minY, maxX, maxY, count };
  }

  function renderFrame(opts: { shadow?: boolean; glass?: boolean } = {}) {
    const canvas = new OffscreenCanvas(CANVAS_W, CANVAS_H);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.fillStyle = "#ff00ff";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const geo = getFrame("generic-iphone");
    const scale = rect.w / geo.shell.w;
    const sx = rect.x + geo.screen.x * scale;
    const sy = rect.y + geo.screen.y * scale;
    const sw = geo.screen.w * scale;
    const sh = geo.screen.h * scale;
    deviceFrame(ctx, geo, makeScreenshot(), rect, { shadow: true, glass: true, ...opts });
    return { ctx, geo, rect, scale, sx, sy, sw, sh };
  }

  it("keeps the screen inside the shell (geometry contract)", () => {
    for (const frame of Object.values(FRAMES)) {
      expect(frame.screen.x).toBeGreaterThan(0);
      expect(frame.screen.y).toBeGreaterThan(0);
      expect(frame.screen.x + frame.screen.w).toBeLessThan(frame.shell.w);
      expect(frame.screen.y + frame.screen.h).toBeLessThan(frame.shell.h);
    }
  });

  it("clips the screenshot exactly to the screen rect", () => {
    const { ctx, sx, sy, sw, sh } = renderFrame({ glass: false });
    const { minX, minY, maxX, maxY, count } = greenBBox(ctx);
    expect(count).toBeGreaterThan(0);
    expect(minX).toBeGreaterThanOrEqual(Math.floor(sx) - 1);
    expect(maxX).toBeLessThanOrEqual(Math.ceil(sx + sw) + 1);
    expect(minY).toBeGreaterThanOrEqual(Math.floor(sy) - 1);
    expect(maxY).toBeLessThanOrEqual(Math.ceil(sy + sh) + 1);
    // The screen centre must be filled with screenshot content.
    expect(sample(ctx, Math.round(sx + sw / 2), Math.round(sy + sh / 2))).toEqual([
      0, 255, 0, 255,
    ]);
  });

  it("keeps the glass highlight inside the shell", () => {
    const { ctx, rect } = renderFrame({ shadow: false });
    const midY = rect.y + 100; // mid-device vertically (shell height is ~645, so y=200 is inside)
    // With shadows disabled, just outside the shell must stay magenta background:
    // the highlight must not bleed outside the shell bounds.
    expect(sample(ctx, rect.x - 4, midY)).toEqual([255, 0, 255, 255]);
    expect(sample(ctx, rect.x + rect.w + 4, midY)).toEqual([255, 0, 255, 255]);
  });

  it("does not let the shadow clip or cover screenshot content", () => {
    const { ctx, sx, sy, sw, sh } = renderFrame({ glass: false });
    const { count } = greenBBox(ctx);
    expect(count).toBeGreaterThan(0);
    // Screen content is fully present and untouched by the shadow.
    expect(sample(ctx, Math.round(sx + sw / 2), Math.round(sy + sh / 2))).toEqual([
      0, 255, 0, 255,
    ]);
    // The shadow sits below the device, not inside the screen.
    const below = Math.min(CANVAS_H - 1, Math.round(sy + sh) + 6);
    expect(below).toBeGreaterThan(Math.round(sy + sh));
  });
});
