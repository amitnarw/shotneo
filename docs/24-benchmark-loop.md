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
