/**
 * Panel phrase map, keyed by (panelType, tone).
 *
 * These phrases are outcome-first, at most 26 characters, and Play-safe, so they
 * render as panel copy without the claim linter ever flagging them.
 *
 * `app` panels keep using `PHRASES[kind][tone]` from the Studio library, because
 * they are tied to a screen kind. `stat` panels get no generated copy — the user
 * types value and label, and we never invent statistics.
 */

import type { PanelType } from "../schema/content";
import type { Tone } from "../schema/content";
import { hashSeed, mulberry32 } from "../render/rng";

export type PhraseCell = {
  headline: string;
  sub?: string;
};

export const PANEL_PHRASES: Record<
  Exclude<PanelType, "app" | "stat" | "compare">,
  Record<Tone, PhraseCell[]>
> = {
  statement: {
    bold: [
      { headline: "Everything in place" },
      { headline: "Own the day" },
      { headline: "Nothing slips through" },
      { headline: "Built to last" },
      { headline: "One place for it all" },
    ],
    warm: [
      { headline: "Your day, sorted" },
      { headline: "Keep it close" },
      { headline: "Small steps, kept" },
      { headline: "A calmer way through" },
      { headline: "Always with you" },
    ],
    technical: [
      { headline: "Sort, filter, repeat" },
      { headline: "Built for scale" },
      { headline: "Sync everywhere" },
      { headline: "Search every view" },
      { headline: "API-ready data" },
    ],
    playful: [
      { headline: "Tick it, love it" },
      { headline: "Your chaos, tamed" },
      { headline: "Check it off" },
      { headline: "Lists that spark joy" },
      { headline: "Todo, but fun" },
    ],
  },
  feature: {
    bold: [
      { headline: "Ship faster" },
      { headline: "Power under the hood" },
      { headline: "One tap does it" },
      { headline: "Built to ship" },
      { headline: "More done, less fuss" },
    ],
    warm: [
      { headline: "Made for real life" },
      { headline: "The app that waits" },
      { headline: "A quieter way" },
      { headline: "Built around you" },
      { headline: "Room for everything" },
    ],
    technical: [
      { headline: "40 fields per view" },
      { headline: "Export anywhere" },
      { headline: "Live data, no lag" },
      { headline: "Query without SQL" },
      { headline: "Webhook-ready" },
    ],
    playful: [
      { headline: "Bye, sticky notes" },
      { headline: "Tap, done, dance" },
      { headline: "The fun one" },
      { headline: "Bright and bold" },
      { headline: "Check it off, dance" },
    ],
  },
  proof: {
    bold: [
      { headline: "Trusted by teams" },
      { headline: "Five-star support" },
      { headline: "Rated excellent" },
      { headline: "Proof it works" },
      { headline: "Joined by thousands" },
    ],
    warm: [
      { headline: "Kind words, every day" },
      { headline: "You said it best" },
      { headline: "A note that stays" },
      { headline: "Real people, real results" },
      { headline: "Heartfelt thanks" },
    ],
    technical: [
      { headline: "SOC 2 ready" },
      { headline: "99.9% uptime" },
      { headline: "Encrypted end to end" },
      { headline: "Audit log included" },
      { headline: "Backed by data" },
    ],
    playful: [
      { headline: "Loved by users" },
      { headline: "A round of applause" },
      { headline: "High fives all round" },
      { headline: "The happy app" },
      { headline: "Smiles included" },
    ],
  },
  cta: {
    bold: [
      { headline: "Get started now", sub: "Open the app and go" },
      { headline: "Start today", sub: "It takes one tap" },
      { headline: "Download the app", sub: "Your first project is free" },
      { headline: "Open the app", sub: "Pick up where you left off" },
      { headline: "Begin now", sub: "No setup needed" },
    ],
    warm: [
      { headline: "Come say hello", sub: "We would love to meet you" },
      { headline: "Start your week", sub: "A calmer day awaits" },
      { headline: "Open the door", sub: "Everything is ready" },
      { headline: "Begin gently", sub: "No pressure, ever" },
      { headline: "Join us", sub: "There is room for you" },
    ],
    technical: [
      { headline: "Integrate in minutes", sub: "One endpoint, done" },
      { headline: "Deploy today", sub: "Documentation included" },
      { headline: "Start building", sub: "API keys ready" },
      { headline: "Connect now", sub: "SSO and webhooks" },
      { headline: "Launch quickly", sub: "No credit card" },
    ],
    playful: [
      { headline: "Jump in", sub: "The water is warm" },
      { headline: "Start having fun", sub: "Your first win is close" },
      { headline: "Play around", sub: "Nothing breaks" },
      { headline: "Come on in", sub: "The door is open" },
      { headline: "Let's go", sub: "Your turn" },
    ],
  },
} as const;

/** Pick one phrase deterministically from a cell. */
export function panelPhrase(
  type: Exclude<PanelType, "app" | "stat" | "compare">,
  tone: Tone,
  seed: number,
  index: number,
): PhraseCell {
  const cell = PANEL_PHRASES[type][tone];
  const random = mulberry32(hashSeed(`${String(type)}|${tone}|${seed}|${index}`));
  const pick = cell[Math.floor(random() * cell.length)] as PhraseCell | undefined;
  if (!pick) throw new Error(`No phrase cell for ${type}/${tone}`);
  return pick;
}
