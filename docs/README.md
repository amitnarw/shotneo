# shotwright — App Store / Play Store screenshot generator

> Codename: **shotwright** (placeholder — final name TBD).
> This folder is the complete specification set. It is written so that any AI agent or
> developer can pick up the work at any task without reading the original research.

---

## What this product is

A **free, no-signup, browser-only** tool that turns a developer's raw in-app screenshots
into finished, upload-ready App Store and Google Play listing screenshots.

The user drops in screenshots. The tool decides:

- which screenshots to use,
- in what order,
- what text goes on each,
- which template/mood/style,
- every required pixel size for both stores.

They download a ZIP and upload it to App Store Connect / Play Console themselves.
**We never touch their store account.**

It also runs a **taste calibration** flow: the same screenshot is rendered in several
styles and the user picks the one they like, which teaches a per-user style vector.

---

## Locked decisions (do not re-litigate — see `01-decisions.md`)

| # | Decision |
|---|---|
| 1 | **No store publishing.** Export PNG/ZIP only. No OAuth, no App Store Connect API, no Play API. |
| 2 | **Everything free.** No paywall, no credits, no accounts, no billing code. |
| 3 | **Rendering is 100% client-side** (`OffscreenCanvas` → PNG). No server render farm. Ever. |
| 4 | **No accounts.** State lives in `localStorage`/IndexedDB; projects export as `.json`. |
| 5 | **AI is optional and text-only.** It writes words. It never writes layout, CSS, or pixels. |
| 6 | **Two modes, one pipeline:** Studio (templates, zero AI) and Copilot (AI copy). |
| 7 | **Revenue = ads/sponsorship later, plus one optional paid API for agencies.** |
| 8 | **12 opinionated templates, not 200.** Extended to **22** by the P8–P10 reference layer; still deliberately finite (see `09-templates.md`). |

---

## Doc map

| File | What's in it |
|---|---|
| `01-decisions.md` | Decision log with rationale and rejected alternatives. **Read first.** |
| `02-research-market.md` | Competitors, pricing, open-source prior art, conversion evidence, user pain. |
| `03-store-specs.md` | Apple + Google pixel specs and policies. Source of truth for `src/core/specs/`. |
| `04-architecture.md` | Pipeline, stack, why no backend, cost model, privacy. |
| `05-render-engine.md` | Canvas pipeline, exact-pixel rules, text fitting, frames, backgrounds. |
| `06-analyzer.md` | Deterministic screenshot analysis: cropping, quality gates, ranking. |
| `07-copy-and-ai.md` | Phrase library, claim linter, Cloudflare Worker + 9Router contract. |
| `08-taste-calibration.md` | The pick-a-style flow, taste vector, guardrails. |
| `09-templates.md` | The 22 templates, media/textFx/sticker/badge/panorama capabilities and layer order. |
| `10-monetization.md` | Ad math, placements, sponsorship, affiliate, the one paid thing. |
| `11-roadmap.md` | Milestones M0–M9 with definitions of done. |
| `12-build-plan.md` | **Task-by-task implementation plan for an agent.** Start here to build. |
| `13-open-questions.md` | Undecided items and how to decide them. |
| `14-build-log.md` | Dated record of what shipped, with measured counts and caveats. |
| `15-deploy.md` | Cloudflare Pages + worker setup (currently not configured). |
| `16-media.md` | User guide for photos, cutouts, text FX, stickers, badges and panoramas. |

---

## Current status

| Phase | Status |
|---|---|
| Research | Done (Nov 2026) |
| Decisions | Locked |
| Specification | Done |
| Implementation | **Done through P11 (2026-11-29)** — 22 templates, 79 presets, media/textFx/stickers/badges/panorama, 549 tests |
| UI/visual design | Responsive studio at 390–1440 px, light and dark, verified by `ui-layout-check` |
| Deploy | **Blocked** — no Cloudflare Pages project or worker environment variables configured; nothing published |

---

## Reading order for a new agent

1. `01-decisions.md` — know what is already settled.
2. `12-build-plan.md` — find your task.
3. The spec doc that task references.
4. `03-store-specs.md` before writing any size/validator code.

Do not invent requirements that are not in these docs. If something is missing, write it
into `13-open-questions.md` rather than guessing silently.
