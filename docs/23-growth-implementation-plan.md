# 23 — Growth wave implementation plan

Based on docs/21 (research) + the handoff state in docs/22 §5. Covers the four
P0‑growth items that are **ready to design now** and can slot into the sequence
after the user's local test and merge.

## Status on `wip/ui-redesign-handoff`

Applied and verified locally (not deployed):

- **FAQ JSON-LD** — added to the `@graph` in `index.html`, using the visible
  FAQ wording verbatim.
- **`public/_redirects`** — SPA fallback for the planned clean URLs.
- **SSR scaffolding** — `src/ssr-landing.tsx`, `vite.ssr.config.ts`,
  `scripts/prerender-landing.mjs`. Verified end to end:
  `npx vite build --config vite.ssr.config.ts && npm run build &&
  node scripts/prerender-landing.mjs` injects the landing markup into
  `dist/index.html`.
- **Sitemap expansion and `_redirects` deferred** on purpose: the app routes on
  the URL hash, so a 200 SPA fallback for `/privacy` or
  `/validate-screenshots` would show the landing page at those addresses —
  wrong content, and duplicate URLs for crawlers. Ship both together with the
  per-route prerender step (§3, Phase 2), which can give each path its own HTML.

The prerender step is **inert**: `npm run build` does not call it. Wiring it into
`npm run deploy` is a post-merge step (§4, item 8), so this branch deploys the
same app shell as before, plus the static files.

One caveat for the post-merge wiring: `src/main.tsx` uses `createRoot`, not
`hydrateRoot`. When the prerender step is enabled, React will discard the
server markup and re-render the same page on the client. Crawlers still see the
static HTML and users see no content change, but the pre-render is not reused.
Switch to `hydrateRoot` (or keep the prerender crawler-only and accept the
re-render) when item 8 lands.

---

## 1. Prerender landing to static HTML

### Why

The landing page (LandingScreen) is a React component. Without JavaScript, the
browser sees an empty `<div id="root">` and the noscript fallback — the FAQ
text, sizes list, templates, and proof rows are invisible to crawlers and AI
answer engines. Prerendering injects that content as static HTML so every
crawler (including GPTBot, PerplexityBot, ClaudeBot) sees the full page.

The goal: `curl https://shotneo.com/` returns text including "Which sizes do I
get?", "Is it really free?", the size table, and template names — **without**
requiring JavaScript.

### Recommended approach: Vite SSR build + post-build injection

Zero extra production dependencies. The project already has `tsx` as a
devDependency, and `react-dom/server` ships with `react-dom`.

**How it works:**

1. A minimal SSR entry (`src/ssr-landing.tsx`) re-exports `LandingScreen`.
2. A separate Vite SSR build compiles it into a self-contained ES module.
3. A small Node script (`scripts/prerender-landing.mjs`) imports that module,
   calls `renderToString`, and injects the result into `dist/index.html`.

This is the standard Vite SSR-to-static pattern — the same approach that Vite's
own docs recommend for static pre-rendering.

### Files to create / modify

#### `src/ssr-landing.tsx` (new)

```tsx
/**
 * SSR entry for prerendering the landing page.
 * Independent of hash routing — renders LandingScreen directly.
 */
export { default } from "./app/LandingScreen";
```

#### `vite.ssr.config.ts` (new)

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    ssr: "src/ssr-landing.tsx",
    outDir: "dist-ssr",
    rollupOptions: {
      output: { format: "es" },
    },
  },
});
```

#### `scripts/prerender-landing.mjs` (new)

```js
/**
 * Post-build script: renders LandingScreen to static HTML and injects it into
 * the built index.html.
 *
 * Reads the SSR bundle from dist-ssr/ (built by `vite build --config vite.ssr.config.ts`),
 * renders it with ReactDOMServer, and patches the #root placeholder.
 */
import { renderToString } from "react-dom/server";
import { createElement } from "react";
import { readFile, writeFile } from "fs/promises";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

async function prerender() {
  // Load the SSR-compiled landing component
  const mod = require("../dist-ssr/ssr-landing.js");
  const LandingScreen = mod.default;

  // Static markup for crawlers; the client re-renders on load (see caveat)
  const content = renderToString(
    createElement(LandingScreen, { onBuild: () => {} }),
  );

  // Read the built HTML template
  const html = await readFile("dist/index.html", "utf-8");

  // Inject the prerendered landing content into #root
  const prerendered = html.replace(
    '<div id="root"></div>',
    `<div id="root">${content}</div>`,
  );

  await writeFile("dist/index.html", prerendered);
  console.log("✅ Landing page prerendered into dist/index.html");
}

prerender().catch((err) => {
  console.error("❌ Prerender failed:", err);
  process.exit(1);
});
```

#### `package.json` script changes

```json
{
  "scripts": {
    "build": "tsc --noEmit && vite build",
    "build:ssr": "vite build --config vite.ssr.config.ts",
    "prerender": "node scripts/prerender-landing.mjs",
    "deploy": "npm run build:ssr && npm run build && npm run prerender && wrangler pages deploy dist --project-name shotneo"
  }
}
```

### Hydration consideration

The `ThemeToggle` component inside `LandingScreen` calls `initialTheme()` which
reads `data-theme` from the document element. During SSR, `document` is
undefined, so it returns `"light"`. `theme-boot.js` sets the real theme before
first paint, so the client's first render matches the user's theme.

Today `src/main.tsx` calls `createRoot`, which **discards** the prerendered
markup and re-renders the page on load. There is therefore no hydration
mismatch: the static HTML is crawler food, and the client render is the app.
The only cost is that the server HTML is not reused.

If `main.tsx` later switches to `hydrateRoot` (to reuse the markup), expect a
theme mismatch between the SSR output (always "light") and a user whose saved
theme is dark, then add `suppressHydrationWarning` to the toggle button in
`LandingScreen.tsx` (or render the icon from a tiny client-only boundary).

### Verification

```bash
npm run build:ssr    # builds dist-ssr/
npm run build        # builds dist/
npm run prerender    # injects HTML into dist/index.html
npm run preview      # serves dist/ at localhost:4173
curl http://localhost:4173/ | grep -i "Which sizes do I get"
# → should return the FAQ text
```

### Alternative approaches considered

| Approach | Pros | Cons | Verdict |
|---|---|---|---|
| `@nitedani/vite-plugin-prerender` | Plug-and-play, Puppeteer handles all edge cases | Adds ~300 MB Chromium dependency | Overkill for one page |
| `@wroud/vite-plugin-ssg` | SSR-native, lightweight | Needs JSDOM mocking for hash-router | More complex than manual SSR |
| Inline HTML strings (no React) | Zero deps | Fragile — breaks when component changes | Not maintainable |
| **Manual SSR build** (chosen) | Zero new deps, Vite-native, clean separation | One extra build step | **Best fit** |

---

## 2. FAQ JSON-LD schema

### Context

The existing `index.html` has a `@graph` with `WebSite`, `Organization`, and
`SoftwareApplication`. FAQPage is **_missing_** — it was deferred until FAQ copy
was final (docs/22 §DONE). The copy is now final in the checkpoint branch.

### Draft schema

Add a `FAQPage` entry to the existing `@graph` array inside
`index.html`. The schema mirrors the 5 visible FAQ items in `LandingScreen.tsx`
lines 132–153.

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    <!-- existing entries unchanged: WebSite, Organization, SoftwareApplication -->
    {
      "@type": "FAQPage",
      "@id": "https://shotneo.com/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "Which sizes do I get?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "The default ZIP has iPhone medium (required: 1179\u00d72556 or 1206\u00d72622) and iPhone large (optional: 1320\u00d72868) for the App Store. For Google Play you get 1080\u00d71920 screenshots and the 1024\u00d7500 feature graphic. Every PNG is the exact size, with no transparency. The README in the ZIP says which folder goes where. The checker covers the rest of Apple\u2019s list too."
          }
        },
        {
          "@type": "Question",
          "name": "Is it really free?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. There is no account needed, no watermark and no export limit. Rendering happens on your device, so there is no server cost to pass on to you."
          }
        },
        {
          "@type": "Question",
          "name": "Are my screenshots uploaded anywhere?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "No. Your images stay in this browser tab and never leave it. If you use the optional AI headline button in dev builds, only text summaries are sent. Never images."
          }
        },
        {
          "@type": "Question",
          "name": "Does it work for iPad, tablets or Mac?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Not yet. The builder only does iPhone and Android phone screenshots. The checker already handles iPad, tablet, and desktop sizes, and exports for those are next."
          }
        },
        {
          "@type": "Question",
          "name": "How do I publish the result?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Download the ZIP and upload each folder to the matching slot in App Store Connect or Play Console. The README.txt inside the ZIP names every folder."
          }
        }
      ]
    }
  ]
}
</script>
```

### Important notes

- This is a valid rich result for **Bing** and for **entity extraction** by
  answer engines. Google removed FAQ rich results in 2026, but the schema still
  helps with entity understanding (per docs/21 AEO section).
- Keep the answers **identical** to the visible FAQ text — mismatches between
  visible content and schema can erode trust signals. Sizes use `×` in both, as
  the page copy does; update both together if the wording changes.
- Append the entry to the existing `@graph` array; don't replace it.

### Location

Insert into `index.html` at the repo root (not `public/index.html`: Vite copies
`public/` verbatim, and the real document template lives at the root). Add it
after the `SoftwareApplication` entry, before the closing `]` of the `@graph`
array:

```html
          "publisher": { "@id": "https://shotneo.com/#organization" }
        },
        {  /* ← new FAQPage entry here */
```

---

## 3. Sitemap routes

### Current state

`sitemap.xml` contains only one URL (`https://shotneo.com/`) with a comment
explaining that hash‑based routes can't be indexed.

### Target routes

| Route | Priority | Status | Notes |
|---|---|---|---|
| `/` | 1.0 | Already in sitemap | Landing page (prerendered) |
| `/google-play-screenshot-generator` | 0.9 | New | Dedicated landing for `#/google-play-screenshot-generator` binder |
| `/app-store-screenshot-sizes` | 0.9 | New | Sizes-focused content page |
| `/google-play-screenshot-sizes` | 0.9 | New | Sizes-focused content page |
| `/validate-screenshots` | 0.7 | New | Wraps `#/validate` as a real URL |
| `/privacy` | 0.4 | Hash → real | Map from `#/privacy` |
| `/terms` | 0.4 | Hash → real | Map from `#/terms` |
| `/device-frames` | 0.3 | Hash → real | Map from `#/legal/device-frames` |
| `/templates` | 0.7 | New (P1) | Template hub (only for shipped styles) |
| `/screenshot-sizes/iphone-medium` | 0.5 | New (P1) | Per-device sizes (picked from Appure pattern) |
| `/screenshot-sizes/iphone-large` | 0.5 | New (P1) | |
| `/screenshot-sizes/android-phone` | 0.5 | New (P1) | |
| `/screenshot-sizes/android-feature-graphic` | 0.5 | New (P1) | |
| `/screenshot-sizes/iphone-duo` | 0.4 | New (P2) | Checker already covers this |
| `/screenshot-sizes/ipad` | 0.4 | New (P2) | |

### How to serve them (Cloudflare Pages)

**Phase 1 (deferred):** an SPA fallback via `_redirects` was drafted, then
dropped. The app routes on the hash (`#/privacy`, `#/validate`), not the path,
so `/privacy` served as `index.html` shows the landing page and
`/validate-screenshots` shows the landing instead of the checker. That is wrong
content at a plausible URL, and duplicate content for crawlers. Do not add this
file until the routes below exist as real, distinct pages (Phase 2).

**Phase 2 (with prerender):** Generate separate HTML files per route so each
can have its own `<title>` and `<link rel="canonical">`. The prerender script
can be extended to produce multiple HTML files:

```js
const ROUTES = [
  { path: "google-play-screenshot-generator", title: "Google Play Screenshot Generator — shotneo" },
  { path: "app-store-screenshot-sizes", title: "App Store Screenshot Sizes — shotneo" },
  { path: "google-play-screenshot-sizes", title: "Google Play Screenshot Sizes — shotneo" },
  { path: "validate-screenshots", title: "Validate Screenshot Sizes — shotneo" },
];
```

### Updated `sitemap.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://shotneo.com/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://shotneo.com/google-play-screenshot-generator</loc>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://shotneo.com/app-store-screenshot-sizes</loc>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://shotneo.com/google-play-screenshot-sizes</loc>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://shotneo.com/validate-screenshots</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://shotneo.com/privacy</loc>
    <changefreq>yearly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>https://shotneo.com/terms</loc>
    <changefreq>yearly</changefreq>
    <priority>0.4</priority>
  </url>
  <url>
    <loc>https://shotneo.com/device-frames</loc>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
  <url>
    <loc>https://shotneo.com/templates</loc>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <!-- Per-device sizes — add these in Phase 2 -->
</urlset>
```

---

## 4. Implementation order

### Before the merge (completed on `wip/ui-redesign-handoff`)

| # | Item | File(s) | Status |
|---|---|---|---|
| 1 | **FAQ JSON-LD** appended to the existing `@graph` | `index.html` (repo root) | Done |
| 2 | **SSR entry point** | `src/ssr-landing.tsx` | Done — inert |
| 3 | **SSR Vite config** | `vite.ssr.config.ts` | Done — not wired into deploy |
| 4 | **Prerender script** | `scripts/prerender-landing.mjs` | Done — verified manually |
| 5 | **Static-file guard tests** | `tests/static-files.test.tsx` | Done — CSP, FAQ/schema drift, sitemap |
| 6 | **Expand `sitemap.xml`** | `public/sitemap.xml` | Deferred to item 9 |
| 7 | **`_redirects` SPA fallback** | — | Dropped; see §3 Phase 1 |

Local verification used:

```bash
npx vite build --config vite.ssr.config.ts
npm run build
node scripts/prerender-landing.mjs
```

### After the merge (requires build pipeline changes)

These modify `package.json` scripts and the deploy process. They should only
be applied after the checkpoint branch is merged to `main` and CI is green.

| # | Item | File(s) | Depends on |
|---|---|---|---|
| 8 | **Wire prerender into `npm run deploy`** | `package.json` (build:ssr, prerender scripts) | Items 4–6, merge |
| 9 | **Extend prerender to generate multiple route HTML files** | `scripts/prerender-landing.mjs` | Item 8 — wants the basic pipeline working first |
| 10 | **Deploy with prerender, verify `curl /` returns FAQ text** | — | Items 8–9 |
| 11 | **Submit sitemap to Google Search Console** | GSC dashboard | Item 2 (sitemap), item 10 (verify) |
| 12 | **Submit sitemap to Bing Webmaster Tools** | Bing Webmaster | Item 2 |
| 13 | **Enable Cloudflare IndexNow** | Cloudflare dashboard → Caching → IndexNow | Items 8–9 (prerendered content) |
| 14 | **Check `/_headers` CSP allows static JSON-LD** | `public/_headers` | After deploy — verify no CSP block |
| 15 | **Add language subdirectories or i18n routes** (P2) | — | Whole growth wave complete |

### Dependency graph

```
before merge (done):   1 (FAQ JSON-LD)
                       2 (ssr entry) ──→ 3 (ssr config) ──→ 4 (prerender) ──→ 5 (tests)

after merge:           8 (wire deploy) ──→ 9 (multi-route + sitemap + _redirects)
                                                  │
                                                  10 (deploy + verify) → 11 → 12 → 13
```

### Notes for the orchestrator

- **FAQ JSON-LD is already in `index.html`** (repo root — not `public/`), in the
  visible FAQ's wording. Keep the two in sync if the copy changes; the
  `static-files` test fails when a scheme size drops out of the page.
- **SSR files are inert** until `package.json` gains `build:ssr`/`prerender` and
  `npm run deploy` calls them. That is item 8.
- **Item 8** (wiring the deploy) should be a single focused commit after merge,
  because it changes the deploy contract (`npm run deploy` then produces
  `dist/` with prerendered HTML). Remember the `createRoot` caveat above:
  prerendered HTML is for crawlers until `main.tsx` moves to `hydrateRoot`.
- **Do not add `_redirects` before item 9.** A `200` fallback would serve the
  landing page at `/privacy` and `/validate-screenshots`; the hash router does
  not read those paths.
- **Do not expand the sitemap before item 9.** Until each route has its own
  prerendered HTML, the listed URLs are duplicates of `/`.

### Verification checklist (per docs/22 §5)

- [ ] `curl https://shotneo.com/` returns FAQ text ("Which sizes do I get")
- [ ] `curl https://shotneo.com/` returns sizes text ("1179×2556")
- [ ] FAQPage JSON-LD is parseable by Google's Rich Results Test or Schema.org validator
- [ ] Sitemap submitted only after item 9 lands
- [ ] GSC shows sitemap submitted and indexed
- [ ] Bing Webmaster shows sitemap submitted
