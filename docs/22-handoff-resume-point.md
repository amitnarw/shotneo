# 22 — Handoff / resume point (2026-12-13, evening)

Written because work stopped mid-flight (agents S and T interrupted by user
request) so it can resume on a different laptop. This file + docs/17–21 are
the full record. The multi-agent plan file lived OUTSIDE the repo
(`C:\Users\Narwal\.opencode\plan\shotneo-uiux-research-plan.md`) and does NOT
transfer — this doc replaces it.

## How to resume on another laptop

```bash
git clone https://github.com/amitnarw/shotneo.git
cd shotneo
git checkout wip/ui-redesign-handoff   # checkpoint branch with ALL uncommitted work
npm ci
npm run dev                            # local test URL printed by Vite
```

- Node 20+ (CI uses 20). Windows assumptions in dev scripts only
  (`scripts/ui-shots.mjs` Chrome path) — app itself is platform-neutral.
- Screenshots in `out/` are gitignored and do NOT transfer. Recapture with
  `node scripts/ui-shots.mjs` (template step fixed by Agent Q) or manually.
- No dev servers are left running from the stopped agents (ports 5201–5203 verified free).

## Hard rules (do not break)

1. **No deploy before the user tests locally and explicitly approves.**
   Deploy = `npm run deploy` (Cloudflare Pages, see docs/15). Commits fine.
2. **All user-facing text: simple, human, not AI-sounding.** Short plain words,
   no hype words, no em-dash chains, no ad slogans (docs/19 copy rule).
3. Free forever, no account, nothing uploaded, phone sizes only in builder.
   Never fake proof/stats/testimonials.
4. CI runs on `windows-latest` on purpose (pixel baselines recorded on Windows
   fonts; Ubuntu fallback caused the repeated failure emails). Do not revert.
5. Skills installed project-locally in `.opencode/skills/` (frontend-design,
   web-design-guidelines, cro) — committed on main at 91790ea. Guidance only,
   never above measured evidence.

## Verified state at checkpoint (Orchestrator ran these, this machine)

- `npm run typecheck` — PASS
- `npm test` — **559 passed / 34 files**
- `npm run build` — PASS (main JS ~295 KB raw / ~90 KB gzip)
- `node scripts/bundle-budget.mjs` — PASS (Archivo variable font 88 KB < 120 KB limit)
- Main branch last commits: `9442687` (docs/20+21), `51c8281` (CI windows fix, CI green verified)
- Everything below is on branch `wip/ui-redesign-handoff`, NOT yet on main, NOT deployed.

## DONE — what is in the checkpoint branch

Design (Gate-3 Direction C, both themes — docs/19):
- Light: signal yellow `#FFC700` poster landing, white builder bench, proof
  magenta `#C9005F` accent. Dark: warm near-black surfaces, yellow sizes band +
  dark-hero headline in yellow, `#FF6FA5` accent-text on dark.
- Self-hosted fonts `public/fonts/`: Archivo variable (100–900, width axis),
  IBM Plex Mono 400/500/600 (sizes/status only). No CDN.
- Landing: nav on hero field in 1200px container, outcome H1 76px, ONE magenta
  CTA "Make a set", sample-screenshots text link (preloads builder samples),
  crop-mark phones with `1206×2622` annotation, templates, steps, sizes band
  (correct required/optional wording), honest proof rows, FAQ, final CTA.
  Hero images: `<picture>` WebP (`hero-front.webp` 74 KB, `hero-back.webp` 12 KB) + PNG fallback.
- Builder: single-column stage-first (left rail deleted), DOM stage before
  controls (mobile tab order fixed), dropzone-as-stage with privacy line,
  Browse ≥44px, store/size pills (1206×2622 Required + 1320×2868 Large
  pre-checked, 1179×2556 opt-in — APPROVED functional change, folders verified
  in a real ZIP by QA), template strip force-includes selected template,
  one headline field (inspector row), tiles are real buttons (a11y blocker
  fixed), 44px tap targets, live regions + role=alert, 10s undo
  (remove/shuffle/store-switch; store switch preserves edits), success panel
  (ZIP name, folders, checklist, Download again/New set), stepper fills
  correctly (step 2 NOT auto-completed on upload), scroll resets on route change.
- Icons: lucide-react in web UI (Sun/Moon toggle, Download, Upload, Save,
  FolderOpen, Check, ChevronDown, X, CircleCheck — 11 icons, +7.6 KB raw).
  Canvas icons: 6 broken duplicates fixed in `src/core/icons/lucide.ts`
  (star-half, image-minus, lock, unlock, clock, layout) as filled shapes.
- Copy scrub (human rule): all generated phrases/panels rewritten plain
  (312 phrases + 80 panel lines, counts preserved, invented claims removed:
  uptime %, SOC 2, trusted-by, ratings, +38% stats), LegalPages plain rewrites
  (meaning intact), meta/title/noscript plain, sample.ts Insights stat scrubbed,
  OG image script scrubbed + og.png regenerated. Landing PNGs regenerated.
- A11y/mobile: dialog focus trap/Escape/restore (TasteFlow), validator table
  scrolls on mobile, inputs 16px ≤900px, `--line` raised to ≥3:1 contrast,
  hero sample hover keeps ink on yellow, badges ≥11px, sr-only stepper state.
- Scripts: `scripts/ui-shots.mjs` template step fixed (clicks `.tpl` buttons
  by aria-label; Q-verified captures).
- SEO/AEO quick wins (Agent V): real `public/llms.txt`, explicit AI-crawler
  `public/robots.txt`, absolute OG image (1200×630) + alt, JSON-LD @graph
  (WebSite/Organization/SoftwareApplication, price 0, exact size facts).
  No FAQ schema yet (add after FAQ copy final), no prerender yet.
- Tests updated: landing, selector-contract, legal (assertions kept meaningful).

## PARTIAL / UNKNOWN (agents S and T were interrupted — verify these diffs first)

- S (icons/sample/og): icon fixes ARE in the diff (see above) and tests pass,
  but S never reported. Verify visually: open IconPicker / a feature panel and
  check star-half, image-minus, lock, unlock, clock, layout render sensibly.
  sample.ts diff is 4 lines; make-og.mjs + og.png were already done by G earlier.
- T (hero WebP/picture/focus/success shots): WebP files + `<picture>` markup +
  landing-tile focus-ring removal ARE in the tree. Success-panel screenshots
  (`out/w45-success-*.png`) were NOT captured (interrupted before that step);
  mobile masthead wrap cosmetic step unknown — check `styles.css` ≤640px builder
  header rules and the 390px view yourself.
- Everything else in the tree was verified green by Orchestrator (above), but
  no fresh visual pass was done after S/T edits. Recapture before merging.

## REMAINING — in order

1. **Visual check + finish partials:** recapture screenshots (ui-shots fixed),
   verify S icons visually, T mobile header, success panel (sample → Download
   in browser, screenshot the panel light+dark).
2. **Targeted re-QA** (old Agent H checklist items 2/7 leftovers): visible
   control count on builder load, copy scan of final strings, ZIP folders
   still 1206+1320 after all edits.
3. **User local test (Gate 4, hard gate):** `npm run dev`, check landing
   light/dark + toggle persistence, sample flow, store switch preserves
   headline, download ZIP contents, 390px mobile. Fix loop if issues.
4. **Merge:** branch → main, push, confirm CI (windows) green, THEN deploy
   only on explicit user approval (`npm run deploy`, docs/15).
   Live site now still serves the OLD design (last deploy before redesign).
5. **Growth wave (docs/21 sequence):** prerender landing to static HTML
   (prerequisite for SEO/AEO — vite prerender of LandingScreen or inline
   markup + hydrate; verify `curl /` returns FAQ/sizes text), FAQ JSON-LD
   matching final visible FAQ, sitemap routes (`/google-play-screenshot-generator`,
   `/app-store-screenshot-sizes`, `/google-play-screenshot-sizes`, per-device
   pages, `/validate-screenshots` real route, templates hub), GSC + Bing
   Webmaster submit, Cloudflare IndexNow. Then NOW features: listing preview,
   expanded store checks, checker→resizer, Fastlane package, on-device caption
   localization, demo video. Then GEO claims (AlternativeTo/SaaSHub/G2-free —
   user-owned accounts; Orchestrator drafts copy) + week-0 AI citation baseline.
6. **Decisions already made (don't re-litigate):** Direction C dual-theme;
   1206+1320 default ZIP; hero front = minimal-01 poster (no core template
   deviceScale change — experiments in `out/_hero-*.png`, gitignored);
   44px targets over 40px header visuals; template strip below stage on
   populated desktop (docs/19 order); validation stays render→validate.

## Docs map

- docs/17 audit baseline · docs/18 Wave1+2 research · docs/19 Gate-3 proposal
  + decisions + copy rule · docs/20 QA fix list (checkbox source) ·
  docs/21 growth roadmap · this file (22) handoff. Older: 01 decisions,
  03 specs, 15 deploy runbook. Skills: `.opencode/skills/` (3, committed).

## Launch-band floating images — COMPLETED (2026-12-15, later pass)

Originally deferred by owner decision (images left as-is until after
screenshot-maker work). Owner then asked for the exact-match fix, so the
work was resumed and completed:

- `SCATTER` rebuilt to the **26 traced reference slots** (counted visible
  cards incl. cropped edge ones): solid edge cards 5.4–7% of band width,
  inner ghosts 3.2–6%. Rotation **signs/magnitudes traced per card** from
  the reference (frame-% converted to band-% below the navbar) — signs
  alternate pseudo-randomly there (upper-inner diamonds −32°/−28°,
  left-upper edge +18°, bottom-centre ghost near-vertical +78°), so zone
  guessing was replaced with a per-slot trace table in the SCATTER
  comment. Rendered matrix angles verified == CSS vars for all 26 cards
  in-browser (GSAP does not override the CSS rotate). Each photo used
  once. Card background is now transparent (was `#000`, which rendered
  missing/faded cards as solid slabs in the broken state).
- Badge matched to reference: 22px tall, 11px/500, padding 3×10px, faint
  8% border, 62% white bg, icon = 4 sharp 4px squares in a 9px box.
  Headline `clamp(36px, 4.3vw, 66px)` (35.6% of band width measured),
  buttons 30px/12px. Navbar untouched throughout.
- `public/launch/` now holds **26 CC photographs** (480×300 WebP) with
  provenance in `public/launch/credits.json`: first 8 via Openverse,
  most of the rest via Wikimedia Commons (`scripts/make-launch-assets.mjs`
  — Openverse API later sat behind a Cloudflare 403 on this network;
  Commons needs backoff pacing and short queries, and the script filters
  out paintings/illustrations/signs/vintage uploads that search surfaces).
  Final two (bar-night pub, wedding-dance couple) via Openverse through a
  different egress. Every photo was visually inspected; wrong-subject
  downloads (paintings, headshot with logos, shop signs, vintage B&W)
  were deleted and refetched. No AI generation (not owner-requested, and
  both tried models fail on the empty OpenCode API billing balance).
- Verified with web-mcp (navigate/evaluate/screenshot, 3 rounds) +
  CDP captures (1440 light/dark, 390): 0 broken images, card widths
  3.7–7.0% of band, no horizontal overflow, mobile centre stays clear.
  Typecheck, `tests/landing.test.tsx` (asserts exactly 26 `/launch/`
  slots), production build all pass.
- Note: card *subjects* are same-kind stock substitutes (party/venue/
  food/nightlife photos), not the reference's exact photos — matching
  those pixel-for-pixel would need the owner's source images.
- Update (2026-12-15, halo direction/fades pass): owner compared the band
  against the iPartyLabs reference frame and asked for its radial
  direction + fades. `SCATTER` rebuilt as centre-based halo slots (outer
  perimeter ring + inner ghost ring, same 26 photos once each); authored
  per-card rotation/opacity removed — `launchRotation()` derives each
  card's tilt toward `LAUNCH_FOCAL` (50%, 46%), and fading comes from two
  nested alpha masks in styles.css (`.launch-fade-center` radial around
  the text, `.launch-fade-y` vertical at the band edges — transparency
  masks, so dark mode inverts cleanly). Verified via CDP captures (1440
  light/dark, 1440 GSAP-motion, 390): matrix angles match the derived
  rotations, masks computed, no horizontal overflow, mobile centre clear.
  `npm test`: landing suite green; 3 pre-existing pixel-baseline failures
  in `tests/background-scene.test.ts` from the uncommitted template edits
  in the working tree (untouched by this pass).
