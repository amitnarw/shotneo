import { describe, expect, it } from "vitest";
import { TEMPLATES, getTemplate } from "../src/core/templates/registry";
import {
  buildRound,
  buildRounds,
  bestTemplate,
  chooseNeither,
  chooseSurprise,
  currentRound,
  pickCard,
  sortForTaste,
  startSession,
  tasteScore,
} from "../src/core/taste";
import type { TasteSession } from "../src/core/taste";
import { DEFAULT_TASTE, TASTE_STORAGE_KEY, TASTE_AXES } from "../src/core/schema/taste";
import type { TasteVector } from "../src/core/schema/taste";
import { clearTaste, coerceTaste, loadTaste, saveTaste } from "../src/store/taste";

const PALETTE = ["#7c6cf0", "#101016", "#f3f3f0"];

function session(): TasteSession {
  return startSession({ templates: TEMPLATES, palette: PALETTE, profile: "ios" });
}

function fakeStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => void map.delete(key),
    setItem: (key: string, value: string) => void map.set(key, value),
  } as Storage;
}

describe("taste rounds", () => {
  it("builds four rounds in axis order", () => {
    const rounds = buildRounds({ templates: TEMPLATES, palette: PALETTE });
    expect(rounds.map((r) => r.axis)).toEqual([...TASTE_AXES]);
    expect(rounds).toHaveLength(4);
  });

  it("offers three distinct cards per round and never repeats a template", () => {
    for (const round of buildRounds({ templates: TEMPLATES, palette: PALETTE })) {
      expect(round.cards.length).toBe(3);
      const ids = round.cards.map((c) => c.templateId);
      expect(new Set(ids).size).toBe(ids.length);
      expect(round.question.length).toBeGreaterThan(10);
    }
  });

  it("makes round 1 differ on style family", () => {
    const round = buildRound({ axis: "styleFamily", templates: TEMPLATES, palette: PALETTE });
    const families = round.cards.map((card) => card.axes.styleFamily);
    expect(new Set(families).size).toBeGreaterThanOrEqual(2);
  });

  it("keeps cards visibly different on the axis being asked about", () => {
    const devices = buildRound({ axis: "devicePresentation", templates: TEMPLATES, palette: PALETTE });
    expect(new Set(devices.cards.map((c) => c.axes.devicePresentation)).size).toBe(3);

    // A background round must not show three identical grounds. With four templates
    // only two backgrounds existed; the twelve-template shelf has more, and the round
    // should use as many as it can without repeating a card.
    const backgrounds = buildRound({ axis: "background", templates: TEMPLATES, palette: PALETTE });
    expect(new Set(backgrounds.cards.map((c) => c.axes.background)).size).toBeGreaterThanOrEqual(2);
  });

  it("is deterministic", () => {
    const a = buildRounds({ templates: TEMPLATES, palette: PALETTE });
    const b = buildRounds({ templates: TEMPLATES, palette: PALETTE });
    expect(a).toEqual(b);
  });

  it("honours mustInclude", () => {
    const round = buildRound({
      axis: "styleFamily",
      templates: TEMPLATES,
      palette: PALETTE,
      mustInclude: "editorial-01",
    });
    expect(round.cards.map((c) => c.templateId)).toContain("editorial-01");
  });

  it("degrades to the library when there are fewer than three templates", () => {
    const round = buildRound({
      axis: "styleFamily",
      templates: [getTemplate("minimal-01")],
      palette: PALETTE,
    });
    expect(round.cards.map((c) => c.templateId)).toEqual(["minimal-01"]);
  });
});

describe("taste session", () => {
  it("starts on the style round with no confidence", () => {
    const s = session();
    expect(currentRound(s)?.axis).toBe("styleFamily");
    expect(s.vector.confidence).toBe(0);
    expect(s.done).toBe(false);
  });

  it("records a pick as the whole look and raises confidence", () => {
    const s = session();
    const card = currentRound(s)?.cards[0];
    const template = getTemplate(card?.templateId ?? "");
    const after = pickCard(s, card?.id ?? "");
    expect(after.index).toBe(1);
    expect(after.vector.styleFamily).toBe(template.family);
    expect(after.vector.tone).toBe(card?.axes.tone);
    expect(after.vector.confidence).toBeCloseTo(0.25);
    expect(after.vector.typographyClass).toBe(template.typography);
  });

  it("finishes after four picks with full confidence", () => {
    let s = session();
    for (let i = 0; i < 4; i++) {
      const card = currentRound(s)?.cards[0];
      s = pickCard(s, card?.id ?? "");
    }
    expect(s.done).toBe(true);
    expect(s.vector.confidence).toBe(1);
    expect(s.picks).toHaveLength(4);
  });

  it("ignores unknown card ids", () => {
    const s = session();
    expect(pickCard(s, "nope")).toBe(s);
  });

  it("shows a different quadrant after Neither", () => {
    const s = session();
    const before = currentRound(s)?.cards.map((c) => c.templateId) ?? [];
    const after = chooseNeither(s);
    const next = currentRound(after)?.cards.map((c) => c.templateId) ?? [];

    expect(next.length).toBeGreaterThanOrEqual(2);
    expect(next).not.toEqual(before);
    // At least one template the user has not already seen.
    expect(next.some((id) => !before.includes(id))).toBe(true);
    expect(after.rejected.length).toBe(before.length);
  });

  it("keeps the question the same after Neither", () => {
    const s = session();
    const after = chooseNeither(s);
    expect(currentRound(after)?.axis).toBe("styleFamily");
  });

  it("Surprise me picks the card with the best palette affinity", () => {
    const s = session();
    const round = currentRound(s);
    if (!round) throw new Error("missing round");
    const ranked = [...round.cards].sort((a, b) => {
      const ta = getTemplate(a.templateId);
      const tb = getTemplate(b.templateId);
      return tb.paletteAffinity(PALETTE) - ta.paletteAffinity(PALETTE);
    });
    const after = chooseSurprise(s);
    expect(after.picks[0]).toBe(ranked[0]?.id);
  });
});

describe("applying taste", () => {
  it("has no opinion at zero confidence", () => {
    expect(bestTemplate(null, TEMPLATES)).toBeNull();
    expect(bestTemplate({ ...DEFAULT_TASTE, confidence: 0 }, TEMPLATES)).toBeNull();
  });

  it("maps a vector back to the template it describes", () => {
    let s = session();
    const card = currentRound(s)?.cards.find((c) => c.templateId === "dark-01");
    s = pickCard(s, card?.id ?? "");
    expect(bestTemplate(s.vector, TEMPLATES)?.id).toBe("dark-01");
  });

  it("scores an exact match at 1", () => {
    let s = session();
    const card = currentRound(s)?.cards[0];
    const template = getTemplate(card?.templateId ?? "");
    s = pickCard(s, card?.id ?? "");
    expect(tasteScore(s.vector, template)).toBeCloseTo(1);
  });

  it("sorts the gallery with the chosen look first", () => {
    const vector: TasteVector = {
      ...DEFAULT_TASTE,
      styleFamily: "editorial",
      typographyClass: "serif",
      colourTreatment: "duotone",
      devicePresentation: "flat",
      background: "solid",
      density: "caption",
      confidence: 1,
    };
    const sorted = sortForTaste(TEMPLATES, PALETTE, vector);
    expect(sorted[0]?.id).toBe("editorial-01");
    expect(sorted).toHaveLength(TEMPLATES.length);
  });
});

describe("taste persistence", () => {
  it("round-trips a vector", () => {
    const storage = fakeStorage();
    const vector: TasteVector = { ...DEFAULT_TASTE, styleFamily: "bold", tone: "playful", confidence: 0.75 };
    expect(saveTaste(vector, storage)).toBe(true);
    expect(loadTaste(storage)).toEqual(vector);
    expect(TASTE_STORAGE_KEY).toBe("shotwright.taste");
  });

  it("ignores an unknown version", () => {
    const storage = fakeStorage();
    saveTaste(DEFAULT_TASTE, storage);
    const record = JSON.parse(storage.getItem(TASTE_STORAGE_KEY) as string);
    record.version = 99;
    storage.setItem(TASTE_STORAGE_KEY, JSON.stringify(record));
    expect(loadTaste(storage)).toBeNull();
  });

  it("falls back per field instead of discarding the vector", () => {
    const coerced = coerceTaste({
      styleFamily: "editorial",
      background: "not-a-real-background",
      confidence: 42,
    });
    expect(coerced?.styleFamily).toBe("editorial");
    expect(coerced?.background).toBe(DEFAULT_TASTE.background);
    expect(coerced?.confidence).toBe(1);
  });

  it("survives malformed JSON and disabled storage", () => {
    const storage = fakeStorage();
    storage.setItem(TASTE_STORAGE_KEY, "}{");
    expect(loadTaste(storage)).toBeNull();
    expect(loadTaste(null)).toBeNull();
    expect(saveTaste(DEFAULT_TASTE, null)).toBe(false);
  });

  it("clears", () => {
    const storage = fakeStorage();
    saveTaste(DEFAULT_TASTE, storage);
    clearTaste(storage);
    expect(loadTaste(storage)).toBeNull();
  });

  it("does not throw when the storage quota is exhausted", () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    expect(saveTaste(DEFAULT_TASTE, storage)).toBe(false);
  });
});
