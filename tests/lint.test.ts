import { describe, expect, it } from "vitest";
import { BANNED_TERMS, lintCopy, lintSet } from "../src/core/copy/lint";
import { PHRASES, SCREEN_KINDS, TONES } from "../src/core/copy/phrases";
import { COPY_BUDGETS } from "../src/core/schema/content";

/**
 * T14: the claim linter.
 *
 * The same text has to mean different things per store. Play polices screenshots
 * mechanically, so a claim is an error there. App Store review is less mechanical, so
 * the identical claim is a warning and does not block the download. That asymmetry is
 * the thing most likely to regress, hence the explicit matrix.
 */

const CLAIMS = [
  "#1 habit tracker",
  "No.1 for focus",
  "The number one planner",
  "The best habit app",
  "Top of its class",
  "Leading the field",
  "The most popular tracker",
  "Award winning design",
  "Winner of the year",
  "$2 a month",
  "A price you'll like",
  "Free forever",
  "Download now",
];

describe("claim severity by store", () => {
  it("blocks every claim on Play", () => {
    for (const text of CLAIMS) {
      const result = lintCopy(text, "play");
      expect(result.ok, text).toBe(false);
      expect(result.violations[0]?.severity, text).toBe("error");
    }
  });

  it("warns but does not block the same claims on iOS", () => {
    for (const text of CLAIMS) {
      const result = lintCopy(text, "ios");
      expect(result.ok, text).toBe(true);
      expect(result.violations.some((v) => v.severity === "warning"), text).toBe(true);
      expect(result.violations.some((v) => v.severity === "error"), text).toBe(false);
    }
  });

  it("matches the two examples named in the plan", () => {
    const rank = lintCopy("#1 habit tracker", "play");
    expect(rank.ok).toBe(false);
    expect(rank.violations[0]?.rule).toBe("ranking");

    const free = lintCopy("Free forever", "play");
    expect(free.ok).toBe(false);
    expect(free.violations[0]?.rule).toBe("price");

    expect(lintCopy("#1 habit tracker", "ios").violations[0]?.severity).toBe("warning");
    expect(lintCopy("Free forever", "ios").violations[0]?.severity).toBe("warning");
  });

  it("publishes the display forms the model is given", () => {
    expect(BANNED_TERMS).toContain("#1");
    expect(BANNED_TERMS).toContain("free");
    expect(BANNED_TERMS).toContain("download now");
    // The wire list must not be empty, or the prompt loses its examples.
    expect(BANNED_TERMS.length).toBeGreaterThanOrEqual(10);
  });
});

describe("budgets", () => {
  it("uses the documented per-store limits", () => {
    expect(COPY_BUDGETS.ios.headline).toBe(34);
    expect(COPY_BUDGETS.play.headline).toBe(26);
    expect(COPY_BUDGETS.play.subhead).toBe(0);
  });

  it("blocks an over-long headline on both stores", () => {
    const long = "Everything you need to build a better habit today";
    expect(lintCopy(long, "play").ok).toBe(false);
    expect(lintCopy(long, "ios").ok).toBe(false);
    expect(lintCopy(long, "ios").violations[0]?.rule).toBe("length");
  });

  it("accepts text exactly at the limit and rejects one character more", () => {
    const ios = "a".repeat(COPY_BUDGETS.ios.headline);
    const play = "b".repeat(COPY_BUDGETS.play.headline);
    expect(lintCopy(ios, "ios").ok).toBe(true);
    expect(lintCopy(play, "play").ok).toBe(true);
    expect(lintCopy(`${ios}a`, "ios").ok).toBe(false);
    expect(lintCopy(`${play}b`, "play").ok).toBe(false);
  });

  it("measures the subhead against its own budget", () => {
    const subhead = "x".repeat(COPY_BUDGETS.ios.subhead + 1);
    expect(lintCopy(subhead, "ios", "subhead").ok).toBe(false);
  });
});

describe("text rules", () => {
  it("rejects emoji on Play and warns on iOS", () => {
    const text = "Build the streak \u{1F525}";
    const play = lintCopy(text, "play");
    expect(play.ok).toBe(false);
    expect(play.violations.some((v) => v.rule === "emoji")).toBe(true);

    const ios = lintCopy(text, "ios");
    expect(ios.ok).toBe(true);
    expect(ios.violations.find((v) => v.rule === "emoji")?.severity).toBe("warning");
  });

  it("rejects an empty headline but not an empty subhead", () => {
    expect(lintCopy("   ", "ios").ok).toBe(false);
    expect(lintCopy("   ", "ios").violations[0]?.rule).toBe("empty");
    expect(lintCopy("", "ios", "subhead").ok).toBe(true);
  });

  it("accepts a clean, plain headline", () => {
    expect(lintCopy("Build the streak", "play").ok).toBe(true);
    expect(lintCopy("Track your week", "ios").ok).toBe(true);
  });

  it("does not flag ordinary words that contain a banned substring", () => {
    // "best" inside "bestseller"? That is still a claim, so this guards only the
    // safer direction: unrelated words must not trip the rules.
    expect(lintCopy("Open your inbox", "play").ok).toBe(true);
    expect(lintCopy("Chart your progress", "play").ok).toBe(true);
    expect(lintCopy("Downloaded files", "play").ok).toBe(true);
  });
});

describe("set rules", () => {
  it("rejects duplicate headlines regardless of case", () => {
    const result = lintSet(["Build the streak", "Track your week", "build the STREAK"]);
    expect(result.ok).toBe(false);
    expect(result.violations.some((v) => v.rule === "duplicate")).toBe(true);
  });

  it("warns when slots 1-3 open with the same word", () => {
    const result = lintSet(["Your week ahead", "Your daily plan", "Own the day"]);
    expect(result.ok).toBe(true);
    const warning = result.violations.find((v) => v.rule === "repeatedFirstWord");
    expect(warning?.severity).toBe("warning");
    expect(warning?.message).toContain("your");
  });

  it("only applies the first-word rule to slots 1-3", () => {
    const result = lintSet(["Own the day", "Track the week", "Plan ahead", "Own the month"]);
    expect(result.violations.some((v) => v.rule === "repeatedFirstWord")).toBe(false);
  });

  it("accepts a clean set", () => {
    expect(lintSet(["Own the day", "Track the week", "Plan ahead"]).ok).toBe(true);
  });
});

describe("the phrase library", () => {
  it("passes its own linter on every phrase for both stores", () => {
    let checked = 0;
    for (const kind of SCREEN_KINDS) {
      for (const tone of TONES) {
        for (const phrase of PHRASES[kind][tone]) {
          for (const profile of ["ios", "play"] as const) {
            const headline = lintCopy(phrase.h, profile);
            expect(headline.ok, `${profile} ${JSON.stringify(phrase.h)}`).toBe(true);
            checked++;
            // Play has no subhead budget (0), so a subhead is only meaningful on iOS.
            if (phrase.s) {
              const sub = lintCopy(phrase.s, "ios", "subhead");
              expect(sub.ok, `ios ${JSON.stringify(phrase.s)}`).toBe(true);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });
});
