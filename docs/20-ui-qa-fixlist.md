# 20 — UI QA + specialist fix list (Wave 5, 2026-12-13)

Sources: H independent QA (no blockers; core flow PASS both themes, real ZIP
verified 12 PNGs in 1206x2622 + 1320x2868) · I premium visual critic ·
J human copy auditor · K mobile/a11y. Triaged by Orchestrator into ONE
fix round for Agent G. Copy rule: simple human language, no AI/marketing tone.

## A. Structure (biggest first)

1. [I-1][H] Delete permanent empty desktop rail: single centred column
   (`minmax(0,1120px)`); "More design options" = one full-width 52px bar above
   stage (label nowrap left, summary ellipsis right). This also fixes mobile
   tab order [K-M1] if stage DOM moves before controls — swap DOM order,
   desktop placement via grid placement.
2. [I-2] Hero recompose: grid `640px 460px` gap 40; phone bottoms aligned;
   front output 360px wide, back 190px overlapping 24px or drop back phone;
   regenerate front asset so inner device ~78% of poster height (no
   phone-in-phone miniature); shadow `0 20px 40px rgba(23,20,16,.16)` light /
   `rgba(0,0,0,.45)` dark.
3. [I-6][H] Populated stage: headline editor moves OUT of canvas into a
   full-width inspector row under stage header; phone centred 300–320px;
   stage height = phone + padding, no viewport void; tile-head shows one
   12px mono chip, no repeated "STATEMENT · Slot 1 · Statement" text.

## B. Visual system coherence

4. [I-3][H] One selected-state language: selected pill = paper fill, 2px ink
   border + magenta check; selected template = 2px magenta outline
   (offset 3px reserved on all thumbs) + check chip + bold name; current step
   = filled magenta circle/white numeral; done = ink fill/white check;
   demote builder-header "Build a set" (no second filled primary).
5. [I-4] Dark surfaces tokenised 3 levels: page `#171410`, panel `#221C15`,
   raised `#2C251C`, borders `#463B2D`; contained hero panel behind phones;
   remove dark-only 3px yellow hero stripe (same hairline both themes);
   raised phone `box-shadow 0 0 0 1px rgba(255,255,255,.18)`.
6. [I-5][H] Template strip: true 1206/2622 aspect or same-focal crop + fade;
   name + state BELOW image 13–14px; "Recommended" visible on default;
   force-include selected template in top-5 (palette re-sort currently drops
   it) [H-M1]; strip inside first viewport (rail removal + smaller dropzone).
7. [I-8] Nav inside same 1200px container as hero, edges aligned; nav bg =
   hero field (yellow light / ink dark); remove pre-hero white band; 64px high.
8. [I-9] H2 44px/1.05 desktop; hero sub max-width 520px 17px/1.45; sample link
   16px semibold; proof 14px 70% ink. Sentence status text in Archivo (mono
   only for counts/dimensions/ZIP names).
9. [I-10] Crop ticks attached: 14px arms/2px stroke, 10px outside output
   corners; dimension label right-aligned under front output; dropzone ticks
   aligned to corners or removed.
10. [I-11..15] Rhythm/details: section padding 72/48; sizes note max-width 680;
    stamp+link one 32px flex row; final band left-column 640px; 
    `scroll-margin-top:80px` anchors; header controls uniform 40px/10px radius
    (pills 44px exception); CTA 52px/10px; disabled download neutral fill (not
    translucent pink); all rules 1px same-alpha token; stage border 1px
    `#D8D2C7`/`#463B2D`; footer text max-width 760; builder tagline removed;
    disclosure summary ellipsis; dropzone content max-width 480, 8pt gaps,
    empty min-height 340px desktop; stepper circles fixed 24px.

## C. Mobile (390px) [I-7][K]

11. ≤640px: hide header tagline, one control row 40px high; stepper nowrap,
    24px circles, 14px labels; download bar grid `1fr auto`, note 13px/1.35
    max 2 lines; hero: hide back phone, front 260px wide, deliberate bleed or
    fully visible (no mid-object crop).
12. [K minors] inputs 16px font ≤900px (stops iOS focus zoom); badges ≥11px;
    "Check my sizes"/footer links min-height 44; nav wraps <400px; template
    strip scroll-padding ≥6px vertical; validator table `overflow-x:auto`
    wrapper; download-bar note shortened on mobile (bar ~120px today).

## D. Accessibility [K]

13. 🔴 B1 tiles: convert panel-preview tiles from `role=tab/article` to real
    `<button aria-pressed>` (thumbnail + caption), Remove button sibling
    ≥44px target, visible focus distinct from selected.
14. M2 tap targets ≥44px: Save/Open, masthead nav, toolbar buttons, panel
    ↑/↓/× (≥8px gaps), inputs/selects, landing wordmark (min-height 44).
15. M3 live regions: always-mounted sr-only polite region for notice/success,
    `role="alert"` on error; Undo button OUTSIDE live region.
16. M4 "Tune the look" dialog: focus trap, initial focus, Escape closes,
    focus restored to opener; Close ≥44px.
17. M5 hero images: mobile WebP variants with srcset/sizes; back phone lazy;
    only front phone fetchPriority=high.
18. M6 hero sample hover: keep ink colour on yellow (never accent there).
19. M7 `--line` darken/lighten to ≥3:1 vs panel/bg (separate divider token OK).
20. Minors: toggle semantics pick ONE pattern (static label+pressed OR dynamic
    label); stepper done = sr-only "(completed)" + don't auto-complete step 2
    on upload; skip link targets stage on builder route; landing tile double
    focus ring — suppress one; headings sr-only landmarks where summaries
    act as section titles.

## E. Copy — human voice [J + H-7] (apply J replacements verbatim where sensible)

21. Unify verbs everywhere: **"Make a set"** (hero/final/header), "Check sizes",
    button/stepper "Download", toast "Downloaded…", errors "Pick at least one
    size to download.", picker "Add screenshots" in both places.
22. Hero: H1 "Make App Store screenshots in one ZIP." + sub "Add your app
    screenshots, pick a template, then download one ZIP at the sizes the
    stores ask for. Nothing leaves this tab." Proof line (both spots):
    "It's free. No account or watermark, and your screenshots stay in this tab."
23. Builder empty: "We'll put each one in a template at the size Apple or
    Google asks for, and give you one ZIP file." / "Nothing is uploaded and
    you don't need an account." Download note: "Right sizes. No transparent
    pixels. README lists folders." Disabled button label stays "Download ZIP".
24. J flags 6–20 rewrites (legal pages, toasts, labels): decoded→"open/draw",
    enum display labels capitalised (Bold/Warm…; App/Statement/Feature/Stat/
    Proof/Compare/CTA), "More settings" disclosure naming, "Your logo" not
    "Your brand", masthead/footer plain wording, noscript/meta/title plain
    wording, Terms/DeviceFrames plain rewrites. Verified-good strings (J list)
    do not churn.
25. [H-7] Scrub GENERATED demo copy: `src/core/copy/panels.ts` + `phrases.ts`
    and landing render copy — remove invented claims (99.9% uptime, SOC 2,
    trusted by teams/thousands, rated excellent, +38% stats) and hype phrasing
    (unlock/delight/spark joy…); replace with plain neutral sample lines a
    fictional habit app would plausibly show. Regenerate affected
    `public/landing/*.png` via make-landing-assets script.
26. No em-dashes in new strings (use periods/commas); "New set" button stays.

## F. Scripts + small bugs

27. [H] `scripts/ui-shots.mjs`: template step clicks `.tpl` buttons by
    aria-label instead of `select[1]`; regenerate captures after fixes.
28. [H minor] Scroll to top on route change (`src/App.tsx`); demote
    LogoUpload internal `<h2>Logo</h2>` (component in scope this round);
    fix tile-head/caption truncation (allow wrap, no mid-word clip);
    step 2 not auto-done on upload (done on template change or download).
29. Keep: validation flow as-is (render→validate) this round — no restructure;
    show existing progress text. Re-run typecheck/test/build/bundle; new
    screenshots light+dark desktop+mobile incl. populated builder.
30. [user] Premium UI icons: web chrome currently has NO icon system (unicode
    ☀/☾ toggle, ✓ text glyphs, text-only buttons). Add consistent Lucide icons
    (lucide-react tree-shaken or inline SVG) for toggle/download/upload/save/
    open/remove/move/disclosure/success/stepper/pill checks; remove unicode
    glyphs there. Canvas subset `src/core/icons/lucide.ts` (~45 Lucide-style
    paths) has broken duplicates (star-half==star, image==image-minus,
    lock==unlock, clock/layout placeholders) — fix only reachable,broken paths
    without silently churning pixel baselines.
