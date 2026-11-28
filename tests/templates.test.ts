import { describe, expect, it } from "vitest";
import { TEMPLATES, getTemplate, rankTemplates, templatesFor } from "../src/core/templates/registry";

const darkPalette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const lightPalette = ["#ffffff", "#f4f1ea", "#161514", "#c9b18a", "#8a8a8a"];

describe("template registry", () => {
  it("has unique ids", () => {
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("declares at least one profile for every template", () => {
    for (const template of TEMPLATES) {
      expect(template.profiles.length).toBeGreaterThan(0);
      expect(template.name.length).toBeGreaterThan(0);
    }
  });

  it("covers more than one style family", () => {
    const families = new Set(TEMPLATES.map((t) => t.family));
    expect(families.size).toBeGreaterThanOrEqual(3);
  });

  it("throws on an unknown template", () => {
    expect(() => getTemplate("nope")).toThrow(/Unknown template/);
  });

  it("filters by profile", () => {
    for (const template of templatesFor("play")) {
      expect(template.profiles).toContain("play");
    }
  });
});

describe("palette affinity", () => {
  it("returns a score in 0..1 for every template", () => {
    for (const template of TEMPLATES) {
      for (const palette of [darkPalette, lightPalette, []]) {
        const score = template.paletteAffinity(palette);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(1);
      }
    }
  });

  it("ranks the editorial template higher for a light palette", () => {
    const editorial = getTemplate("editorial-01");
    const bold = getTemplate("bold-01");
    expect(editorial.paletteAffinity(lightPalette)).toBeGreaterThan(
      bold.paletteAffinity(lightPalette),
    );
  });

  it("ranks the dark template higher for a dark palette", () => {
    const dark = getTemplate("dark-01");
    const editorial = getTemplate("editorial-01");
    expect(dark.paletteAffinity(darkPalette)).toBeGreaterThan(
      editorial.paletteAffinity(darkPalette),
    );
  });

  it("sorts templates by descending affinity", () => {
    const ranked = rankTemplates(darkPalette, "ios");
    const scores = ranked.map((t) => t.paletteAffinity(darkPalette));
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });
});
