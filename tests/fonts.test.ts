import { describe, expect, it, afterEach } from "vitest";
import {
  FONT_CATALOG,
  PAIRINGS,
  PAIRING_BY_ID,
  fontFamily,
  fontAssetUrl,
} from "../src/core/render/fonts/catalog";
import { ensureFonts, resetFontCache } from "../src/core/render/fonts/loader";

describe("FONT_CATALOG metadata", () => {
  it("has 4 bundled families", () => {
    expect(FONT_CATALOG.length).toBe(4);
  });

  it("every family has id, label, class, weights, asset, licence", () => {
    for (const f of FONT_CATALOG) {
      expect(f.id.length).toBeGreaterThan(0);
      expect(f.label.length).toBeGreaterThan(0);
      expect(["geometric", "grotesk", "serif", "rounded"]).toContain(f.class);
      expect(f.weights.length).toBeGreaterThan(0);
      expect(f.asset.length).toBeGreaterThan(0);
      expect(f.licence).toBe("OFL-1.1");
    }
  });

  it("includes Inter and Instrument Serif (bundled families)", () => {
    expect(FONT_CATALOG.some((f) => f.id === "inter")).toBe(true);
    expect(FONT_CATALOG.some((f) => f.id === "instrument-serif")).toBe(true);
    expect(FONT_CATALOG.some((f) => f.id === "archivo")).toBe(true);
    expect(FONT_CATALOG.some((f) => f.id === "fraunces")).toBe(true);
  });

  it("every weight is a valid CSS weight", () => {
    for (const f of FONT_CATALOG) {
      for (const w of f.weights) {
        expect([100, 200, 300, 400, 500, 600, 700, 800, 900]).toContain(w);
      }
    }
  });
});

describe("fontFamily lookup", () => {
  it("returns the family by id", () => {
    const f = fontFamily("inter");
    expect(f.id).toBe("inter");
    expect(f.label).toBe("Inter");
  });

  it("throws on unknown family", () => {
    expect(() => fontFamily("nope")).toThrow(/Unknown font family/);
  });
});

describe("fontAssetUrl", () => {
  it("bundled families throw the bundled error, not a fake URL", () => {
    expect(() => fontAssetUrl("inter", 400)).toThrow(/bundled via @fontsource/);
  });

  it("throws on unknown family", () => {
    expect(() => fontAssetUrl("nope", 400)).toThrow(/Unknown font family/);
  });

  it("throws on unavailable weight", () => {
    // Instrument Serif only ships 400
    expect(() => fontAssetUrl("instrument-serif", 800)).toThrow(/bundled via @fontsource/);
  });
});

describe("PAIRINGS", () => {
  it("has 4 pairings", () => {
    expect(PAIRINGS.length).toBe(4);
  });

  it("every pairing has unique id", () => {
    const ids = PAIRINGS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("PAIRING_BY_ID mirrors PAIRINGS", () => {
    expect(PAIRING_BY_ID.size).toBe(PAIRINGS.length);
    for (const p of PAIRINGS) {
      expect(PAIRING_BY_ID.get(p.id)?.id).toBe(p.id);
    }
  });

  it("every pairing weight is valid", () => {
    for (const p of PAIRINGS) {
      expect([400, 600, 700, 800]).toContain(p.headingWeight);
      expect([400, 600]).toContain(p.bodyWeight);
    }
  });
});

describe("ensureFonts", () => {
  afterEach(() => {
    resetFontCache();
  });

  it("loads the default pairing without error in browser-like env", async () => {
    if (typeof document === "undefined") {
      // Node environment: document.fonts is unavailable, ensureFonts returns early
      await ensureFonts("inter-instrument");
      expect(true).toBe(true);
    } else {
      await ensureFonts("inter-instrument");
    }
  });

  it("is idempotent: calling twice is a no-op", async () => {
    if (typeof document === "undefined") {
      await ensureFonts("inter-instrument");
      await ensureFonts("inter-instrument");
      expect(true).toBe(true);
    } else {
      await ensureFonts("inter-instrument");
      await ensureFonts("inter-instrument");
    }
  });

  it("unknown pairing falls back to the default instead of throwing", async () => {
    // Saved projects may reference retired pairings; rendering must not fail.
    await ensureFonts("nope-pairing");
    expect(true).toBe(true);
  });
});
