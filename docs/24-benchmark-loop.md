# 24 — Benchmark loop: research, score, rebuild, repeat

Owner verdict on `wip/ui-redesign-handoff` at `febe9c3`: **4/10 overall,
2/10 for samples and device mockups. Not staging-worthy.** This branch does
not merge or deploy until the loop below closes. Tests passing never entered
into it: they prove the export math, not the taste.

## How the loop works

1. **Research** the top tier firsthand (competitors, motion/design
   references, template-quality evidence). Notes live in
   `research_notes/Screenshot tools design benchmark/`, synthesis in
   `reports/Screenshot tools design benchmark.md`.
2. **Score** shotneo against that benchmark on a fixed rubric (below),
   dimension by dimension. The owner's ratings are the baseline where given;
   everything else is labelled an estimate until the owner re-rates.
3. **Fix the worst gaps first**, prototype at the smallest surface that
   proves the direction, and put screenshots in front of the owner.
4. **Re-score and repeat.** Stop conditions: every dimension ≥ 8, owner
   rates landing / builder / samples ≥ 8/10, `tsc` + full tests + build +
   bundle budget green, no overflow at any width, reduced motion honoured.

## Rubric baseline (before Round 1)

| Dimension | Score | Basis |
|---|---|---|
| Samples & device mockups | **2/10** | Owner rating |
| Landing hero | 4/10 | Owner overall rating |
| Landing page (full) | 4/10 | Owner overall rating |
| Builder UX | 4/10 | Owner overall rating |
| Templates | 3/10 | Estimate: tiny subheads, phone-in-phone hero |
| Motion | 1/10 | Estimate: none existed |
| Copy | 5/10 | Estimate: plain but habit-themed in builder |
| Performance | 8/10 | Estimate: static page, small bundle |
| Accessibility | 6/10 | Estimate: 44px targets fixed earlier; no full audit |

## What the research established

- **Competitive wedge is already ours and documented:** free + no account +
  no watermark + full sizes. Incumbents' repeated complaints: paywalled
  templates, recognisable "house style", heavy/slow editors, Mac-only tools,
  and 3D presentation hurting store-thumbnail readability. Closest analogue:
  AppMockUp Studio. So: stay 2D and crisp, stay fast, differentiate on
  template quality instead of adding gates.
- **Motion:** GSAP winners choreograph (object → type → chrome, intro
  ≤1.5s, one ease discipline), Lenis makes scroll feel continuous, and
  contenders are indistinguishable on library choice alone (GSAP 76% /
  Lenis 64% of Awwwards winners). Apple/Linear discipline applies: product
  UI is the hero, chrome recedes, hairlines and one accent. Measured cost
  for GSAP + ScrollTrigger + Lenis ≈ 48–51KB gzip (our build below).
- **Templates:** Apple Guideline 2.3.3 rejects sets where ≤50% of
  screenshots show the app in use — its example is literally "app only as a
  small mockup behind large promotional text." Google caps taglines at ≤20%
  of the image. Published floors: headline ≥120px, must-read subhead
  ≥55–70px at the 1320px canvas. Our subheads were 32–40px in every
  template. That, plus the wedged `roundRect` bug (below), explains the
  2/10 more than any single aesthetic choice.

## Round 1 (this commit) — samples, hero, motion

Owner gate for this round is pending. Scores below are our estimates until
the owner re-rates.

1. **New sample app.** The habit tracker (same screen everywhere, purple
   ring) is replaced by a coherent money app — home (balance, chart, quick
   actions, transactions), insights (spending bars, stat cards), account —
   drawn identically in the builder (`src/app/sample.ts`) and in the
   landing assets (`scripts/make-landing-assets.ts`), so the landing page
   and the product finally show the same app. Inter is now actually
   registered in the asset script (it silently fell back before).
2. **Fixed a pre-existing `roundRect` bug.** The bottom-right, bottom-left
   and top-left `arcTo` end points were wrong, shearing every card and row
   drawn with the helper in the landing-asset script and in `sample.ts`.
   This alone made the old samples look broken at full size.
3. **Template subheads raised** in the five featured templates
   (34–40px → 52–58px ceilings at full canvas; `fitText` still shrinks to
   each box). Headlines were already ≥120px.
4. **Hero labels.** "Raw screenshot" and "Store-ready" chips name the two
   phones; the pair animates in (phones → headline → actions → chips,
   `_power3.out_`, ~1.4s), parallaxes on scroll, and a quiet marquee of
   template names/sizes sits under the hero.
5. **Motion system.** GSAP + ScrollTrigger + Lenis, dynamically imported by
   the landing page only, behind `prefers-reduced-motion`, transform/
   opacity only. In-page anchors glide through Lenis. No CSS hides content,
   so no-JS and prerender stays honest. FAQ answers ease in; template
   tiles tilt gently toward fine pointers.

Estimated Round 1 scores (pending owner): samples 6–7, hero 6, motion 6,
templates 5. The loop continues regardless — the gate is the owner's rating.

## Premium rebuild — Batch 0 + Batch 1 (owner-approved plan, in progress)

Owner supplied 12 premium reference screenshot sets and 20 website
UI/design references, and locked three decisions: **keep all 22 templates**
(supersedes the Round 2 "cut templates" idea), freely-licensed/custom
premium assets allowed, giant background wordmark approved. Four further
research agents deconstructed the references (composition, type/colour,
device depth) and audited the engine (fonts, assets, compliance). Findings
that reshaped the plan:

- The engine was ~6/10 with ~2/10 defaults; three foundations were fake:
  the 16-family font catalogue (78-byte stubs, silent fallback), the 14 art
  backgrounds (identical files — the generator seeded noise by `id.length`,
  always 6, and overwrote its own blobs), and `tilt3d` (a label; every tilt
  is a 2D rotate). Compliance: Apple counts panels (>50% per device/locale
  must show the app in use; no official 60% rule), Google's 20% tagline is
  guidance with no published counting method, perspective/floating/no-UI
  panels must never carry the majority or open slots 1–3, floating cards
  only from the user's own capture (provenance lock), and proof badges are
  policy-hostile on Google (default-off, user-typed only, never fabricated).

Batch 0 (shared engine, no template pixels should have changed):

- **Real fonts:** Archivo 700/800/900 + Fraunces 600/500i/600i/900 + Instrument
  Serif italic, Latin statics via @fontsource; catalogue trimmed to the four
  bundled families and four pairings; loader fixed (label→id resolution was
  broken, italic style was hardcoded normal). Fontshare faces rejected —
  their licence bans redistribution/subsetting.
- **Art family fixed:** per-preset FNV seeds, grain composited at low alpha,
  files now served lazily from `public/art/` (static imports crashed
  Node/tsx consumers); bundle budget asserts all 14 emit, each WebP ≤350KB.
- Dead `backgroundBase` knob wired into the scene compositor (null = the
  old pixels); split-01 catalogue-preset guard fixed.
- New devices: **wordmark layer** (`render/wordmark.ts`, app-name field,
  sliced across panels, ink-ratio metrics for compliance accounting),
  **per-word sticker chip** + **mixed-voice emphasis** in `drawLine`
  (serif-italic run inside a sans headline), circular **stamp** badge +
  bottom-right position + reusable `badgeRect` slot reservation,
  `panelSeed`/`lastWord` template helpers, and a layout `bleed` option.
  Schema/zod updated so the new TextFx fields persist.

Batch 1 (flagship proof batch — signal → bubble → minimal → bold →
editorial): progress bars that fill by panel index with badge yield,
bubble drift by panel, minimal wired to stickers/textFx with faint
wordmark, bold's disc committed solid under the wordmark with a signature
sticker chip, editorial's serif wordmark + satellite crop-cards peeling
off the plate corners (same-capture crops only). The same five templates
were deliberately rebaselined in `tests/fixtures/background-baseline.ts`;
the other seven legacy templates are still byte-identical to pre-P7
(verified). Landing tiles regenerated (demo wordmark "Northstar").

Verification for Batch 0+1: `tsc` clean, 568/568 tests, build clean,
bundle budget PASS (main JS ~306KB), background parity 12/12, visual QA
via `public/landing/*` tiles and `scripts/ui-shots.mjs` in both themes.
**Owner rating gate for Batch 1 is pending** — Batches 2–4 (remaining 17
templates in the audited order) and the website-ui phase (warm-neutral +
one-accent system from the owner's 20 references; hero fan of template
cards, giant cropped footer wordmark, bento sections) follow only after
the gate. Remaining known gaps: perspective warp (helper designed,
templates adopt bleed/floating first), builder habit-phrase coherence,
hands deferred to an optional own-shoot pilot.

## Corrected plan execution — variants rejected, hero-A ported, trio redo

Owner verdict on the parallel A/B variant board: **all 17 template variants
rejected as not premium** (A/B pairs were parameter swaps, preview harness
rendered on wrong grounds with stub screenshots, no critique loop). Hero-A
website direction approved ("ok from all 3"). Corrected plan executed:

- All 17 preview-only `*Alt` (Variant B) exports deleted; A-code from the
  variant agents remains uncommitted in the tree as interim baseline
  (engineering fixes salvaged: subhead floors, pop panel/subhead overlap,
  collage provenance crops, grid counted pill, direct Play accounting).
  The 14 non-flagship templates get their proper redo family-by-family
  only after the trio below is owner-approved.
- **Website:** hero-A ported live into `LandingScreen.tsx`/`styles.css`
  (floating pill nav + theme toggle retained, warm paper token, inline
  tile headline, card fan; phone-pair hero removed, killing
  phone-in-phone). Verified via ui-shots at 1440/390 in dark theme;
  landing test updated to the new hero assets.
- **Trio redo (minimal/bold/editorial)** through the production pipeline
  (`drawSceneBackground` + template, real fonts/frame) with an independent
  reviewer agent between rounds. Round 2 verdicts: Air 5/6/9/6
  NEEDS-WORK, Pulse 6/7/9/6 NEEDS-WORK, Masthead 4/6/5/5 REJECT
  (`out/qa-trio/REVIEW.md`). Round-3 fixes from that critique: editorial
  satellites deleted, serif headline stack delivered, emphasis contrast
  darkened, plate/device bottoms end inside canvas (bleed removed),
  wordmark gated to multi-panel sets (single renders cropped it to stray
  fragments), chip clamped against the preceding word in shared
  `drawLine`, subheads raised to 62px nominal. Builder screenshot also
  exposed invisible emphasis text with dark accents — `fillColours` now
  contrast-guards the emphasis fallback (≥3:1 vs ground).
- State: `tsc` clean, build + bundle budget PASS, landing/copy/typography
  tests green; pixel-baseline tests drift on minimal/bold/editorial +
  pinned Batch-2A templates — **rebaselining waits for owner approval of
  the trio renders** (`out/qa-trio/*.png`). Nothing committed, merged,
  or deployed.

## Reference hero implemented (owner-supplied screenshot, both themes)

The hero was rebuilt to match the owner's reference screenshot exactly in
layout, with shotneo content: transparent nav row over the hero field
(wordmark left, centred pill nav, theme toggle + inverse pill CTA right),
eyebrow with yellow asterisk mark, two-line headline opening line two with
a Fraunces-italic word, quiet subcopy, teal/pink name stickers with cursor
arrows, and a five-card template fan clipped straight at the hero's bottom
edge with the "Make screenshots" pill overlapping the centre card. The same
geometry serves both themes via `--hero-*` tokens (dark = reference
palette, light = its inverse); the nav is transparent over the hero and
gains a frosted bar (IntersectionObserver) only after the hero scrolls
past. Fan tiles burst/collage got distinct finance headlines (generator
map + per-template filter in `scripts/make-landing-assets.ts`, only those
tiles + bold regenerated); burst/collage wordmarks gated to multi-panel
sets and collage emphasis contrast-guarded against its paper ground,
following the trio patterns. Old hero CSS (phone pair, hero-A) removed;
the shared `.crop-corner` rules were relocated, not deleted (builder
dropzone uses them). Verified with 1440/390 × light/dark screenshots
(`out/hero-ref-*.png`, no overflow, no page errors) plus a scrolled-nav
capture. Pixel baselines for the trio + Batch-2 templates remain
deliberately un-rebaselined, gated on owner approval of those renders.

## Reference exactness pass (measured against the screenshot)

Owner asked for 100% exact, including the fan images. Geometry was measured
as fractions of the reference frame and matched: nav row at ~8.5% hero
height, eyebrow ~20%, headline block 26.5%→41.9% (Inter 500 at 76px,
Fraunces-italic `sell`), subcopy ~47%, stickers at 32.5%/43% height,
centre fan card 27% wide starting at 60% height, CTA pill overlapping its
top-right corner at ~62.5%. The quiet sample-screenshots link was removed
(the reference has none; the builder keeps its own sample button).

Fan images: each card now renders in its reference slot hue via a `--fan`
mode in `scripts/make-landing-assets.ts` (purple burst, pink bubble,
teal-disc bold centre, cream editorial, blue collage) into
`public/landing/fan/` at 660×1434, full-bleed cover crops showing tile
headline + device. Tile generation is now production-true: it paints the
template's scene background first (editorial's paper was previously
missing, leaving transparent tiles with dark-on-dark ink). Bubble and
editorial wordmarks were gated to multi-panel sets, joining the trio as
deliberate rebaseline debt (parity: 11 of 12 pinned templates now drift,
all awaiting the same owner-approval rebaseline; no new test failures —
566/569, the same 3 background-scene tests stopping at minimal-01).

## Owner-feedback hero round (two-tone headline, full-frame fit, cursor wander)

Owner decisions: autonomous sticker wander, line-2 at ~58% softness, and the
hero must show everything at once in the first viewport. Implemented:

- Headline is two-tone: explicit `.hero-line` spans, line 2 (italic `sell`
  included) at `color-mix(in srgb, var(--hero-fg) 58%, transparent)` — soft
  grey on black in dark, warm grey on cream in light. Verified computed:
  dark line 1 `rgb(255,255,255)`, line 2 white at 0.58 alpha.
- Hero is exactly one viewport tall (`min-height: 100svh`, flex column):
  the fan is pinned to the bottom (`margin-top: auto`) with an svh-clamped
  height (base `clamp(290px, 42svh, 470px)`, similarly scaled at smaller
  breakpoints), so hero bottom == viewport bottom (900 at 1440×900, 1080 at
  1920×1080, 844 at 390×844 — all verified). Every fan title is complete
  and devices show on all five cards at desktop sizes.
- `.fan-cta` rotation removed (computed angle 0° at 1920×1080), raised to
  straddle the centre card's top edge (`top: -18px`), fully in frame.
- Stickers: CSS bob deleted; GSAP wander timelines (per-sticker waypoint
  paths with hesitation pauses, trailing rotation, offset phases/delays,
  transform-only) inside the existing reduced-motion gate. CDP probe
  (`out/probe-wander.mjs`) sampled both stickers drifting asynchronously
  over 10s; web-mcp side-by-side screenshots confirm movement live.

Verification: typecheck clean, landing tests 10/10, build + bundle budget
PASS, full suite unchanged at 566/569 (the same 3 pre-existing
background-scene baseline tests; no template code touched this round).

## Owner-feedback round 2 (fluid-width fan, tighter upper space)

Owner: spread the fan width-wise and reduce the upper space. The fixed-px
fan (1360px cap, px offsets) clustered mid-frame on wide monitors. Now on
desktop (≥1150px) card widths are vw clamps (centre `clamp(392px, 27vw,
520px)` — the reference's 27% centre-card share — inner/outer similarly,
heights at the shared 1.347 aspect) and side offsets are vw (±20.8/±21.2vw
inner, ±37.8vw outer), with the 1360px container cap removed. At 1440px
these resolve to the previously approved px values. Measured fan span
2.5%→97.5% of viewport width at 1920px, centre card 27%.

Upper stack compressed ~46px: nav top padding 40→26px (`--hero-nav-h`
106→92px), hero top padding +54→+36px, headline margin 32→24px, subcopy
26→20px; eyebrow now at ~12–14% of viewport height. The fan's svh clamp
rose to `clamp(290px, 46svh, 560px)` so freed space shows more card.
Verified at 1920×1080, 1920×950 (short-wide: hero bottom == vh, CTA clears
subcopy by 82px), 1440×900, 390×844 — zero overflow, zero page errors
(`out/hero-wide.mjs`, captures in `out/hero-wide-*.png`). Typecheck and
landing tests (10/10) clean, build PASS. CSS-only; ≤1149px px layout
unchanged.

## Owner-feedback round 3 (smaller fan, saturated slot colours, blur-only navbar)

- Fan cards ~20% smaller on desktop: centre `clamp(320px, 22vw, 430px)`
  (was 27vw), inner/outer scaled likewise; side offsets now derive from
  neighbouring card widths (constant 20px/8px overlaps) so the fan stays
  tight at any width; fan height `clamp(260px, 40svh, 480px)`. Measured
  centre 22% of width, span 9.1%→90.9% at 1920px, hero bottom == vh at
  1920×1080 / 1920×950 / 1440×900 / 390×844, zero overflow.
- Saturated slot colours like the reference (violet/pink/teal/green/blue),
  fan-assets only: generator gained `FAN_SLOTS` with per-slot theme
  overrides (pop violet, bold teal, tint green, signal blue — templates
  whose grounds follow `theme.bg`) and a solid prefill for bubble pink.
  Burst/editorial/collage can't saturate (fixed dark/cream ground mixes),
  so violet/green/blue slots swapped to pop/tint/signal; stale fan assets
  removed. No production template code touched — no baseline drift.
- Navbar background colour removed everywhere: `.nav-solid` is now
  transparent, the centre pill tint is gone, and legibility on scroll
  comes from a `::before` blur layer (`blur(14px) saturate(140%)`) with a
  vertical mask fade, opacity-tied to `.nav-solid`. Verified in scrolled
  captures (no bar, soft fade edge, links legible over white/yellow
  sections) and at page top (fully transparent). The blur layer is flush
  to viewport edges (-24px) — wider caused 8px horizontal overflow on
  mobile, caught and fixed.

Verification: typecheck clean, landing tests 10/10, build PASS; captures
`out/hero-wide-1920x1080-*.png`, `hero-wide-1920x950-light.png`,
`hero-ref-1440-*.png`, `hero-ref-390-*.png`, `hero-ref-scrolled.png`.

Navbar shape follow-up (owner reference crop): the centre nav is a pill
container again (translucent fill + hairline border via `--hero-pill-bg`,
strengthened to 8%/12%), and the theme toggle lost its bordered pill —
plain icon+text like the reference's "Login", with the solid nav CTA
unchanged. The full-width strip stays colourless (blur veil only), so
this is the pill *shape* without a bar background. Verified computed:
pill bg `white 12%` + 1px border in dark, toggle border `0px none`;
captures refreshed (`out/hero-ref-1440-*.png`). Follow-up round: pill
border removed and its fill made solid (`#232327` dark / `#eae4d6` light,
solid hover colours); navbar width is animated — centred 1300px column at
the top, `width: 100%` once `.nav-solid` engages on scroll (inner padding
eases to `clamp(16px, 2.5vw, 32px)`, blur veil inset to the nav box so
full-width never overflows). Verified in top/scrolled captures both
themes, zero overflow at 1440 and 390. Veil strengthened on owner
follow-up: blur 16px, veil extends 56px below the nav with the mask fade
running 40%->100% (computed: `blur(16px) saturate(1.4)`, veil 148px,
opacity 0->1 with `.nav-solid`, nav width 1300->1920 in probe), plus a
page-colour text-shadow halo in the scrolled state so bare nav text stays
legible over dark tiles — declared directly on the toggle button because
buttons do not inherit `text-shadow`. Scrolled capture over the template
tiles shows both effects distinctly (blurred tile tops dissolving into
sharp content below).

## Round 2 backlog (in order)

1. **Builder copy coherence.** The builder's auto-headlines still come from
   the habit-themed phrase library ("Tick habits off daily") over finance
   samples. Align phrase selection with what the sample screens actually
   show, then builder declutter + transition motion (panel/template/store
   switches, download moment).
2. **Remaining 17 templates:** subhead scale, device prominence and the
   22-point template checklist from the research, audited as rendered
   PNGs at 200px thumbnail size. Cut templates that can't reach the bar
   rather than shipping the full set unevenly.
3. **Landing scrollytelling:** sticky showcase that swaps the live template
   on scroll (the cheap Apple pattern: sticky scene + crossfade, no frame
   sequences), and a frameless hero front image to kill the last
   phone-in-phone.
4. **Final polish:** full accessibility audit, low-end-phone scroll
   profiling, then the docs/23 prerender wiring (post-merge).

## Verification (Round 1)

- `tsc --noEmit` clean; full test suite green (see commit message for the
  count at the time); `npm run build` clean; bundle budget passes with the
  GSAP/Lenis landing chunk split out.
- No horizontal overflow at 360/390/430/560/760/900/1440 on landing,
  validator, builder, privacy; sections reveal correctly after scrolling;
  nav anchors land on their sections; zero console errors.
- Visual QA in `out/`: landing 1440/390, builder samples and template
  tiles in both themes, rebuilt landing tiles, new `before.png`.
