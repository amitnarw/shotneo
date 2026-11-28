import { hashSeed } from "../render/rng";
import { TASTE_AXES } from "../schema/taste";
import type { TasteAxes, TasteAxis, TasteCard, TasteRound } from "../schema/taste";
import type { StyleFamily, TemplateMeta } from "../schema/template";
import type { Tone } from "../schema/content";

const AXIS_COPY: Record<TasteAxis, { question: string; hint: string }> = {
  styleFamily: {
    question: "Which look feels like your app?",
    hint: "Type, colour and mood — not the screenshot.",
  },
  devicePresentation: {
    question: "How should the phone sit?",
    hint: "The frame sets the tone before anyone reads a word.",
  },
  background: {
    question: "What belongs behind the screen?",
    hint: "Backgrounds carry colour; the app stays the focus.",
  },
  density: {
    question: "How much should one image say?",
    hint: "One big idea, or several at once.",
  },
};

const CAPTIONS: Record<TasteAxis, Record<string, string>> = {
  styleFamily: {
    minimal: "Minimal",
    bold: "Bold type",
    editorial: "Editorial",
    playful: "Playful",
    dark: "Dark premium",
  },
  devicePresentation: {
    straight: "Framed straight",
    tilt3d: "Tilted 3D",
    floating: "Floating",
    flat: "Flat crop",
  },
  background: {
    solid: "Flat colour",
    mesh: "Mesh gradient",
    blurApp: "Blurred app",
    grain: "Grain",
  },
  density: {
    hero: "One big hero",
    caption: "Caption-heavy",
    collage: "Collage",
  },
};

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** A family implies a voice. Dark reads technical, editorial reads warm. */
export function toneForFamily(family: StyleFamily): Tone {
  switch (family) {
    case "bold":
      return "bold";
    case "editorial":
      return "warm";
    case "dark":
      return "technical";
    case "playful":
      return "playful";
    case "minimal":
    default:
      return "bold";
  }
}

export function axesForTemplate(template: TemplateMeta): TasteAxes {
  return {
    styleFamily: template.family,
    devicePresentation: template.device,
    background: template.background,
    density: template.density,
    typographyClass: template.typography,
    colourTreatment: template.colour,
    tone: toneForFamily(template.family),
  };
}

/** Axis name to the template field that carries it. */
const TEMPLATE_KEY = {
  styleFamily: "family",
  devicePresentation: "device",
  background: "background",
  density: "density",
} as const;

export function cardFor(template: TemplateMeta, axis: TasteAxis): TasteCard {
  const value = template[TEMPLATE_KEY[axis]];
  return {
    id: `${axis}:${template.id}`,
    templateId: template.id,
    label: template.name,
    caption: CAPTIONS[axis][value] ?? String(value),
    axes: axesForTemplate(template),
  };
}

function affinityOf(template: TemplateMeta, palette: string[]): number {
  const value = template.paletteAffinity(palette);
  return Number.isFinite(value) ? clamp01(value) : 0;
}

/**
 * How much a candidate adds to the cards already chosen.
 *
 * The axis being asked about dominates, so round 2 really does compare device
 * treatments. Family preference only applies when the library has at least three
 * distinct values on the axis — otherwise it would fill a "background" round with
 * three flat-colour cards and teach nothing.
 */
function scoreCandidate(input: {
  candidate: TemplateMeta;
  chosen: TemplateMeta[];
  axis: TasteAxis;
  affinity: number;
  familyBonus: number;
  preferFamily?: StyleFamily | undefined;
  salt: number;
}): number {
  const { candidate, chosen, axis, affinity, familyBonus, preferFamily, salt } = input;
  let score = affinity * 0.8 + ((hashSeed(`${axis}|${candidate.id}|${salt}`) % 997) / 997) * 0.35;

  if (preferFamily && familyBonus > 0 && candidate.family === preferFamily) {
    score += familyBonus;
  }

  for (const existing of chosen) {
    if (existing[TEMPLATE_KEY[axis]] !== candidate[TEMPLATE_KEY[axis]]) score += 4;
    if (existing.family !== candidate.family) score += 1.2;
    if (existing.background !== candidate.background) score += 0.6;
    if (existing.density !== candidate.density) score += 0.4;
    if (existing.device !== candidate.device) score += 0.4;
  }

  return score;
}

export interface BuildRoundInput {
  axis: TasteAxis;
  templates: TemplateMeta[];
  palette: string[];
  /** Keeps later rounds near the family the user already chose. */
  preferFamily?: StyleFamily;
  /** Guarantees a card the previous attempt did not show. Used by "Neither". */
  mustInclude?: string;
  /** Changes tie-breaks between attempts so retries differ. */
  salt?: number;
  limit?: number;
}

export function buildRound(input: BuildRoundInput): TasteRound {
  const limit = Math.min(input.limit ?? 3, input.templates.length);
  const copy = AXIS_COPY[input.axis];
  const ordered = [...input.templates].sort((a, b) => a.id.localeCompare(b.id));
  if (ordered.length === 0) return { axis: input.axis, ...copy, cards: [] };

  const affinity = new Map(ordered.map((t) => [t.id, affinityOf(t, input.palette)]));
  const familyBonus = new Set(ordered.map((t) => t[TEMPLATE_KEY[input.axis]])).size >= 3 ? 2.5 : 0;
  const salt = input.salt ?? 0;

  const chosen: TemplateMeta[] = [];

  const forced = input.mustInclude
    ? ordered.find((t) => t.id === input.mustInclude)
    : undefined;
  if (forced) chosen.push(forced);

  // Seed the round: an explicit card, or the best single candidate.
  if (chosen.length === 0) {
    let best = ordered[0] as TemplateMeta;
    let bestScore = -Infinity;
    for (const candidate of ordered) {
      const score = scoreCandidate({
        candidate,
        chosen,
        axis: input.axis,
        affinity: affinity.get(candidate.id) ?? 0,
        familyBonus,
        preferFamily: input.preferFamily,
        salt,
      });
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
    chosen.push(best);
  }

  const remaining = ordered.filter((t) => !chosen.some((c) => c.id === t.id));
  while (chosen.length < limit && remaining.length > 0) {
    let bestIndex = 0;
    let bestScore = -Infinity;
    remaining.forEach((candidate, index) => {
      const score = scoreCandidate({
        candidate,
        chosen,
        axis: input.axis,
        affinity: affinity.get(candidate.id) ?? 0,
        familyBonus,
        preferFamily: input.preferFamily,
        salt,
      });
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    });
    const [next] = remaining.splice(bestIndex, 1);
    if (next) chosen.push(next);
  }

  return {
    axis: input.axis,
    ...copy,
    cards: chosen.map((template) => cardFor(template, input.axis)),
  };
}

/** The four rounds, all of them, built from the current library. */
export function buildRounds(input: {
  templates: TemplateMeta[];
  palette: string[];
  preferFamily?: StyleFamily;
  salt?: number;
}): TasteRound[] {
  return TASTE_AXES.map((axis) => buildRound({ ...input, axis }));
}
