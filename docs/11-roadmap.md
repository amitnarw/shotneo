# 11 — Roadmap

Milestones are ordered so that **each one produces something demonstrable**. Every milestone is
judged on functionality.

**Interface pass complete (2026-11-29).** The deferred UI polish is done in U1–U6: the build
route is a responsive studio shell with a scrollable controls rail, persistent action bar,
preview stage and filmstrip, grouped and labelled control sections, full-canvas panel
artboards, and verified light/dark themes at 390, 768, 1280 and 1440 px. The 13 headless
checks still pass unchanged, so the selector contract held. Details and measured numbers are
in `14-build-log.md`.

**Reference-grade layer complete (2026-11-29).** P7a–P11 wired backgrounds, logo upload,
user media, type treatments, stickers, badges, five more templates and seamless panorama
sets, then closed with an inspector polish and verification pass (commit chain `f307328` →
`22ad3e0` → P11). The product now has **22 templates, 79 background presets, 24 vector
stickers, 4 badge kinds, per-panel photo/cutout layers and v1–v6 project migration**.
Cumulative gate at P11: 549 tests in 34 files, typecheck clean, 13 headless checks plus
`background-parity` 12/12, and reviewed UI screenshots at 390, 768, 1280 and 1440 px in both
themes. Details, bundle sizes and demo outputs are in `14-build-log.md`.

What remains deferred, and why:

- **Real photography.** Every demo and test asset is synthetic vector art. The product
  accepts the user's own licensed photos; shipping a stock photo library would require
  rights clearance and is not part of this build.
- **Native app (M9).** Still a full rewrite (React Native or Cotton), not a wrapper, and
  still unscheduled. The web app has to earn it first.
- **Deploy.** Nothing has been published. The Cloudflare Pages project, worker KV binding
  `COPY_CACHE`, and `ROUTER_URL` / `ROUTER_KEY` / `MODELS` / `ALLOWED_ORIGIN` /
  `VITE_COPILOT_URL` are not configured, so the AI path stays on its template fallback.

## Completed phases

P1 — Typed panels (statement, stat, proof, compare, cta, plus app/feature). Shared panel
renderers, never-invented stats. `3cf8d93` — 2026-11-28.

P2 — Background catalog (8 families: solid, gradient, mesh, geometry, organic, atmosphere,
app, art; overlays; contrast scrim; lazy art). `ad67bc0` — 2026-11-28.

P3 — Typography (16 OFL families, lazy loader, 8 pairings, bounded controls) + icons &
badges (Lucide subset, vector badges, no trademark art). `1d39a7a` — 2026-11-28.

P4 — Device realism (generic self-designed vector device shells, layered shadows, glass
highlight). `4940067` — 2026-11-28.

P5 — Landing page + OG images + deploy guide (P5 parallel branch). Completes the launch
surfaces started in M8.

---

## M0 — Foundation (0.5 week)

- Vite + React 19 + TS + Zod + Vitest scaffold
- `src/core/specs/` data for Apple + Play from `03-store-specs.md`
- `validateSet()` with unit tests using real rejection cases
- Basic repo hygiene: `npm run typecheck`, `npm run test`, `npm run dev`

**Done when:** `validateSet()` correctly flags wrong size, alpha, aspect >2.3, count <2,
text-area >20%, and a banned claim — with tests.

---

## M1 — Renderer core (1 week)

- `createSurface`, `exportPng`, IHDR alpha assertion
- Text engine: `wrapText`, `measureBlock`, `fitText` with optical corrections
- `drawDevice` with generic frame + shadow + screen clip
- 4 background generators, seeded
- Golden-image test harness

**Done when:** a fixture project renders a 1320×2868 PNG with a framed screenshot, two-line
headline that auto-fits, and a mesh gradient — byte-identical across 10 consecutive runs.

---

## M2 — First template end-to-end (0.5 week)

- Template contract + registry
- `minimal-01` ("Air") implemented fully
- Design-space scaling to all 9:16 sizes
- Render 1 screenshot → 5 sizes, download as individual PNGs

**Done when:** one user screenshot becomes five correctly sized, alpha-free PNGs from one
click, and every size passes `validateSet()`.

---

## M3 — Analyzer (1 week)

- Chrome cropping with edge refinement
- All quality gates
- k-means palette
- dHash + dedupe
- Scoring, slot assignment, reason strings
- Analyzer panel in the UI showing accept/reject + why

**Done when:** given 8 mixed screenshots (including a keyboard-open one, an empty state and
a near-duplicate), the analyzer rejects exactly those three, ranks the rest, and explains
each decision.

---

## M4 — Full set + export (1 week)

- Multi-slot set generation (5 slots, consistency enforced)
- Phrase library (≥300 phrases across all `kind`s × 4 tones)
- Content spec assembly + validation
- Bounded escape hatch (headline text, slot order, palette override)
- ZIP export with `manifest.json`

**Done when:** upload → **no further input** → download ZIP with 5×1320×2868 + 5×1080×1920
+ feature graphic, all valid, in under 15 seconds.

---

## M5 — Template library (1.5 weeks)

- 11 more templates
- iOS / Play profile branching
- Play text-area unit test for every Play-capable template
- Palette affinity + gallery ordering

**Done when:** all 12 render, every Play template passes the ≤20% area test, and swapping
templates preserves the user's content.

---

## M6 — Taste calibration (0.5 week)

- 4-round flow with "Neither" / "Surprise me"
- Taste vector persistence
- Gallery pre-sort + tone propagation
- Anonymous aggregate event

**Done when:** completing the flow changes the default template, and the vector survives a
reload.

---

## M7 — Copilot (1 week)

- Cloudflare Worker: Turnstile, quota, KV cache, 9Router chain, 204 fallback
- Client `ai/client.ts` with per-slot fallback
- Claim linter on both paths
- "Improve copy with AI" button (not a mode switch)

**Done when:** with the Worker disabled, the product behaves identically minus one button;
with it enabled, headlines change and all fallback paths are covered by tests.

---

## M8 — Launch (1 week)

- Standalone free **validator** page (top-of-funnel) — done
- Ads/sponsor slots per `10-monetization.md` — done (reserved slots, no network)
- Landing page, OG images, `/legal/device-frames` — done (P5)
- Privacy page (nothing leaves the device; Copilot sends text only) — done
- Deploy guide (`docs/15-deploy.md`) — done (P5)
- Performance pass: 8 screenshots analyzed < 500 ms — done

**Done when:** a stranger can go from landing page to downloaded, store-valid ZIP without
instructions, on a mid-range Android phone. P1–P5 are complete; M8's remaining criterion is
the end-to-end stranger flow.

---

## M9 — Native rewrite (deferred, not scheduled)

- **Not a wrapper.** No TWA, Bubblewrap or Capacitor.
- A future mobile app is a full rewrite in React Native or Cotton, if the web app earns it.
- Must preserve the analyzer, templates, export contract and project format.
- Would add native share sheet, file picker, offline project storage and a native ad SDK.

**Done when:** the web app shows enough mobile usage to justify a second implementation.
Until then this phase is out of scope and has no estimate.

---

## Total

| Phase | Weeks |
|---|---|
| M0–M4 (usable product) | **4** |
| M5–M8 (launchable) | **4** |
| Creative layer (P1–P5: panels, backgrounds, typography, icons, device realism, landing page, deploy) | **~4** |
| M9 (native rewrite, deferred) | — |
| **Total to launch** | **~8 weeks** |
| **Total including creative layer** | **~12 weeks** |

The Duo deadline (April 2027) sits comfortably after this. Ship the validator in week 1 to
start ranking for "iPhone Duo screenshot sizes" immediately.

M9 stays deferred and out of launch scope — a future native app is a full rewrite in React
Native or Cotton, not a wrapper (see D12).
