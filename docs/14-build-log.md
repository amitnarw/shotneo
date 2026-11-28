# 14 – Build log

Dated record of what actually shipped, in the order it shipped, with the decisions
made along the way. The plan lives in `12-build-plan.md`; this file explains where
reality differed and why.

---

## 2026-11-28

### M0 foundation

- Standalone repo at `shotwright/` (not inside any other project), Vite + React 19 +
  TypeScript strict (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`), Vitest.
- **T01** scaffold, **T02** store specs. Apple modelled as an exact-size whitelist,
  Play as constraints (320–3840 px, ≤2.3:1). Modelling Play as a size list would have
  made validation wrong, so the two stores use different rule shapes.
- A missing required iPhone class is a **warning**, not an error: App Store Connect
  downscales from the largest upload. Blocking it would produce false rejections.

### T03–T06 renderer

- Canvas surface created with `{ alpha: false }`; the exported PNG's IHDR colour type
  is read back and asserted to be `2`. Verified in a real browser, not assumed:
  Chrome's encoder writes colour type 2 only when the context is opaque.
- Text engine: greedy wrap → widow-rejection line balancing → binary-searched fit,
  with optical tracking corrections above 72 px and below 24 px.
- Device shells are **self-designed vectors** (`frames.ts`), no Apple artwork, so
  there is no licence question and scaling is free.
- Four templates shipped: Air (minimal), Pulse (bold), Masthead (editorial serif),
  Afterglow (dark mesh). Each declares `paletteAffinity()` so the gallery can rank.

Two bugs found only by looking at rendered pixels:

1. `drawFitted` inherited `fillStyle`, so the Play headline rendered in the
   background colour. Text now takes an explicit `color`.
2. `@napi-rs/canvas` ignored the bundled fonts and fell back to Times, so node
   previews showed different line breaks than the browser. The serif is now
   registered in the preview script; Inter is left to the system font because node
   resolves one face per family and registering several weights made everything bold.

### T07 copy engine

- `docs/07-copy-and-ai.md` asks for ≥300 phrases. Shipped **312** (13 screen kinds ×
  4 tones × 6), all ≤26 characters, 3–5 words, no emoji, no money/ranking claims.
- `buildContent()` is deterministic from `(kinds, tone, profile, seed)`, never repeats
  a headline, and keeps slots 1–3 from sharing a first word. On Play it drops
  subheads entirely and enforces the 26-character budget.
- Claim linter runs on the library itself (defence in depth), on AI output later, and
  on anything the user types in the editor.

### T08 set renderer + export

- `renderSet()` renders slot × size sequentially, yielding to the event loop between
  assets, and frees each canvas immediately. Sequential on purpose: ten parallel
  1320×2868 surfaces exhaust memory on a mid-range phone.
- ZIP export uses fflate at level 0 — PNG data does not re-compress, and re-deflating
  ten megabytes only burns battery.
- End-to-end verified in headless Chrome: 6 iOS PNGs (1320×2868, 1179×2556) and
  3 Play PNGs (1080×1920), all exact size, all colour type 2.

### Deliberate gaps

| Gap | Why | Unblocks |
|---|---|---|
| Screen kinds are provisional | No analyzer yet | T09 |
| 4 of 12 templates | Ship the engine before the library | T11 |
| No iPad/feature-graphic sizes | Templates need non-9:16 layout variants | later |
| No Copilot | Studio must stand alone first | T13 |

### T12 taste calibration

The flow is four rounds of three cards, each a real render of slot 1 with the
user's own screenshot. Implementation notes, and where it departs from
`docs/08-taste-calibration.md`:

- **Rounds are derived from the template library, not hard-coded.** Round 1 asks
  about style family, 2 device, 3 background, 4 density. With four templates the
  last two rounds can only show two distinct backgrounds; the card picker therefore
  scores candidates on the round's axis first and visual distance second, so a
  background round still contrasts flat colour against mesh instead of showing
  three identical cards.
- **A pick records the whole card, not one axis.** Templates are fixed bundles, so
  composing `minimal` typography with `tilt3d` framing would describe a look no
  template can produce. Taking the whole card means the vector always maps back to a
  real template (`tasteScore` = 1 for every completed pick).
- **"Neither" must change the screen.** With four templates and three cards, the
  only honest retry is to force in the one template that was not shown. The round
  keeps its question and its axis; only the cards change.
- **Persistence is defensive by field.** `loadTaste` validates each enum separately
  and falls back per field, so a hand-edited or older entry degrades to defaults
  instead of discarding the whole look. Storage is probed with a write because
  Safari private mode throws on `setItem`.
- **Applying a look re-sorts the gallery and the copy tone.** The chosen template
  moves to the top of the `<select>`; the vector's tone is fed into `buildContent`.
  Nothing about slot order or headline evidence rules changes — taste is preference,
  not conversion (see `docs/08 §7`).

Verified in headless Chrome by `scripts/taste-check.mjs`: cards render from the
user's screenshot, "Neither" introduces an unseen card, four picks finish the flow,
the look is stored, the gallery re-sorts, and both survive a reload.

### Verification commands

```bash
npm test                       # 106 unit tests
npm run typecheck
npm run build
npx tsx scripts/render-demo.ts # every template, node canvas, fake app screen
node scripts/ui-shots.mjs      # headless Chrome, sample set, one shot per template
node scripts/zip-check.mjs     # clicks Download, unzips, checks every PNG header
node scripts/taste-check.mjs   # full calibration flow, including persistence
```

`scripts/zip-check.mjs` is the important one: it proves the product's only output is
pixel-exact and alpha-free in the browser that users actually run.
