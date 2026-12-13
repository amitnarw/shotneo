import { describe, expect, it } from "vitest";
import { parseProject, serializeProject } from "../src/core/project/io";
import { LEGACY_PROJECT_KIND, PROJECT_KIND, PROJECT_VERSION } from "../src/core/schema/project";
import type { AppPanel } from "../src/core/schema/content";
import type { ProjectDocument } from "../src/core/schema/project";

/**
 * Project import is a trust boundary: the file comes from disk and can be old, edited
 * by hand, or not a project at all. Each rejection needs to say which of those it is.
 */

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function document(overrides: Partial<ProjectDocument> = {}): ProjectDocument {
  return {
    kind: PROJECT_KIND,
    version: PROJECT_VERSION,
    appName: "Bloom",
    store: "apple",
    template: { id: "minimal-01", name: "Air" },
    tone: "bold",
    seed: 7,
    generatedAt: "2026-11-28T12:00:00.000Z",
    sizes: [
      {
        id: "iphone-6.9",
        label: 'iPhone 6.9" — 1320×2868',
        width: 1320,
        height: 2868,
        section: 'iPhone 6.9" Display',
      },
    ],
    content: {
      tone: "bold",
      source: "user",
      slots: [
        {
          slot: 1,
          type: "app",
          screenId: "shot-1",
          headline: "Know your week",
          subhead: "Patterns, not guesses",
          layout: "hero",
        },
      ],
    },
    screenshots: [{ id: "shot-1", name: "Today", width: 660, height: 1432, dataUrl: PNG }],
    palette: ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"],
    taste: null,
    background: null,
    logo: null,
    mediaAssets: [],
    panelMedia: {},
    setFx: { seamless: false, panoramaAssetId: null },
    ...overrides,
  };
}

describe("project round trip", () => {
  it("serialises and parses an identical document", () => {
    const doc = document();
    const result = parseProject(serializeProject(doc));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc).toEqual(doc);
  });

  it("keeps the screenshots inline", () => {
    const result = parseProject(serializeProject(document()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.screenshots[0]?.dataUrl.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("persists the background preset and logo through save and reload", () => {
    const background = {
      presetId: "gradient-04",
      seed: 42,
      intensity: 0.65,
      overlays: ["grain"],
      adaptToPalette: true,
    };
    const logo = { dataUrl: PNG, name: "mark.png" };
    const doc = document({ background, logo });
    const result = parseProject(serializeProject(doc));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.background).toEqual(background);
    expect(result.doc.logo).toEqual(logo);
  });

  it("defaults missing background and logo to null for older v3 files", () => {
    const { background: _background, logo: _logo, ...rest } = document();
    void _background;
    void _logo;
    const result = parseProject(JSON.stringify(rest));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.background).toBeNull();
    expect(result.doc.logo).toBeNull();
  });
});

describe("project rejection", () => {
  it("rejects non-JSON", () => {
    const result = parseProject("not a project");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/not JSON/i);
  });

  it("accepts a pre-rename (legacy kind) project and normalizes it", () => {
    const legacy = { ...document(), kind: LEGACY_PROJECT_KIND };
    const result = parseProject(JSON.stringify(legacy));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.kind).toBe(PROJECT_KIND);
    expect(result.doc.appName).toBe("Bloom");
  });

  it("rejects another product's JSON", () => {
    const result = parseProject(JSON.stringify({ hello: "world" }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/not a shotneo project/i);
  });

  it("names both versions on a mismatch", () => {
    const result = parseProject(JSON.stringify({ ...document(), version: 99 }));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("version 99");
    expect(result.error).toContain(`version ${PROJECT_VERSION}`);
  });

  it("rejects a missing version", () => {
    const { version: _version, ...rest } = document();
    void _version;
    const result = parseProject(JSON.stringify(rest));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/no version/i);
  });

  it("rejects duplicate screenshot ids", () => {
    const doc = document();
    doc.screenshots.push({ ...doc.screenshots[0]! });
    const result = parseProject(JSON.stringify(doc));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/same id/i);
  });

  it("rejects a slot that points at a missing screenshot", () => {
    const doc = document();
    doc.content.slots[0] = { ...(doc.content.slots[0] as AppPanel), screenId: "ghost" };
    const result = parseProject(JSON.stringify(doc));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toMatch(/Slot 1/);
  });

  it("rejects SVG and remote URLs in a screenshot field", () => {
    for (const dataUrl of [
      "data:image/svg+xml;base64," + "A".repeat(40),
      "https://example.com/very-long-name-for-a-screenshot.png",
    ]) {
      const doc = document();
      doc.screenshots[0] = { ...doc.screenshots[0]!, dataUrl };
      const result = parseProject(JSON.stringify(doc));
      expect(result.ok, dataUrl).toBe(false);
      if (result.ok) continue;
      expect(result.error).toMatch(/PNG or JPEG/i);
    }
  });

  it("rejects an unknown layout or tone", () => {
    const badLayout = document();
    // Force an invalid value through the type system: this is what a hand edit looks like.
    (badLayout.content.slots[0] as unknown as { layout: string }).layout = "diagonal";
    expect(parseProject(JSON.stringify(badLayout)).ok).toBe(false);

    const badTone = document();
    (badTone as unknown as { tone: string }).tone = "shouty";
    expect(parseProject(JSON.stringify(badTone)).ok).toBe(false);
  });

  it("reports where the damage is", () => {
    const doc = document();
    (doc.screenshots[0] as unknown as { width: number }).width = 0;
    const result = parseProject(JSON.stringify(doc));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("screenshots.0.width");
  });
});
