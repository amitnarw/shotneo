import { DEFAULT_TASTE } from "../schema/taste";
import type { TasteAxes, TasteCard, TasteRound, TasteVector } from "../schema/taste";
import type { Profile, TemplateMeta } from "../schema/template";
import { axesForTemplate, buildRound, buildRounds, clamp01 } from "./rounds";

export interface TasteSession {
  profile: Profile;
  palette: string[];
  templates: TemplateMeta[];
  rounds: TasteRound[];
  index: number;
  vector: TasteVector;
  /** Card ids, in order. Empty until the first pick. */
  picks: string[];
  rejected: string[];
  done: boolean;
}

export interface StartSessionInput {
  templates: TemplateMeta[];
  palette: string[];
  profile: Profile;
  /** Existing vector, so a second calibration starts from the current look. */
  vector?: TasteVector;
}

export function startSession(input: StartSessionInput): TasteSession {
  const vector: TasteVector = { ...(input.vector ?? DEFAULT_TASTE) };

  const rounds = buildRounds({
    templates: input.templates,
    palette: input.palette,
    ...(input.vector ? { preferFamily: input.vector.styleFamily } : {}),
  });

  return {
    profile: input.profile,
    palette: input.palette,
    templates: input.templates,
    rounds,
    index: 0,
    vector,
    picks: [],
    rejected: [],
    done: false,
  };
}

export function currentRound(session: TasteSession): TasteRound | null {
  return session.rounds[session.index] ?? null;
}

export function roundCount(session: TasteSession): number {
  return session.rounds.length;
}

/** A pick sets the whole look, so a vector always describes a real template. */
export function applyCard(vector: TasteVector, card: TasteCard, confidence: number): TasteVector {
  return { ...vector, ...card.axes, confidence: clamp01(confidence) };
}

/**
 * Rebuild the remaining rounds around the choice just made, so the next question
 * does not drag the user back to a style they already turned down.
 */
function rebuildTail(session: TasteSession, nextIndex: number): TasteRound[] {
  if (nextIndex >= session.rounds.length) return session.rounds;
  const tail = session.rounds.slice(nextIndex).map((round) =>
    buildRound({
      axis: round.axis,
      templates: session.templates,
      palette: session.palette,
      preferFamily: session.vector.styleFamily,
      salt: session.picks.length,
    }),
  );
  return [...session.rounds.slice(0, nextIndex), ...tail];
}

export function pickCard(session: TasteSession, cardId: string): TasteSession {
  const round = currentRound(session);
  const card = round?.cards.find((c) => c.id === cardId);
  if (!round || !card) return session;

  const picks = [...session.picks, card.id];
  const confidence = picks.length / session.rounds.length;
  const nextIndex = session.index + 1;
  const vector = applyCard(session.vector, card, confidence);
  const next: TasteSession = {
    ...session,
    vector,
    picks,
    index: nextIndex,
    done: nextIndex >= session.rounds.length,
  };
  return { ...next, rounds: rebuildTail(next, nextIndex) };
}

/**
 * "Neither" is information too. It forces at least one card the user has not seen,
 * which with a four-template library is the difference between a genuinely new set
 * and the same three cards again.
 */
export function chooseNeither(session: TasteSession): TasteSession {
  const round = currentRound(session);
  if (!round) return session;

  const shown = new Set(round.cards.map((c) => c.templateId));
  const fresh = session.templates
    .filter((t) => !shown.has(t.id))
    .sort((a, b) => affinity(b, session.palette) - affinity(a, session.palette));

  const rejected = [...session.rejected, ...round.cards.map((c) => c.id)];
  const rebuilt = buildRound({
    axis: round.axis,
    templates: session.templates,
    palette: session.palette,
    ...(fresh[0] ? { mustInclude: fresh[0].id } : {}),
    ...(session.picks.length > 0 ? { preferFamily: session.vector.styleFamily } : {}),
    salt: rejected.length,
  });

  const rounds = session.rounds.map((r, i) => (i === session.index ? rebuilt : r));
  return { ...session, rounds, rejected };
}

/** Picks the best card on screen. One tap, same information as a considered click. */
export function chooseSurprise(session: TasteSession): TasteSession {
  const round = currentRound(session);
  if (!round || round.cards.length === 0) return session;

  const best = [...round.cards].sort((a, b) => {
    const aTemplate = session.templates.find((t) => t.id === a.templateId);
    const bTemplate = session.templates.find((t) => t.id === b.templateId);
    const aAffinity = aTemplate ? affinity(aTemplate, session.palette) : 0;
    const bAffinity = bTemplate ? affinity(bTemplate, session.palette) : 0;
    return bAffinity - aAffinity;
  })[0];

  return best ? pickCard(session, best.id) : session;
}

function affinity(template: TemplateMeta, palette: string[]): number {
  return clamp01(template.paletteAffinity(palette));
}

export function tasteScore(vector: TasteVector, template: TemplateMeta): number {
  const axes = axesForTemplate(template);
  const weights: Array<[keyof TasteAxes, number]> = [
    ["styleFamily", 3],
    ["background", 1.5],
    ["density", 1.5],
    ["devicePresentation", 1],
    ["typographyClass", 1],
    ["colourTreatment", 0.5],
  ];

  const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
  const score = weights.reduce(
    (sum, [key, weight]) => sum + (axes[key] === vector[key] ? weight : 0),
    0,
  );
  return score / total;
}

/** Best template for a vector, or null when there is no opinion yet. */
export function bestTemplate(
  vector: TasteVector | null,
  templates: TemplateMeta[],
): TemplateMeta | null {
  if (!vector || vector.confidence <= 0 || templates.length === 0) return null;
  return [...templates].sort((a, b) => {
    const delta = tasteScore(vector, b) - tasteScore(vector, a);
    if (delta !== 0) return delta;
    return a.id.localeCompare(b.id);
  })[0] ?? null;
}

/** Gallery order: the calibrated look first, then affinity for the palette. */
export function sortForTaste(
  templates: TemplateMeta[],
  palette: string[],
  vector: TasteVector | null,
): TemplateMeta[] {
  return [...templates].sort((a, b) => {
    if (vector && vector.confidence > 0) {
      const delta = tasteScore(vector, b) - tasteScore(vector, a);
      if (delta !== 0) return delta;
    }
    const delta = affinity(b, palette) - affinity(a, palette);
    if (delta !== 0) return delta;
    return a.id.localeCompare(b.id);
  });
}
