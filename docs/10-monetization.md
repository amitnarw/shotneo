# 10 — Monetization (ads, sponsorship, the one paid thing)

> The product is free. This document exists so that revenue decisions never corrupt the
> free product.

---

## 1. The arithmetic you must respect

| | Per session (5 shots × 6 sizes) |
|---|---|
| Server render (rejected architecture) | $0.04 – 0.11 |
| Client render (chosen architecture) | **$0.00** |
| Ad revenue, 2–3 pageviews @ $1–4 RPM, ~50% adblock | $0.002 – 0.01 |

Client-side rendering is not just a technical preference — **it is the only way this
product can be free.** Any feature that adds marginal server cost per render must be
refused.

**Realistic expectations:** at 100k sessions/month, display ads yield roughly
**$200–1,000/month**. This is a distribution flywheel, not income, until well past a
million sessions. Plan accordingly — revenue follows reach, not the other way round.

Developer audiences are the worst possible display-ad audience: high ad-block rates and low
CPMs per unit of attention. Design around that.

---

## 2. What to build (in order of RPM)

### 2.1 Sponsor slot in the style picker (highest RPM)
Placement: the calibration screen and the template gallery.
Format: "This style set is sponsored by **\<tool\>**" with a small logo and one line.
Why: the audience is exactly who ASO tools, mockup vendors and analytics companies buy.
Expect **5–20×** display RPM.

Rule: never sponsor a *style* the user then picks — that implies endorsement of the output.
Sponsor the *screen*, not the result.

### 2.2 Affiliate links for adjacent tools
Fonts, icon makers, ASO analytics, screenshot mockup packs, indie-dev services.
Same audience, high intent, no UX damage in a sidebar or export-screen footer.
Disclose clearly.

### 2.3 Display ads (lowest RPM)
Placements:
- static sidebar/banner on the upload and result screens
- **not** interstitials before download (see §4)
- never over the preview canvas

### 2.4 The native-app upside is explicitly out of scope
No ad blocker in-app, and in-app CPMs beat desktop display on this audience. That is a
real upside, but it is not a reason to ship a wrapper: there is no TWA, Bubblewrap or
Capacitor build in the plan. A native app would be a full rewrite in React Native or
Cotton, deferred until the web app has enough mobile usage to justify it. Until then the
ad model is web-only.

---

## 3. The one paid thing (optional, later)

An **API / white-label for agencies**. End users stay free forever.

Rationale: agencies already pay $49–79/mo to competitors for extended licences. Selling them
an API does not touch the free promise, requires no paywall in the product, and is the only
tier with real margin.

Defer until there is demonstrated usage. Do not build billing before launch.

---

## 4. Rules that protect the product

| Rule | Reason |
|---|---|
| **Never paywall correctness** — spec validation, alpha checks, Play policy lint, Duo sizes are free | Charging for "will this be rejected?" destroys trust and is the fastest way to look like the competitors |
| **No interstitial between "generate" and "download"** | The user's job is time-sensitive; blocking the payload is the classic dark pattern that earns 1-star reviews |
| **No watermark, ever** | Kills the "premium" claim instantly |
| **No email gate** | The product's whole promise is no signup |
| **No forced account for saving** | Project file export instead |
| **Ads never over the preview canvas** | The canvas is the product |
| **One ad unit maximum per screen** | Ad density on a utility page is what makes it feel cheap |
| **Never claim a template "converts better"** | Unproven; see `02-research-market.md §4` |

---

## 5. Measurement

Track only what is needed, anonymously:

| Metric | Why |
|---|---|
| sets generated / week | growth |
| median time from upload → ZIP | the core promise |
| taste picks per template, by category | the compounding asset |
| validation warnings per set | product quality signal |
| Copilot fallback rate | quota health |
| ad impressions / CTR | revenue |

No images, no app names, no user identifiers.

---

## 6. What would change this plan

- If sponsorship outperforms ads by a wide margin (likely), drop display ads entirely and
  run two sponsor slots. Fewer, better ads.
- If a future native app's CPM materially beats web, that would justify scheduling the
  React Native/Cotton rewrite; until then web is the only surface.
- If an agency API reaches ~$2k MRR, that becomes the business and everything else becomes
  marketing.
