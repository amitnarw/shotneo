import { describe, expect, it } from "vitest";
import { wordmarkMetrics } from "../src/core/render/wordmark";
import { lastWord, panelSeed } from "../src/core/templates/util";
import type { RenderSpec } from "../src/core/schema/template";

const measure = (size: number, text: string) => size * text.length * 0.6;

describe("wordmarkMetrics", () => {
  it("sizes the word to ~1.15x canvas width", () => {
    const m = wordmarkMetrics("Northstar", 1320, 2868, 0.08, measure, 1320);
    expect(m.textW).toBeLessThanOrEqual(1320 * 1.15 + 1);
    expect(m.textW).toBeGreaterThan(1320 * 1.0);
  });

  it("keeps ink coverage whisper-quiet at default alpha", () => {
    const m = wordmarkMetrics("Northstar", 1320, 2868, 0.08, measure, 1320);
    expect(m.inkRatio).toBeLessThan(0.05);
    expect(m.aabbRatio).toBeGreaterThan(m.inkRatio);
  });

  it("slices across the set width when panelCount > 1", () => {
    const single = wordmarkMetrics("Northstar", 1320, 2868, 0.08, measure, 1320);
    const sliced = wordmarkMetrics("Northstar", 1320, 2868, 0.08, measure, 1320 * 4);
    expect(sliced.fontSize).toBeGreaterThan(single.fontSize);
  });
});

describe("lastWord", () => {
  it("returns the last word of a multi-word headline", () => {
    expect(lastWord("Build the streak")).toBe("streak");
    expect(lastWord("Money, minus the noise")).toBe("noise");
  });

  it("returns null for single-word headlines", () => {
    expect(lastWord("Northstar")).toBeNull();
    expect(lastWord("")).toBeNull();
  });
});

describe("panelSeed", () => {
  const spec = { seed: 1000, panelIndex: 2 } as RenderSpec;
  it("varies by panel index, stable for the same panel", () => {
    expect(panelSeed(spec, 29)).toBe(1000 + 2 * 7919 + 29);
    expect(panelSeed({ seed: 1000 } as RenderSpec, 29)).toBe(1029);
  });
});
