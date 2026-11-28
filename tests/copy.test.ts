import { describe, expect, it } from "vitest";
import { PHRASES, SCREEN_KINDS, TONES } from "../src/core/copy/phrases";
import { buildContent, firstWord, provisionalKinds } from "../src/core/copy/select";
import { lintCopy, lintSet } from "../src/core/copy/lint";
import type { ScreenKind } from "../src/core/schema/content";

function words(text: string): string[] {
  return text.trim().split(/\s+/);
}

describe("phrase library", () => {
  it("has six phrases in every kind and tone cell", () => {
    for (const kind of SCREEN_KINDS) {
      for (const tone of TONES) {
        expect(PHRASES[kind][tone].length, `${kind}/${tone}`).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("has at least 300 phrases", () => {
    const total = SCREEN_KINDS.reduce(
      (sum, kind) => sum + TONES.reduce((n, tone) => n + PHRASES[kind][tone].length, 0),
      0,
    );
    expect(total).toBeGreaterThanOrEqual(300);
  });

  it("keeps every headline to 3-5 words and 26 characters", () => {
    for (const kind of SCREEN_KINDS) {
      for (const tone of TONES) {
        for (const phrase of PHRASES[kind][tone]) {
          expect(words(phrase.h).length, phrase.h).toBeGreaterThanOrEqual(3);
          expect(words(phrase.h).length, phrase.h).toBeLessThanOrEqual(5);
          expect(phrase.h.length, phrase.h).toBeLessThanOrEqual(26);
        }
      }
    }
  });

  it("keeps every subhead within 60 characters", () => {
    for (const kind of SCREEN_KINDS) {
      for (const tone of TONES) {
        for (const phrase of PHRASES[kind][tone]) {
          if (phrase.s) expect(phrase.s.length, phrase.s).toBeLessThanOrEqual(60);
        }
      }
    }
  });

  it("passes the claim linter on every phrase, for both stores", () => {
    for (const kind of SCREEN_KINDS) {
      for (const tone of TONES) {
        for (const phrase of PHRASES[kind][tone]) {
          for (const profile of ["ios", "play"] as const) {
            const result = lintCopy(phrase.h, profile);
            expect(result.ok, `${profile}: ${phrase.h} -> ${JSON.stringify(result.violations)}`).toBe(
              true,
            );
            if (phrase.s) {
              expect(lintCopy(phrase.s, "ios", "subhead").ok, phrase.s).toBe(true);
            }
          }
        }
      }
    }
  });

  it("never repeats a headline", () => {
    const seen = new Map<string, string>();
    for (const kind of SCREEN_KINDS) {
      for (const tone of TONES) {
        for (const phrase of PHRASES[kind][tone]) {
          const key = phrase.h.toLowerCase();
          const where = `${kind}/${tone}`;
          expect(seen.get(key), `${phrase.h} appears in ${seen.get(key)} and ${where}`).toBe(
            undefined,
          );
          seen.set(key, where);
        }
      }
    }
  });
});

describe("buildContent", () => {
  const kinds: ScreenKind[] = provisionalKinds(8);

  it("produces one slot per screen", () => {
    const content = buildContent({
      kinds,
      screenIds: kinds.map((_, i) => `s${i}`),
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    expect(content.slots).toHaveLength(8);
    expect(content.slots.map((s) => s.slot)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("never repeats a headline, even with the same kind eight times", () => {
    const content = buildContent({
      kinds: Array.from({ length: 8 }, () => "list" as ScreenKind),
      screenIds: Array.from({ length: 8 }, (_, i) => `s${i}`),
      tone: "warm",
      profile: "ios",
      seed: 11,
    });
    const headlines = content.slots.map((s) => s.headline.toLowerCase());
    expect(new Set(headlines).size).toBe(8);
  });

  it("gives slots 1-3 distinct first words", () => {
    for (const seed of [1, 2, 3, 4, 5, 99]) {
      const content = buildContent({
        kinds,
        screenIds: kinds.map((_, i) => `s${i}`),
        tone: "bold",
        profile: "play",
        seed,
      });
      const opening = content.slots.slice(0, 3).map((s) => firstWord(s.headline));
      expect(new Set(opening).size).toBe(3);
    }
  });

  it("drops subheads on Play and respects both budgets", () => {
    for (const profile of ["ios", "play"] as const) {
      const content = buildContent({
        kinds,
        screenIds: kinds.map((_, i) => `s${i}`),
        tone: "technical",
        profile,
        seed: 42,
      });
      for (const slot of content.slots) {
        expect(slot.headline.length).toBeLessThanOrEqual(profile === "play" ? 26 : 34);
        if (profile === "play") expect(slot.subhead).toBeNull();
        else if (slot.subhead) expect(slot.subhead.length).toBeLessThanOrEqual(60);
      }
    }
  });

  it("is deterministic for a given seed", () => {
    const input = {
      kinds,
      screenIds: kinds.map((_, i) => `s${i}`),
      tone: "playful" as const,
      profile: "ios" as const,
      seed: 1234,
    };
    expect(buildContent(input)).toEqual(buildContent(input));
  });

  it("varies with the seed", () => {
    const base = {
      kinds,
      screenIds: kinds.map((_, i) => `s${i}`),
      tone: "bold" as const,
      profile: "ios" as const,
    };
    const a = buildContent({ ...base, seed: 1 }).slots.map((s) => s.headline);
    const b = buildContent({ ...base, seed: 2 }).slots.map((s) => s.headline);
    expect(a).not.toEqual(b);
  });

  it("keeps the first slot on the requested screen kind", () => {
    const content = buildContent({
      kinds: ["chart"],
      screenIds: ["hero"],
      tone: "bold",
      profile: "ios",
      seed: 5,
    });
    const chartPhrases = new Set(
      TONES.flatMap((tone) => PHRASES.chart[tone].map((p) => p.h)),
    );
    expect(chartPhrases.has(content.slots[0]?.headline ?? "")).toBe(true);
  });
});

describe("claim linter", () => {
  it("rejects rankings and superlatives on Play, warns on iOS", () => {
    for (const text of ["#1 app for focus", "The best habit app", "Award winning design"]) {
      expect(lintCopy(text, "play").ok, text).toBe(false);
      const ios = lintCopy(text, "ios");
      expect(ios.ok, text).toBe(true);
      expect(ios.violations.every((v) => v.severity === "warning"), text).toBe(true);
    }
  });

  it("rejects price and call-to-action claims", () => {
    expect(lintCopy("Only $2 a month", "play").ok).toBe(false);
    expect(lintCopy("Download now", "play").ok).toBe(false);
    expect(lintCopy("Free forever", "play").ok).toBe(false);
  });

  it("rejects emoji on Play but only warns on iOS", () => {
    const play = lintCopy("Build the streak 🔥", "play");
    expect(play.ok).toBe(false);
    const ios = lintCopy("Build the streak 🔥", "ios");
    expect(ios.ok).toBe(true);
    expect(ios.violations[0]?.severity).toBe("warning");
  });

  it("enforces the length budget", () => {
    expect(lintCopy("Everything you need to build a better habit today", "play").ok).toBe(false);
  });

  it("accepts a clean headline", () => {
    expect(lintCopy("Build the streak", "ios").ok).toBe(true);
  });

  it("flags duplicates and repeated first words at the set level", () => {
    const duplicate = lintSet(["Build the streak", "Track your week", "Build the streak"]);
    expect(duplicate.ok).toBe(false);

    const repeated = lintSet(["Your week ahead", "Your daily plan", "Own the day"]);
    expect(repeated.violations.some((v) => v.rule === "repeatedFirstWord")).toBe(true);
  });
});
