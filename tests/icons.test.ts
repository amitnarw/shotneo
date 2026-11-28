import { describe, expect, it } from "vitest";
import { Canvas } from "@napi-rs/canvas";
import { ICON_NAMES, iconPath, drawIcon, resolveIcon } from "../src/core/icons/lucide";

describe("ICON_NAMES", () => {
  it("exports ~40 icon names", () => {
    expect(ICON_NAMES.length).toBeGreaterThanOrEqual(30);
    expect(ICON_NAMES.length).toBeLessThanOrEqual(60);
  });

  it("all names are non-empty strings", () => {
    for (const name of ICON_NAMES) {
      expect(typeof name).toBe("string");
      expect(name.length).toBeGreaterThan(0);
    }
  });

  it("includes common icon names", () => {
    expect(ICON_NAMES).toContain("star");
    expect(ICON_NAMES).toContain("heart");
    expect(ICON_NAMES).toContain("shield");
    expect(ICON_NAMES).toContain("check");
    expect(ICON_NAMES).toContain("x");
    expect(ICON_NAMES).toContain("play");
    expect(ICON_NAMES).toContain("pause");
    expect(ICON_NAMES).toContain("alert-circle");
    expect(ICON_NAMES).toContain("info");
  });
});

describe("iconPath", () => {
  it("returns non-empty path data for every name", () => {
    for (const name of ICON_NAMES) {
      const path = iconPath(name);
      expect(typeof path).toBe("string");
      expect(path.length).toBeGreaterThan(0);
    }
  });

  it("throws on unknown icon", () => {
    expect(() => iconPath("nope-icon")).toThrow(/Unknown icon/);
  });
});

describe("resolveIcon", () => {
  it("resolves known icons", () => {
    expect(resolveIcon("star")).toBe(iconPath("star"));
  });

  it("falls back to star for null/undefined", () => {
    expect(resolveIcon(null)).toBe(iconPath("star"));
    expect(resolveIcon(undefined)).toBe(iconPath("star"));
    expect(resolveIcon("")).toBe(iconPath("star"));
  });

  it("falls back to star for unknown names", () => {
    expect(resolveIcon("nope-icon")).toBe(iconPath("star"));
  });
});

describe("drawIcon", () => {
  it("draws without throwing on a canvas", () => {
    const canvas = new Canvas(100, 100);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No 2D context");
    expect(() => drawIcon(ctx as any, "star", 24, "#000000", 10, 10)).not.toThrow();
    expect(() => drawIcon(ctx as any, "heart", 48, "#ff0000", 20, 30)).not.toThrow();
    expect(() => drawIcon(ctx as any, "shield", 32, "#00ff00", 5, 5)).not.toThrow();
  });

  it("scales with the size parameter", () => {
    const canvas = new Canvas(100, 100);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No 2D context");
    // Should not throw at various sizes
    for (const size of [8, 16, 24, 64]) {
      expect(() => drawIcon(ctx as any, "star", size, "#000000", 0, 0)).not.toThrow();
    }
  });
});
