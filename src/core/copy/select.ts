import { hashSeed, mulberry32 } from "../render/rng";
import { COPY_BUDGETS } from "../schema/content";
import type { LayoutKind } from "../schema/template";
import type {
  ContentSpec,
  ContentSlot,
  PanelType,
  Phrase,
  ScreenKind,
  Tone,
} from "../schema/content";
import { PHRASES, SCREEN_KINDS } from "./phrases";
import { layoutRhythm, panelLayouts } from "./rhythm";
import { panelPhrase } from "./panels";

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
  { h: "Habits for today, listed" },
  { h: "Your week, habit by habit" },
  { h: "One habit at a time" },
  { h: "A plain habit list" },
  { h: "Daily habits, kept simple" },
  { h: "Your habits, ready today" },
  { h: "Start today with one habit" },
  { h: "Today habits, one by one" },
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
      type: "app",
      screenId: input.screenIds[index] ?? `screen-${slot}`,
      headline: phrase.h,
      subhead: budgets.subhead > 0 ? (phrase.s ?? null) : null,
      layout: layouts[index] ?? "hero",
    });
  });

  return { slots, tone: input.tone, source: "library" };
}

export interface PanelBuildInput {
  /** One panel type per ordered slot. */
  kinds: PanelType[];
  screenIds: string[];
  /** Optional analyzer screen kinds, aligned to the app panels in order. */
  screenKinds?: ScreenKind[];
  tone: Tone;
  profile: "ios" | "play";
  /** Same seed + same input must always produce the same copy. */
  seed: number;
}

function pickScreenId(screenIds: string[], appIndex: number): string | null {
  if (screenIds.length === 0) return null;
  return screenIds[appIndex % screenIds.length] ?? null;
}

function appKind(screenKinds: ScreenKind[] | undefined, appIndex: number): ScreenKind {
  if (screenKinds && screenKinds[appIndex] !== undefined) {
    return screenKinds[appIndex];
  }
  return PROVISIONAL_KINDS[appIndex % PROVISIONAL_KINDS.length] as ScreenKind;
}

/**
 * Build a discriminated panel set from an ordered list of panel types.
 *
 * Panels can outnumber screenshots: only `app` and `compare` panels reference an
 * uploaded screen. Every other panel draws copy on the theme background, so a set
 * can be longer than the screenshot library.
 *
 * - `app` panels: screenId taken from `screenIds` in order, wrapping to the first
 *   screen when there are more app panels than screens. Copy from `PHRASES`, keyed
 *   by the screen's analyzer kind (or a provisional kind).
 * - `stat` panels: no generated copy — value and label are left blank for the user.
 * - `statement`, `feature`, `proof`, `cta`: copy from `PANEL_PHRASES[type][tone]`.
 * - Layout: hero for everything except `app` (rhythm-derived) and `compare`
 *   (split rhythm when a before/after pair exists).
 *
 * Deterministic: the same seed and input always produce the same slots.
 */
export function buildPanels(input: PanelBuildInput): ContentSpec {
  const budgets = COPY_BUDGETS[input.profile];
  const layouts = panelLayouts(input.kinds);
  const used = new Set<string>();
  const firstWords = new Set<string>();
  const slots: ContentSlot[] = [];
  let appIndex = 0;

  input.kinds.forEach((type, index) => {
    const slot = index + 1;
    const layout = layouts[index] ?? "hero";

    if (type === "app") {
      const screenId = pickScreenId(input.screenIds, appIndex);
      const kind = appKind(input.screenKinds, appIndex);
      appIndex += 1;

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
        type: "app",
        screenId,
        headline: phrase.h,
        subhead: budgets.subhead > 0 && phrase.s ? phrase.s : null,
        layout,
      });
      return;
    }

    if (type === "compare") {
      const layout = compareLayout(input.kinds, index);
      slots.push({
        slot,
        type: "compare",
        headline: "",
        subhead: null,
        layout,
        beforeScreenId: null,
        afterScreenId: null,
        beforeLabel: "",
        afterLabel: "",
      });
      return;
    }

    if (type === "stat") {
      // Statistcis are user-typed only: we never generate a value, label or
      // headline for a stat panel.
      slots.push({
        slot,
        type: "stat",
        headline: "",
        subhead: null,
        layout,
        value: "",
        label: "",
      });
      return;
    }

    if (type === "cta") {
      const phrase = panelPhrase("cta", input.tone, input.seed, index);
      slots.push({
        slot,
        type: "cta",
        headline: phrase.headline,
        subhead: null,
        layout,
        line: phrase.headline,
        sub: phrase.sub ?? null,
      });
      return;
    }

    const phrase = panelPhrase(type, input.tone, input.seed, index);
    const headline = phrase.headline;
    used.add(headline.toLowerCase());
    firstWords.add(firstWord(headline));

    slots.push({
      slot,
      type,
      headline,
      subhead: budgets.subhead > 0 ? (phrase.sub ?? null) : null,
      layout,
    });
  });

  return { slots, tone: input.tone, source: "library" };
}

function compareLayout(kinds: PanelType[], index: number): LayoutKind {
  // A compare panel is two screenshots side by side. Use a split rhythm layout
  // when a neighbour is also a compare or app panel, otherwise fall back to hero.
  const previous = kinds[index - 1];
  const next = kinds[index + 1];
  if (previous === "compare" || previous === "app" || next === "compare" || next === "app") {
    return "split";
  }
  return "hero";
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
