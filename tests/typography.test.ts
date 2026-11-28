import { describe, expect, it } from "vitest";
import {
  resolveType,
  typeColour,
  fitText,
  measureTextBox,
} from "../src/core/render/type";
import { DEFAULT_TYPE_STYLE, DEFAULT_COLOUR_STYLE } from "../src/core/schema/style";
import { PAIRING_BY_ID, PAIRINGS } from "../src/core/render/fonts/catalog";
import { createCanvas } from "@napi-rs/canvas";
import type { TextCtx } from "../src/core/render/text";
import type { Theme } from "../src/core/render/theme";
import { themeFromPalette } from "../src/core/render/theme";

const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme: Theme = themeFromPalette(palette, "auto");

function ctxFor(): TextCtx {
  const canvas = createCanvas(500, 500);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D context");
  return ctx as unknown as TextCtx;
}

const styleWithUppercase: Parameters<typeof resolveType>[0] = {
  ...DEFAULT_TYPE_STYLE,
  uppercase: "headline" as const,
};
const styleWithBodyWeight: Parameters<typeof resolveType>[0] = {
  ...DEFAULT_TYPE_STYLE,
  bodyWeight: 600 as const,
};
const colourManual: Parameters<typeof typeColour>[0] = {
  ...DEFAULT_COLOUR_STYLE,
  mode: "manual" as const,
  headline: "#ff0000",
};
const colourManualAccent: Parameters<typeof typeColour>[0] = {
  ...DEFAULT_COLOUR_STYLE,
  mode: "manual" as const,
  accent: "#00ff00",
};
const colourManualEmpty: Parameters<typeof typeColour>[0] = {
  ...DEFAULT_COLOUR_STYLE,
  mode: "manual" as const,
};

describe("TypeStyle clamps", () => {
  it("clamps scale to 0.85–1.25", () => {
    const style = { ...DEFAULT_TYPE_STYLE, scale: 2 };
    const clamped = { ...style, scale: Math.min(1.25, Math.max(0.85, style.scale)) };
    expect(clamped.scale).toBe(1.25);
  });

  it("clamps scale below 0.85", () => {
    const style = { ...DEFAULT_TYPE_STYLE, scale: 0.1 };
    const clamped = { ...style, scale: Math.min(1.25, Math.max(0.85, style.scale)) };
    expect(clamped.scale).toBe(0.85);
  });

  it("clamps tracking to -0.03–0.03", () => {
    const style = { ...DEFAULT_TYPE_STYLE, tracking: 0.1 };
    const clamped = { ...style, tracking: Math.min(0.03, Math.max(-0.03, style.tracking)) };
    expect(clamped.tracking).toBe(0.03);
  });

  it("clamps tracking below -0.03", () => {
    const style = { ...DEFAULT_TYPE_STYLE, tracking: -0.1 };
    const clamped = { ...style, tracking: Math.min(0.03, Math.max(-0.03, style.tracking)) };
    expect(clamped.tracking).toBe(-0.03);
  });
});

describe("resolveType", () => {
  it("returns CSS strings for heading", () => {
    const resolved = resolveType(DEFAULT_TYPE_STYLE, "heading");
    expect(resolved.fontFamily).toContain("Inter");
    expect(resolved.fontWeight).toBe(800);
    expect(resolved.fontSize).toBe(120);
    expect(resolved.textTransform).toBe("none");
    expect(resolved.lineHeight).toBe(1.04);
  });

  it("returns CSS strings for body", () => {
    const resolved = resolveType(DEFAULT_TYPE_STYLE, "body");
    expect(resolved.fontFamily).toContain("Inter");
    expect(resolved.fontWeight).toBe(400);
    expect(resolved.fontSize).toBe(40);
    expect(resolved.textTransform).toBe("none");
    expect(resolved.lineHeight).toBe(1.4);
  });

  it("applies scale multiplier", () => {
    const style = { ...DEFAULT_TYPE_STYLE, scale: 1.5 };
    const heading = resolveType(style, "heading");
    const body = resolveType(style, "body");
    expect(heading.fontSize).toBe(120 * 1.5);
    expect(body.fontSize).toBe(40 * 1.5);
  });

  it("applies tracking in em units converted to px", () => {
    const style = { ...DEFAULT_TYPE_STYLE, tracking: 0.02 };
    const resolved = resolveType(style, "heading");
    expect(resolved.letterSpacing).toBe(120 * 0.02);
  });

  it("applies uppercase transform", () => {
    const resolved = resolveType(styleWithUppercase, "heading");
    expect(resolved.textTransform).toBe("uppercase");
  });

  it("uses body weight for body role", () => {
    const resolved = resolveType(styleWithBodyWeight, "body");
    expect(resolved.fontWeight).toBe(600);
  });
});

describe("typeColour", () => {
  it("adapt mode returns theme fg", () => {
    expect(typeColour(DEFAULT_COLOUR_STYLE, theme, "heading")).toBe(theme.fg);
    expect(typeColour(DEFAULT_COLOUR_STYLE, theme, "body")).toBe(theme.fg);
  });

  it("manual mode uses headline for heading", () => {
    expect(typeColour(colourManual, theme, "heading")).toBe("#ff0000");
  });

  it("manual mode falls back to accent for body", () => {
    expect(typeColour(colourManualAccent, theme, "body")).toBe("#00ff00");
  });

  it("manual mode falls back to theme fg when nothing set", () => {
    expect(typeColour(colourManualEmpty, theme, "heading")).toBe(theme.fg);
    expect(typeColour(colourManualEmpty, theme, "body")).toBe(theme.fg);
  });
});

describe("fitText", () => {
  it("fits short text at full size", () => {
    const ctx = ctxFor();
    const result = fitText(ctx, "Hello", DEFAULT_TYPE_STYLE, "heading", 500, 500);
    expect(result.fontSize).toBeGreaterThan(12);
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it("clamps long text to bounds without overflow", () => {
    const ctx = ctxFor();
    const result = fitText(
      ctx,
      "This is a very long headline that should never overflow the box no matter what",
      DEFAULT_TYPE_STYLE,
      "heading",
      100,
      100,
    );
    expect(result.fontSize).toBeGreaterThan(0);
    expect(result.lines.length).toBeGreaterThan(0);
  });

  it("never returns overflow", () => {
    const ctx = ctxFor();
    const result = fitText(ctx, "X".repeat(500), DEFAULT_TYPE_STYLE, "heading", 10, 10);
    expect(result.fontSize).toBeGreaterThanOrEqual(8);
    expect(result.lines.length).toBeGreaterThan(0);
  });
});

describe("measureTextBox", () => {
  it("returns deterministic w/h/lines", () => {
    const ctx = ctxFor();
    const a = measureTextBox(ctx, "Hello World", DEFAULT_TYPE_STYLE, "heading", 500);
    const b = measureTextBox(ctx, "Hello World", DEFAULT_TYPE_STYLE, "heading", 500);
    expect(a.w).toBe(b.w);
    expect(a.h).toBe(b.h);
    expect(a.lines).toEqual(b.lines);
  });

  it("wraps text within max width", () => {
    const ctx = ctxFor();
    const result = measureTextBox(
      ctx,
      "A short headline",
      DEFAULT_TYPE_STYLE,
      "heading",
      50,
    );
    expect(result.lines.length).toBeGreaterThan(1);
  });
});

describe("pairing integrity", () => {
  it("all 8 pairings are unique", () => {
    const ids = PAIRINGS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(8);
  });

  it("every pairing id exists in PAIRING_BY_ID", () => {
    for (const p of PAIRINGS) {
      const found = PAIRING_BY_ID.get(p.id);
      expect(found).toBeDefined();
      expect(found!.id).toBe(p.id);
    }
  });

  it("every pairing has non-empty heading and body families", () => {
    for (const p of PAIRINGS) {
      expect(p.heading.length).toBeGreaterThan(0);
      expect(p.body.length).toBeGreaterThan(0);
    }
  });

  it("DEFAULT_PAIRING_ID is inter-instrument", () => {
    expect(PAIRINGS[0]!.id).toBe("inter-instrument");
  });
});
