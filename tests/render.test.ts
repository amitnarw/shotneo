import { describe, expect, it } from "vitest";
import { hashSeed, mulberry32 } from "../src/core/render/rng";
import { FRAMES, frameForAspect, getFrame } from "../src/core/render/frames";
import { themeFromPalette } from "../src/core/render/theme";
import { dominantAccent, luminance } from "../src/core/render/color";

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
