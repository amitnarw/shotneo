/**
 * Panel phrase map, keyed by (panelType, tone).
 *
 * These phrases are plain sample lines for a simple habit tracker: short,
 * neutral, and free of invented proof, ratings, or statistics. Headlines stay
 * at most 26 characters so they render as panel copy without the claim
 * linter ever flagging them.
 *
 * `app` panels keep using `PHRASES[kind][tone]` from the Studio library, because
 * they are tied to a screen kind. `stat` panels get no generated copy: the user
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
      { headline: "Your habits in one list" },
      { headline: "Tick habits off daily" },
      { headline: "Small steps add up" },
      { headline: "One day at a time" },
      { headline: "See the week at a glance" },
    ],
    warm: [
      { headline: "A calm list for the day" },
      { headline: "Habits that fit real life" },
      { headline: "Gentle nudges, no nagging" },
      { headline: "Start small, keep going" },
      { headline: "Your day, in one place" },
    ],
    technical: [
      { headline: "Sync between your devices" },
      { headline: "Works without a connection" },
      { headline: "Export your habit data" },
      { headline: "No account to get started" },
      { headline: "Search your past habits" },
    ],
    playful: [
      { headline: "Tick it off today" },
      { headline: "Another tick done" },
      { headline: "Well done for today" },
      { headline: "Lists made to open daily" },
      { headline: "Tiny ticks add up" },
    ],
  },
  feature: {
    bold: [
      { headline: "Check in each morning" },
      { headline: "Tick habits in one tap" },
      { headline: "See your current streak" },
      { headline: "Log a habit fast" },
      { headline: "Reminders at set times" },
    ],
    warm: [
      { headline: "Made for real days" },
      { headline: "Quiet reminders" },
      { headline: "A routine you can keep" },
      { headline: "Room for missed days too" },
      { headline: "Made for busy weeks too" },
    ],
    technical: [
      { headline: "Syncs across your devices" },
      { headline: "Export data as a file" },
      { headline: "Works offline" },
      { headline: "Data saved on your phone" },
      { headline: "Search old habit entries" },
    ],
    playful: [
      { headline: "Tick, done, move on" },
      { headline: "Little ticks count too" },
      { headline: "Keep streaks gentle" },
      { headline: "Bye bye sticky notes" },
      { headline: "One tick at a time" },
    ],
  },
  proof: {
    bold: [
      { headline: "I use it each morning" },
      { headline: "It stuck for me" },
      { headline: "I kept my streak going" },
      { headline: "Something finally worked" },
      { headline: "I tick habits off daily" },
    ],
    warm: [
      { headline: "I open it with coffee" },
      { headline: "The reminders suit me" },
      { headline: "It fits my mornings now" },
      { headline: "Small steps kept me going" },
      { headline: "I like the calm list" },
    ],
    technical: [
      { headline: "Works on my old phone" },
      { headline: "Data stays on my device" },
      { headline: "Syncs phone and tablet" },
      { headline: "Exports came out clean" },
      { headline: "No account was needed" },
    ],
    playful: [
      { headline: "Still going today" },
      { headline: "Another day ticked off" },
      { headline: "Told my sister about it" },
      { headline: "My ticks lasted the week" },
      { headline: "Ticked off again today" },
    ],
  },
  cta: {
    bold: [
      { headline: "Open the app", sub: "Tick off today habits" },
      { headline: "Start with one habit", sub: "Pick one habit to start" },
      { headline: "Begin today", sub: "Tick your first habit" },
      { headline: "Download the app", sub: "Pick up where you left off" },
      { headline: "Start now", sub: "Takes a few seconds" },
    ],
    warm: [
      { headline: "Come say hello", sub: "Have a look around" },
      { headline: "Start your week", sub: "One habit is enough" },
      { headline: "Begin gently today", sub: "No rush at all" },
      { headline: "Browse the app", sub: "See how the list works" },
      { headline: "Join in if you like", sub: "Start with one tick" },
    ],
    technical: [
      { headline: "Sync your habits", sub: "Between phone and tablet" },
      { headline: "Export your data", sub: "As a CSV file" },
      { headline: "Back up your data", sub: "Save a copy first" },
      { headline: "Connect your devices", sub: "Phone, tablet, or both" },
      { headline: "Start syncing today", sub: "No account needed" },
    ],
    playful: [
      { headline: "Jump in today", sub: "One tick gets going" },
      { headline: "Give it a tick", sub: "See how today feels" },
      { headline: "Try one habit", sub: "Nothing to lose" },
      { headline: "Come on in", sub: "The list is ready" },
      { headline: "Let's tick today", sub: "Your turn today" },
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
