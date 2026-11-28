import { describe, expect, it } from "vitest";
import { Canvas } from "@napi-rs/canvas";
import type { Ctx2D } from "../src/core/render/frames";
import {
  contrastRatio,
  scrimAlpha,
  targetRatio,
  applyTextScrim,
} from "../src/core/render/backgrounds/scrim";
import { luminance } from "../src/core/render/color";

describe("WCAG contrast math", () => {
  it("computes contrast ratio for identical colours as 1", () => {
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
    expect(contrastRatio("#000000", "#000000")).toBe(1);
  });

  it("computes max contrast for black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBe(21);
    expect(contrastRatio("#ffffff", "#000000")).toBe(21);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#7c6cf0", "#1b1b22")).toBe(
      contrastRatio("#1b1b22", "#7c6cf0"),
    );
  });

  it("computes relative luminance consistent with color.luminance", () => {
    // White on black ratio derived from luminance values.
    const lw = luminance("#ffffff");
    const lb = luminance("#000000");
    expect(contrastRatio("#ffffff", "#000000")).toBe((lw + 0.05) / (lb + 0.05));
  });
});

describe("target ratio by text class", () => {
  it("headline requires 3:1, body requires 4.5:1", () => {
    expect(targetRatio("headline")).toBe(3);
    expect(targetRatio("body")).toBe(4.5);
  });
});

describe("scrim alpha", () => {
  it("returns 0 when contrast already meets target", () => {
    // Black text on white already passes 4.5:1.
    expect(scrimAlpha("#000000", "#ffffff", 4.5)).toBe(0);
    expect(scrimAlpha("#ffffff", "#000000", 3)).toBe(0);
  });

  it("returns a positive alpha when contrast is below target", () => {
    // White text on mid-grey fails 4.5:1.
    const alpha = scrimAlpha("#ffffff", "#7f7f7f", 4.5);
    expect(alpha).toBeGreaterThan(0);
    expect(alpha).toBeLessThanOrEqual(1);
  });

  it("clamps to at most 1", () => {
    // Near-identical colours need a strong scrim; capped at 1.
    expect(scrimAlpha("#ffffff", "#ffffff", 4.5)).toBeLessThanOrEqual(1);
  });

  it("is deterministic", () => {
    expect(scrimAlpha("#ffffff", "#7f7f7f", 4.5)).toBe(
      scrimAlpha("#ffffff", "#7f7f7f", 4.5),
    );
  });
});

describe("applyTextScrim", () => {
  it("applies no scrim when contrast already passes", () => {
    const canvas = new Canvas(100, 100);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 100, 100);
    const result = applyTextScrim(ctx as unknown as Ctx2D, 100, 100, "#000000", "#ffffff", "body");
    expect(result.applied).toBe(false);
    expect(result.alpha).toBe(0);
  });

  it("applies a scrim and reaches the target ratio when needed", () => {
    const canvas = new Canvas(100, 100);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#7f7f7f";
    ctx.fillRect(0, 0, 100, 100);
    const result = applyTextScrim(ctx as unknown as Ctx2D, 100, 100, "#ffffff", "#7f7f7f", "body");
    expect(result.applied).toBe(true);
    expect(result.alpha).toBeGreaterThan(0);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("uses the headline threshold (3:1) for headline text", () => {
    const canvas = new Canvas(100, 100);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#7f7f7f";
    ctx.fillRect(0, 0, 100, 100);
    const head = applyTextScrim(ctx as unknown as Ctx2D, 100, 100, "#ffffff", "#7f7f7f", "headline");
    const body = applyTextScrim(ctx as unknown as Ctx2D, 100, 100, "#ffffff", "#7f7f7f", "body");
    // Headline needs less aggressive scrim than body.
    expect(head.alpha).toBeLessThanOrEqual(body.alpha);
  });
});

describe("colour contrast validation (P3)", () => {
  it("flags manual headline colour that fails 3:1 against background", () => {
    // White headline on light background fails 3:1
    const ratio = contrastRatio("#ffffff", "#f3f3f0");
    expect(ratio).toBeLessThan(3);
  });

  it("passes manual headline colour that meets 3:1 against background", () => {
    const ratio = contrastRatio("#000000", "#ffffff");
    expect(ratio).toBeGreaterThanOrEqual(3);
  });

  it("passes body text that meets 4.5:1 against background", () => {
    const ratio = contrastRatio("#000000", "#ffffff");
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });

  it("detects low-contrast accent on background", () => {
    const ratio = contrastRatio("#cccccc", "#f3f3f0");
    // Light grey on light grey is low contrast
    expect(ratio).toBeLessThan(3);
  });
});

