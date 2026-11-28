# 04 — Architecture

---

## 1. One pipeline

```
┌──────────────────────────────────────────────────────────────────┐
│  BROWSER (everything that touches pixels)                        │
│                                                                  │
│  upload/import                                                   │
│      ↓                                                           │
│  ANALYZER  (deterministic, <1s, no network)                      │
│    · crop status bar / home indicator / nav bar                   │
│    · quality gates: keyboard, empty state, error, debug, PII      │
│    · palette extraction (k-means)                                 │
│    · perceptual hash (dedupe)                                     │
│    · score + rank + assign slots                                  │
│    · emit ScreenAnalysis[]  ← the only thing AI ever sees         │
│      ↓                                                           │
│  ┌──────────────────────┐        ┌────────────────────────────┐  │
│  │ STUDIO (default)     │        │ COPILOT (optional)         │  │
│  │ phrase library       │        │ POST /ai/copy → Worker     │  │
│  │ palette→template     │        │ returns headlines only     │  │
│  └──────────────────────┘        └────────────────────────────┘  │
│      ↓                                    ↓                      │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │ CONTENT SPEC  — Zod-validated. Fields only. No layout.     │  │
│  └────────────────────────────────────────────────────────────┘  │
│      ↓                                                           │
│  RENDERER  (OffscreenCanvas 2D, exact px)                        │
│    frame → background → screenshot → caption → overlays          │
│      ↓                                                           │
│  VALIDATOR  (exact px, alpha, bytes, count, Play text area)      │
│      ↓                                                           │
│  ZIP export  →  user uploads to App Store Connect / Play Console │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│  EDGE (Cloudflare Worker — the only backend)                     │
│  · hides API keys        · per-IP daily quota (KV)               │
│  · KV cache by prompt hash                                       │
│  · 9Router fallback chain → free-tier providers                  │
│  · returns { headlines[] } or 204 → client uses phrase library   │
└──────────────────────────────────────────────────────────────────┘
```

Rules:
- **No pixels ever leave the device.**
- The Worker returns **text only**, always Zod-validated on the client too.
- If the Worker fails or is rate-limited, the client silently falls back to the phrase
  library. The user must never see an error for this.

---

## 2. Stack

| Layer | Choice | Why |
|---|---|---|
| Build | **Vite + React 19 + TypeScript** | Fully static, no SSR needed. Not Next.js — nothing server-rendered, and RSC is dead weight. |
| Styling | Tailwind v4 | Deferred until the design phase |
| State | **Zustand** | Small, no boilerplate |
| Validation | **Zod** | Single source of truth for content/template/project schemas |
| Persistence | `idb-keyval` (IndexedDB) + `localStorage` | Projects and image blobs local |
| Render | **OffscreenCanvas 2D** + `convertToBlob` | Exact px, zero cost |
| ZIP | `fflate` (small, fast) | Streaming, handles large sets |
| Tests | **Vitest** + PNG hash fixtures | Deterministic output is testable |
| AI | Cloudflare Worker + 9Router | Free, keyless to the client |
| Hosting | Cloudflare Pages | $0 |
| Ads | Decide at M8 (`10-monetization.md`) | |

**Explicitly excluded:** Playwright, Puppeteer, Remotion, Satori, `html-to-image`,
`html2canvas`, any server database, any auth provider, any billing.

---

## 3. Why client-side rendering is correct here (not a compromise)

| Concern | Reality |
|---|---|
| "Canvas can't do premium design" | It does gradients, shadows, blur (`ctx.filter`), clipping, blend modes, noise, image compositing. The two things it lacks — automatic text wrapping and CSS layout — are ~150 lines of code for fixed templates. |
| "Preview will diverge from export" | Impossible: preview *is* the render at 0.25 scale on a scaled canvas. |
| "Slow" | A 1320×2868 composite is ~20–60 ms. A full 48-file set is a few seconds. |
| "Exact pixels?" | `canvas.width = 1320` gives exactly 1320 px. Headless Chromium is the thing that drifts, not Canvas. |
| "Mobile?" | `OffscreenCanvas` and `toBlob` are supported. Memory is the limit: render one size at a time and release. |

---

## 4. Cost model

| Item | Monthly |
|---|---|
| Cloudflare Pages (static) | $0 |
| Cloudflare Worker (100k req/day free) | $0 |
| Workers KV (100k reads/day free) | $0 |
| 9Router → free-tier providers | $0 within quotas |
| **Total at MVP** | **$0** |
| Domain + email | ~$15/yr |

Marginal cost per additional user: **$0**. That is the only reason a free+ads product can
exist. Never introduce a per-render server cost.

**AI quota discipline:** because input is ~400 tokens of text (not 30k of image tokens),
a single free-tier key can serve thousands of generations per day. Cache by
`hash(appMeta + screenSummaries + tone)`. Most repeat apps cost nothing.

---

## 5. Privacy posture

- Screenshots stay in memory / IndexedDB. Never uploaded.
- The Copilot call sends **structured text only** — no images, no file names, no app
  identity beyond an optional name.
- UI must state this plainly, e.g. "Copilot sends a text description, never your images."
- This is a differentiator: indie devs frequently refuse to upload screenshots of
  unreleased features to SaaS tools.

---

## 6. Repo layout

```
shotwright/
├─ docs/                          ← these documents
├─ public/
│  └─ frames/                     ← generic device PNGs (self-made)
├─ src/
│  ├─ main.tsx
│  ├─ app/                        ← screens (design later)
│  │  ├─ UploadScreen.tsx
│  │  ├─ CalibrateScreen.tsx
│  │  ├─ ResultScreen.tsx
│  │  └─ ExportScreen.tsx
│  ├─ core/
│  │  ├─ specs/                   ← apple.ts, play.ts, validate.ts, types.ts
│  │  ├─ schema/                  ← content.ts, template.ts, project.ts, taste.ts, analysis.ts
│  │  ├─ render/                  ← canvas.ts, text.ts, frames.ts, backgrounds.ts, palette.ts
│  │  ├─ templates/               ← registry.ts + one file per template
│  │  ├─ analyze/                 ← crop.ts, gates.ts, palette.ts, phash.ts, rank.ts, index.ts
│  │  ├─ copy/                    ← phrases.ts, lint.ts, fill.ts
│  │  └─ export/                  ← zip.ts, manifest.ts
│  ├─ ai/
│  │  └─ client.ts                ← fetch to Worker, cache, fallback
│  └─ store/                      ← zustand stores
├─ worker/
│  ├─ index.ts                    ← Cloudflare Worker
│  └─ prompt.ts                   ← system prompt + JSON schema
├─ tests/
└─ docs/
```

---

## 7. Non-goals (explicit)

- Video / App Preview generation (would force a server; revisit only with revenue)
- Store publishing, OAuth, credentials of any kind
- Accounts, teams, sharing, comments
- Figma import/export
- Manual free-form canvas editing (the escape hatch is bounded)
- 3D device rendering
- Any feature whose marginal cost is not $0
