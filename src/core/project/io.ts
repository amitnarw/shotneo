import { z } from "zod";
import { PROJECT_KIND, PROJECT_VERSION } from "../schema/project";
import type { ProjectDocument } from "../schema/project";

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

const slotSchema = z.object({
  slot: z.number().int().min(1).max(8),
  screenId: z.string().min(1),
  headline: z.string().min(1).max(80),
  subhead: z.string().max(120).nullable(),
  layout: layoutSchema,
});

const contentSchema = z.object({
  tone: toneSchema,
  source: z.enum(["library", "ai", "user"]),
  slots: z.array(slotSchema).min(1).max(8),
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

const documentSchema = z.object({
  kind: z.literal(PROJECT_KIND),
  version: z.literal(PROJECT_VERSION),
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
});

export type ParseProjectResult =
  | { ok: true; doc: ProjectDocument }
  | { ok: false; error: string };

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

export function parseProject(text: string): ParseProjectResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not JSON. Choose a shotwright-project.json file." };
  }

  if (readKind(raw) !== PROJECT_KIND) {
    return {
      ok: false,
      error: "That is not a shotwright project file. Choose a .json saved with Save project.",
    };
  }

  const version = readVersion(raw);
  if (version !== PROJECT_VERSION) {
    return {
      ok: false,
      error:
        version === null
          ? "This project has no version number, so it cannot be opened safely."
          : `This project was made with version ${version}; this build opens version ${PROJECT_VERSION}.`,
    };
  }

  const parsed = documentSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.join(".") || "the file";
    return {
      ok: false,
      error: `This project is damaged at ${where}: ${first?.message ?? "unexpected value"}.`,
    };
  }

  const doc = parsed.data as ProjectDocument;

  const ids = new Set<string>();
  for (const shot of doc.screenshots) {
    if (ids.has(shot.id)) {
      return { ok: false, error: "This project has two screenshots with the same id." };
    }
    ids.add(shot.id);
  }

  for (const slot of doc.content.slots) {
    if (!ids.has(slot.screenId)) {
      return {
        ok: false,
        error: `Slot ${slot.slot} points at a screenshot that is not in this project.`,
      };
    }
  }

  return { ok: true, doc };
}

export function serializeProject(doc: ProjectDocument): string {
  return `${JSON.stringify(doc, null, 2)}\n`;
}
