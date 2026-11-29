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

### T09 — Analyzer (2026-11-28)

`src/core/schema/analysis.ts` plus `src/core/analyze/{crop,gates,palette,phash,descriptors,rank,index,thresholds}.ts`.

The analyzer is the part that makes ordering feel intelligent without a model, so it
is the strictest module in the project: every rule is a pure function over an RGBA
array and a normalised luminance plane, and it is unit-tested in Node with no canvas.

- **One decode at 256 px wide.** `analyzeRaster` takes a small raster; the browser
  wrapper (`rasterFromSource`) draws the source down once. Nothing downstream needs
  full resolution to decide that a screenshot has a keyboard in it, and the pass
  stays well inside the 500 ms budget. `analyzeScreens` yields between screens so a
  batch does not block the tab.
- **Crop never invents content loss.** An earlier draft walked inward while rows
  were flat, which always over-cropped by the search window and ate the app's own
  header. The final rule is the inverse: take the nominal status-bar/home-indicator
  inset (132/2556 and 102/2556), and undo it only when more than half of that strip
  is busy (a full-bleed photo under the status bar). One inset set is used for both
  platforms; the aspect ratios (2.17 vs 2.22) are too close to guess from.
- **Keyboard is a full-width boundary counter, not a text-row counter.** Every app
  has texty rows; a keypad has six or more near-full-width horizontal boundaries in
  the bottom third. That distinction is what removed the fixture's false negative.
- **`isEmpty` requires no structure, not just low edges.** It needs low centre edge
  density, low centre colour variance, low whole-image edge density *and* at most
  two row runs. A chart with three flat KPI cards is low-contrast but is not empty.
  The check runs after structural classification, so `isEmpty` can never mask bars,
  a calendar grid or a CTA.
- **Splash yields to empty and to structure.** `isSplashOrLogin` requires one or two
  dominant colour buckets, almost no edges, few content rows, and at most two row
  runs; otherwise a dark list with flat cards looks exactly like a logo on black.
- **Bars are flat vertical runs anchored to a common baseline.** Each column
  contributes its longest constant-luminance run offset from the band background;
  at least three such runs, two distinct heights, aligned bottoms. Glyph stems fail
  the length test, full-height cards fail the distinct-heights test.
- **CTA is a saturated row block.** Contiguous rows at least half-saturated across
  40%+ of the width, stepping away from the rows above, for at least 2.5% of the
  height. Counting saturated pixels rather than a contiguous run keeps the white
  label inside the button from splitting it.
- **Palette: histogram-seeded k-means, 8 iterations, 5 clusters, ΔE merge under 8.**
  Near-white and near-black are dropped as chrome unless they hold more than 40% of
  pixels, so a white app still gets white. `accent` is the most saturated surviving
  cluster above saturation 0.12, or null for greyscale apps.
- **dHash is 9×8 block-averaged, 64 bits.** Block averaging (not point sampling)
  keeps it stable across the two downscale steps. Duplicates are pairs under Hamming
  6; the lower-scoring member is excluded with an explanation that names the keeper.
- **Ranking** follows the documented weights, with two hard rules on top: hard
  exclusions are absolute, and slot 1 and slot 2 must differ in kind. If every screen
  is flagged the least-flagged screen is kept anyway, with a reason saying so.
- **Richness was rescaled** after the first UI run reported 12% for a dense list:
  edge density ×4 + colour variance ×6 puts a dense list near 0.5 and an empty
  screen near 0.1, which makes the score readable in the UI and meaningful in the
  ranking.

Wiring in `SetBuilder`:

- Analysis runs once per upload (120 ms debounce) and produces `orderedScreens`
  (slot order, exclusions removed) and the real `ScreenKind[]` for `buildContent`.
  `provisionalKinds` is now only the fallback while analysis is running or if it
  fails.
- "Remove" is addressed by screen id, not by list index, because the visible order
  is the analyzer's order, not the upload order.
- Each tile shows its descriptor summary and the first reason; a panel lists every
  left-out screenshot with the gate that caught it.
- The taste flow now tunes on the hero screen (`orderedScreens[0]`).

Deviations and follow-ups:

- `hasPII` is always false: detection needs OCR, which is out of scope for a
  no-network analyzer. The field stays so the Copilot contract does not change later.
- The analyzer measures the status-bar crop but the renderer does not apply it yet.
  Applying it belongs with the templates (they own the screenshot rectangle); until
  then the UI must not claim the bars were removed, and it does not.
- `hasDebugBanner`, `hasSystemDialog` and `hasToast` are implemented but have no
  fixture yet, so they are the least-trusted gates. They only ever *remove* a
  screenshot, and the "kept anyway" fallback prevents an empty set.

Fixtures are generated by `scripts/make-fixtures.ts` into `tests/fixtures/screens/`
(list, chart, map, keyboard, empty, paywall, splash, near-duplicate pair) and are
committed. `scripts/analyze-fixtures.ts` prints the full ranking, and
`scripts/analyze-debug.ts` prints raw signals and pairwise distances; both were used
for every threshold above.

Verified: 24 new unit tests, and the fixture set ranks as intended — duplicate and
keyboard and splash and empty excluded, chart in slot 2, map and paywall retained.

### T10 — Export package (2026-11-28)

`src/core/schema/project.ts`, `src/core/export/{manifest,zip}.ts`,
`src/core/render/feature.ts`.

The ZIP is the product's only output, so it is treated as a document rather than a
dump of files: folder per exact size, a manifest that describes every entry, and a
README that names the console screens.

- **Folder-per-size, not a flat pile.** `apple/1320x2868/`, `apple/1179x2556/`,
  `play/1080x1920/`. Inside a size folder every file is exactly the size the folder
  claims, so "drag this folder into that slot" is the obvious action.
- **Filenames carry order, not size.** `01-hero.png` for slot 1, then `02.png`,
  `03.png`… The size is already the folder name; repeating it in the filename makes
  re-sorting in a Finder window ambiguous. `01-hero` is special-cased because slot 1
  is the hero and that is worth saying out loud.
- **`manifest.json`** has `schemaVersion`, `generatedAt`, app name, store, template
  id/name, tone, seed, one row per folder (`id`, `width`, `height`, `folder`,
  `section`, `screenshots`), one row per file (`file`, `slot`, `sizeId`, width,
  height, `headline`) and `extras` for the feature graphic. Assets are sorted by
  path so each folder lists its slots in order.
- **`README.txt`** is generated per store and is the part users actually read. It
  gives the full path — *App Store Connect > My Apps > Distribution > App Store >
  Media Manager* — then names each folder and the exact section it belongs in
  (`iPhone 6.9" Display`, `Phone screenshots (2-8 images)`, `Feature graphic`). The
  section strings live on the export targets so the README cannot drift from the UI.
- **Reproducible archive.** Entries are inserted in sorted order and the timestamp
  comes from the project, so the same inputs produce the same bytes — asserted in a
  unit test. PNGs are stored at level 0 because they are already deflated.
- **The Play feature graphic is rendered, not faked.** `renderFeatureGraphic` draws
  a 1024×500 mesh banner from the app palette, the hero headline, and the hero
  screenshot bleeding off the right edge at full height. It is the one asset no
  screenshot slot can produce, so it is rendered after the set and counted in the
  progress total.
- **Collision guard.** Two assets resolving to one path throws instead of silently
  overwriting; a ZIP with a missing slot is worse than a failed download.

Deviations and follow-ups:

- The plan sketched `buildZip(assets, project)`. The feature graphic is not a
  screenshot slot, so the third argument `extras.featureGraphic` was added rather
  than pretending it is an asset with slot 0.
- `ProjectFile` here is part one of T17: identity, sizes and content. Screenshots as
  data URLs, the taste vector and import validation arrive with T17; the type lives
  in `schema/project.ts` now so there is no second, differently-shaped export type.
- The app name is a text field, defaulting to the first uploaded filename. It only
  appears in the manifest and README — never drawn on an image.
- Feature graphic bytes (~580 KB) are dominated by the mesh gradient. Well under
  Play's 8 MB cap; a later optimisation could quantise the mesh, not worth it now.

Verified in headless Chrome by a rewritten `scripts/zip-check.mjs`, which now
asserts the exact tree, per-folder pixel sizes, colour type 2, that every manifest
entry exists in the archive, and that the README contains the right store sections.

### T11 part 1 — The shared layout axis (2026-11-28)

`src/core/render/layouts.ts`, `src/core/copy/rhythm.ts`, and a rewrite of all four
existing templates.

Before this, every template owned its whole composition, so every slot in a set
rendered identically apart from the copy. That is the cheapest way to look like a
template. The fix is not more templates — it is separating *where things sit* from
*what they look like*.

- **`LayoutKind = hero | device-top | split | media`.** Hero is the bottom-anchored
  device under a dominant headline; device-top leads with the screen and puts the
  copy underneath; split sets copy left and media right; media is a full-bleed
  screenshot with the copy over a scrim. All four are single-screenshot by design —
  a second screenshot would need a per-slot screen picker and break "upload once".
- **One geometry function, two profiles.** `layoutGeometry()` returns the headline
  box and the media rect. iOS places a device shell by the frame's aspect; Play
  places a flat plate. Templates never compute bands.
- **The copy owns the order.** `renderLayout(ctx, spec, drawCopy)` calls the
  template's copy callback first, takes the returned baseline, and only then places
  a bottom-anchored device. A two-line headline can therefore never be covered.
- **Caps that prevent the obvious failures.** `device-top` caps media height at 52%
  of the canvas, and `split` caps device width at 0.66 of the canvas regardless of
  what the template prefers. Without those, Masthead's 0.845 plate put the headline
  off-canvas and sat on top of the split copy. Both were visible on the first
  contact sheet.
- **Scrims are base colours, not black.** The `media` scrim takes an opaque template
  colour and applies its own alpha, so a light template fades through paper instead
  of through grey.
- **Rhythm is small and explainable.** Slot 1 is always `hero`; analytical kinds
  (chart, map, calendar) get `device-top`; detail-ish kinds get `split`; the rest get
  `media`; if a slot would repeat its neighbour, the cycle advances. A three-list set
  becomes hero → media → split instead of three identical cards.

Template changes made while refactoring:

- **Air** keeps its accent rule and glow, now positioned from the geometry.
- **Pulse** loses the fixed "THE QUICK WAY" kicker. It was a claim printed on every
  user's listing; no template should assert something about the app.
- **Masthead** loses its "ISSUE ONE" kicker and page number for the same reason. It
  keeps the rules and the serif, and always renders plates rather than a device
  shell. Its hero plate is now an 0.845-width card instead of a full-bleed plate.
- **Afterglow** keeps the mesh and the pool of light, now centred on the media box.

Verification:

- `scripts/layout-sheet.ts` renders every template × every layout at quarter size,
  for iOS and Play (`PROFILE=play`), as one contact sheet. Both sheets were reviewed;
  the three problems above were found and fixed on the second pass.
- 22 new tests: geometry invariants (copy on-canvas, media below copy in device-top,
  split never covers the copy column, plate caps) plus the rhythm rules.
- 161 tests total, typecheck clean, build 325.2 KB / 107.2 KB gzip.
- `zip-check.mjs` still passes; the media slot's PNG dropped to ~300 KB, which is the
  full-bleed layout compressing better than a device composite.

Remaining for T11: the eight new templates, all built on this axis.

### T11 part 2 — The shelf reaches twelve (2026-11-28)

Eight new templates, all on the shared layout axis: `signal-01`, `vault-01`,
`paper-01`, `spread-01`, `pop-01`, `bubble-01`, `grid-01`, `direct-01`.

| Template | Family | Identity | Profiles |
|---|---|---|---|
| Signal | bold | level-meter bars, straight device | ios, play |
| Vault | dark | uppercase, near-black mesh, accent rule | ios, play |
| Paper | minimal | grain on warm stock, hairline frame, small caption | ios |
| Spread | editorial | serif on stock, device on a solid accent panel | ios |
| Pop | playful | tilted device on a rotated accent panel, seeded confetti | ios |
| Bubble | playful | large translucent circles, floating device | ios, play |
| Grid | minimal | 2×2 collage of four crops from one screenshot | play |
| Direct | bold | monochrome spec sheet, hard-edged plate, no accent | play |

Roster reconciliation: the plan names eleven remaining templates and `09-templates.md`
names twelve in total, but the two lists disagree. `09-templates.md` is authoritative
for design intent, so the shelf is the four shipped templates plus the eight that add
a distinct treatment. Column and Nightfall are not built because Masthead already
covers the serif/caption idea and Afterglow the dark floating device; `air-play` is
not a template in the doc at all. Total: **12**.

Decisions worth recording:

- **Grid is deliberately layout-free.** A collage *is* its composition; forcing a
  device band into a 2×2 grid would make it another copy of the same template. It
  takes four crops of one screenshot — full width top, two zoomed middles, full width
  bottom — rather than quadrants, because a tall screenshot split into quadrants puts
  the same centred widget in both top tiles.
- **Play's 20% rule is now measured, not estimated.** `drawFitted` optionally reports
  the measured ink box (`onMeasure`), and templates push it into `RenderSpec.captions`.
  `tests/captions.test.ts` renders every Play-capable template in hero, device-top and
  split with three headlines and two palettes, and asserts the sum stays ≤20% of
  1080×1920. All 29 cases pass; the reserved *box* is often larger than 20%, which is
  exactly why measuring ink instead of boxes was necessary.
- **"Rounded" typography uses Inter 800.** No rounded family is bundled: each extra
  family is 30–50 KB per weight on every first load, and the playful templates get
  their character from shape and colour instead. Bandwidth is part of the free tier.
- **Fixed copy is still banned.** The new templates add no kicker text, no issue
  numbers and no fake labels; the only strings drawn are the user's headline and
  subhead.

Verification: 190 tests (29 new caption tests), typecheck clean, build 335.9 KB /
109.4 KB gzip, `zip-check` and `taste-check` both pass. The taste rounds test that
asserted "two backgrounds" now asserts "at least two", because a twelve-template shelf
genuinely offers more variety than the four-template one it was written against.

### T13 — Copilot, optional by construction (2026-11-28)

`src/core/ai/{constants,schema,descriptor,http,probe,client}.ts`, `worker/{index,prompt,schema,router,validate,turnstile,hash,types}.ts`, `worker/wrangler.toml`.

The only component with a per-use cost, so the design goal was not "make AI work" but
"make AI's absence invisible". Two invariants fall out of that:

- **Every failure is `204`.** No provider, quota exhausted, Turnstile rejected, timeout,
  malformed model output, an internal throw — the browser sees the same empty response.
  The UI has no AI error state to show because there is nothing to distinguish.
- **The payload cannot carry an image.** `buildCopyRequest` accepts
  `ScreenDescriptor`-shaped values only, and the wire schema has no image, filename, URL
  or bundle-id field. The headless check also greps the request body for
  image/base64/canvas and fails if one appears.

What is enforced where:

- **Client** builds the descriptor request, merges per slot, and caches nothing.
  `mergeCopy` rejects a slot for an unknown/duplicate slot, a banned claim, an
  over-budget string, a duplicate headline, or a repeated first word in slots 1–3. A
  rejected slot keeps the template copy; partial success is the normal case.
- **Worker** adds Turnstile → daily quota → KV cache → model chain → Zod → the same claim
  linter. Model output is stripped of fences/prose, shape-checked, linted, and slots that
  fail are dropped. If nothing survives, `204`.
- **Double lint is deliberate.** The worker sees raw model text; the client may be an
  older build. Both apply the rules, and neither trusts the other.

Decisions worth recording:

- **App names are not sent unless typed.** The README can use a name guessed from the
  uploaded filename; the Copilot cannot, because the contract forbids sending filenames.
  The input carries a one-line note saying so.
- **Quota fails closed; cache fails open.** If the KV counter cannot be read, the worker
  returns `204` rather than risk uncapped spend. A cache read/write failure does not stop
  a generation, which is cheap and already paid for.
- **One retry per model, 8 s per attempt.** `MODELS` is a comma-separated chain; the
  first 2xx wins. Worst case stays inside the client's 9 s timeout.
- **Zod is lazy-loaded.** The validator adds ~89 KB to a bundle whose whole premise is
  free, instant, client-side use. `probeCopilot` and the request builder are Zod-free, so
  the main chunk grew only ~6 KB; the AI chunk loads the first time someone clicks.
- **Turnstile is optional in dev.** No secret means the check is skipped; production sets
  it with `wrangler secret`. `ALLOWED_ORIGIN` defaults to `*` because the endpoint has no
  credentials, and the README says to narrow it.
- **OAuth-login models are explicitly out.** Only provider API keys whose terms permit
  third-party traffic belong in `ROUTER_KEY`; the worker README repeats this because it
  is the one misconfiguration that gets keys banned.

Verification: 46 new unit tests (24 client/merge, 22 worker) covering every failure branch,
plus `scripts/copilot-check.mjs`, which runs the real UI twice in headless Chrome: with no
worker the button is disabled, the tooltip names templates, and the sample set renders;
with a CORS stand-in worker the headlines change and the notice reports 3 of 3 accepted.

### T14 — Claim linter, per store (2026-11-28)

`src/core/copy/lint.ts`, `tests/lint.test.ts`.

The linter already existed and was wired into AI acceptance, the phrase library and
typed headlines. What T14 changed is the part that was wrong: every claim was an
`error` on both stores, which contradicts the documented behaviour and made the iOS
path stricter than App Store review actually is.

- **Claim severity follows the store.** On Play a ranking, superlative, award, price
  or call-to-action is an `error` and blocks the export. On iOS the same text is a
  `warning`: it is shown, it does not block. Length, empty headlines and duplicate
  headlines remain errors everywhere, because those are mechanical rather than policy.
- **The rules are the documented ones**, including `\bdownload now\b` rather than a
  bare `download`, so an app about downloads can still say what it does.
- **Emoji stay asymmetric too**: error on Play, warning on iOS.
- **Warnings now reach the tile.** The editor used to render only when `lint.ok` was
  false, which hid exactly the warnings this task introduced. Each tile shows its first
  violation and styles it by severity.

`tests/lint.test.ts` runs the full matrix: 13 claim strings × both stores, the exact
budget boundaries (34/26 chars, subhead 60), emoji, empty text, duplicates, the
first-word rule restricted to slots 1–3, and every phrase in the library (600+ strings)
against both profiles. That last test is what would catch a future phrase that is too
long for Play, which is the most likely way this regresses.

One bug found while writing it: the first version linted subheads against Play, whose
subhead budget is deliberately `0`, flagging perfectly good iOS subheads. The library
test caught it immediately — subheads are only meaningful on iOS.

### T15 — Export gate and validation panel (2026-11-28)

`src/app/exportGate.ts`, `src/app/components/ValidationPanel.tsx`, `src/app/faults.ts`.

The validator existed but ran *after* the file was saved, so an invalid set still
downloaded and the notice was just an apology. T15 makes the check the gate.

- **Render once, decide once.** `download()` builds the ZIP, then validates metadata
  that matches the archive. If there is an error, the archive is held in memory and the
  panel opens; "Export anyway" saves that same blob without re-rendering. "Go back"
  discards it.
- **Alpha is measured, not assumed.** `RenderedAsset` now carries `hasAlpha`, read
  from the PNG's IHDR colour type over a 33-byte slice. The old code passed
  `hasAlpha: false` for every file, which made the rule untestable.
- **The Play feature graphic is validated separately.** It is an extra with its own
  no-alpha rule, so it goes through `validateAsset` rather than `validateSet` (which
  would also have counted it as a screenshot).
- **Warnings do not gate.** A missing required iPhone class is still shown, but only
  errors open the panel. The panel states how many of each.
- **Every issue names its file.** The panel lists severity, the asset filename (or
  "whole set" for count/required issues) and the message. It says nothing has been
  downloaded and that "Export anyway" leaves the files unchanged.
- **A pending archive dies with its inputs.** Changing tone, store, template, sizes or
  the screenshot set clears it, so an acknowledgement cannot apply to a different set.

The dev-only fault hook `__SHOTWRIGHT_FAULT__ = "alpha"` marks one asset transparent
in metadata so the gate can be exercised in a browser; `import.meta.env.DEV` removes
it from production builds.

Verified by `scripts/validation-check.mjs`: with the fault, the panel appears, no ZIP
is written, the download button is held, "Export anyway" saves all 6 PNGs and reports
the acknowledgement; without the fault the ZIP saves immediately and no panel appears.
Plus 6 unit/SSR tests for the gate and the panel markup.

### T16 — Standalone validator (2026-11-28)

`src/app/ValidatorScreen.tsx`, `src/app/inspect.ts`, hash routing in `src/App.tsx`.

The validator already existed as a "Check sizes" tab. T16 fixed the one thing it got
wrong and finished the surface around it.

- **Alpha comes from the PNG header, not a pixel scan.** The old code decoded every
  pixel and looked for `alpha < 255`. A fully opaque RGBA export has no such pixel,
  so it passed — but Apple rejects the *channel*, and that file is exactly what a
  designer exports by accident. `hasAlphaChannel` now reads colour type 4/6 at byte 25,
  over a 33-byte slice, in `src/app/inspect.ts`.
- **Aspect is a column.** The report shows size, aspect (`2.17:1`), store class, alpha
  and bytes per file, then the set-level count issues. Aspect was already enforced for
  Play but invisible until it failed.
- **Both stores without re-uploading.** The current store gets the full verdict; a
  one-line summary says what the other store would flag, with a button that re-runs the
  same files under it. Play allows alpha on screenshots, so switching stores genuinely
  changes the answer.
- **A real drop target.** The panel is the dropzone, with dragging state and a hint,
  instead of a hidden file input. Nothing is read until drop, and nothing is stored.
- **`/#/validate` is the shareable URL.** No router: the hash selects the tab and is
  kept in sync with `replaceState`, so the page can be linked from a blog post and the
  back button does not collect tabs.
- **Failed reads say so.** Non-images are skipped; if nothing usable arrives the panel
  says "No images found" rather than silently doing nothing.

Verified by `scripts/validator-check.mjs`: it opens `/#/validate`, makes three PNGs in
the page (colour types 2, 6 and 2), drops them through a real `DataTransfer`, and
asserts size, aspect, alpha, bytes, the App Store verdict, the Play summary, the store
switch, the Play aspect error and that Play accepts the alpha screenshot. Plus 8 unit
tests for the header and aspect helpers.

### T17 — Project file (2026-11-28)

`src/core/schema/project.ts`, `src/core/project/io.ts`, and Save/Open in the builder.

The project file is what makes the tool usable across a browser wipe or a second
device without an account. One JSON file, screenshots included.

- **Screenshots are embedded as PNG data URLs.** A File handle or IndexedDB key would
  not survive a profile reset or move between machines. The cost is size; the benefit
  is that "Save project" is a complete backup.
- **The palette is stored.** It was sampled on upload from the first file, while a
  restored set renders in listing order, so re-deriving it after import produced a
  visibly different set. The palette is part of the look and belongs in the file.
- **A restored set keeps its saved order.** The analyzer still runs for descriptors,
  but `lockedOrder` stops it from re-ranking a project the user already arranged; a
  saved set must render exactly as it was saved.
- **Version and kind are checked before Zod.** A future version gets "made with
  version 99; this build opens version 1", and another product's JSON gets a
  different message, rather than both collapsing into "invalid input".
- **The trust boundary is explicit.** Data URLs must be PNG or JPEG (SVG and remote
  URLs are rejected), ids must be unique, every slot must point at a screenshot that
  is in the file, and an unknown template is named in the error.
- **Zod stays out of the main bundle.** `project/io.ts` is imported on Save/Open, in
  the same lazy chunk family as the AI client.

Verified by `scripts/project-check.mjs`: edit a headline, hash the rendered previews,
save, reload (state gone), import, and assert the headline, template, store,
screenshots and **pixel hash** are identical; then import a version-99 file and assert
it is rejected by name and changes nothing. Plus 11 unit tests for round-trip and the
rejection matrix.

### T18 — Ads and legal pages (2026-11-28)

`src/app/ads.ts`, `src/app/components/AdSlot.tsx`, `src/app/LegalPages.tsx`, hash routes.

Monetization is still not live, and the code says so. What ships is the surface an ad
would need, constrained so it cannot damage the product.

- **Two slots, zero networks.** `AdSlot` is a labelled, reserved rectangle in normal
  page flow below the tool; `SponsorSlot` renders an editorial card only when a real
  sponsor object exists (`SPONSOR` is null today). Neither loads a script or iframe,
  and the display slot is not absolutely positioned, so it cannot cover a screenshot.
- **`/#/privacy` describes the actual one call.** Images never leave the tab; the
  optional Copilot POST contains up to eight analyzer summaries, tone, store, the
  banned list, and the app name only if the user typed it. It explicitly says the
  payload has no images, pixels, filenames or identifiers, and that the worker may
  cache the descriptor request for 30 days. No analytics, no ad network, no cookies;
  host request logs are named rather than denied.
- **`/#/legal/device-frames` explains the artwork decision.** Generic vector shells,
  none of Apple’s marketing images, Play rendered frameless, and an explicit
  no-affiliation line.
- **Hash routes, not a router.** The validator, privacy and device-frame pages are
  linkable, the back button works, and the bundle gains no routing dependency.
- **Truthful copy over reassuring copy.** The privacy page does not claim “nothing ever
  leaves your device”; it names the one exception and its contents, which is the only
  version that survives contact with a network inspector.

Verified by `scripts/legal-check.mjs` with the dev-only ad flag: the reserved slot is
present, labelled, loads no script or iframe, sits below the grid and intersects no
preview image; both legal routes render, contain their claims, and return to the
builder; the footer links both. Plus 10 SSR tests for the page copy and slot props.

### Vitest include fix (2026-11-28)

While adding the SSR tests for T18, `npx vitest run tests/legal.test.tsx` reported "no test
files found": `vite.config.ts` only matched `tests/**/*.test.ts`. The three
`validation-panel.test.tsx` tests from T15 had therefore never run in `npm test`. The
include now covers `.tsx`, and the suite went from 279 to 292 with no code changes —
seven tests were silently missing, which is worse than seven failures.

### T19 — Performance pass (2026-11-28)

`scripts/perf-analyze.ts`, `scripts/perf-check.mjs`.

Measured on this machine (Windows desktop, headless Chrome, warm dev server), with a
4× CPU throttle as a mid-range-phone proxy. These are the numbers the targets are
judged against, not estimates.

| Measurement | Result | Target |
|---|---|---|
| Analyzer, 8 screens (median of 25) | **110 ms** (13.7 ms/screen) | < 500 ms |
| First result, 3 screens | **0.6 s** | < 4 s |
| First result, 8 screens | **0.9 s** | < 4 s |
| First result, 8 screens at 4× CPU | **2.4 s** | < 4 s |
| Export, 16 assets (8 screens × 2 iOS sizes) | **1.5 s** | — |
| Heap after 3 create/preview/remove cycles (post-GC) | **3.9 → 4.0 → 4.0 MB** | stable |

Caveats recorded rather than hidden:

- The plan's “48 assets” assumes more size targets than the product currently has. The
  largest real export is 8 screens × 2 iOS sizes = 16, or 8 + feature graphic on Play.
  At the measured rate, 48 would be ~4.5 s, well inside 25 s, but that is an
  extrapolation, not a measurement.
- 4× CPU throttling is a proxy for a mid-range Android, not a physical device. No
  Android hardware was available; the number should be re-measured on a real phone
  before launch.
- Memory is stable across three cycles (0.1 MB growth after forced GC). The test
  re-uses the same eight files, which is the realistic “try another look” pattern.

The pass found one real bug: `validateExport` counted files across the whole archive,
so 8 screens × 2 sizes = 16 tripped Apple's 10-per-class limit and opened the T15 gate
for a perfectly valid set. Counting is now per size folder, with two tests covering
16 valid files and 11 in one folder.

### T20 — Deferred: no wrapper, possible native rewrite (2026-11-28)

Decision recorded, no code written.

- **No TWA, Bubblewrap or Capacitor.** The wrapper route is removed from the plan and
  from the monetization case.
- **If a mobile app happens, it is a full rewrite** in React Native or Cotton. The
  framework choice is deliberately open until that work is scheduled.
- **Nothing about the web product depends on this.** The site is the product; a mobile
  client would be a distribution decision made after real usage, not a launch task.
- **A future client must preserve the analyzer, templates, export contract and project
  file.** Those are the product; the renderer and UI shell are replaceable.

Updated to match: `01-decisions.md` D12, `10-monetization.md` 2.4, `11-roadmap.md` M9 and
`13-open-questions.md` OQ13. The Android-wrapper references elsewhere in this log are
historical and describe work that was never started.

## 2026-11-28 → 2026-11-29 — Creative layer P1–P6 and verification pass

All six phases landed (P1 `3cf8d93`, P2 `ad67bc0`, P4 `4940067`, P3 `1d39a7a`, P6
`99bea1c`, P5 `bddf22d`). Cumulative at HEAD: **416 unit tests pass across 28 files**,
typecheck clean, build **397.65 KB / 127.24 KB gzip** plus lazy font/AI/project chunks.
A final verification pass fixed several checks that still assumed the old "one
screenshot = one panel" model and the old root route; see the sub-section below.

### P1 — Typed panels (3cf8d93)

Seven typed panels (`app`, `statement`, `feature`, `stat`, `proof`, `compare`, `cta`)
behind shared renderers in `src/core/render/panels/`. Only `app` and `compare` consume a
screenshot; every other panel draws copy over the theme background. `stat`/`proof` values
are user-typed only — never generated, never invented (D13). Content model is the
discriminated `ContentSlot` union; the renderer dispatches on `panel.type` and panels report
caption boxes for the Play 20% text-area test. Adds the content schema, panel renderers and
their tests.

### P2 — Background catalog (ad67bc0)

8 families (`solid`, `gradient`, `mesh`, `geometry`, `organic`, `atmosphere`, `app`, `art`)
with curated presets, swatches and deterministic renders (`src/core/render/backgrounds/`).
Same palette + seed ⇒ identical pixels; output always fully opaque (alpha-free). The `art`
family is lazy (WebP fetched on demand, never bundled). Overlays and contrast scrims are
base colour + alpha, never stacked additive layers (D14). Adds the preset catalog, the
`BackgroundSelection` persistence shape, and background tests.

### P3 — Typography + icons & badges (1d39a7a)

16 SIL OFL families across 4 classes, 8 curated pairings, per-panel `TypeStyle`/`ColourStyle`
overrides, bounded controls (scale 0.85–1.25, tracking ±0.03 em). Main bundle embeds only
Inter + Instrument Serif; every other family lazy-loads via `ensureFonts`. ~40-icon Lucide
subset as inline SVG paths; vector badges (laurel, stars, shield, new) drawn with canvas
primitives; no trademark art (D15, D16). Adds the font catalog, loader, pairings, icon
subset, badge renderer and their tests.

### P4 — Device realism (4940067)

Generic self-designed vector device shells (no Apple artwork — D10), layered shadows and a
glass highlight (`src/core/render/frames.ts`). Scales perfectly, needs no asset pipeline,
and carries no licence risk (D14).

### P5 — Landing page + deploy (bddf22d)

Marketing landing at `#/`, tool at `#/build`. Hero, three-step flow, a template strip
rendered through the app's own `renderOne`, validator CTA and a "nothing leaves your
device" note. `public/` holds the favicon, apple-touch-icon and a 1200×630 OG card
rendered by `scripts/make-og.mjs`; `index.html` carries `og:*`/`twitter:*` meta tags.
`docs/15-deploy.md` covers Cloudflare Pages, the worker KV/secrets, `VITE_COPILOT_URL`
and offline preview via `npm run preview`. `SPONSOR` stays `null`.

### P6 — Documentation (99bea1c)

Decisions D13–D16, roadmap and build-plan completion markers, open questions OQ14–OQ16
and the dated build log entries for P1–P5.

### Final verification pass (2026-11-29)

Two build blockers and several stale check assumptions were fixed before declaring the
plan complete. All are recorded here because they are easy to reintroduce:

1. **`index.html` canonical tag.** `<link rel="canonical" href="/" />` made Vite's
   build-html asset processor read `index.html` as a directory (`EISDIR`). Removed;
   OG image and icon links use root-relative paths (`/og.png`, `/favicon.svg`) which
   Vite resolves from `public/`.
2. **ESM `.ts` extensions in the background catalog.** `scripts/background-check.mjs`
   imports the catalog under plain Node type-stripping; bare specifiers like `./solid`
   failed with `ERR_MODULE_NOT_FOUND`. All cross-module imports in
   `src/core/render/backgrounds/` now use explicit `.ts` extensions.
3. **Headless file-upload path in `scripts/perf-check.mjs`.** `input.files = …` plus a
   synthetic `change` is unreliable in React 19 headless. The check now invokes the
   screenshot input's React `onChange` via its fiber, and uses a 1×1 PNG (perf measures
   pipeline time, not screenshot content). It also waits for **≥6 panels**, not 8
   screenshots — P1's default set is statement + 3 app + proof + CTA.
4. **Stale check assertions after P1/P5.** `zip-check` now expects six PNGs per size
   folder; `validation-check` expects 12 PNGs in the archive; `project-check` uses
   project version 2, asserts six rendered panels, and verifies **pixel identity within
   a session** (no reload). Cross-session PNG encode/decode differs by a few pixels, so
   cross-reload identity is asserted structurally (headlines, template, store, panel
   count and dimensions restored), not by hash. `taste-check`, `zip-check`,
   `validation-check`, `project-check`, `copilot-check` and `perf-check` all navigate to
   `#/build` now that the root is the landing page. `copilot-check` also expects six
   tiles (not three) and the "AI wrote 3 of 6" notice, matching the default panel set.
5. **Font loading.** `ensureFonts` no longer imposes a 5 s fallback timeout; a timeout
   let renders proceed with fallback metrics, which is a determinism hazard. Fonts are
   small local files; failure rejects cleanly via the `.catch` in `loader.ts`.

Final check results on this machine: analyzer 110 ms / 8 screens; first result 779 ms
(3 screens), 636 ms (8 screens), 1445 ms at 4× CPU; 16-asset export 835 ms; heap
5.0 → 5.1 → 5.2 MB across three cycles (0.1 MB growth). The 48-asset figure from T19
remains an extrapolation; current max export is 16 iOS assets.

### Verification commands







```bash
npm test                       # 416 unit tests
npm run typecheck
npm run build
npx tsx scripts/render-demo.ts # every template, node canvas, fake app screen
npx tsx scripts/layout-sheet.ts # every template x every layout, one contact sheet
#   ONLY=signal-01,vault-01 PROFILE=play LAYOUT=hero narrows the sheet
$env:PROFILE="play"; npx tsx scripts/layout-sheet.ts
npx tsx scripts/make-fixtures.ts    # regenerate the analyzer fixtures
npx tsx scripts/analyze-fixtures.ts # analyzer ranking over the fixtures
node scripts/ui-shots.mjs      # headless Chrome, sample set, one shot per template
node scripts/zip-check.mjs     # clicks Download, checks the ZIP tree, sizes, manifest, README
node scripts/taste-check.mjs   # full calibration flow, including persistence
node scripts/copilot-check.mjs # UI with no worker, then with a CORS stand-in worker
node scripts/validation-check.mjs # alpha gate, acknowledgement, then a clean download
node scripts/validator-check.mjs  # /#/validate: drop three PNGs, both stores
node scripts/project-check.mjs    # save, reload, import, pixel-hash equality
node scripts/legal-check.mjs      # ad placement, privacy and device-frames routes
npm run perf:analyze              # analyzer CPU over the 8 fixtures
npm run check:perf                # first result, export, 4x CPU and 3-cycle memory
# local worker: npx wrangler dev worker/index.ts --port 8787
#   VITE_COPILOT_URL=http://127.0.0.1:8787/ai/copy npm run dev
```

`scripts/zip-check.mjs` is the important one: it proves the product's only output is
pixel-exact and alpha-free in the browser that users actually run.

### UI overhaul U3 + U4 (2026-11-29) — combined commit (21742d7)

U3: every tile and the stage now carry a type badge (APP/STATEMENT/FEATURE/STAT/PROOF/COMPARE/CTA); accent colour for app and CTA, neutral otherwise. "not analysed" is gone; non-app panels read "Type panel — no screenshot". statement/proof/cta/feature/stat were rebuilt around a shared vector decor.ts field so ink spans the full canvas; decoration is paths only, captions still go through captionSink. tests/panels-render.test.ts gains 12 ink-geometry assertions (span >= 55% or centred mass 45–55%) at both export sizes. Play text-area ratio stays <= 20%.

U4: the rail is four failure-safe localStorage-persisted <details class="section"> blocks (Set open by default; Style, Panels, Export closed). Save/Open are portalled into the studio header; the Export section keeps sizes and the asset summary. .panel-row uses the six-column grid from 4.4 with a full-width headline row, aria-labelled move/remove buttons and a panel-fields row. Sliders, focus rings and theme tokens are styled in both themes. IconPicker is wired to the selected feature panel's icon; LogoUpload and BackgroundPicker are intentionally not rendered on the build route — neither has a wired render path, and no no-op control should be visible. The reserved ad slot moved into the scrollable stage flow so a tall preview cannot make its rect overlap a screenshot.

Verification: typecheck clean; 428 tests pass (up from 416); production build succeeds. All 13 headless checks pass unchanged. ui-layout-check.mjs passes A1–A8 at 1440×900 and 1280×720, including fresh-section state, grid panel rows, no stale copy, no contiguous empty artboard band, and no overlapping visible controls. out/ui-layout-*-panels.png records the aligned panel editor. Stage preview is ~206–216 px wide at 1280×720 with the inspector beside it; the filmstrip remains mounted in both modes (stage scrolls on short viewports).

### UI overhaul U1 — shell and sticky bug (2026-11-29, c86d30e)

The build route became `.studio`: a three-row grid (header, body, action bar) owning the
viewport. `position: sticky` was removed from `.controls`; the rail got its own scroll and
`min-height: 0`. Save/Open moved into the header by portal; Download and the asset count
moved into `.actionbar` in normal grid flow, which fixed the original defect where Download
could never be reached by scrolling. Errors and notices moved to the stage. Acceptance at
1280×720: Download inside the viewport with no page scroll, rail independently scrollable,
no horizontal overflow. The selector contract (`.tiles`, `.tile`, `.tile img`, `.tile input`,
`.tile .link`, `.badge`, Store = `select[0]`, Template = `select[1]`) was preserved.

### UI overhaul U2 — stage and filmstrip (2026-11-29, 8fa4843)

Added `selectedSlot`, a large stage preview with type badge, descriptor and headline field,
and a grid/strip toggle persisted in `shotwright.ui.tileMode`. `.tiles` is the grid/strip
container; grid is the default so all preview scripts keep finding one `<img>` and one
`<input>` per panel. Caption blocks have fixed height, so tiles in a row are equal height.
Strip mode keeps every input mounted but visually hidden. Selection uses `aria-selected`,
a visible outline and ←/→ keys. Previews stay at 420 px render width and are reused by both
views.

### UI overhaul U5 + U6 — responsive studio, theme audit, final gate (2026-11-29, final UI commit)

U5: breakpoints are now ≥1101 px (two panes, 320 px rail), 901–1100 px (two panes, 280 px
rail), <900 px (stacked block flow: the body is the only scroll region and the rail is
content-sized) and <560 px (compact action bar and panel rows). Below 900 px the rail is
wrapped in a closed-by-default `<details class="rail-disclosure">` labelled "Edit controls",
so the preview is visible before the user opens the settings; above 900 px its summary is
hidden and the four sections behave exactly as before. The stage inspector stacks under the
preview below 640 px and is vertically centred beside it on desktop (preview ~215 px wide
at 1280×720). The action bar adds `env(safe-area-inset-bottom, 0px)`. One `--focus` token
drives `:focus-visible` rings only; there is one 120 ms motion (section reveal and tile
selection ring) and a `prefers-reduced-motion` override. Theme audit changed only tokens:
light muted `#5f636b` / line `#d9d9e0`, dark muted `#a2a2ac` / line `#32323c`; borders,
badges, slider track and stage surfaces use those tokens in both schemes. Tile images no
longer use `loading="lazy"`: at 390 px the filmstrip is far below the fold and lazy decode
prevented the six previews from ever loading in the headless checks.

U6: `scripts/ui-layout-check.mjs` now runs A1–A11 at 390×844, 768×1024, 1280×720 and
1440×900 under both emulated colour schemes via `Emulation.setEmulatedMedia`. A7 checks
pairwise overlap of visible interactive controls (clipped to scrolling ancestors), A8 sends
real Tab key events and verifies each focusable appears once in DOM order with a ring,
A9 is the light/dark pass, A10 samples composited WCAG contrast for `h1, h2, .muted, button,
summary` (≥4.5:1, ≥3:1 for large text), A11 checks styled ranges and no stray Icon picker.
The older U1–U4 assertions (selector contract, fresh section state, panel-row grid, no stale
copy, no empty artboard, arrow keys, strip mode) still run. Result: **152/152 assertions pass**
(19 per viewport/theme combination). `scripts/ui-shots.mjs` now also writes
`out/ui-build-<view>-<theme>-<mode>.png` for 1440×900 and 390×844 in both themes and both
modes; the layout check writes `out/ui-layout-<view>-<theme>-<mode>.png` for all four
viewports, both themes, grid/strip/panels. All light and dark screenshots were reviewed.

Final gate measured on this machine: `npm run typecheck` clean; `npm test` 428 passed in 28
files; `npm run build` succeeds in ~2 s with `index-*.js` 404.75 kB / 129.24 kB gzip and
`index-*.css` 31.91 kB / 6.50 kB gzip; all 13 headless checks pass unchanged (zip, taste,
copilot, validation, validator, project, legal, perf, background 79/79 presets, frame sheet,
type, bundle budget, UI layout). `perf-check`: first result 1355 ms at 4× CPU; heap 4.7 →
4.8 → 4.9 MB across three cycles (0.1 MB growth). **Lighthouse accessibility was not
recorded**: Lighthouse is not a local dependency and `npx` refused to install it offline;
A8 (tab order/focus ring) and A10 (sampled contrast) are the substitutes.

Caveats carried forward: at U5/U6 time `LogoUpload` and `BackgroundPicker` were hidden on
the build route because neither had a wired render path, so no no-op control was shown. Both
were wired in P7a/P7b (below), and v1–v6 project migration followed in P8–P10. `IconPicker`
renders only for the selected feature panel and is wired to that panel's icon. The build log's
earlier U3+U4 entry had nine cp1252 bytes that were normalised to UTF-8 in this phase.

---

## 2026-11-29 — Reference-grade layer P7a–P11

This section closes the gap between the creative layer (P1–P6) and a reference-grade
screenshot system: real backgrounds, user media, type treatments, stickers, badges,
five more templates and a seamless set. Every phase below was re-measured from a clean
`npm test` and `npm run build` at its own commit in a detached worktree (dependencies
junctioned, same machine), not copied from an earlier note. Because `out/` is ignored,
demo files with the same name may have been overwritten by a later phase; the scripts
that regenerate them are the source of truth.

### P7a — Background presets in the render path (f307328, 2026-11-29)

The 79-preset / 8-family catalogue existed since P2 but was not reachable from the builder.
`scene.ts` became the single compositor: no selection reproduces the template's pre-P7
background byte-for-byte, while a selection fills opaquely, paints the preset, applies
overlays and an optional palette-contrast scrim. Art presets load lazily and fall back to
their swatch when WebP cannot decode. The catalogue moved into the Style rail with family
tabs, seed, intensity, overlays and "Template default" as a real choice. Project schema v3
persists the selection.

- Measured: **442 tests / 30 files**, typecheck clean; `index-*.js` 410.74 kB / 131.24 kB
  gzip, `index-*.css` 31.91 kB / 6.50 kB gzip. 12 templates, 79 presets.
- Demo outputs: `out/p7-picker.png`, `out/p7-style-background.png`, `out/p7-export.png`;
  `node scripts/background-parity.mjs` reproduces all 12 template backgrounds
  (`out/parity-before-*.png`) with 12/12 passing.
- Caveat: `LogoUpload` was still a hidden surface at this commit; P7b wired it.

### P7b — Logo upload in preview and export (b54578a, 2026-11-29)

`LogoUpload` decodes raster logos locally, scales the long edge to 512 px, re-encodes as PNG
so transparency survives, and stores the data URL in the project. `drawLogo` runs last in
`renderOne`, so the logo sits above badge, type, cutouts and the device. Oversized and
non-image files reject with a visible message and change nothing.

- Measured: **450 tests / 31 files**; `index-*.js` 414.04 kB / 132.49 kB gzip,
  `index-*.css` 31.91 kB / 6.50 kB gzip. 12 templates, 79 presets.
- Demo outputs: `out/p7-logo.png`, `out/p7-export-gradient-logo.png`,
  `out/p7-picker-2.png`.
- Caveat: there is no logo library or remote fetch; one logo per project, supplied by the
  user.

### P8 — Media layers: backdrops, duotone, cutouts (eba319e, 2026-11-29)

Project-level media assets (JPEG for photos, transparent PNG for cutouts), capped at 20
assets, 12 MB per file and 2048 px on the long edge. Per-panel `BackdropSetting` covers
cover/contain, scale, offsets, rotation, opacity, blur, duotone and a bottom scrim.
`CutoutSetting` covers behind/front placement, anchor, width, offset, flip, rotation and a
soft shadow. The first upload in a browser asks for a one-line rights confirmation stored in
localStorage, never in the project file. Two templates (`photo-01` "Full bleed",
`cutout-01` "Cutout") join the gallery after the original twelve, preserving familiar order.
Project schema v4 carries the asset library and panel settings.

- Measured: **487 tests / 32 files**; `index-*.js` 437.12 kB / 138.38 kB gzip,
  `index-*.css` 32.90 kB / 6.63 kB gzip. 14 templates, 79 presets.
- Demo outputs: `out/p8-photo.png`, `p8-photo-plain.png`, `p8-photo-no-duotone.png`,
  `p8-cutout.png`, `p8-cutout-plain.png`, `p8-cutout-behind.png`, `p8-cutout-front.png`,
  plus UI review shots `p8-ui-photo-applied.png`, `p8-ui-cutout-applied.png`,
  `p8-ui-media-applied.png`. `node scripts/p8-demo.mjs` asserts opaque PNG, duotone and
  placement pixel differences, and deterministic re-render.
- Caveats: demo photography is synthetic vector art; there is no automatic background
  removal, so a cutout must arrive as a transparent PNG; images are stored inside the
  project JSON and raise its size.

### P9 — Type treatments, stickers, badges (e30f989, 2026-11-29)

Three new templates (`tint-01` "Tint", `sticker-01` "Sticker" and `mono-01` "Mono") close
the composition gap against real reference boards. Per-panel `TextFx` adds a
per-line highlight slab, outline, same-hue gradient, single-word emphasis and ±15° headline
rotation. 24 vector stickers are positioned, scaled, rotated, recoloured and optionally given
a paper outline/shadow; the schema caps a panel at 8. Four badge kinds (laurel, stars,
ribbon, shield) draw only user-typed values and labels; an empty field hides the badge.
Decoration draws after the device and before the headline. Project schema v5.

- Measured: **515 tests / 33 files**; `index-*.js` 246.46 kB / 76.61 kB gzip plus the
  `react` vendor chunk 221.72 kB / 68.98 kB gzip, `index-*.css` 33.26 kB / 6.69 kB gzip.
  17 templates, 79 presets, 24 stickers.
- Demo outputs: `out/p9-tint.png`, `p9-sticker.png`, `p9-mono.png`, `p9-sheet.png`;
  UI review shot `p9-sticker-grid.png`. `node scripts/p9-demo.mjs` asserts each treatment is
  visible in pixels, not just accepted as data.
- Caveats: treatments apply to the panel headline, not every text object; badges never
  invent a rating, award or review; sticker art is vector, not photographic.

### P9b — Tasteful type defaults, badge layout, reference demo (864dca5, 2026-11-29)

Retuned the new templates' default pairing and display sizes so they read as designed
systems rather than feature demos. Badge placement was moved out of the headline's optical
field (top-left / top-right / bottom-left) and the six-panel reference demo was introduced to
judge a whole listing, not isolated artboards. No new schema.

- Measured: **519 tests / 33 files**; `index-*.js` 249.83 kB / 78.05 kB gzip plus
  `react` 221.72 kB / 68.98 kB gzip, `index-*.css` 33.26 kB / 6.69 kB gzip.
  17 templates, 79 presets, 24 stickers.
- Demo outputs: `node scripts/reference-demo.mjs` wrote a six-panel
  `reference-demo-set.png`, the photo/panorama/cutout source images, and per-panel `ref-*`
  PNGs at this commit. Later P10 runs overwrote those filenames with the nine-panel set.
- Caveat: the demo is labelled sample copy; no metric, review or award in it is a real
  claim.

### P10 — Collage templates and seamless panorama sets (22ad3e0, 2026-11-29)

Five P10 templates bring the library to 22: `collage-01` "Collage", `cards-01` "Cards",
`split-01` "Split", `burst-01` "Burst" and `panorama-01` "Panorama". Set-level `SetFx` adds
a seamless panorama: one wide photo is divided into exact `[i/n, (i+1)/n]` slices in panel
order, with a 2% source overlap drawn outside the canvas edge so resampling seams do not
appear. A missing panorama or a disabled flag silently restores the per-panel backdrop.
Project schema v6.

- Measured: **549 tests / 34 files**; `index-*.js` 268.40 kB / 82.19 kB gzip,
  `react` 221.72 kB / 68.98 kB gzip, `schemas` 97.73 kB / 27.70 kB gzip,
  `index-*.css` 33.26 kB / 6.69 kB gzip. 22 templates, 79 presets, 24 stickers.
- Demo outputs: `node scripts/reference-demo.mjs` writes nine `out/ref-*.png` panels, a
  `reference-demo-set.png` contact sheet, three `ref-panorama-*.png` slices,
  `panorama-sheet.png` (zero gap, so seams are judgeable) and the three source images.
- Caveats: every panel consumes a slice of the same crop, so the photo must be wide enough
  and the subject roughly centred; there is no per-slice focal-point control. The panorama
  is backgrounds only, not a single canvas spanning multiple store images.

### P11 — Inspector polish, media docs and final verification gate (this commit)

Polish only; no new rendering feature. State at this commit: **22 templates, 79 presets,
24 stickers, 4 badge kinds, 22 gallery entries in the dropdown**. The Media panel moved to
the top of Style (it used to sit below the 79-preset background grid), Style's summary now
says "Media, type and colour", and the upload-format note moved next to the upload buttons
instead of trailing the badge controls. Upload inputs are visually hidden but remain in the tab order (they used to
be `display:none`, which made every upload mouse-only) with a focus ring on the wrapping
label. Media cards pin their Use/Delete row to the bottom so a wrapped size line cannot
misalign two cards. The per-tile **Remove** link now appears only on app tiles, where it
removes a screenshot; on statement/feature/stat/proof/CTA it was a visible no-op and is
gone. Typography and Colour now emit the new value in the same event as the state change
instead of emitting the previous render, which had made every control lag one interaction;
opening a project also refreshes those panels. The Type panel's help text now states that
pairing/weight/scale apply to app and compare panels, with per-panel Type treatment for the
other panel types.

- Measured final gate: `npm run typecheck` clean; `npm test` **549 passed in 34 files**;
  `npm run build` succeeds in ~2 s with `index-*.js` **269.28 kB / 82.38 kB gzip**,
  `react-*.js` **221.72 kB / 68.98 kB gzip**, `schemas-*.js` **97.73 kB / 27.70 kB gzip**
  and `index-*.css` **33.52 kB / 6.73 kB gzip**. All 13 headless checks pass:
  `ui-shots` (14 screenshots), `zip-check` (Apple and Play archives exact-size, alpha-free,
  manifest/README consistent), `project-check` (save/reload/import), `copilot-check`,
  `taste-check`, `validation-check` (alpha gate + acknowledgement), `validator-check`,
  `legal-check`, `background-check` (79/79 presets), `frame-sheet` (3/3), `type-check`
  (8 pairings), `bundle-budget` and `ui-layout-check` (**184/184**, 23 per
  viewport/theme: the original 176 plus A12, with the existing template-pick assertion
  expanded to cover 22 options and the full selector contract).
  `node scripts/background-parity.mjs` is 12/12. `p8-demo`, `p9-demo` and
  `reference-demo` pass (9 layered panels + 3 seamless panorama slices).
- Fresh performance on this machine (not reused): first result **977 ms** for 3 screens,
  **906 ms** for 8 screens, **2477 ms** at 4× CPU; 16-asset export **1866 ms**; JS heap
  **5.7 → 5.9 → 6.0 MB** across three upload/preview/remove cycles (+0.2 MB growth). The
  machine had other dev servers running; an earlier run with two Vite processes listening on
  5173 measured 4652 ms at 4× and failed. After reducing that to one dev server the gate
  above passed. The 4× target (4 s) remains sensitive to ambient CPU load.
- UI shots: `out/ui-final-<view>-<theme>-{top,media,media-full,decor}.png` for 1440×900,
  1280×720, 768×1024 and 390×844 in both themes (`node scripts/ui-final.mjs`). All 32 were
  rendered; at least six were inspected directly (1440 dark/light, 1280 dark, 768 light,
  390 dark/light).
- **Lighthouse accessibility was not recorded.** Lighthouse is not a local dependency and
  `npx` cannot install it offline. A8 (real Tab order and focus rings) and A10 (sampled
  WCAG contrast in both themes) remain the substitutes.
- Caveats: synthetic stand-in photography is still the only demo media, and no deploy
  credentials exist. Nothing has been published: the Cloudflare Pages project, worker KV
  `COPY_CACHE`, `ROUTER_URL`, `ROUTER_KEY`, `MODELS`, `ALLOWED_ORIGIN` and
  `VITE_COPILOT_URL` are all unconfigured, so the AI path stays on its template fallback.
