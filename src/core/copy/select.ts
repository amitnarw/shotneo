import { hashSeed, mulberry32 } from "../render/rng";
import { COPY_BUDGETS } from "../schema/content";
import type { ContentSpec, ContentSlot, Phrase, ScreenKind, Tone } from "../schema/content";
import { PHRASES, SCREEN_KINDS } from "./phrases";
import { layoutRhythm } from "./rhythm";

export interface ContentInput {
  /** One screen kind per ordered slot. */
  kinds: ScreenKind[];
  screenIds: string[];
  tone: Tone;
  profile: "ios" | "play";
  /** Same seed + same input must always produce the same copy. */
  seed: number;
}

const TONE_ORDER: Tone[] = ["bold", "warm", "technical", "playful"];

/** Last-resort phrases so an eight-slot set always resolves. */
const SPARE: Phrase[] = [
  { h: "Made for you" },
  { h: "Everything in place" },
  { h: "Fast where it counts" },
  { h: "Ready when you are" },
  { h: "A place for it all" },
  { h: "Small app, big help" },
  { h: "Quietly brilliant" },
  { h: "Less tapping, more living" },
];

export function firstWord(headline: string): string {
  const word = headline.trim().split(/\s+/)[0] ?? "";
  return word.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function shuffle<T>(items: readonly T[], seed: number): T[] {
  const random = mulberry32(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = out[i] as T;
    const b = out[j] as T;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

function candidatePools(kind: ScreenKind, tone: Tone, seed: number, slot: number): Phrase[][] {
  const pools: Phrase[][] = [];
  const tag = `${kind}|${tone}|${slot}|${seed}`;

  // Preferred: the requested kind and tone.
  pools.push(shuffle(PHRASES[kind][tone], hashSeed(`${tag}|own`)));

  // Same kind, other tones: keeps the screen type right when a tone runs dry.
  for (const other of TONE_ORDER) {
    if (other === tone) continue;
    pools.push(shuffle(PHRASES[kind][other], hashSeed(`${tag}|${other}`)));
  }

  // Different kind, same tone: better than repeating a headline.
  for (const otherKind of SCREEN_KINDS) {
    if (otherKind === kind) continue;
    pools.push(shuffle(PHRASES[otherKind][tone], hashSeed(`${tag}|${otherKind}`)));
  }

  pools.push(SPARE);
  return pools;
}

/**
 * Pick a phrase for one slot, respecting budgets and set-level uniqueness.
 *
 * The first three slots carry the decision, so they must not open with the same
 * word — three "Your…" headlines in a row read as a template, not a product.
 */
function pickPhrase(options: {
  kind: ScreenKind;
  tone: Tone;
  seed: number;
  slot: number;
  used: Set<string>;
  firstWords: Set<string>;
  maxHeadline: number;
  maxSubhead: number;
}): Phrase {
  const { kind, tone, seed, slot, used, firstWords, maxHeadline, maxSubhead } = options;

  const fits = (phrase: Phrase, checkFirstWord: boolean): boolean => {
    if (phrase.h.length > maxHeadline) return false;
    if (phrase.s && maxSubhead > 0 && phrase.s.length > maxSubhead) return false;
    if (used.has(phrase.h.toLowerCase())) return false;
    if (checkFirstWord && slot <= 3 && firstWords.has(firstWord(phrase.h))) return false;
    return true;
  };

  const pools = candidatePools(kind, tone, seed, slot);
  for (const checkFirstWord of [true, false]) {
    for (const pool of pools) {
      for (const phrase of pool) {
        if (fits(phrase, checkFirstWord)) return phrase;
      }
    }
  }

  // Unreachable with the current library, but never return undefined.
  return { h: "Made for you" };
}

export function buildContent(input: ContentInput): ContentSpec {
  const budgets = COPY_BUDGETS[input.profile];
  const used = new Set<string>();
  const firstWords = new Set<string>();
  const slots: ContentSlot[] = [];
  const layouts = layoutRhythm(input.kinds);

  input.kinds.forEach((kind, index) => {
    const slot = index + 1;
    const phrase = pickPhrase({
      kind,
      tone: input.tone,
      seed: input.seed,
      slot,
      used,
      firstWords,
      maxHeadline: budgets.headline,
      maxSubhead: budgets.subhead,
    });

    used.add(phrase.h.toLowerCase());
    firstWords.add(firstWord(phrase.h));

    slots.push({
      slot,
      screenId: input.screenIds[index] ?? `screen-${slot}`,
      headline: phrase.h,
      subhead: budgets.subhead > 0 && phrase.s ? phrase.s : null,
      layout: layouts[index] ?? "hero",
    });
  });

  return { slots, tone: input.tone, source: "library" };
}

/**
 * A provisional kind order used until the analyzer exists to classify screens.
 *
 * Ordered the way listing screenshots usually appear: the working screen first,
 * then the analytical one, then account/settings, then the long tail.
 */
export const PROVISIONAL_KINDS: ScreenKind[] = [
  "list",
  "chart",
  "settings",
  "detail",
  "form",
  "paywall",
  "onboarding",
  "unknown",
];

export function provisionalKinds(count: number): ScreenKind[] {
  return Array.from({ length: count }, (_, i) => PROVISIONAL_KINDS[i % PROVISIONAL_KINDS.length] as ScreenKind);
}
