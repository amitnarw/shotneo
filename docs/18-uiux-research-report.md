# 18 — UI/UX Research Report, Wave 1 synthesis (2026-12-13)

Agents: A fundamentals · B skills scout · C user voice · D visual teardown.
Orchestrator synthesis. Wave 2 (psychology + flow, Agent E) and Gate 3
design proposal follow. No code changes in this wave.

## Baseline to beat (shotneo, measured)

- H1 "shotneo" 44px system font; H2s 17px ≈ body size; palette 100% achromatic
  (`#EDEDED`, `#A2A2AC`, `#0E0E0E`) — zero accent, zero brand hue.
- 1 section, 2,249px, 7 images, no nav; primary CTA at y≈1132 (below fold).
- Builder: 18 inputs / 8 selects, ~60% black-void stage, templates buried in rail,
  disabled Download disconnected in bottom bar. Design 2/10, Identity 1/10.

## A — Fundamentals (NN/g, Baymard, Laws of UX; all primary-sourced)

1. Scale = importance; ≤2 "big" elements per moment. Hero big two: outcome
   headline + large real output. Wordmark shrinks to nav (~20px).
2. One owned accent for the single primary action + active state only; never
   color-alone (size/weight/label too). ≤3 contrast levels.
3. Aesthetic-usability effect (Kurosu & Kashimura 1995): polish buys trust and
   patience, forgives only minor flaws — measure task success, not compliments.
4. Processing fluency: prototypical editor/hero layout feels "instantly right";
   avoid competing equal-salience CTAs; max ~4 colors / 2 fonts on first screen.
5. Satisficing: users scan and decide in seconds — above fold must answer
   outcome + real output + one CTA at a glance; good-enough default preview
   immediately after upload.
6. Progressive disclosure: first builder screen = upload + template + store +
   stage only. Minutiae behind labeled sections ("More design options").
7. Visible form fields: 10–15+ intimidates (Baymard). Track "visible-on-load
   control count" as a metric; target ≤6 visible core controls.
8. Hick: recommended/default option elevated and first; group remaining choices
   by job, never a flat catalog.
9. Recognition over recall: visual template thumbnails; size pills with device
   name + exact px together; labels above fields (never placeholder-only).
10. Chunking/Gestalt: labeled task-order groups (Screenshots → Template → Text →
    Frame/Background → Export); label tight to control, sections breathe apart;
    one consistent "selected" treatment everywhere.
11. Jakob + Norman gulfs: mirror known editors (stage center, rail, thumbnail
    grid); every control visibly changes its element on the live stage.
12. Designed empty states: status + how + direct pathway (NN/g). Dropzone-as-stage
    with drag signifiers, ghost/highlight feedback, and a permanent Browse button
    (touch has no hover — never drag-only).
13. One primary button per moment, ≥44px targets near the stage; disabled states
    explain why ("Add screenshots to download").
14. Defaults + Tesler: preselect store/size/template/frame; auto-detect uploaded
    aspect and infer sizes — users never calculate pixels. This is shotneo's
    spec-accuracy strength made visible.
15. Error prevention > error messages; errors inline at the dropzone/field with
    the fix, in plain language. Live status line on stage ("3 screenshots ·
    1320×2868 · Ready"). Peak-end: design the download success moment (files +
    sizes listed, next step, no signup gate).

## B — Skills shortlist (GitHub API + raw SKILL.md verified; nothing installed)

| Skill | Source | License | Cost/risk | Verdict |
|---|---|---|---|---|
| frontend-design (Anthropic) | github.com/anthropics/skills | Apache-2.0 | Instructions-only, light | Shortlist |
| ui-ux-pro-max (nextlevelbuilder) | github.com/nextlevelbuilder/ui-ux-pro-max-skill | MIT | Local python `search.py`; audit script first | Shortlist after audit |
| web-design-guidelines (Vercel Labs) | github.com/vercel-labs/agent-skills | Unverified (API: none) | ~10KB instructions, pinned refs | Shortlist after license check |
| cro (coreyhaines31/marketingskills) | github.com/coreyhaines31/marketingskills | MIT | Light, single skill only | Shortlist if conversion event defined |
| impeccable (pbakaus) | github.com/pbakaus/impeccable | Apache-2.0 | Heaviest: launcher scripts, ~986MB repo, hard-coded Claude paths | Maybe — pilot only, token cap |
| ux-designer (szilu) | github.com/szilu/ux-designer-skill | MIT | 16.7KB, no scripts, low adoption (110★) | Maybe |

Reddit consensus: don't stack taste skills; a short brief + real reference
screenshot + explicit anti-patterns + persistent tokens file + browser screenshot
loop beats any skill alone. Several popular threads are author self-promo.

## C — User voice (Reddit searched via snippets — direct fetch walled; PH/G2/Capterra/Trustpilot 403)

Top frustrations, user-verified:
1. Figma grind: "full three hours" for one set; × devices × locales.
2. Multiplication hell: 5 locales × 3 sizes = 15 sets before A/B tests.
3. Wrong/changed sizes → App Store Connect rejection; inch-label confusion.
   ⚠ CONFLICT: Moonjar (Sep 2026) says required = 6.9" set (1320×2868);
   Indie Hackers (Nov 2026) says 6.3" 1206×2622 newly required, inches dropped.
   **Verify against Apple's live spec page before printing any size table.**
4. Alpha-channel PNGs silently rejected by Apple (AppScreens has a help page
   for exactly this failure).
5. "$29/mo for a twice-a-year task" — subscription hate is the category's wedge.
6. Fake-free traps: watermark / credit-link-in-listing / 5-shot caps / low-res.
7. Previewed: download credits ran out mid-project; Trustpilot complaints.
8. Outdated frames (Previewed iPhone 13-era) → abandonment fear.
9. Generic templates that look like everyone else; phone frames reused for iPad → rejection.
10. Localization breaks layout (long DE/FR, CJK, RTL overflow).

Praised patterns to copy: design-once-export-all-sizes one click; non-designer
templates looking professional fast; no-account/no-upload instant ZIP trial.

Must-answer requirements: exact current sizes named by slot · opaque no-alpha
guarantee visible at export · truly-free full-res stated loudly · <60s speed feel ·
one tidy ZIP (folder per size/locale) · fresh frames + dated "specs verified"
stamp · privacy line at the dropzone · phone-only honesty.

## D — Teardown re-measure (live web-mcp computed styles, 1536×674)

| Site | H1 | Face/wt | Accent | Sections/docH | Editor entry pattern |
|---|---|---|---|---|---|
| shotneo | "shotneo" 44px | system 700 | none | 1 / 2,249px | form rail first, black-void stage |
| AppScreens | keyword 64px | Geist 700 | violet `#A78BFA→#8B5CF6` | 15 / 20,334px | guided modal (4 paths) |
| ShotForge | outcome 48px | system 900 lh1.0 | teal `#5EEAD4` (×199) | 10 / 8,547px | canvas-first centered dropzone, settings gated |
| Screenshots.pro | keyword 60px | Inter 800 | store-brand colors + black CTA | 3 / 9,215px | preloaded demo editor, 0 inputs |
| FrameShot | outcome 84px | Syne 800 | violet `#4338D4` | 1 / 1,925px | whole page is the tool; dropzone below hero |
| Previewed | rotating 72px | Poppins 300 | violet `#613EEA` | 0§ / 7,698px | upload-in-hero mockup studio |

Patterns shotneo lacks: keyword/outcome H1 (not wordmark) · display scale
(H1/body 3.0–5.6× vs ours 2.9× with flat H2s) · one owned accent used everywhere ·
output/product ≥40% of hero · CTA above fold · eyebrow trust pill **plus proof** ·
a nav · page depth/story (or FrameShot's short-but-huge-type commitment) ·
outcome copy ("that convert", "in minutes") · stage-first editor.

Note: violet is category-converged (3 rivals). Teal-on-near-black is the only
non-violet owned accent measured. If cream-editorial (Direction B): FrameShot is
the ready spec — bg `#FAF9F7`, ink `#1A1826`, muted `#7A7590`, accent `#4338D4`,
Syne 800 + Plus Jakarta Sans.

## Synthesis — merged design requirements (for Wave 2/3)

R1 Keyword/outcome H1 at 64–84px in a committed display face; wordmark in nav.
R2 One owned accent (direction decides hue); grayscale demoted to text/surfaces.
R3 Hero: eyebrow pill + H1 + sub + ONE accent CTA above fold + large real output.
R4 Honest proof near hero/CTA (free/no-upload/no-watermark + dated spec stamp).
R5 Landing story with depth (hero → output/templates → 3 steps → sizes/spec proof
   → honest proof → FAQ → CTA), or committed short type-driven page. Not both half.
R6 Builder first screen: dropzone-as-stage (status, steps, Browse always),
   templates as visual strip/grid near stage, store/size as pills, ≤6 visible
   core controls, everything else progressively disclosed.
R7 Defaults do the work: recommended template/size preselected; auto-detect
   uploads; first upload = instantly downloadable preview. Zero pixel math.
R8 One primary button per moment, large, near stage; disabled states explain.
R9 Export trust surface: no-alpha/exact-size checklist + tidy ZIP naming +
   success moment designed (Peak-End), no signup gate.
R10 Type system: display + body (+ mono for sizes), self-hosted; H2s must
    read as headings (≥28px desktop), not body-sized labels.
R11 Mobile-first tap flow: single column, ≥44px targets, no hover dependence.
R12 Consistency: one "selected" treatment; labels above fields; live status line.

## Open decisions (for user / later waves)

1. Gate 1: which shortlisted skills to install project-locally and test?
2. Direction camp A (dark) / B (cream editorial) / C (saturated poster) — Wave 3 decides with evidence; violet-saturation risk if A.
3. Apple size-truth: verify 6.9" vs 6.3" against Apple's live spec before any copy (also re-check repo `docs/03-store-specs.md`).
4. Defaults: iOS-first or Android-first? (No usage analytics by design.)
5. Localization scope in redesign: in-tool translation vs user-supplied captions — praise and friction both documented.
6. Phone-only honesty line vs expanding scope (users flagged iPad pain; scope stays phone-only for MVP).

## Limitations

- Awwwards: Cloudflare Forbidden in-browser; secondary 2026 analyses used.
- Pinterest: login wall; pin images only, no extractable copy.
- Agent D `browser_screenshot` timed out repeatedly; heroes corroborated from
  prior same-day captures in `out/competitors/` + live styles/geometry.
- Reddit quotes via search snippets (direct fetch blank); PH/G2/Capterra/Trustpilot 403.
- web-mcp has no viewport control/file upload; mobile evidence from CDP harness.
- Skill scripts not line-audited (contents-level only) — required before install.

## Wave 2 — Agent E: psychology + flow (2026-12-13)

Current flow measured (live + code): landing primary CTA below fold (y≈1132),
3 competing paths before CTA; builder on load = **42 visible interactive
elements (38 enabled), 75 in DOM**, upload is item 6 in the rail; headline
editable in 3 places; export sizes hidden in a closed `<details>`; store-switch
and shuffle silently reset edits, remove has no undo. Sample path to preview:
2 site clicks (Build + See sample); real timings are poll upper-bounds only —
instrument `performance.now()` in Wave 4/5.

Competitor entry: ShotForge 1 click to dropzone editor (0 forced decisions);
Screenshots.pro 1 click to preloaded demo editor; AppScreens 1 click to a
4-path modal (≥3 clicks, decision-first); FrameShot tool-on-page (1–2 clicks).

Target flow spec: landing ≤3 controls above fold, 1 decision; builder empty =
dropzone-as-stage, store pills (Apple default, never wipe edits), 5 recommended
template thumbs near stage, privacy line inside dropzone; **visible-on-load
target ≤6 groups (~≤12 elements) vs 42 today** (App name/logo/style/panels/export
minutiae auto or behind labeled disclosures per keep/remove/auto/hide table in
Wave 2 output). After upload: 0 decisions — auto name/palette/structure/template,
status line, headline edit + Download near stage. Targets: 2 site clicks to first
preview; ZIP ≤5s desktop / ≤10s mobile.

Psychology placements: persistent 1-2-3 stepper on stage header (fills as steps
complete); first-preview peak = status pulse naming screens+settings; download
peak-end = success panel (ZIP name, folders/sizes, "no alpha · exact pixels ✓",
Download again / Make another set, next-step line, no signup gate); pre-export
checklist separates blocking vs warning before render; 5s Undo for
remove/shuffle/store-switch; errors inline at dropzone with the fix.

**Apple size conflict RESOLVED (Agent E, Apple official page):** required slot =
Dynamic Island medium class — **1179×2556 or 1206×2622**; large class
(1260×2736 / 1290×2796 / 1320×2868) accepted-optional. Inch labels dropped.
Shotneo specs table/code are already correct, but builder defaults export
1320+1179 and **omit 1206×2622**, and landing copy leads with 1320×2868.
Recommendation: default ZIP includes both 1206×2622 (Required) and 1320×2868
(Large) folders + README slot mapping; never call 1320 "required".
Source: https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications

## Gate 1 — skills installed (user approved safe set, 2026-12-13)

Project-local `.opencode/skills/`, verified live in-session:
- `frontend-design` — Anthropic official, Apache-2.0, instructions-only. Loads ✓.
- `web-design-guidelines` — Vercel Labs v1.1.0, pinned refs (SHA-256 in SKILL.md).
  License: MIT per repo README `## License` (no LICENSE file; GitHub API license null).
- `cro` — coreyhaines31/marketingskills v2.2.1 (single skill only), MIT repo LICENSE.
  Includes `scripts/screen-counts.mjs` — copied, **not executed** in Gate 1.
Not installed: ui-ux-pro-max (needs search.py audit), impeccable (heavy pilot),
ux-designer (maybe later). Skills are guidance tier — they never outweigh
measured evidence above.
