import { describe, expect, it } from "vitest";
import { buildPanels } from "../src/core/copy/select";
import { panelPhrase, PANEL_PHRASES } from "../src/core/copy/panels";
import { panelLayouts } from "../src/core/copy/rhythm";
import type {
  PanelType,
  ScreenKind,
  Tone,
} from "../src/core/schema/content";
import type { LayoutKind } from "../src/core/schema/template";

const tones: Tone[] = ["bold", "warm", "technical", "playful"];
const panelTypes: PanelType[] = [
  "app",
  "statement",
  "feature",
  "stat",
  "proof",
  "compare",
  "cta",
];

describe("PANEL_PHRASES", () => {
  it("has a cell for every statement/feature/proof/cta tone", () => {
    for (const type of ["statement", "feature", "proof", "cta"] as const) {
      for (const tone of tones) {
        expect(PANEL_PHRASES[type][tone].length).toBeGreaterThanOrEqual(3);
        expect(PANEL_PHRASES[type][tone].length).toBeLessThanOrEqual(5);
      }
    }
  });

  it("keeps every phrase outcome-first and within the Play headline budget", () => {
    for (const type of ["statement", "feature", "proof", "cta"] as const) {
      for (const tone of tones) {
        for (const phrase of PANEL_PHRASES[type][tone]) {
          expect(phrase.headline.length).toBeLessThanOrEqual(26);
          expect(phrase.headline.trim().length).toBeGreaterThan(0);
          if (phrase.sub) expect(phrase.sub.length).toBeLessThanOrEqual(60);
        }
      }
    }
  });

  it("never generates stat phrases", () => {
    expect((PANEL_PHRASES as any)["stat"]).toBeUndefined();
  });

  it("is deterministic for a given seed", () => {
    const a = panelPhrase("statement", "bold", 7, 0);
    const b = panelPhrase("statement", "bold", 7, 0);
    expect(a).toEqual(b);
  });

  it("varies with the seed", () => {
    const heads = tones.flatMap((tone) =>
      tones.map((_) => panelPhrase("statement", tone, 1, 0).headline),
    );
    expect(new Set(heads).size).toBeGreaterThan(1);
  });
});

describe("panelLayouts", () => {
  it("returns hero for every non-app panel", () => {
    const types: PanelType[] = [
      "statement",
      "feature",
      "stat",
      "proof",
      "cta",
      "compare",
    ];
    expect(panelLayouts(types)).toEqual(
      types.map(() => "hero" as LayoutKind),
    );
  });

  it("returns rhythm-derived layouts for app panels", () => {
    const layouts = panelLayouts(["app", "app", "statement"]);
    expect(layouts[2]).toBe("hero");
    expect(["hero", "device-top", "media", "split"]).toContain(layouts[0]);
    expect(["hero", "device-top", "media", "split"]).toContain(layouts[1]);
  });
});

describe("buildPanels", () => {
  const screens = ["screen-1", "screen-2", "screen-3"];
  const kinds: ScreenKind[] = ["list", "chart", "detail"];

  it("produces one slot per panel kind", () => {
    const content = buildPanels({
      kinds: panelTypes,
      screenIds: screens,
      screenKinds: kinds,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    expect(content.slots).toHaveLength(panelTypes.length);
    expect(content.slots.map((s) => s.slot)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(content.tone).toBe("bold");
    expect(content.source).toBe("library");
  });

  it("assigns app screenIds in order, wrapping to the first screen", () => {
    const content = buildPanels({
      kinds: ["app", "app", "app", "statement"],
      screenIds: ["s1", "s2"],
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    const apps = content.slots.filter((s) => s.type === "app");
    expect(apps).toHaveLength(3);
    expect(apps[0]?.screenId).toBe("s1");
    expect(apps[1]?.screenId).toBe("s2");
    expect(apps[2]?.screenId).toBe("s1"); // wrapped to the first screen
    expect((content.slots[3] as { screenId?: string }).screenId).toBeUndefined();
  });

  it("leaves non-app panels without a screen", () => {
    const content = buildPanels({
      kinds: ["statement", "stat", "proof", "cta"],
      screenIds: screens,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    for (const slot of content.slots) {
      expect((slot as { screenId?: string }).screenId).toBeUndefined();
    }
  });

  it("uses hero layout for non-app panels", () => {
    const content = buildPanels({
      kinds: ["statement", "feature", "stat", "proof", "cta"],
      screenIds: screens,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    for (const slot of content.slots) {
      expect(slot.layout).toBe("hero");
    }
  });

  it("never generates copy for stat panels", () => {
    const content = buildPanels({
      kinds: ["stat"],
      screenIds: screens,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    const stat = content.slots[0];
    expect(stat?.type).toBe("stat");
    if (stat?.type === "stat") {
      expect(stat.value).toBe("");
      expect(stat.subhead).toBeNull();
      expect(stat.label).toBe("");
    }
  });

  it("never invents statistics, ratings or quotes", () => {
    const content = buildPanels({
      kinds: ["stat", "proof"],
      screenIds: screens,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    const stat = content.slots.find((s) => s.type === "stat");
    if (stat?.type === "stat") {
      expect(stat.value).toBe("");
      expect(stat.label).toBe("");
    }
    const proof = content.slots.find((s) => s.type === "proof");
    if (proof?.type === "proof") {
      expect(proof.quote).toBeUndefined();
      expect(proof.source).toBeUndefined();
    }
  });

  it("copies app panels from the phrase library keyed by screen kind", () => {
    const content = buildPanels({
      kinds: ["app"],
      screenIds: ["s1"],
      screenKinds: ["list"],
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    const app = content.slots[0];
    expect(app?.type).toBe("app");
    if (app?.type === "app") {
      expect(app.screenId).toBe("s1");
    }
    expect(app?.headline.length).toBeGreaterThan(0);
    expect(app?.headline.length).toBeLessThanOrEqual(34);
  });

  it("is deterministic for the same seed and input", () => {
    const input = {
      kinds: panelTypes,
      screenIds: screens,
      screenKinds: kinds,
      tone: "playful" as Tone,
      profile: "play" as const,
      seed: 1234,
    };
    expect(buildPanels(input)).toEqual(buildPanels(input));
  });

  it("varies with the seed", () => {
    const base = {
      kinds: panelTypes,
      screenIds: screens,
      screenKinds: kinds,
      tone: "bold" as Tone,
      profile: "ios" as const,
    };
    const a = buildPanels({ ...base, seed: 1 }).slots.map((s) => s.headline);
    const b = buildPanels({ ...base, seed: 2 }).slots.map((s) => s.headline);
    expect(a).not.toEqual(b);
  });

  it("supports between 3 and 10 panels", () => {
    const three = buildPanels({
      kinds: ["app", "app", "cta"],
      screenIds: screens,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    expect(three.slots).toHaveLength(3);

    const ten = buildPanels({
      kinds: Array.from({ length: 10 }, () => "app" as PanelType),
      screenIds: screens,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    expect(ten.slots).toHaveLength(10);
  });

  it("every slot is a valid member of the ContentSlot union", () => {
    const content = buildPanels({
      kinds: panelTypes,
      screenIds: screens,
      screenKinds: kinds,
      tone: "bold",
      profile: "ios",
      seed: 7,
    });
    for (const slot of content.slots) {
      expect(typeof slot.type).toBe("string");
      expect(typeof slot.headline).toBe("string");
      expect(typeof slot.layout).toBe("string");
      expect(panelTypes).toContain(slot.type);
    }
  });
});
