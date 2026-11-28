import { HARD_EXCLUSIONS } from "../schema/analysis";
import type { HardExclusion, ScreenAnalysis } from "../schema/analysis";
import { hamming } from "./phash";
import { THRESHOLDS } from "./thresholds";

/**
 * Ranking and slot assignment, per `docs/06-analyzer.md §6`.
 *
 * Two things matter more than the weights:
 *   1. Hard exclusions are absolute — a keyboard screenshot never ships.
 *   2. Slot 1 and slot 2 must not be the same kind. Two lists back to back is the
 *      classic amateur tell, and the rule costs nothing to enforce.
 */

const EXCLUSION_REASON: Record<HardExclusion, string> = {
  hasKeyboard: "Skipped: keyboard is open (the bottom third is a keypad).",
  hasSystemDialog: "Skipped: a system dialog covers the app.",
  hasError: "Skipped: an error alert is visible.",
  hasDebugBanner: "Skipped: a debug banner is showing at the top.",
  hasToast: "Skipped: a toast notification covers the UI.",
  isSplashOrLogin: "Skipped: splash or login screen — no app content.",
};

const EMPTY_REASON = "Skipped: empty state — no data visible.";

export function rankScreens(analyses: ScreenAnalysis[]): ScreenAnalysis[] {
  const n = analyses.length;
  if (n === 0) return [];

  const distances = analyses.map((a, i) => {
    let min = 64;
    analyses.forEach((b, j) => {
      if (i === j) return;
      min = Math.min(min, hamming(a.hash, b.hash));
    });
    return min;
  });

  const scored = analyses.map((analysis, index) => {
    const uniqueness = clamp01(1 - (distances[index] ?? 64) / 24);
    const hero =
      analysis.descriptors.hasChart ||
      analysis.descriptors.hasMap ||
      analysis.descriptors.hasPhoto ||
      analysis.descriptors.hasNumbers
        ? 1
        : analysis.descriptors.focal === "middle"
          ? 0.55
          : 0.35;
    const flow = n <= 1 ? 1 : 1 - index / (n - 1);
    const artifacts = triggeredGates(analysis).length > 0 ? 1 : 0;
    const textHeavy = analysis.quality.textHeavy ? 1 : 0;

    const score =
      THRESHOLDS.weightUniqueness * uniqueness +
      THRESHOLDS.weightRichness * analysis.richness +
      THRESHOLDS.weightHero * hero +
      THRESHOLDS.weightFlow * flow -
      THRESHOLDS.weightArtifacts * artifacts -
      THRESHOLDS.weightTextHeavy * textHeavy;

    return {
      analysis: { ...analysis, score: round3(score), slot: null as number | null, reasons: [] as string[] },
      index,
      uniqueness,
    };
  });

  // ---------------------------------------------------------------- duplicates
  const duplicateOf = new Map<number, number>();
  const pairs: Array<{ a: number; b: number; distance: number }> = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = analyses[i] as ScreenAnalysis;
      const b = analyses[j] as ScreenAnalysis;
      const distance = hamming(a.hash, b.hash);
      if (distance < THRESHOLDS.duplicateDistance) pairs.push({ a: i, b: j, distance });
    }
  }
  pairs.sort((x, y) => x.distance - y.distance);

  for (const pair of pairs) {
    if (duplicateOf.has(pair.a) || duplicateOf.has(pair.b)) continue;
    const a = scored[pair.a];
    const b = scored[pair.b];
    if (!a || !b) continue;
    const loser = a.analysis.score >= b.analysis.score ? b : a;
    const keeper = loser === a ? b : a;
    duplicateOf.set(loser.index, keeper.index);
    loser.analysis.reasons.push(
      `Skipped: duplicate of screenshot ${keeper.index + 1} (same screen).`,
    );
  }

  // ------------------------------------------------------------- exclusions
  const eligible: typeof scored = [];
  const blocked: typeof scored = [];

  for (const entry of scored) {
    if (duplicateOf.has(entry.index)) {
      blocked.push(entry);
      continue;
    }

    const reasons = triggeredGates(entry.analysis).map((gate) => EXCLUSION_REASON[gate]);
    // An empty state is only worth skipping when a real screen can take its place.
    if (entry.analysis.quality.isEmpty && n >= 2) reasons.push(EMPTY_REASON);

    if (reasons.length > 0) {
      entry.analysis.reasons.push(...reasons);
      blocked.push(entry);
    } else {
      eligible.push(entry);
    }
  }

  // A listing with every screenshot excluded is worse than a mediocre one.
  const pool = eligible.length > 0 ? eligible : [...scored].sort(
    (x, y) => triggeredGates(x.analysis).length - triggeredGates(y.analysis).length,
  );
  if (eligible.length === 0) {
    pool.forEach((entry) =>
      entry.analysis.reasons.push("Kept anyway: every screenshot was flagged; using the least problematic."),
    );
  }

  pool.sort((x, y) => y.analysis.score - x.analysis.score || x.index - y.index);

  const ordered: typeof pool = [];
  const first = pool[0];
  if (first) ordered.push(first);

  const second = pool.find(
    (entry) => entry !== first && entry.analysis.descriptors.kind !== first?.analysis.descriptors.kind,
  );
  if (second) ordered.push(second);

  for (const entry of pool) if (!ordered.includes(entry)) ordered.push(entry);

  ordered.forEach((entry, index) => {
    const slot = index + 1;
    entry.analysis.slot = slot;
    const summary = entry.analysis.descriptors.summary;
    if (slot === 1) {
      entry.analysis.reasons.unshift(
        `Chosen first: ${summary}, most unique screen, ${Math.round(entry.analysis.richness * 100)}% richness.`,
      );
    } else {
      entry.analysis.reasons.unshift(`Slot ${slot}: ${summary}.`);
    }
  });

  return [...ordered, ...blocked]
    .sort((x, y) => {
      const sx = x.analysis.slot ?? 999;
      const sy = y.analysis.slot ?? 999;
      return sx - sy || x.index - y.index;
    })
    .map((entry) => entry.analysis);
}

export function triggeredGates(analysis: ScreenAnalysis): HardExclusion[] {
  return HARD_EXCLUSIONS.filter((gate) => analysis.quality[gate] === true);
}

/** Screens that will actually appear in the set, in slot order. */
export function usableScreens(analyses: ScreenAnalysis[]): ScreenAnalysis[] {
  return analyses
    .filter((analysis) => analysis.slot !== null)
    .sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}
