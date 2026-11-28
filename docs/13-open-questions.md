# 13 — Open questions

Add to this file instead of guessing. Each entry: question, options, what it blocks, and a
recommendation if there is one.

---

## OQ1 — Product name
**Blocks:** nothing technical; needed before domain purchase and OG images.
**Options:** shotwright (codename), Listing, Shotcase, Framewise, Shelf.
**Recommendation:** pick at M8. Do not let it block work.

---

## OQ2 — First-run default: calibrate then render, or render then calibrate?
**Blocks:** T12 flow wiring.
**Options:**
- A. Render immediately with best-guess, then offer calibration. Nobody bounces; demo is instant.
- B. Calibrate first (4 taps), then render. Better final output, stronger onboarding, but adds friction before any payoff.
**Recommendation:** A. Already assumed by `08-taste-calibration.md §2`.

---

## OQ3 — Do we need the 2064×2752 iPad size in v1?
**Blocks:** T08 default size list.
**Options:** default on / opt-in only.
**Recommendation:** opt-in only. Most indie apps are iPhone-first; a larger default set slows
the first result and increases validation noise.

---

## OQ4 — Duo sizes in v1?
**Blocks:** nothing (they are just sizes).
**Options:** ship now / ship with the developer-facing Duo validator.
**Recommendation:** ship now. It is the launch hook and costs one more entry in `apple.ts`.

---

## OQ5 — Exact device frame artwork
**Blocks:** T05, and all template visuals.
**Options:**
- A. Draw generic shells as SVG → PNG ourselves (full control, no licence risk).
- B. Adapt MIT-licensed generic frames (e.g. `pixelsign/apple-device-mockups`) — must not
  imitate Apple IP.
- C. Hire a designer for 3 generic shells.
**Recommendation:** C for quality, A as the fallback. Never C using Apple's marketing assets.

---

## OQ6 — Fonts
**Blocks:** all typography.
**Options:** Inter / Geist / Satoshi / Instrument Serif (editorial) / rounded face for Playful.
**Constraint:** must be self-hosted and licensed for embedding and commercial web use.
**Recommendation:** one grotesk (Inter or Geist) + one editorial serif at minimum so the
"Editorial" family is real rather than a different weight.

---

## OQ7 — Does changing the template preserve user-edited headlines?
**Blocks:** T11/T12 interaction.
**Options:** discard (simpler, but destructive) / preserve (better).
**Recommendation:** preserve. Style and content are separate concerns; overwriting typed text
is the fastest way to lose a user's trust.

---

## OQ8 — How is "Neither" handled on the final full-set round?
**Blocks:** T12.
**Options:** regenerate two new candidates from the second-best quadrant / end calibration and
keep the current best / show "Surprise me".
**Recommendation:** "Keep current best" with a "show me two more" secondary action.

---

## OQ9 — Localisation in v1?
**Blocks:** scope.
**Recommendation:** no. v1 is English. Localisation is the strongest v3 feature (75% of top
apps already do it) but it multiplies the asset count and needs RTL/expansion testing.

---

## OQ10 — Analytics provider
**Blocks:** T12 aggregation, T18 measurement.
**Options:** PostHog (free tier, self-hostable) / a 20-line Worker endpoint / none.
**Recommendation:** a tiny Worker endpoint writing to KV or R2. Keeps the "no third-party
scripts" claim intact and avoids a second privacy policy scope.

---

## OQ11 — How many screenshots should the default set use?
**Blocks:** T08.
**Options:** always 5 / as many as are high-quality, up to 8.
**Recommendation:** min(5, accepted screens), floor 3. Play requires ≥2, Apple ≥1, and the
research shows decision weight collapses after 3.

---

## OQ12 — Should Studio generate two variants by default (the "see both" idea)?
**Blocks:** T08, T12.
**Cost:** rendering is free, so it is only a UI question.
**Recommendation:** no — one default set, and let calibration be the place where alternatives
appear. Two outputs on first run makes the "which do I use?" problem before the user has
seen anything.

---

## OQ13 — Native app: framework and timing
**Blocks:** nothing now. T20 is deferred and out of launch scope.
**Options:** React Native / Cotton, as a full rewrite. No TWA, Bubblewrap or Capacitor.
**Trigger to revisit:** the web app shows enough mobile usage to justify a second client.
**Recommendation:** decide the framework when the work is scheduled, not before. Preserve
the analyzer, templates, export contract and project format; everything else is replaceable.
