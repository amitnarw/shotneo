# 17 — Design research + audit (2026-12-13)

Method: `@amitnarw/web-mcp` browser (real Chromium) — navigated, clicked CTAs,
extracted computed styles/sizes/colors per site, captured screenshots.
Mobile evidence: earlier CDP captures at 390px in `out/` (web-mcp has no
viewport control). Limitations at the bottom.

## Shotneo measured (not opinion)

- Landing H1: `"shotneo"` — **44px**, system-ui stack. No display typeface anywhere.
- Descriptor line 15px uppercase grey; body font = OS system stack.
- Palette: `rgb(237,237,237)`, `rgb(162,162,172)`, `rgb(14,14,14)`, black.
  **Zero accent/chroma color. Zero brand hue.**
- Structure: **1 `<section>`**, document height **2,249px**, 7 images. No nav on landing.
- No primary CTA visible in first viewport (Build a set / Check sizes sit below).
- Builder: headings 18–22px, **18 inputs, 8 selects**; empty stage ≈ 60% black void;
  template gallery buried in the rail below the fold; Download button disabled in a
  disconnected bottom bar. Form-first, not canvas/dropzone-first.
- Identity: if you asked "which site is this?" with the logo hidden — unanswerable.

## Competitors measured the same way

- **AppScreens** — Geist Sans; H1 **64px** keyword with gradient word; H2s 48px;
  15 sections, 285 images, 20,334px page; nav; stats/proof band.
- **ShotForge** — oversized display headline; teal single accent; before/after device
  carousel fills right half of hero; nav (Tool/Templates/Videos/FAQ/About);
  10 sections, 27,030px; 2 CTAs + 6 benefit chips.
- **Screenshots.pro** — Inter 800; H1 60px + 48px store names in brand colors with
  store logos; live editor screenshot peeking into hero; trusted-by line; 9,215px.
- **FrameShot** — **Syne 800, H1 84px** ("that convert." in violet), ink on cream,
  violet `rgb(67,56,212)` accent; whole page is the tool. Short page, typography carries it.

## Research sources checked

- **Dribbble** (searches: "app store screenshot generator", "saas landing page hero"):
  winning shots share the same anatomy — headline at display size, product/device
  imagery filling 60–80% of the frame, saturated color field, real screens.
- **Pinterest** (search visible behind login wall): same anatomy — giant outcome
  headlines ("Turn views into installs", "Make your app stand out"), saturated
  per-card color, overlapping phones at large scale. Outcome copy, not feature copy.
- **Awwwards**: direct browser access is Cloudflare-Forbidden; patterns cross-checked
  via 2026 analyses (591-site SaaS scan; Landdding 2,793-page review; SaaSFrame/Toimi):
  - Headline ≥64px on 56.7% of newest SaaS (41.6% established). Ours: 44px.
  - **One-color ownership**: single signature accent used with restraint
    (Linear purple, Raycast red-orange, Cursor cyan). Ours: none.
  - Product-first hero: value/demo visible in ~5s; real UI beats abstract illustration.
  - Pick a camp and commit: dark-default **or** editorial cream+display serif/sans.
  - Deliberate display face + neutral body, tight leading (~1.05).
  - Motion surgical: 1–2 tuned reveals; motion demonstrates, never decorates.
  - Bento/modular grids with size-as-hierarchy for breadth.

## Revised scores (design separated from function)

- Design/UI: **2/10** · Layout/flow: **2/10** · Unique identity: **1/10**
- Hero: 3/10 · Builder UX: 4/10 · Trust: 2/10 · Mobile: 4/10
- Functionality: 8/10 · Spec accuracy: 9/10 (unchanged — engine is not the problem)

## Patterns to adopt (translated, not copied)

1. Keyword H1 at 64–84px in a real display face; wordmark small in nav.
2. One owned accent color, used consistently everywhere.
3. Hero = large real output: device + before/after at big scale, right or center.
4. Outcome headline ("screenshots that convert"), not the brand word.
5. Landing story: hero → templates/output → 3 steps → exact sizes/spec proof →
   honest proof → FAQ → CTA. Thousands of px, not 2,249.
6. Builder: centered dropzone is the stage hero; templates as a large visual strip
   near the stage; one primary action; rail groups progressively disclosed.
7. Type system: display + body (+ mono for sizes), self-hosted variable font.

## Directions (pick one before any redesign code)

- **A. Dark + owned accent** (AppScreens/ShotForge camp): proven converting,
  risk: looks like rivals.
- **B. Editorial cream + oversized display type** (FrameShot/Awwwards camp):
  most differentiated in this category, memorable, light pages.
- **C. Saturated poster** (Pinterest/Dribbble-shot camp): boldest identity,
  risk: busy for a developer tool.
- Recommendation: **B** — every rival is dark except two; cream + display type
  is instantly recognizable as "shotneo" and cheap to keep fast.

## Limitations

- Awwwards blocked in-browser (Cloudflare Forbidden); used secondary 2026 analyses.
- Pinterest login wall (pins still visible/extractable).
- web-mcp: no viewport emulation, no file-upload tool — mobile/upload evidence
  from the earlier CDP harness (`out/competitors/`, `out/ui-*`).
- ShotForge computed font misreads (CSS var); visuals used instead.
