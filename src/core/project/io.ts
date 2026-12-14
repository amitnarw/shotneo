import { z } from "zod";
import { LEGACY_PROJECT_KIND, PROJECT_KIND, PROJECT_VERSION } from "../schema/project";
import type { ProjectDocument } from "../schema/project";
import type { Tone } from "../schema/content";
import { DEFAULT_COLOUR_STYLE, DEFAULT_TYPE_STYLE } from "../schema/style";
import { EMPTY_SET_FX, EMPTY_TEXT_FX, MEDIA_MAX_ASSETS, MEDIA_MAX_DATA_URL } from "../schema/media";
import type { PanelMedia } from "../schema/media";

/**
 * Project import.
 *
 * Zod runs before anything is decoded or rendered, and the error strings are written
 * for a person: a version mismatch names both versions instead of saying "invalid
 * input". The module is imported lazily so the validator does not sit in the main
 * bundle for users who never save a project.
 */

const layoutSchema = z.enum(["hero", "device-top", "split", "media"]);
const toneSchema = z.enum(["bold", "warm", "technical", "playful"]);

const screenshotSchema = z.object({
  id: z.string().min(1).max(160),
  name: z.string().min(1).max(240),
  width: z.number().int().min(1).max(20000),
  height: z.number().int().min(1).max(20000),
  dataUrl: z
    .string()
    .min(32)
    .max(40_000_000)
    .refine((value) => /^data:image\/(png|jpeg);base64,/.test(value), {
      message: "Screenshots must be embedded PNG or JPEG data URLs.",
    }),
});

const sizeSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(120),
  width: z.number().int().min(1),
  height: z.number().int().min(1),
  section: z.string().min(1).max(120),
});

const tasteSchema = z.object({
  styleFamily: z.enum(["minimal", "bold", "editorial", "playful", "dark"]),
  devicePresentation: z.enum(["straight", "tilt3d", "floating", "flat"]),
  background: z.enum(["solid", "mesh", "blurApp", "grain"]),
  density: z.enum(["hero", "caption", "collage"]),
  typographyClass: z.enum(["geometric", "grotesk", "serif", "rounded"]),
  colourTreatment: z.enum(["monochrome", "accent", "duotone", "full"]),
  tone: toneSchema,
  confidence: z.number().min(0).max(1),
});

const typeStyleSchema = z.object({
  pairingId: z.string().min(1),
  headingFamily: z.string().min(1),
  bodyFamily: z.string().min(1),
  headingWeight: z.number().refine((n) => [400, 600, 700, 800].includes(n), {
    message: "headingWeight must be 400, 600, 700 or 800",
  }),
  bodyWeight: z.number().refine((n) => [400, 600].includes(n), {
    message: "bodyWeight must be 400 or 600",
  }),
  scale: z.number().min(0.85).max(1.25),
  tracking: z.number().min(-0.03).max(0.03),
  align: z.enum(["left", "center"]),
  uppercase: z.enum(["none", "headline"]),
});

const colourStyleSchema = z.object({
  mode: z.enum(["adapt", "manual"]),
  headline: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(),
  backgroundBase: z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional(),
});

const backgroundSelectionSchema = z.object({
  presetId: z.string().min(1).max(60),
  seed: z.number().int(),
  intensity: z.number().min(0).max(1),
  overlays: z.array(z.string().min(1).max(40)).max(32),
  adaptToPalette: z.boolean(),
});

const logoSchema = z.object({
  dataUrl: z
    .string()
    .min(32)
    .max(12_000_000)
    .refine((value) => /^data:image\/(png|jpeg);base64,/.test(value), {
      message: "The logo must be an embedded PNG or JPEG data URL.",
    }),
  name: z.string().min(1).max(200),
});

// ---------------------------------------------------------------------------
// v4 media schema — project-level assets plus per-slot layer settings.
// ---------------------------------------------------------------------------

const hexColour = z.string().regex(/^#[0-9a-f]{6}$/i);

const mediaAssetSchema = z.object({
  id: z.string().min(1).max(160),
  name: z.string().min(1).max(240),
  kind: z.enum(["photo", "cutout"]),
  width: z.number().int().min(1).max(20000),
  height: z.number().int().min(1).max(20000),
  dataUrl: z
    .string()
    .min(32)
    .max(MEDIA_MAX_DATA_URL)
    .refine((value) => /^data:image\/(png|jpeg|webp);base64,/.test(value), {
      message: "Media must be an embedded PNG, JPEG or WebP data URL.",
    }),
});

const backdropSchema = z.object({
  assetId: z.string().min(1).max(160),
  fit: z.enum(["cover", "contain"]),
  scale: z.number().min(0.5).max(3),
  offsetX: z.number().min(-0.5).max(0.5),
  offsetY: z.number().min(-0.5).max(0.5),
  rotate: z.number().min(-15).max(15),
  opacity: z.number().min(0.1).max(1),
  blur: z.number().min(0).max(40),
  duotone: z.tuple([hexColour, hexColour]).nullable(),
  scrim: z.number().min(0).max(0.7),
});

const cutoutSchema = z.object({
  assetId: z.string().min(1).max(160),
  placement: z.enum(["behind", "front"]),
  anchor: z.enum(["left", "right", "center"]),
  width: z.number().min(0.2).max(1.2),
  offsetY: z.number().min(-0.5).max(0.5),
  flip: z.boolean(),
  rotate: z.number().min(-20).max(20),
  shadow: z.boolean(),
});

// ---------------------------------------------------------------------------
// v5 decoration schema — type treatments, stickers and proof badges.
// ---------------------------------------------------------------------------

const textFxSchema = z.object({
  highlight: z.boolean(),
  highlightColour: hexColour.nullable(),
  radius: z.number().min(0).max(1),
  outline: z.boolean(),
  outlineColour: hexColour.nullable(),
  outlineWidth: z.number().min(1).max(12),
  gradient: z.tuple([hexColour, hexColour]).nullable(),
  emphasis: z.string().max(80).nullable(),
  emphasisColour: hexColour.nullable(),
  emphasisFamily: z.string().max(120).nullable().default(null),
  chip: z.boolean().default(false),
  chipRotate: z.number().min(-12).max(12).default(-4),
  rotate: z.number().min(-15).max(15),
});

const stickerSchema = z.object({
  glyph: z.string().min(1).max(40),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  size: z.number().min(0.03).max(0.4),
  rotate: z.number().min(-180).max(180),
  colour: hexColour.nullable(),
  stickerStyle: z.boolean(),
});

const badgeSchema = z.object({
  kind: z.enum(["laurel", "stars", "ribbon", "shield", "stamp"]),
  value: z.string().max(40),
  label: z.string().max(60),
  position: z.enum(["top-left", "top-right", "bottom-left", "bottom-right"]),
  invert: z.boolean(),
});

const v4PanelMediaSchema = z.object({
  backdrop: backdropSchema.nullable(),
  cutout: cutoutSchema.nullable(),
});

const panelMediaSchema = z.object({
  backdrop: backdropSchema.nullable().default(null),
  cutout: cutoutSchema.nullable().default(null),
  textFx: textFxSchema.default({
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
  }),
  stickers: z.array(stickerSchema).max(8).default([]),
  badge: badgeSchema.nullable().default(null),
});

// ---------------------------------------------------------------------------
// v2 slot schema — a discriminated union on `type`.
// ---------------------------------------------------------------------------

const baseSlot = z.object({
  slot: z.number().int().min(1).max(10),
  headline: z.string().min(1).max(80),
  subhead: z.string().max(120).nullable(),
  layout: layoutSchema,
  icon: z.string().max(80).nullable().optional(),
});

const appPanelSchema = z.object({
  ...baseSlot.shape,
  type: z.literal("app"),
  screenId: z.string().nullable(),
});

const statementPanelSchema = z.object({
  ...baseSlot.shape,
  type: z.literal("statement"),
});

const featurePanelSchema = z.object({
  ...baseSlot.shape,
  type: z.literal("feature"),
});

const statPanelSchema = z.object({
  ...baseSlot.shape,
  type: z.literal("stat"),
  value: z.string().max(80),
  label: z.string().max(80),
});

const proofPanelSchema = z.object({
  ...baseSlot.shape,
  type: z.literal("proof"),
  quote: z.string().max(240).nullable().optional(),
  source: z.string().max(120).nullable().optional(),
});

const comparePanelSchema = z.object({
  ...baseSlot.shape,
  type: z.literal("compare"),
  beforeScreenId: z.string().nullable(),
  afterScreenId: z.string().nullable(),
  beforeLabel: z.string().max(80),
  afterLabel: z.string().max(80),
});

const ctaPanelSchema = z.object({
  ...baseSlot.shape,
  type: z.literal("cta"),
  line: z.string().min(1).max(80),
  sub: z.string().max(120).nullable(),
});

const slotSchema = z.discriminatedUnion("type", [
  appPanelSchema,
  statementPanelSchema,
  featurePanelSchema,
  statPanelSchema,
  proofPanelSchema,
  comparePanelSchema,
  ctaPanelSchema,
]);

const contentSchema = z.object({
  tone: toneSchema,
  source: z.enum(["library", "ai", "user"]),
  slots: z.array(slotSchema).min(1).max(10),
});

// ---------------------------------------------------------------------------
// v2 schema — adds panel types, style and colour. No background or logo.
// ---------------------------------------------------------------------------

/** Current projects plus pre-rename (shotwright-era) files, normalized on parse. */
const projectKindSchema = z.union([z.literal(PROJECT_KIND), z.literal(LEGACY_PROJECT_KIND)]);

const v2DocumentSchema = z.object({
  kind: projectKindSchema,
  version: z.literal(2),
  appName: z.string().min(1).max(60),
  store: z.enum(["apple", "play"]),
  template: z.object({
    id: z.string().min(1).max(60),
    name: z.string().min(1).max(60),
  }),
  tone: toneSchema,
  seed: z.number().int(),
  generatedAt: z.string().min(1).max(40),
  sizes: z.array(sizeSchema).min(1).max(12),
  content: contentSchema,
  screenshots: z.array(screenshotSchema).min(1).max(8),
  palette: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).min(1).max(8),
  taste: tasteSchema.nullable(),
  style: typeStyleSchema.nullable().optional(),
  colour: colourStyleSchema.nullable().optional(),
});

// ---------------------------------------------------------------------------
// v3 schema — adds the background preset and the embedded logo.
// ---------------------------------------------------------------------------

const v3DocumentSchema = z.object({
  ...v2DocumentSchema.shape,
  version: z.literal(3),
  background: backgroundSelectionSchema.nullable().default(null),
  logo: logoSchema.nullable().default(null),
});

// ---------------------------------------------------------------------------
// v4 schema — adds the media asset library and per-panel media layers.
// ---------------------------------------------------------------------------

const v4DocumentSchema = z.object({
  ...v3DocumentSchema.shape,
  version: z.literal(4),
  mediaAssets: z.array(mediaAssetSchema).max(MEDIA_MAX_ASSETS).default([]),
  panelMedia: z.record(z.string().regex(/^\d{1,2}$/), v4PanelMediaSchema).default({}),
});

// ---------------------------------------------------------------------------
// v5 schema — adds text treatments, stickers and proof badges per panel.
// ---------------------------------------------------------------------------

const v5DocumentSchema = z.object({
  ...v4DocumentSchema.shape,
  version: z.literal(5),
  panelMedia: z.record(z.string().regex(/^\d{1,2}$/), panelMediaSchema).default({}),
});

// ---------------------------------------------------------------------------
// v6 schema — adds set-level seamless panorama settings.
// ---------------------------------------------------------------------------

const setFxSchema = z.object({
  seamless: z.boolean().default(false),
  panoramaAssetId: z.string().min(1).max(160).nullable().default(null),
});

const documentSchema = z.object({
  ...v5DocumentSchema.shape,
  version: z.literal(PROJECT_VERSION),
  setFx: setFxSchema.default({ ...EMPTY_SET_FX }),
});

// ---------------------------------------------------------------------------
// v1 schema (pre-P1). Slots had no `type`; every slot was an `app` panel.
// ---------------------------------------------------------------------------

const v1SlotSchema = z.object({
  slot: z.number().int().min(1).max(8),
  screenId: z.string().min(1),
  headline: z.string().min(1).max(80),
  subhead: z.string().max(120).nullable(),
  layout: layoutSchema,
});

const v1ContentSchema = z.object({
  tone: toneSchema,
  source: z.enum(["library", "ai", "user"]),
  slots: z.array(v1SlotSchema).min(1).max(8),
});

const v1DocumentSchema = z.object({
  kind: projectKindSchema,
  version: z.literal(1),
  appName: z.string().min(1).max(60),
  store: z.enum(["apple", "play"]),
  template: z.object({
    id: z.string().min(1).max(60),
    name: z.string().min(1).max(60),
  }),
  tone: toneSchema,
  seed: z.number().int(),
  generatedAt: z.string().min(1).max(40),
  sizes: z.array(sizeSchema).min(1).max(12),
  content: v1ContentSchema,
  screenshots: z.array(screenshotSchema).min(1).max(8),
  palette: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).min(1).max(8),
  taste: tasteSchema.nullable(),
});

export type ParseProjectResult =
  | { ok: true; doc: ProjectDocument }
  | { ok: false; error: string };

type V1Content = z.infer<typeof v1ContentSchema>;
export type V2ProjectDocument = z.infer<typeof v2DocumentSchema>;
export type V3ProjectDocument = z.infer<typeof v3DocumentSchema>;
export type V4ProjectDocument = z.infer<typeof v4DocumentSchema>;
export type V5ProjectDocument = z.infer<typeof v5DocumentSchema>;
interface V1ProjectDocument {
  kind: typeof PROJECT_KIND;
  version: 1;
  appName: string;
  store: "apple" | "play";
  template: { id: string; name: string };
  tone: Tone;
  seed: number;
  generatedAt: string;
  sizes: z.infer<typeof sizeSchema>[];
  content: V1Content;
  screenshots: z.infer<typeof screenshotSchema>[];
  palette: string[];
  taste: z.infer<typeof tasteSchema> | null;
}

function readVersion(raw: unknown): number | null {
  if (!raw || typeof raw !== "object") return null;
  const value = (raw as Record<string, unknown>).version;
  return typeof value === "number" ? value : null;
}

function readKind(raw: unknown): string | null {
  if (!raw || typeof raw !== "object") return null;
  const value = (raw as Record<string, unknown>).kind;
  return typeof value === "string" ? value : null;
}

function failParse(error: z.ZodError): { ok: false; error: string } {
  const first = error.issues[0];
  const where = first?.path.join(".") || "the file";
  return {
    ok: false,
    error: `This project is damaged at ${where}: ${first?.message ?? "unexpected value"}.`,
  };
}

export function parseProject(text: string): ParseProjectResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not JSON. Choose a shotneo-project.json file." };
  }

  const kind = readKind(raw);
  if (kind !== PROJECT_KIND && kind !== LEGACY_PROJECT_KIND) {
    return {
      ok: false,
      error: "That is not a shotneo project file. Choose a .json saved with Save project.",
    };
  }

  const version = readVersion(raw);
  let doc: ProjectDocument;

  if (version === 1) {
    const parsed = v1DocumentSchema.safeParse(raw);
    if (!parsed.success) return failParse(parsed.error);
    const v2 = migrateV1toV2(parsed.data as V1ProjectDocument);
    const v3 = migrateV2toV3(v2);
    const v4 = migrateV3toV4(v3);
    doc = migrateV5toV6(migrateV4toV5(v4));
    // Defence in depth: a migrated document must validate as the current version.
    const validated = documentSchema.safeParse(doc);
    if (!validated.success) return failParse(validated.error);
    doc = validated.data as ProjectDocument;
  } else if (version === 2) {
    const parsed = v2DocumentSchema.safeParse(raw);
    if (!parsed.success) return failParse(parsed.error);
    const v3 = migrateV2toV3(parsed.data);
    const v4 = migrateV3toV4(v3);
    doc = migrateV5toV6(migrateV4toV5(v4));
    const validated = documentSchema.safeParse(doc);
    if (!validated.success) return failParse(validated.error);
    doc = validated.data as ProjectDocument;
  } else if (version === 3) {
    const parsed = v3DocumentSchema.safeParse(raw);
    if (!parsed.success) return failParse(parsed.error);
    doc = migrateV5toV6(migrateV4toV5(migrateV3toV4(parsed.data as V3ProjectDocument)));
    const validated = documentSchema.safeParse(doc);
    if (!validated.success) return failParse(validated.error);
    doc = validated.data as ProjectDocument;
  } else if (version === 4) {
    const parsed = v4DocumentSchema.safeParse(raw);
    if (!parsed.success) return failParse(parsed.error);
    doc = migrateV5toV6(migrateV4toV5(parsed.data as V4ProjectDocument));
    const validated = documentSchema.safeParse(doc);
    if (!validated.success) return failParse(validated.error);
    doc = validated.data as ProjectDocument;
  } else if (version === 5) {
    const parsed = v5DocumentSchema.safeParse(raw);
    if (!parsed.success) return failParse(parsed.error);
    doc = migrateV5toV6(parsed.data as V5ProjectDocument);
    const validated = documentSchema.safeParse(doc);
    if (!validated.success) return failParse(validated.error);
    doc = validated.data as ProjectDocument;
  } else if (version === PROJECT_VERSION) {
    const parsed = documentSchema.safeParse(raw);
    if (!parsed.success) return failParse(parsed.error);
    doc = parsed.data as ProjectDocument;
  } else {
    return {
      ok: false,
      error:
        version === null
          ? "This project has no version number, so it cannot be opened safely."
          : `This project was made with version ${version}; this build opens version ${PROJECT_VERSION}.`,
    };
  }

  const ids = new Set<string>();
  for (const shot of doc.screenshots) {
    if (ids.has(shot.id)) {
      return { ok: false, error: "This project has two screenshots with the same id." };
    }
    ids.add(shot.id);
  }

  const mediaIds = new Set<string>();
  for (const asset of doc.mediaAssets) {
    if (mediaIds.has(asset.id)) {
      return { ok: false, error: "This project has two media images with the same id." };
    }
    mediaIds.add(asset.id);
  }

  for (const slot of doc.content.slots) {
    const refs: string[] = [];
    if (slot.type === "app" && slot.screenId) refs.push(slot.screenId);
    if (slot.type === "compare") {
      if (slot.beforeScreenId) refs.push(slot.beforeScreenId);
      if (slot.afterScreenId) refs.push(slot.afterScreenId);
    }
    for (const ref of refs) {
      if (!ids.has(ref)) {
        return {
          ok: false,
          error: `Slot ${slot.slot} points at a screenshot that is not in this project.`,
        };
      }
    }
  }

  // Normalize pre-rename files to the current kind so the next save is a shotneo file.
  return { ok: true, doc: { ...doc, kind: PROJECT_KIND } };
}

export function migrateV1toV2(doc: V1ProjectDocument): V2ProjectDocument {
  return {
    kind: doc.kind,
    version: 2,
    appName: doc.appName,
    store: doc.store,
    template: doc.template,
    tone: doc.tone,
    seed: doc.seed,
    generatedAt: doc.generatedAt,
    sizes: doc.sizes,
    content: {
      tone: doc.content.tone,
      source: doc.content.source,
      slots: doc.content.slots.map((slot) => ({
        type: "app" as const,
        screenId: slot.screenId,
        headline: slot.headline,
        subhead: slot.subhead,
        layout: slot.layout,
        slot: slot.slot,
      })),
    },
    screenshots: doc.screenshots,
    palette: doc.palette,
    taste: doc.taste,
    style: DEFAULT_TYPE_STYLE,
    colour: DEFAULT_COLOUR_STYLE,
  };
}

/**
 * v2 → v3. Older projects never chose a background or a logo, so both default
 * to `null`, which keeps their rendered pixels exactly as they were.
 */
export function migrateV2toV3(doc: V2ProjectDocument): V3ProjectDocument {
  return {
    ...doc,
    version: 3,
    background: null,
    logo: null,
    style: (doc.style as V2ProjectDocument["style"]) ?? null,
    colour: (doc.colour as V2ProjectDocument["colour"]) ?? null,
  };
}

/**
 * v3 → v4. Pre-P8 projects have no media, so the library and every slot's layer
 * settings default to empty. Their pixels are unchanged until the user uploads.
 */
export function migrateV3toV4(doc: V3ProjectDocument): V4ProjectDocument {
  return {
    ...doc,
    version: 4,
    style: (doc.style as V4ProjectDocument["style"]) ?? null,
    colour: (doc.colour as V4ProjectDocument["colour"]) ?? null,
    mediaAssets: [],
    panelMedia: {},
  };
}

/**
 * v4 → v5. P9 decoration defaults to "off": no highlight, no stickers, no badge,
 * so a P8 project keeps every pixel until the user turns a treatment on.
 */
export function migrateV4toV5(doc: V4ProjectDocument): V5ProjectDocument {
  const panelMedia: Record<string, PanelMedia> = {};
  for (const [slot, media] of Object.entries(doc.panelMedia ?? {})) {
    panelMedia[slot] = {
      backdrop: media.backdrop,
      cutout: media.cutout,
      textFx: { ...EMPTY_TEXT_FX },
      stickers: [],
      badge: null,
    };
  }
  return {
    ...doc,
    version: 5,
    style: (doc.style as V5ProjectDocument["style"]) ?? null,
    colour: (doc.colour as V5ProjectDocument["colour"]) ?? null,
    panelMedia,
  };
}

/**
 * v5 → v6. Seamless sets are off by default: a P9 project keeps its per-panel
 * backdrops and exact pixels until the user chooses a panorama.
 */
export function migrateV5toV6(doc: V5ProjectDocument): ProjectDocument {
  return {
    ...doc,
    kind: PROJECT_KIND,
    version: PROJECT_VERSION,
    style: (doc.style as ProjectDocument["style"]) ?? null,
    colour: (doc.colour as ProjectDocument["colour"]) ?? null,
    setFx: { ...EMPTY_SET_FX },
  };
}

export function serializeProject(doc: ProjectDocument): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}
