# 21 — Growth research: SEO + AEO + GEO + what-else (2026-12-13)

Agents: SEO · AEO · GEO · What-else (parallel, read-only). Synthesis by
Orchestrator. Implementation is a later wave AFTER UI fix round (docs/20)
and the user's local test. Nothing deploys without that local test.

## SEO (measured from competitor sitemaps + SERP probes)

- "app store screenshot generator" → tool homepages + exact-match landings win;
  "google play screenshot generator" → dedicated per-store URL wins (homepage
  does NOT rank) ⇒ shotneo needs `/google-play-screenshot-generator`.
- "free …" queries: winners repeat free/no-signup/no-watermark above the fold.
- "app store screenshot sizes" → Apple official + fresh dated guides; required
  slot now 1206×2622/1179×2556 (matches our docs/18 verification).
- Machinery quantified: AppScreens 350 URLs (204 template-detail pages, 67 blog,
  ~16 tool landings, 1 alternative page) · AppScreenStudio 396 (13 locales ×) ·
  Appure 62 (34 per-device `/screenshot-sizes/{device}` — most imitable) ·
  ShotForge 43 (lean hub: 22 templates, 9 resources, /sizes/) ·
  Previewed/Screenshots.pro: no sitemap, rank on authority+hubs.
- Shotneo audit: og:image RELATIVE (broken for scrapers — must be absolute),
  0 links/headings/schema in initial HTML, 1-URL sitemap, hash routes unindexable.
- P0: prerender landing into initial HTML; absolute OG+dimensions; JSON-LD
  (WebApplication price 0 + FAQPage); real routes `/`, `/google-play-screenshot-generator`,
  `/app-store-screenshot-sizes`, `/google-play-screenshot-sizes`; sitemap+GSC+Bing submit.
- P1: per-device sizes pages (~5 phone-only), `/validate-screenshots` route from
  existing checker, `/alternatives/*` honest dated pages, `/templates` hub only
  for shipped styles.
- P2: resources guides (ShotForge pattern), i18n later, weekly GSC mining.
  Internal links: / → generator landings → sizes hubs → per-device → validate.

## AEO (on-site answer extractability + crawler access)

- 🔴 Blocker: raw HTML = empty React shell (2 paragraphs noscript only);
  GPTBot/PerplexityBot/ClaudeBot execute NO JavaScript ⇒ invisible to AI search.
  Prerender landing to static HTML is prerequisite for SEO+AEO+GEO.
- `/llms.txt` returns HTML shell HTTP 200 (SPA fallback) — must serve real file
  or 404. No JSON-LD anywhere. robots.txt implicit allow-all, nothing explicit.
- AppScreens ahead on every surface (real llms.txt, FAQ×11 + SoftwareApplication
  graph); Previewed/Screenshots.pro/ShotForge have none — field open behind #1.
- llms.txt reality: cheap parity (30 min), Google says not needed for Search;
  ship it, expect little, keep facts exact. FAQ schema: valid for Bing/entity,
  NOT a Google rich-result feature anymore (removed 2026) — never oversell.
- Citation gates: retrievable (crawler allowed+indexed; Bing index matters for
  Copilot) → extractable (server HTML, answer-first, first third of page,
  tables/lists) → selected (freshness stamp + off-site authority).
- Spec ready: explicit robots AI groups (allow OAI-SearchBot/PerplexityBot/
  Claude-SearchBot/Googlebot/Bingbot; training split documented), `/llms.txt`
  outline with exact facts (1206×2622 or 1179×2556 required; 1320×2868 optional;
  1080×1920; 1024×500; free/no account/no watermark/no upload), single JSON-LD
  @graph (WebSite+Organization+SoftwareApplication offers 0 + FAQPage with the
  5 visible FAQs), answer-first FAQ rewrites ("What sizes does Apple require…",
  query-shaped headings), Bing Webmaster + Cloudflare IndexNow.
- Test: log check for search-bot visits (14d), 5-prompt citation log weekly
  (ChatGPT Search/Perplexity/Copilot/Google AI Mode, fresh sessions).

## GEO (off-site brand/evidence presence)

- Shotneo off-site = ~zero (no PH/Reddit/AlternativeTo/G2 found Dec 2026);
  "shotneo" collides with ScreenshotNeo etc. ⇒ LOCK one descriptor verbatim
  everywhere: "shotneo (shotneo.com) — free, phone-size App Store & Google Play
  screenshot generator; no account, nothing uploaded". Claim exact handles.
- Evidence: AI answers cite earned third-party media heavily (ChatGPT 72.7%
  software-vertical; Reddit #1 cited domain on Perplexity/AI Mode, ~21% of
  answers, mostly category queries) AND claimable listings are 42% of citation
  sources (Yext) ⇒ do both: listings for retrieval, comparisons for recommendation.
- Tier-1 free claims NOW: AlternativeTo (as alternative to AppScreens/Previewed/
  Screenshots.pro), SaaSHub (name competitors), Crunchbase, Indie Hackers page,
  G2 free profile (+Capterra flow-through; skip $299 Starter). Skip paid AI
  directories (Toolify/TAAFT/Futurepedia $47–99, wrong category, not AI).
- Listicle tactic: ~15 live "best…" pages list new free tools — pitch ONE verified
  row (free full-res exports, phone sizes incl. 1206×2622, no account, nothing
  uploaded, no watermark, specs checked [date]) with disclosure; aim to co-appear
  alongside rivals.
- Launch mechanics: Product Hunt via personal account (warm-up 2–3 wks, ask for
  feedback never upvotes), Show HN (no signup ✓, personal username, no LLM text,
  stay in thread), Reddit value-first (r/SideProject, r/androiddev weekly thread,
  save r/iOSProgramming App Saturday — once/year), FTC disclosure always.
- Share loop (privacy-safe): URL-encoded project in hash link for remix (nothing
  uploaded), opt-in gallery later. NEVER "Made with shotneo" watermark.
- Measure: 13-prompt weekly log × 4 engines (mentioned/top-3/position/cited
  domains/attribute accuracy), UTM-tagged directory links, weekly `"shotneo"`
  search. Baseline = ~0% (record it). Judge 4-week rolling, engines volatile.

## What-else roadmap (competitor-proven, principle-fit)

NOW (client-only/static, proven): 1) caption localization on-device (Chrome
Translator API; ShotForge 39/DraftScreens 41 langs) · 2) store listing preview
(render set as search/product page, light+dark) · 3) expanded store checks
(counts 1–10/2–8, Play aspect, banned promo words, caption ≤20% area, missing
feature graphic) · 4) Fastlane-ready ZIP package (folders+README+optional
Fastfile the USER runs; we never hold keys) · 5) checker→resizer (read real
bytes, off-by-N px, one-click fix, open in builder) · 6) per-template SEO
pages (22) with pre-picked builder deep links · 7) changelog + dated spec-stamp
trust assets · 8) 60s demo video/GIF above the fold.
LATER: CPP/PPO variant prep, local snapshots, curated inspiration gallery
(small), Figma plugin, 1–2 free sub-tools (icon builder, palette extractor),
honest comparison pages, preview slideshow video (WebCodecs), on-device bg
removal (lazy, desktop-first), local CLI/MCP validator, tutorials.
NEVER (conflicts docs/01 principles): hosted store upload/key custody, cloud
projects/accounts/teams, hosted API/MCP rendering, iPad/tablet/Mac scope,
photoreal 3D device library, fake proof/watermarks/export caps, affiliate
programme paying others (no paid product).
Surprises: on-device translation makes localization client-only NOW; Fastlane
package loophole gets upload value without custody; DraftScreens = funnel
(free tools+512 template pages feed paid designer); machine-readable marketing
(llms.txt/pricing.md) is category-normal now.

## Recommended sequence (after UI fix round + user local test)

1. Prerender + technical P0 (absolute OG, schema, robots AI groups, llms.txt,
   SPA-fallback fix, sitemap/GSC/Bing/IndexNow) — blocks all discovery.
2. Routes: Play landing, sizes hubs, per-device sizes, validate route,
   templates hub + per-template pages, changelog.
3. Off-site claims (AlternativeTo/SaaSHub/G2-free/IndieHackers/Crunchbase +
   handles) — user-owned accounts, Orchestrator drafts copy.
4. NOW features in order: store checks surfacing → listing preview → checker→
   resizer → Fastlane package → localization → demo video.
5. Week-0 AI citation baseline → listicle pitches → PH/HN launches → weekly log.
