# 01 — Decision log

Every entry records the decision, why, and what was rejected. **Do not reverse a decision
without a written argument appended here.**

---

## D1 — No store publishing. Export only.

**Decision:** the product produces PNGs and a ZIP. The user uploads them.

**Why:**
- Google's Play Developer API terms say: *"Do not allow third parties to use the APIs to
  publish to your account on your behalf… Do not use the APIs to offer a developer service
  or tool which creates, uploads, publishes, distributes or updates apps…"* The wording is
  about *apps*, and a later bullet explicitly permits third parties helping *"design your
  store listing"* — so publishing was defensible via user-owned OAuth. But it requires
  OAuth, key custody, per-tenant secret storage, and a legal review.
- Apple's App Store Connect API 4.5+ *does* support screenshot upload via the App Asset
  Library (`POST /v1/appAssetLibraryImages` → `POST /v1/appAssetLibraryPlacements`).
- None of that is worth building for a free, no-account product.

**Rejected:** one-click push to both stores. Removes ~3 weeks of work and all of the
credential-liability risk.

**Consequence:** "one-click publish" can never be a selling point. Compliance and output
quality must carry the product instead.

---

## D2 — Everything is free. No paywall of any kind.

**Decision:** no accounts, no credits, no tiers, no watermark, no export limits.

**Why:** the user's objective is reach and ad revenue, not subscriptions. Also, research
showed the "free" claim in this market is mostly marketing — competitors' free tiers are
demos. Being genuinely free *and* genuinely good is the differentiator.

**Rejected:** freemium ($9/mo Solo), one-time Launch Pass ($39), credits. All rejected.

**Consequence:** marginal cost per user must be ~0. That forces D3.

---

## D3 — Rendering happens in the browser. No server render farm.

**Decision:** all image composition runs in `OffscreenCanvas` on the user's device.

**Why — the arithmetic:**
- A full set (5 screenshots × 6 sizes) server-rendered costs roughly **$0.04–0.11**
  including compute, storage and egress.
- Ad revenue per session, after ~50% ad blocking on a developer audience, is roughly
  **$0.002–0.01**.
- That is a **5–30× structural loss** on every free user. No optimisation fixes it.

**Additional benefits:**
- Exact pixel dimensions with no headless-Chromium drift.
- Preview and export share one renderer, so they cannot diverge.
- No queue, no cold start, no abuse cost, no bill shock.
- "Your screenshots never leave your device" becomes a true and marketable claim.

**Rejected:**
- Playwright/Chromium workers — correct for a paid product, fatal for a free one.
- `html-to-image` / `html2canvas` — breaks on `filter`, `backdrop-filter`, `mask`,
  `oklch()`, and cross-origin images; ships subtly wrong shadows. The whole open-source
  field uses it and that is why their exports look worse than their editor.
- Satori + resvg — flexbox only, no `z-index`, no pseudo-elements, no RTL, no WOFF2.
- Remotion — perfect for video, but a $1,000/mo licence at 100k renders versus ~$0 of
  client compute. Only revisit if App Preview *video* is ever built.

---

## D4 — No accounts.

**Decision:** no login, no database, no user records.

**State lives in:** `localStorage` (tiny prefs, taste vector) and IndexedDB (project,
screenshots as blobs). Projects export/import as a single `.json` (with embedded images
as data URLs, or a `.zip` if size demands it).

**Why:** removes auth, DB, storage, GDPR surface, and support burden. Enables the
"nothing leaves your device" claim.

**Consequence:** a user switching devices loses their project unless they export it. The
UI must make "Save project file" obvious.

---

## D5 — AI writes words only, never layout.

**Decision:** the AI fills a **Zod-validated content schema**. It cannot emit CSS, HTML,
coordinates, or template code.

**Why:** unrestricted "AI generates your screenshot" reliably produces invalid assets —
wrong sizes, alpha, unreadable type, and policy-violating claims ("#1 app"). Constraining
the output to text slots makes invalid output structurally impossible.

**Consequence:** the AI cannot produce a novel visual design. Novelty must come from the
template library.

---

## D6 — Two modes, one pipeline.

**Decision:** two visible modes sharing one renderer.

- **Studio** — deterministic. Template + phrase library + heuristic ordering. Zero AI.
  Instant, offline, cannot break. Default for 90% of usage.
- **Copilot** — same output shape, but headlines written by a free LLM from structured
  analyzer output.

**Why:** a free product whose headline feature depends on free-tier quotas will look
broken on the days quotas run dry. Studio must be the load-bearing path.

**Also:** because rendering is free, both variants can be generated and shown side by
side at no cost. This is impossible for a server-rendered competitor.

---

## D7 — AI receives text, not images.

**Decision:** the LLM gets ~400 tokens of structured JSON describing the screens. It never
receives pixels.

**Why:**
- A 1320×2868 image is ~5,000 tokens; five of them is ~30k tokens per app. That is what
  destroys free quotas.
- Screenshots often contain unreleased features and personal data. Free-tier models may
  train on inputs.
- Structured text lets the free tier serve thousands of apps per day instead of ~100.

**Consequence:** the quality of AI copy is bounded by the quality of the analyzer's
descriptions. See `06-analyzer.md`.

---

## D8 — 12 templates, not 200.

**Decision:** a deliberately small, opinionated library.

**Why:** AppScreens ships 200+ templates and 1,200 layouts and users still produce
mediocre sets. Premium perception comes from typography discipline, restraint and
consistent art direction — not from choice. A small library also makes taste
aggregation meaningful ("which of 12 wins per category").

**Rejected:** 100+ templates, user-uploaded templates, Figma import (all v3+ at best).

---

## D9 — Taste is learned by picking, per set, not per image.

**Decision:** the user is shown the same screenshot rendered in several styles and picks
one. The result is a **taste vector** persisted locally.

**Why:** a gallery of empty templates cannot sell anything — the user cannot imagine their
app in it. Showing *their own* screenshot in six styles is the demo.

**Guardrail:** the choice applies to the whole set. Store listings are judged as a set;
mixing six styles produces amateur output. Per-slot layout swaps are allowed, per-slot
style changes are not.

---

## D10 — Generic device frames only. Never Apple's.

**Decision:** ship self-designed generic device shells. No Apple marketing artwork.
Optional later: user-supplied frames.

**Why:** Apple's Marketing Artwork Licence permits bezels only for the licensee's own apps
while enrolled in the Developer Program, and explicitly prohibits 3D renders or
simulations. Bundling them into a SaaS is the most likely legal takedown in this category.
`fastlane/frameit-frames` has **no licence at all**, so redistributing it is infringement
despite widespread practice.

**Consequence:** a public `/legal/device-frames` page explaining this is a credibility
asset, not a limitation.

---

## D11 — Divergent output per store.

**Decision:** one design, two export profiles.

- **iOS profile:** device-framed, caption-heavy, marketing art. Apple expects this and
  explicitly allows text overlays (Guideline 2.3.3).
- **Play profile:** no device bezel, text ≤ ~20% of image area, no superlative claims.
  Google explicitly discourages device imagery and caps text.

**Why:** shipping the identical set to both stores is a policy violation on Play and is
universally mishandled by competitors.

---

## D12 — Web-first; no wrapper. A native app, if ever, is a rewrite.

**Decision:** ship a PWA. There is no TWA, Bubblewrap or Capacitor wrapper in the plan.
If a mobile app is built later, it will be a full native rewrite in React Native or
Cotton, evaluated on its own merits.

**Why:** a wrapper buys distribution at the cost of a second, weaker surface: a TWA
cannot use native AdMob or a share sheet, while a Capacitor app bundles a WebView and
still needs its own release cycle. For a client-side tool whose advantage is zero
install, a wrapper is the worst of both worlds. A rewrite is honest about the cost and
can use the platform properly.

**Condition:** revisit only after the web app has real usage. The rewrite must preserve
the analyzer, the template set, the export contract and the project file; it is a new
client, not a new product.
