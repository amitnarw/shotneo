# 12 — Build plan (agent-executable)

> This is the document an implementing agent follows. Work top to bottom. Each task lists
> files, the interfaces you must implement, and a verifiable "done when."
>
> Read `01-decisions.md` and the spec doc referenced by each task before coding.
> **Do not add features that are not listed here.** Log ideas in `13-open-questions.md`.

---

## 0. Ground rules for the implementing agent

1. **TypeScript strict.** No `any`. No non-null assertions on DOM lookups.
2. **Zod at every boundary** — project file import, AI response, user-entered text.
3. **No network calls except `/ai/copy`.** Nothing else.
4. **No `Math.random()` or `Date.now()` inside `src/core/`** — seeded RNG only.
5. **No new dependencies without a reason recorded in the PR description.** Approved set:
   `react`, `react-dom`, `zustand`, `zod`, `idb-keyval`, `fflate`, `vitest`.
6. **Every `src/core` module gets a unit test.** Renderer and analyzer need golden fixtures.
7. **Never hardcode a pixel size** outside `src/core/specs/`.
8. **UI is out of scope beyond functional.** Unstyled HTML is acceptable until M8.
9. If a spec is ambiguous, implement the reading that keeps output store-valid, and note it
   in `13-open-questions.md`.

---

## 1. Scaffold (T01)

**Create**

```
package.json  tsconfig.json  vite.config.ts  index.html  .gitignore  .editorconfig
src/main.tsx   src/App.tsx
src/core/specs/types.ts
```

**Scripts**

```json
{
  "dev": "vite",
  "build": "tsc --noEmit && vite build",
  "test": "vitest run",
  "typecheck": "tsc --noEmit"
}
```

**Done when:** `npm run dev` serves a page, `npm run typecheck` passes, `npm test` runs
(0 tests ok).

---

## 2. Store specs (T02)

**Read:** `03-store-specs.md`

**Create**

```
src/core/specs/apple.ts     export const APPLE_SIZES: SizeSpec[]
                            export const APPLE_RULES: StoreRules
src/core/specs/play.ts      export const PLAY_SIZES: SizeSpec[]
                            export const PLAY_RULES: StoreRules
src/core/specs/validate.ts
tests/specs.test.ts
```

**Implement**

```ts
export interface SetValidation {
  ok: boolean;
  issues: Array<{
    code: "size" | "alpha" | "aspect" | "count" | "textArea" | "bytes" | "claim";
    severity: "error" | "warning";
    message: string;
    assetId?: string;
  }>;
}

export function validateAsset(a: {
  width: number; height: number; bytes: number;
  hasAlpha: boolean; store: Store;
}): SetValidation["issues"];

export function validateSet(assets: AssetMeta[], store: Store): SetValidation;

export function captionAreaRatio(template: TemplateMeta): number;  // for Play 20% rule
```

**Tests must cover:** 1242×2688 on Play is fine; an iPad shape used as a Play phone shot
fails aspect; alpha fails on Apple; 1 screenshot fails Play min 2; 9 screenshots fail Play
max 8; a PNG at 1178×2556 fails `size`; a 1024×500 with alpha fails.

**Done when:** all the above pass and `lastVerified` is exported for UI display.

---

## 3. Canvas surface (T03)

**Read:** `05-render-engine.md §1`

**Create** `src/core/render/canvas.ts`, `tests/render-canvas.test.ts`

```ts
export function createSurface(w: number, h: number): { canvas: OffscreenCanvas; ctx: OffscreenCanvasRenderingContext2D };
export async function exportPng(canvas: OffscreenCanvas, expect: { w: number; h: number }): Promise<Blob>;
export function readPngColourType(bytes: Uint8Array): number;  // IHDR colour type at offset 25
```

Rules: context `{ alpha: false, colorSpace: "srgb" }`; full-canvas background fill before
any other draw; throw if dimensions drift or colour type implies alpha.

**Done when:** a 1320×2868 canvas exports a PNG whose IHDR colour type is 2, and an
intentionally transparent canvas throws.

---

## 4. Text engine (T04)

**Read:** `05-render-engine.md §3`

**Create** `src/core/render/text.ts`, `tests/render-text.test.ts`

```ts
export function wrapText(ctx, text: string, style: TextStyle, maxWidth: number): string[];
export function measureBlock(ctx, lines: string[], style: TextStyle): { w: number; h: number };
export function fitText(ctx, text: string, style: TextStyle, box: TextBox, min?: number, max?: number): FitResult;
export function drawTextBlock(ctx, lines: string[], style: TextStyle, box: TextBox): void;
export function applyOpticalCorrections(style: TextStyle, fontSize: number): TextStyle;
```

Requirements: binary search fit; honour `maxLines`; widow prevention; letter-spacing
corrections at >72 px and <24 px; `ctx.direction` support for RTL.

**Tests:** "Extraordinarily long headline that should shrink" fits inside a fixed box and
lands between min and max; a 3-word string does not shrink below the design size; RTL text
sets `direction`.

**Done when:** tests pass and a manual render shows no clipped glyphs.

---

## 5. Frames and backgrounds (T05)

**Read:** `05-render-engine.md §4, §5`

**Create**

```
public/frames/generic-iphone-3cam.png
public/frames/generic-iphone-3cam.json
public/frames/generic-pixel.png  (+ .json)
public/frames/generic-tablet.png (+ .json)
src/core/render/frames.ts
src/core/render/backgrounds.ts
src/core/render/rng.ts        → mulberry32(seed: number): () => number
```

```ts
export function drawDevice(ctx, frame: FrameMeta, bmp: ImageBitmap, rect: Rect, opts?: { shadow?: boolean }): void;
export type BackgroundKind = "solid" | "mesh" | "blurApp" | "grain";
export function drawBackground(ctx, kind: BackgroundKind, w: number, h: number,
                               palette: string[], seed: number, appShot?: ImageBitmap): void;
```

Frames must be **self-designed generic shells** — no Apple artwork (`01-decisions.md §D10`).
Screenshot composited with `cover`, top-anchored, inside a rounded clip.

**Done when:** the same seed + palette produce identical pixel output across runs (hash
test), and a wide screenshot inside a tall frame has no letterboxing.

---

## 6. Template contract + first template (T06)

**Read:** `09-templates.md`

**Create**

```
src/core/schema/template.ts
src/core/templates/registry.ts
src/core/templates/minimal-01.ts
src/core/render/theme.ts
```

**Implement exactly the interfaces in `09-templates.md §1`.** Author in 1320×2868 design
space; scale uniformly for other sizes.

**Done when:** `registry.get("minimal-01")` renders the fixture into a 1320×2868 PNG with a
device, a fitted headline, and a gradient background.

---

## 7. Content spec + assembly (T07)

**Read:** `07-copy-and-ai.md §2`

**Create**

```
src/core/schema/content.ts
src/core/copy/phrases.ts      (≥300 entries: all ScreenKind × 4 tones × ios/play budgets)
src/core/copy/select.ts
```

```ts
export interface ContentSpec {
  slots: Array<{ slot: number; screenId: string; headline: string; subhead: string | null }>;
}
export function buildContent(analysis: ScreenAnalysis[], taste: TasteVector,
                             profile: Profile, seed: number): ContentSpec;
```

Rules: no duplicate headline; slots 1–3 must not share a first word; respect per-profile
character budgets; deterministic given the seed.

**Done when:** two runs with the same seed produce identical content; no set violates a
length budget.

---

## 8. Size matrix renderer (T08)

**Read:** `05-render-engine.md §7`

**Create** `src/core/render/set.ts`

```ts
export async function renderSet(input: {
  template: TemplateMeta; content: ContentSpec; screens: ImageBitmap[];
  sizes: SizeSpec[]; profile: Profile; palette: string[]; seed: number;
  onProgress?(done: number, total: number): void;
}): Promise<RenderedAsset[]>;

export interface RenderedAsset { sizeId: string; width: number; height: number; blob: Blob; bytes: number; }
```

Sequential rendering, one surface at a time, `await new Promise(r => setTimeout(r, 0))`
between assets so the UI stays responsive. Release each canvas after export.

**Done when:** 10 assets for one content set render in < 8 s on a mid-range device, and all
pass `validateSet`.

---

## 9. Analyzer (T09)

**Read:** `06-analyzer.md` (all of it)

**Create**

```
src/core/schema/analysis.ts
src/core/analyze/crop.ts
src/core/analyze/gates.ts
src/core/analyze/palette.ts
src/core/analyze/phash.ts
src/core/analyze/descriptors.ts
src/core/analyze/rank.ts
src/core/analyze/index.ts
src/core/analyze/thresholds.ts
```

**Implement exactly the `ScreenAnalysis` interface from `06-analyzer.md §1`.**

**Fixture set** goes in `tests/fixtures/screens/` — need at least: a list, a chart, a map,
a keyboard-open screen, an empty state, a paywall, a near-duplicate pair, a splash logo.

**Done when:** the fixture set produces the expected rejections (keyboard, empty, duplicate)
and the reason strings read naturally.

**Status (2026-11-28):** complete. 24 analyzer unit tests; fixture set ranks as intended.

---

## 10. Export + ZIP (T10)

**Create** `src/core/export/zip.ts`, `src/core/export/manifest.ts`

```ts
export async function buildZip(assets: RenderedAsset[], project: ProjectFile): Promise<Blob>;
```

Structure:

```
/apple/1320x2868/01-hero.png …
/apple/1179x2556/01-hero.png …
/play/1080x1920/01-hero.png …
/play/feature-graphic.png
/manifest.json      // store, size, slot, headline, template id, seed, generatedAt
/README.txt         // where to upload each folder, one line per store
```

`README.txt` matters: it is what makes the ZIP usable without instructions.

**Done when:** unzipping yields exactly the expected tree and the README names the correct
App Store Connect / Play Console screens.

**Status (2026-11-28):** complete. ZIP tree, per-folder sizes, colour type 2, manifest and
README verified by `scripts/zip-check.mjs`.

---

## 11. Templates ×11 (T11)

**Read:** `09-templates.md §2`

**Prerequisite (done 2026-11-28):** layouts became a shared composition axis, not
per-template code. A layout ("hero", "device-top", "device-bottom", "split") decides
where the screenshot sits; the template keeps type, colour, background and frame
treatment. Adding a layout is then one helper plus golden-hash tests, not eleven
bespoke draw functions. Refactor the four existing templates first, then build the
remaining templates on top of it.

Build the remaining 11, in this order: `signal`, `vault`, `direct`, `grid`, `air-play`,
`paper`, `column`, `spread`, `pop`, `bubble`, `nightfall`.

**Done when:** every Play-capable template passes a unit test asserting caption slots cover
≤20% of canvas area, and golden hashes are committed.

**Status (2026-11-28):** complete. 12 templates on the shared layout axis; 29 caption tests;
golden hashes committed.

---

## 12. Taste calibration (T12)

**Read:** `08-taste-calibration.md` (all of it)

**Create**

```
src/core/schema/taste.ts
src/core/taste/rounds.ts        → builds the 4 rounds from palette + category
src/core/taste/update.ts        → pick → TasteVector
src/store/taste.ts              → persist to localStorage
```

**Done when:** completing the flow persists a vector, the gallery re-sorts, and "Neither" on
round 1 shows a different quadrant rather than the same three cards.

**Status (2026-11-28):** complete. Taste flow, persistence, gallery re-sort and "Neither"
handling verified by `scripts/taste-check.mjs`.

---

## 13. Copilot worker (T13)

**Read:** `07-copy-and-ai.md §3`

**Create**

```
worker/index.ts
worker/prompt.ts
worker/schema.ts
src/ai/client.ts
```

Worker: Turnstile → KV quota (30/day/IP) → KV cache → 9Router chain (Gemini → Groq →
Cerebras → Workers AI) → Zod validate → server-side claim lint → return.
**Any failure returns 204.**

Client: build the payload **from `ScreenDescriptor` only** (the type must make images
unrepresentable), call, validate, and fall back per slot.

**Configure 9Router only with provider API keys whose terms permit API use.** Do not use
OAuth-login models intended for individual coding use — see `07-copy-and-ai.md §3.5`.

**Done when:** with the worker unavailable, the button is disabled with a tooltip and Studio
is unaffected; with it available, headlines change and every fallback branch has a test.

**Status (2026-11-28):** implemented. Failure is always `204`; the client payload is built
from `ScreenDescriptor` only; Zod is lazily loaded so the main bundle stays ~342 KB. See
`14-build-log.md` T13 and `worker/README.md` for deployment.

---

## 14. Claim linter (T14)

**Create** `src/core/copy/lint.ts`, `tests/lint.test.ts`

Exact rules in `07-copy-and-ai.md §4`. Applied to AI output, phrase library output, and
user-typed headlines.

**Done when:** `"#1 habit tracker"` and `"Free forever"` are blocked on `play` and flagged as
warnings on `ios`.

**Status (2026-11-28):** implemented. Claim severity is per profile (Play error, iOS
warning); length/empty/duplicate stay errors; the whole phrase library is tested against
both stores. See `tests/lint.test.ts`.

---

## 15. Validation UI surface (T15)

**Create** `src/app/components/ValidationPanel.tsx` (functional, unstyled)

Shows every issue with the offending asset, and an **Export anyway** escape hatch that
requires an explicit click.

**Done when:** a set with a deliberate alpha issue shows the warning and the download is
gated behind one acknowledgement.

**Status (2026-11-28):** implemented. The ZIP is built then held; errors open
`ValidationPanel`, and only "Export anyway" saves the already-built blob. `hasAlpha` is read
from the PNG header. See `tests/validation.test.ts`, `tests/validation-panel.test.tsx` and
`scripts/validation-check.mjs`.

---

## 16. Standalone validator page (T16)

Route `/validate`. Drag in PNGs, get a report. No upload, no account.

This is the week-1 marketing asset — ship it before the generator if possible.

**Done when:** it correctly reports size, alpha, aspect, count and bytes for both stores.

**Status (2026-11-28):** implemented at `/#/validate`. Alpha is read from the PNG IHDR
colour type rather than by scanning pixels, aspect is a column, and the other store's
verdict is summarised before switching. See `scripts/validator-check.mjs`.

---

## 17. Project file (T17)

**Create** `src/core/schema/project.ts`, `src/core/project/io.ts`

Single `.json` containing: screenshots (as data URLs), taste vector, template id, content
spec, settings, version. Import validates with Zod and rejects mismatched versions with a
clear message.

**Done when:** export → reload browser → import restores an identical rendered set.

---

## 18. Ads and legal pages (T18)

**Read:** `10-monetization.md`

- One sponsor slot component, one display slot component
- `/legal/device-frames` page explaining the Apple artwork decision
- `/privacy` page stating: images never leave the device; Copilot sends text only

**Done when:** no ad unit renders over the canvas, and the privacy page accurately describes
the one network call the app makes.

**Status (2026-11-28):** implemented at `/#/privacy` and `/#/legal/device-frames`. No ad
network ships; the reserved slot is normal-flow, labelled and below the grid. The privacy
text names `/ai/copy`, its descriptor payload and what it excludes.

---

## 19. Performance pass (T19)

Targets: analyze 8 screenshots < 500 ms; first result < 4 s; full 48-asset set < 25 s;
memory stable across 3 consecutive sets on a mid-range Android.

**Done when:** measured and recorded in the PR.

**Status (2026-11-28):** measured. Analyzer 110 ms for 8 screens; first result 0.6 s
(3 screens) and 2.4 s at 4× CPU (8 screens); 16 assets export in 1.5 s; heap stable across
3 cycles. See `scripts/perf-analyze.ts`, `scripts/perf-check.mjs` and the T19 entry in
`14-build-log.md` for caveats (desktop only, 48-asset figure extrapolated).

---

## Creative layer (P1–P5) — complete

The creative layer sits on top of M0–M9 and is not part of the T-task numbering. All five
phases shipped on 2026-11-28 (P5 is the landing-page branch, tracked separately).

- **P1 — Typed panels.** Seven typed panels (`app`, `statement`, `feature`, `stat`, `proof`,
  `compare`, `cta`); shared renderers under `src/core/render/panels/`; stat/proof/quote
  values user-typed only, never invented. Commit `3cf8d93`.
- **P2 — Background catalog.** 8 families (`solid`, `gradient`, `mesh`, `geometry`,
  `organic`, `atmosphere`, `app`, `art`), curated presets, deterministic renders, lazy art,
  overlays + contrast scrim, no additive mud. Commit `ad67bc0`.
- **P3 — Typography + icons & badges.** 16 OFL families, lazy loader, 8 pairings, bounded
  controls (scale 0.85–1.25, tracking ±0.03 em); ~40-icon Lucide subset as inline SVG
  paths; vector badges (laurel, stars, shield, new); no trademark art. Commit `1d39a7a`.
- **P4 — Device realism.** Generic self-designed vector device shells (no Apple artwork),
  layered shadows, glass highlight. Commit `4940067`.
- **P5 — Landing page + deploy.** Landing screen, OG images, deploy guide
  (`docs/15-deploy.md`). Owned by P5; tracked separately.

Tests: 294 unit tests pass (`npm test`); typecheck clean. Last measured build ~336 KB /
~109 KB gzip.

---

## 20. Native app (T20, deferred — not a wrapper)

**Status (2026-11-28):** deferred by product decision. Not in launch scope.

The original plan was a TWA/Bubblewrap or Capacitor wrapper. That is rejected. If a
mobile app is built, it will be a **full native rewrite** — React Native or Cotton,
chosen when the work is scheduled — not a wrapper around the web app.

**Why the wrapper was rejected:** a TWA cannot use native AdMob or a share sheet, and a
Capacitor app still bundles a WebView and needs its own release cycle. For a client-side
tool whose advantage is zero install, a wrapper is the worst of both worlds.

**Revisit when:** the web app shows enough mobile usage to justify a second client. The
rewrite must preserve the analyzer, the template set, the export contract and the project
file; it is a new client, not a new product.

---

## 2. Suggested file tree after T13

```
src/
├─ app/
│  ├─ UploadScreen.tsx
│  ├─ CalibrateScreen.tsx
│  ├─ ResultScreen.tsx
│  ├─ ValidatorScreen.tsx
│  └─ components/{ValidationPanel,TemplateCard,AdSlot,SponsorSlot}.tsx
├─ core/
│  ├─ specs/{types,apple,play,validate}.ts
│  ├─ schema/{template,content,project,taste,analysis}.ts
│  ├─ render/{canvas,text,frames,backgrounds,theme,set,rng}.ts
│  ├─ templates/{registry,minimal-01,…}.ts
│  ├─ analyze/{crop,gates,palette,phash,descriptors,rank,index,thresholds}.ts
│  ├─ copy/{phrases,select,lint}.ts
│  ├─ taste/{rounds,update}.ts
│  ├─ export/{zip,manifest}.ts
│  └─ project/io.ts
├─ ai/client.ts
└─ store/{project,taste,ui}.ts
worker/{index,prompt,schema}.ts
tests/{specs,render-canvas,render-text,golden,analyze,lint}.test.ts
tests/fixtures/screens/*.png
```

---

## 3. Review checklist for every PR

- [ ] No new dependency without justification
- [ ] No pixel size hardcoded outside `src/core/specs`
- [ ] Every new `core` module has a test
- [ ] Golden hashes updated only with an intentional template change
- [ ] No network call added other than `/ai/copy`
- [ ] Output still passes `validateSet` for both stores
- [ ] Play-capable templates still pass the ≤20% caption-area test
- [ ] No Apple device artwork introduced
- [ ] `npm run typecheck && npm test` green
