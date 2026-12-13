# 19 — Gate 3 design proposal (Agent F, 2026-12-13)

Status: **APPROVED 2026-12-13 with modifications** — user picked Direction C
**with BOTH dark and light themes**, and approved the 1206×2622 default-export
change (both folders). Implementation Wave 4 may proceed. Deploy only after
user local test (hard rule).

Dual-theme adaptation (tokens per scheme, chrome only — exported images unchanged):
- Light: as proposed (yellow poster field, white bench).
- Dark: warm near-black surfaces derived from ink (`#171410` family), paper-warm
  text, yellow retained as the sizes-band signature + dark-hero headline colour,
  accent fill stays `#C9005F` (white text) with brighter `#FF6FA5` for
  text/borders/selection on dark. Toggle in landing nav + builder header,
  persisted (`shotneo.ui.theme`), first visit follows `prefers-color-scheme`,
  inline pre-paint script to avoid FOUC. Single light theme in the original
  proposal is superseded by this dual-scheme token pair.

Conversion definition (CRO skill): landing visitor → first successful ZIP
export. No analytics exist — all conversion claims are hypotheses to verify
in Wave 4/5 (sample-link CTR, CTA→ZIP completion, render time).

## Recommended direction: C — saturated poster (confined to landing)

Identity: **the annotated proof.** Landing = signal-yellow spec poster where
phones carry crop marks + exact pixel sizes. Builder = quiet white proofing
bench (user's screenshots are the colour; chrome must not compete).
Why: rivals converge on dark+violet (FrameShot/AppScreens/Previewed) or
teal-on-near-black (ShotForge). Cream+Syne+violet is already FrameShot's
exact spec and the frontend-design skill's #1 AI-default cluster.
Dark rejected: clones rivals, repeats black-void stage, near-black+acid is
the skill's other default cluster.

## Copy rule (user, 2026-12-13 — applies to ALL user-facing text)

- Simple, human language only. Nothing that sounds AI-written or like an ad.
- Short plain words, contractions OK, no buzzwords/hype, no em-dash chains,
  no adjective triples, no rhetorical questions, boring-clear over clever.
- Same CTA name through the whole flow. Errors/status direct and helpful.
- Agent G must list before→after rewrites in its report for verification.

## Tokens

| Token | Hex | Role |
|---|---|---|
| Signal yellow | `#FFC700` | Landing hero/sizes/final-CTA fields only |
| Paper | `#FFFFFF` | Page below hero, builder panels/inputs |
| Bench grey | `#ECECE9` | Builder stage wash, template track |
| Print ink | `#171410` | Text, 1px lines, crop marks, focus ring |
| Muted ink | `#5C574D` | Secondary text/captions |
| Proof magenta | `#C9005F` | THE accent: primary CTA, selected states (always + ink outline/check/label), crop ticks, success check. Never headings/gradients/backgrounds. |

Type (OFL, variable, self-hosted woff2 in `public/fonts/` — no CDN):
Archivo 500–900 (expanded width for display; fallback 800 normal) +
IBM Plex Mono 400/500/600 for pixel sizes/ZIP names/status only.
Scale: H1 76px/0.98 (mobile 42px), H2 38px, H3 20px, body 17/15px, caption 13px.
Spacing 8pt grid; sections 88/56px; container 1200px; radius by object
(crop 0, controls 10, panels 12, pills 999, phone 32); shadow only under
output phones; focus 3px ink outline. Single light theme.

## Landing structure + copy

Nav (20px wordmark, Templates/Sizes/FAQ) → Hero (yellow): H1
"Screenshots ready to upload, in one ZIP." · sub "Drop in your phone
screenshots, pick a look, and download a ZIP at the exact sizes the App
Store and Google Play accept. Everything renders in this tab." · ONE
magenta CTA "Make my first set" · text link "See it with sample
screenshots" · proof line "Free, with no account and no watermark. Your
screenshots are never uploaded." · hero output: raw (small, back) +
minimal-01 large front-right ≥40% hero height, crop ticks, mono `1206×2622`
dimension annotation, no rotation/carousel.
→ Templates (bare phones, name captions, only default gets "Recommended")
→ 3 steps (real sequence, numbers kept justified) → Sizes band (yellow,
mono table: medium required 1179×2556 or 1206×2622; large optional
1320×2868; Play 1080×1920; feature 1024×500; "Specs checked December 2026"
stamp) → Honest proof ruled rows → FAQ (sizes rewritten, phone-only honesty)
→ Final CTA yellow bookend.
Mobile: promise+proof+CTA within first 844px; snap-scroll template strip.

## Builder structure (target ≤6 visible groups vs 42 today)

Header stepper (1 Add screenshots → 2 Pick a look → 3 Download) + store pills
(Apple default, never wipes edits) → dropzone-as-stage (crop corners,
"Drop screenshots here, or tap Browse", magenta Browse, sample text link,
"PNG, JPG or WebP, up to 8. Stays in this tab.") → template strip
(5 recommended + See all) → size pills (✓ with px + Required/Large labels)
→ ONE "More design options" disclosure containing Brand/Style/Panels/Export
→ download bar ("Add screenshots to download" disabled-with-reason →
"Download 12 PNGs"). After upload: 0 new decisions, live stage, ONE headline
field (remove tile inputs), status line "3 screenshots · 6 panels × 2 sizes
= 12 PNGs · Ready". Success panel (peak-end): ZIP name mono, folder list,
"No alpha channel · Exact pixels · README maps every folder", Download
again / Make another set. Undo (10s, aria-live) for remove/shuffle/store-switch.
Motion: only first-preview reveal (200ms) + success reveal (240ms);
reduced-motion = instant.

## Implementation scope (Wave 4, after Gate 3)

Files: `LandingScreen.tsx`, `SetBuilder.tsx`, `styles.css` (retoken),
`index.html` (self-hosted fonts, theme-color `#FFC700`, noscript wording),
`App.tsx` (skip link). Assets: reuse `public/landing/` renders, regenerate
hero pair at ~2× via `make-landing-assets` script. No engine/render changes
except the flagged item below.

## Flagged functional change (separate approval needed)

Add `1206×2622` to default Apple export set (both 1206 required + 1320 large,
1179 opt-in pill, slot-named ZIP folders/README). Touches `TARGETS` in
SetBuilder + core specs/export validation/tests; adds ~1 size-set render
time vs ≤5s/≤10s ZIP targets — measure. Until approved, copy must not
promise 1206 in the ZIP (spec band may still state Apple's required slot).

## Self-critique (frontend-design two-pass) + risks

Caught & changed: cream+Syne+violet default → rejected; eyebrow pill →
proof sentences; magenta italic word in H1 → removed (accent only on
action/selected/ticks); uppercase labels → sentence case; equal card grids →
bare phones/ruled rows; one-radius/soft-shadow-everywhere → by-object/flat;
"→" on CTAs → removed. Risks: yellow+magenta may read playful/caution-tape
to developers (saturation confined to landing is the mitigation/bet);
Archivo expanded axis may not self-host cleanly (fallback specified);
two-phone hero adjacent to ShotForge carousel (mitigated: static, straight,
dimension-annotated, different field).
