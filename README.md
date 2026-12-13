# shotneo

Turn raw app screenshots into upload-ready App Store and Google Play screenshots.
Free, no signup, and everything happens in your browser — nothing is uploaded.

Live at [shotneo.com](https://shotneo.com).

## Status

Phone-portrait MVP: iPhone (1179×2556 + 1320×2868) and Android phone (1080×1920
+ 1024×500 feature graphic) exports. The validator (`#/validate`) checks against
the full current Apple size table (portrait + landscape, all iPhone/iPad classes,
Duo) and Google Play constraints. iPad/tablet/Mac/Watch exports are spec'd in
data but not yet wired into the builder — see `docs/11-roadmap.md`.

| Area | State |
|---|---|
| Renderer (exact pixels, alpha-free PNG) | done |
| Analyzer (gates, palette, ranking) | done |
| 22 templates, 79 backgrounds, 16 fonts, typed panels | done |
| ZIP export + manifest + README, project file | done |
| Standalone validator | done |
| AI Copilot worker | built, **disabled in prod** (no-storage launch) |
| Deploy (Cloudflare Pages) | configured (`public/_headers`); deploy via `npm run deploy` (Wrangler CLI) |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test
npm run typecheck
npm run build      # -> dist/ (Cloudflare Pages publish directory)
```

CI (`.github/workflows/ci.yml`) runs typecheck, tests, build and the bundle
budget on every push/PR.

## How it works

- `src/core/specs/` — Apple and Google Play screenshot specifications as data,
  plus a validator (size, alpha, aspect, bytes, counts, caption area).
- `src/core/render/` — canvas renderer: opaque surface, PNG colour-type
  assertion, word wrap + binary-searched text fitting, vector device shells,
  deterministic seeded backgrounds.
- `src/core/templates/` — 22 templates on a shared layout axis; typed panels
  (statement/stat/proof/compare/CTA) render through shared panel renderers.
- `src/app/SetBuilder.tsx` — the studio: upload, analyzer ranking, template +
  panel editing, ZIP download with a pre-export validation gate.
- `src/app/ValidatorScreen.tsx` — standalone "will this be rejected?" checker.

## Invariants worth not breaking

1. **Exact pixels.** Canvas is created at the store's size; export asserts it.
2. **No alpha.** Context uses `alpha: false`; PNG IHDR colour type asserted = 2.
3. **Deterministic.** No `Math.random()` in `src/core/` — seeded RNG only.
4. **Client-side only, no server storage.** Screenshots never leave the tab.
   The optional Copilot worker (text descriptors only) is off for launch.

Note: pre-rename project files (`shotwright.project` kind, saved before the
Shotneo rename) still open — import accepts the legacy kind and normalizes it
to `shotneo.project` on save. Local storage keys moved to `shotneo.*`, so
calibration taste/UI prefs reset once after the rename.

## Deploy

Cloudflare Pages via Wrangler CLI: `npm run deploy` (build + `wrangler pages
deploy dist --project-name shotneo`). Security/cache headers ship in
`public/_headers`; `robots.txt` and `sitemap.xml` are in `public/`.
Full runbook: `docs/15-deploy.md`.
