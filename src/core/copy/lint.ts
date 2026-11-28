import { COPY_BUDGETS } from "../schema/content";

/**
 * Claim linter. Runs on library copy, AI copy and anything the user types.
 *
 * Store review rejects or down-ranks listings that claim rankings, prices or awards,
 * and Play additionally polices "free" and "download now" style calls in screenshots.
 * Policy text changes, so keep the rules boring and the messages explainable.
 */

/**
 * Display forms of the same rules, handed to the model so it does not have to guess,
 * and echoed back by the server-side lint. Keep in sync with `BANNED`.
 */
export const BANNED_TERMS = [
  "#1",
  "no. 1",
  "number one",
  "best",
  "top",
  "leading",
  "most popular",
  "award",
  "winner",
  "price",
  "free",
  "download now",
] as const;

const BANNED: Array<{ rule: string; pattern: RegExp }> = [
  { rule: "ranking", pattern: /#\s?1\b/i },
  { rule: "ranking", pattern: /\bno\.?\s?1\b/i },
  { rule: "ranking", pattern: /\bnumber one\b/i },
  { rule: "superlative", pattern: /\bbest\b/i },
  { rule: "superlative", pattern: /\btop\b/i },
  { rule: "superlative", pattern: /\bleading\b/i },
  { rule: "superlative", pattern: /\bmost popular\b/i },
  { rule: "award", pattern: /\baward\b/i },
  { rule: "award", pattern: /\bwinner\b/i },
  { rule: "price", pattern: /\$\s?\d/ },
  { rule: "price", pattern: /\bprice\b/i },
  { rule: "price", pattern: /\bfree\b/i },
  { rule: "callToAction", pattern: /\bdownload now\b/i },
];

const EMOJI = /\p{Extended_Pictographic}/u;

export interface LintViolation {
  rule: string;
  term: string;
  severity: "error" | "warning";
  message: string;
}

export interface LintResult {
  ok: boolean;
  violations: LintViolation[];
}

export function lintCopy(
  text: string,
  profile: "ios" | "play",
  role: "headline" | "subhead" = "headline",
): LintResult {
  const violations: LintViolation[] = [];
  const budget = COPY_BUDGETS[profile][role];
  // Play enforces screenshot copy hard; App Store review is less mechanical, so the
  // same claim is surfaced as a warning there rather than blocking an export.
  const claimSeverity = profile === "play" ? "error" : "warning";

  for (const { rule, pattern } of BANNED) {
    const match = text.match(pattern);
    if (match) {
      violations.push({
        rule,
        term: match[0],
        severity: claimSeverity,
        message: `"${match[0]}" is a ${rule} claim; ${profile === "play" ? "Play rejects these." : "App Store review may object."}`,
      });
    }
  }

  if (EMOJI.test(text)) {
    violations.push({
      rule: "emoji",
      term: "emoji",
      severity: profile === "play" ? "error" : "warning",
      message: "Emoji render inconsistently across locales.",
    });
  }

  if (text.length > budget) {
    violations.push({
      rule: "length",
      term: `${text.length} chars`,
      severity: "error",
      message: `${text.length} characters exceeds the ${budget}-character limit for this ${role}.`,
    });
  }

  if (role === "headline" && text.trim().length === 0) {
    violations.push({
      rule: "empty",
      term: "empty",
      severity: "error",
      message: "A headline is required.",
    });
  }

  return { ok: !violations.some((v) => v.severity === "error"), violations };
}

/** Set-level rules: no duplicate headline, and slots 1-3 must not share a first word. */
export function lintSet(headlines: string[]): LintResult {
  const violations: LintViolation[] = [];
  const seen = new Map<string, number>();

  headlines.forEach((headline, index) => {
    const key = headline.trim().toLowerCase();
    const previous = seen.get(key);
    if (previous !== undefined) {
      violations.push({
        rule: "duplicate",
        term: headline,
        severity: "error",
        message: `Slots ${previous + 1} and ${index + 1} use the same headline.`,
      });
    } else {
      seen.set(key, index);
    }
  });

  const firstWords = headlines.slice(0, 3).map(firstWordOf);
  firstWords.forEach((word, index) => {
    if (!word) return;
    const earlier = firstWords.indexOf(word);
    if (earlier !== index) {
      violations.push({
        rule: "repeatedFirstWord",
        term: word,
        severity: "warning",
        message: `Slots ${earlier + 1} and ${index + 1} both start with "${word}".`,
      });
    }
  });

  return { ok: !violations.some((v) => v.severity === "error"), violations };
}

function firstWordOf(text: string): string {
  return (text.trim().split(/\s+/)[0] ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
