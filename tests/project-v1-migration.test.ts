import { describe, expect, it } from "vitest";
import { migrateV2toV3, migrateV3toV4, migrateV4toV5, migrateV5toV6, parseProject, serializeProject } from "../src/core/project/io";
import type { V2ProjectDocument, V3ProjectDocument } from "../src/core/project/io";
import { PROJECT_KIND, PROJECT_VERSION } from "../src/core/schema/project";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

interface V1Slot {
  slot: number;
  screenId: string;
  headline: string;
  subhead: string | null;
  layout: "hero" | "device-top" | "split" | "media";
}

interface V1Doc {
  kind: string;
  version: 1;
  appName: string;
  store: "apple" | "play";
  template: { id: string; name: string };
  tone: "bold" | "warm" | "technical" | "playful";
  seed: number;
  generatedAt: string;
  sizes: Array<{ id: string; label: string; width: number; height: number; section: string }>;
  content: { tone: string; source: string; slots: V1Slot[] };
  screenshots: Array<{ id: string; name: string; width: number; height: number; dataUrl: string }>;
  palette: string[];
  taste: null;
}

function v1Document(overrides: Partial<V1Doc> = {}): V1Doc {
  return {
    kind: PROJECT_KIND,
    version: 1,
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
          screenId: "shot-1",
          headline: "Know your week",
          subhead: "Patterns, not guesses",
          layout: "hero",
        },
        {
          slot: 2,
          screenId: "shot-1",
          headline: "Watch it climb",
          subhead: null,
          layout: "device-top",
        },
      ],
    },
    screenshots: [{ id: "shot-1", name: "Today", width: 660, height: 1432, dataUrl: PNG }],
    palette: ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"],
    taste: null,
    ...overrides,
  };
}

describe("v1 → v2 migration", () => {
  it("parses a v1 project and migrates each slot to an app panel", () => {
    const result = parseProject(JSON.stringify(v1Document()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.version).toBe(PROJECT_VERSION);
    expect(result.doc.content.slots).toHaveLength(2);
    for (const slot of result.doc.content.slots) {
      expect(slot.type).toBe("app");
      if (slot.type === "app") {
        expect(slot.screenId).toBe("shot-1");
      }
    }
    expect(result.doc.content.slots[0]?.headline).toBe("Know your week");
    expect(result.doc.content.slots[1]?.headline).toBe("Watch it climb");
    expect(result.doc.content.slots[1]?.layout).toBe("device-top");
  });

  it("keeps non-slot metadata intact during migration", () => {
    const result = parseProject(JSON.stringify(v1Document()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.appName).toBe("Bloom");
    expect(result.doc.store).toBe("apple");
    expect(result.doc.template.id).toBe("minimal-01");
    expect(result.doc.screenshots).toHaveLength(1);
  });

  it("rejects a v1 project whose slot points at a missing screenshot", () => {
    const doc = v1Document();
    doc.content.slots[0]!.screenId = "ghost";
    const result = parseProject(JSON.stringify(doc));
    expect(result.ok).toBe(false);
    if (!result.ok) return;
    expect((result as unknown as { error: string }).error).toMatch(/Slot 1/);
  });

  it("is stable: parsing a migrated v2 document again yields identical content", () => {
    const first = parseProject(JSON.stringify(v1Document()));
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const again = parseProject(serializeProject(first.doc));
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.doc.content.slots).toEqual(first.doc.content.slots);
  });

  it("preserves app-only content so rendering is unchanged after migration", () => {
    const result = parseProject(JSON.stringify(v1Document()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // App-only content is preserved exactly: same slots, headlines, screen binding
    // and layouts, so an app-only set renders pixel-identical before and after.
    expect(
      result.doc.content.slots.map((s) => [
        s.slot,
        s.type,
        (s as { screenId: string }).screenId,
        s.headline,
        s.subhead,
        s.layout,
      ]),
    ).toEqual([
      [1, "app", "shot-1", "Know your week", "Patterns, not guesses", "hero"],
      [2, "app", "shot-1", "Watch it climb", null, "device-top"],
    ]);
  });
});

function v2Document(): V2ProjectDocument {
  const v1 = v1Document();
  return {
    kind: PROJECT_KIND as V2ProjectDocument["kind"],
    version: 2,
    appName: v1.appName,
    store: v1.store,
    template: v1.template,
    tone: v1.tone,
    seed: v1.seed,
    generatedAt: v1.generatedAt,
    sizes: v1.sizes,
    content: {
      tone: v1.content.tone as V2ProjectDocument["content"]["tone"],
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
    screenshots: v1.screenshots,
    palette: v1.palette,
    taste: null,
    style: null,
    colour: null,
  };
}

describe("v2 → v3 migration", () => {
  it("defaults background and logo to null so pixels do not change", () => {
    const next = migrateV2toV3(v2Document());
    expect(next.version).toBe(3);
    expect(next.background).toBeNull();
    expect(next.logo).toBeNull();
  });

  it("parses a v2 project into the current document", () => {
    const result = parseProject(JSON.stringify(v2Document()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.version).toBe(PROJECT_VERSION);
    expect(result.doc.background).toBeNull();
    expect(result.doc.logo).toBeNull();
    expect(result.doc.mediaAssets).toEqual([]);
    expect(result.doc.panelMedia).toEqual({});
  });

  it("chains v1 → v2 → v3 → v4 and round-trips without losing content", () => {
    const first = parseProject(JSON.stringify(v1Document()));
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.doc.version).toBe(PROJECT_VERSION);
    expect(first.doc.background).toBeNull();
    expect(first.doc.logo).toBeNull();
    expect(first.doc.mediaAssets).toEqual([]);

    const again = parseProject(serializeProject(first.doc));
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.doc.version).toBe(PROJECT_VERSION);
    expect(again.doc.content).toEqual(first.doc.content);
    expect(again.doc.background).toBeNull();
    expect(again.doc.logo).toBeNull();
    expect(again.doc.mediaAssets).toEqual([]);
    expect(again.doc.panelMedia).toEqual({});
  });
});

function v3Document(): V3ProjectDocument {
  const v2 = v2Document();
  return {
    ...v2,
    version: 3,
    background: null,
    logo: null,
  };
}

describe("v3 → v4 migration", () => {
  it("adds an empty media library and no panel media", () => {
    const next = migrateV3toV4(v3Document());
    expect(next.version).toBe(4);
    expect(next.mediaAssets).toEqual([]);
    expect(next.panelMedia).toEqual({});
    // Existing P7 fields survive unchanged.
    expect(next.background).toBeNull();
    expect(next.logo).toBeNull();
    expect(next.content).toEqual(v3Document().content);
  });

  it("opens a hand-written v3 file as v6 with no media or decoration", () => {
    const result = parseProject(JSON.stringify(v3Document()));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.version).toBe(PROJECT_VERSION);
    expect(result.doc.mediaAssets).toEqual([]);
    expect(result.doc.panelMedia).toEqual({});
  });

  it("round-trips assets and panel media in a v4 file", () => {
    const doc = migrateV5toV6(migrateV4toV5(migrateV3toV4(v3Document())));
    doc.mediaAssets = [
      {
        id: "photo-1",
        name: "hero.jpg",
        kind: "photo",
        width: 1200,
        height: 1600,
        dataUrl: PNG,
      },
    ];
    doc.panelMedia = {
      "1": {
        backdrop: {
          assetId: "photo-1",
          fit: "cover",
          scale: 1.1,
          offsetX: 0.05,
          offsetY: -0.1,
          rotate: 2,
          opacity: 0.9,
          blur: 6,
          duotone: ["#101018", "#f4d7b8"],
          scrim: 0.4,
        },
        cutout: null,
        textFx: {
          highlight: false,
          highlightColour: null,
          radius: 0.45,
          outline: false,
          outlineColour: null,
          outlineWidth: 6,
          gradient: null,
          emphasis: null,
          emphasisColour: null,
          emphasisFamily: null,
          chip: false,
          chipRotate: -4,
          rotate: 0,
        },
        stickers: [],
        badge: null,
      },
    };

    const result = parseProject(serializeProject(doc));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.doc.mediaAssets).toEqual(doc.mediaAssets);
    expect(result.doc.panelMedia).toEqual(doc.panelMedia);
  });

  it("rejects a media asset that is not an embedded image", () => {
    const doc = migrateV5toV6(migrateV4toV5(migrateV3toV4(v3Document())));
    doc.mediaAssets = [
      {
        id: "photo-1",
        name: "remote.jpg",
        kind: "photo",
        width: 1200,
        height: 1600,
        dataUrl: "https://example.com/very-long-name-for-a-photo.jpg",
      },
    ];
    const result = parseProject(serializeProject(doc));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("mediaAssets.0.dataUrl");
    expect(result.error).toMatch(/PNG, JPEG or WebP/i);
  });

  it("rejects a media data URL over 12 MB", () => {
    const doc = migrateV5toV6(migrateV4toV5(migrateV3toV4(v3Document())));
    doc.mediaAssets = [
      {
        id: "photo-1",
        name: "huge.png",
        kind: "photo",
        width: 1200,
        height: 1600,
        dataUrl: `data:image/png;base64,${"A".repeat(12_000_100)}`,
      },
    ];
    const result = parseProject(serializeProject(doc));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("mediaAssets.0.dataUrl");
  });

  it("rejects an unknown media kind", () => {
    const doc = migrateV5toV6(migrateV4toV5(migrateV3toV4(v3Document())));
    doc.mediaAssets = [
      {
        id: "photo-1",
        name: "hero.jpg",
        kind: "photo",
        width: 1200,
        height: 1600,
        dataUrl: PNG,
      },
    ];
    (doc.mediaAssets[0] as unknown as { kind: string }).kind = "video";
    const result = parseProject(serializeProject(doc));
    expect(result.ok).toBe(false);
  });
});
