import { describe, expect, it } from "vitest";
import {
  applyOpticalCorrections,
  balanceLines,
  fitText,
  wrapWords,
  type FitEnv,
} from "../src/core/render/text";

/** Deterministic fake metrics: roughly 0.55em per character. */
function env(tracking = 0): FitEnv {
  return {
    measureAt:
      (fontSize) =>
      (text: string): number =>
        text.length * fontSize * 0.55 + Math.max(0, text.length - 1) * tracking,
  };
}

const measure = (text: string): number => text.length * 10;

describe("wrapWords", () => {
  it("keeps a short string on one line", () => {
    expect(wrapWords("Build the streak", 1000, measure)).toEqual(["Build the streak"]);
  });

  it("breaks when the line would overflow", () => {
    // 10px per char; 150px fits "Build the" (10 chars) but not "Build the streak".
    expect(wrapWords("Build the streak", 140, measure)).toEqual(["Build the", "streak"]);
  });

  it("honours explicit newlines", () => {
    expect(wrapWords("one\ntwo", 1000, measure)).toEqual(["one", "two"]);
  });

  it("breaks a single oversized word by character", () => {
    const lines = wrapWords("abcdefghij", 30, measure);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(3);
  });
});

describe("balanceLines", () => {
  it("leaves a single line alone", () => {
    expect(balanceLines(["Build the streak"], 1000, measure)).toEqual(["Build the streak"]);
  });

  it("evens out a very ragged wrap", () => {
    const balanced = balanceLines(["Build the long", "streak"], 120, measure);
    const before = Math.abs(measure("Build the long") - measure("streak"));
    const after = Math.abs(measure(balanced[0] ?? "") - measure(balanced[1] ?? ""));
    expect(after).toBeLessThanOrEqual(before);
  });

  it("never produces a line wider than the box", () => {
    const balanced = balanceLines(["aaaa bbbb cccc", "dddd"], 120, measure);
    for (const line of balanced) expect(measure(line)).toBeLessThanOrEqual(120);
  });
});

describe("fitText", () => {
  const options = { min: 20, max: 120, lineHeight: 1.1, maxLines: 2 };

  it("uses a large size for a short headline", () => {
    const result = fitText("Hi", 600, 400, env(), options);
    expect(result.fontSize).toBeGreaterThan(80);
    expect(result.lines).toHaveLength(1);
  });

  it("shrinks a long headline to fit two lines", () => {
    const result = fitText(
      "Everything you need to build a better habit every single day",
      600,
      300,
      env(),
      options,
    );
    expect(result.fontSize).toBeLessThan(120);
    expect(result.lines.length).toBeLessThanOrEqual(2);
  });

  it("reports overflow when even the minimum cannot fit", () => {
    const result = fitText(
      "an extremely long headline that cannot possibly fit into this tiny little box",
      100,
      40,
      env(),
      { min: 20, max: 60, lineHeight: 1.1, maxLines: 2 },
    );
    expect(result.overflow).toBe(true);
  });

  it("respects the minimum font size", () => {
    const result = fitText("Short", 40, 60, env(), options);
    expect(result.fontSize).toBeGreaterThanOrEqual(20);
  });
});

describe("optical corrections", () => {
  it("tightens display type", () => {
    expect(applyOpticalCorrections(120).letterSpacing).toBeLessThan(0);
  });

  it("loosens small type", () => {
    expect(applyOpticalCorrections(18).letterSpacing).toBeGreaterThan(0);
  });
});
