# shotwright

Turn raw app screenshots into upload-ready App Store and Google Play screenshots.
Free, no signup, and everything happens in your browser.

> Working name. See `docs/13-open-questions.md`.

## Status

| Milestone | State |
|---|---|
| M0 Foundation | in progress |
| T01 scaffold | done |
| T02 store specs + validator | done (23 tests) |
| T03 canvas surface + PNG alpha assertion | done |
| T04 text engine (wrap, balance, fit) | done (13 tests) |
| T05 device shells, backgrounds, themes | done |
| T06 first template ("Air") rendering real PNGs | done |
| T06b three more style families | done (4 templates, 63 tests) |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run typecheck
npx tsx scripts/render-demo.ts   # writes preview PNGs to out/
```

## What exists today

- `src/core/specs/` — Apple and Google Play screenshot specifications as data, plus a
  validator that flags wrong sizes, transparency, aspect ratios, byte limits, screenshot
  counts and caption area.
- `src/core/render/` — the renderer: opaque canvas surface, PNG colour-type assertion,
  fonts, word wrap with line balancing, binary-searched text fitting, vector device
  shells, palette-derived themes, deterministic backgrounds.
- `src/core/templates/` — templates as data + a render function. Four so far: `Air`
  (minimal), `Pulse` (bold), `Masthead` (editorial serif), `Afterglow` (dark mesh).
- `src/app/RenderPreview.tsx` — upload a screenshot, edit the headline, pick a size,
  download the exact-pixel PNG. Colours are sampled from your own screenshot.

## Dev scripts

```bash
npx tsx scripts/render-demo.ts   # renders every template with a fake app screen
node scripts/ui-shots.mjs        # screenshots the running dev server per template
```
- `src/app/ValidatorScreen.tsx` — check an existing set before uploading it.

## Invariants worth not breaking

1. **Exact pixels.** The canvas is created at the store's size and the export asserts
   it did not drift.
2. **No alpha.** Stores reject transparency. The context is created with `alpha: false` and the
   exported PNG's IHDR colour type is read and asserted to be 2.
3. **Deterministic.** No `Math.random()`. All jitter comes from `mulberry32(hashSeed(...))`
   so the same project always renders identical pixels.
4. **Client-side only.** No server renderer, ever — see `docs/01-decisions.md` (D3).

## Where the design lives

Everything is specified in `docs/`. Start with `docs/README.md`, then
`docs/12-build-plan.md` for the task list.

Do not add a server. Rendering is client-side by design — see `docs/01-decisions.md` (D3).
