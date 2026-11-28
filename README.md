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
| T03 canvas surface | next |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run typecheck
```

## What exists today

- `src/core/specs/` — Apple and Google Play screenshot specifications as data, plus a
  validator that flags wrong sizes, transparency, aspect ratios, byte limits, screenshot
  counts and caption area.
- `src/App.tsx` — a working validator: drop screenshots in, see exactly what each store
  would reject. Nothing is uploaded.

## Where the design lives

Everything is specified in `docs/`. Start with `docs/README.md`, then
`docs/12-build-plan.md` for the task list.

Do not add a server. Rendering is client-side by design — see `docs/01-decisions.md` (D3).
