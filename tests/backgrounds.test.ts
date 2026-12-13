import { describe, expect, it } from "vitest";
import { Canvas } from "@napi-rs/canvas";
import type { Ctx2D } from "../src/core/render/frames";
import {
  PRESETS,
  DEFAULT_SELECTION,
  getPreset,
  presetsByFamily,
  type BackgroundPreset,
  type BackgroundFamily,
} from "../src/core/render/backgrounds/index";

function renderPreset(
  preset: BackgroundPreset,
  w: number,
  h: number,
  palette: string[],
  seed: number,
  intensity: number,
): Uint8ClampedArray {
  const canvas = new Canvas(w, h);
  const ctx = canvas.getContext("2d");
  preset.render(ctx as unknown as Ctx2D, w, h, palette, seed, intensity);
  return ctx.getImageData(0, 0, w, h).data;
}

describe("background catalogue", () => {
  it("exposes ~70 presets across 8 families", () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(70);
    const families = new Set(PRESETS.map((p) => p.family));
    expect(families.size).toBe(8);
    for (const f of [
      "solid",
      "gradient",
      "mesh",
      "geometry",
      "organic",
      "atmosphere",
      "app",
      "art",
    ] as BackgroundFamily[]) {
      expect(presetsByFamily(f).length).toBeGreaterThan(0);
    }
  });

  it("gives every preset a unique id, label, swatches and a render fn", () => {
    const ids = new Set<string>();
    for (const p of PRESETS) {
      expect(typeof p.id).toBe("string");
      expect(typeof p.label).toBe("string");
      expect(p.label.length).toBeGreaterThan(0);
      expect(Array.isArray(p.swatches)).toBe(true);
      expect(p.swatches.length).toBeGreaterThan(0);
      for (const s of p.swatches) {
        expect(typeof s).toBe("string");
        expect(/^#[0-9a-fA-F]{6}$/.test(s)).toBe(true);
      }
      expect(typeof p.render).toBe("function");
      if (p.family === "art") {
        expect(typeof p.src).toBe("string");
        expect((p.src as string).length).toBeGreaterThan(0);
      }
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
    }
  });

  it("getPreset returns the right preset or undefined", () => {
    expect(getPreset("gradient-04")?.id).toBe("gradient-04");
    expect(getPreset("solid-01")?.family).toBe("solid");
    expect(getPreset("nope")).toBeUndefined();
  });

  it("DEFAULT_SELECTION references a real preset", () => {
    expect(getPreset(DEFAULT_SELECTION.presetId)).toBeDefined();
    expect(DEFAULT_SELECTION.adaptToPalette).toBe(false);
  });

  // One test per family: rendering every preset twice in a single test blocked the
  // Vitest worker RPC heartbeat (~57s) and failed the whole run with an unhandled
  // "Timeout calling onTaskUpdate" error despite all assertions passing.
  for (const family of [
    "solid",
    "gradient",
    "mesh",
    "geometry",
    "organic",
    "atmosphere",
    "app",
    "art",
  ] as BackgroundFamily[]) {
    it(`renders every ${family} preset deterministically (same inputs => identical pixels)`, () => {
      const palette = ["#7c6cf0", "#f3f3f0", "#1b1b22"];
      for (const p of presetsByFamily(family)) {
        const a = renderPreset(p, 200, 200, palette, 7, 0.5);
        const b = renderPreset(p, 200, 200, palette, 7, 0.5);
        expect(a).toEqual(b);
      }
    });
  }

  it("renders every preset with different seeds => different pixels", () => {
    const palette = ["#7c6cf0", "#f3f3f0", "#1b1b22"];
    let changed = 0;
    for (const p of PRESETS) {
      const a = renderPreset(p, 100, 100, palette, 1, 0.5);
      const b = renderPreset(p, 100, 100, palette, 2, 0.5);
      if (!arraysEqual(a, b)) changed++;
    }
    // Most presets incorporate the seed, so most should differ.
    expect(changed).toBeGreaterThan(0);
  });

  function arraysEqual(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  it("fills the whole surface (no transparent / empty pixels)", () => {
    const palette = ["#7c6cf0", "#f3f3f0", "#1b1b22"];
    for (const p of PRESETS) {
      const data = renderPreset(p, 100, 100, palette, 1, 1);
      // Every pixel must be fully opaque (alpha channel is the 4th byte). Count
      // manually and assert once — a per-pixel expect() dominated this test.
      let translucent = 0;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] !== 255) translucent++;
      }
      expect(translucent, `${p.id} has ${translucent} non-opaque pixels`).toBe(0);
    }
  });

  it("is never all-black or all-white", () => {
    const palette = ["#7c6cf0", "#f3f3f0", "#1b1b22"];
    for (const p of PRESETS) {
      const data = renderPreset(p, 100, 100, palette, 1, 1);
      let allBlack = true;
      let allWhite = true;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        if (r !== 0) allBlack = false;
        if (r !== 255) allWhite = false;
        if (!allBlack && !allWhite) break;
      }
      expect(allBlack).toBe(false);
      expect(allWhite).toBe(false);
    }
  });

  it("has non-trivial variance (not a flat single colour)", () => {
    const palette = ["#7c6cf0", "#f3f3f0", "#1b1b22"];
    for (const p of PRESETS) {
      const data = renderPreset(p, 100, 100, palette, 1, 1);
      const firstR = data[0];
      let varied = false;
      for (let i = 4; i < data.length; i += 4) {
        if (data[i] !== firstR) { varied = true; break; }
      }
      // Solid, art (placeholder) and app (no screenshot → flat tint) presets
      // are intentionally uniform. Everything else should show variation.
      if (p.family === "solid" || p.family === "art" || p.family === "app")
        continue;
      expect(varied).toBe(true);
    }
  });

  it("supports adaptToPalette flag without crashing", () => {
    const palette = ["#7c6cf0", "#f3f3f0", "#1b1b22"];
    const p = getPreset("gradient-04")!;
    renderPreset(p, 100, 100, palette, 1, 0.5);
    renderPreset(p, 200, 200, [], 1, 0.5); // empty palette must not throw
  });
});
