# 02 — Market research (condensed, Nov 2026)

Confidence marks: **V** = read on official/vendor page · **C** = vendor claim, unaudited.

---

## 1. The premise check

The founder's starting assumption was "none of these tools are free." **That is false.**

| Tool | Free tier reality |
|---|---|
| AppScreens | Free: 5 screens/project, 1 project, "essential" sizes only |
| Screenshots.pro | **Free tier exports all sizes with all templates** |
| Previewed | Unlimited 720p exports (below store minimum) |
| AppLaunchpad | Free editor, limited exports |
| Hotpot.ai | Templates free to edit and download |
| MockuPhone | Entirely free, no account |
| `screenshotstudio.dev` | **MIT, free, no account, renders every Apple size** |
| `ParthJadhav/app-store-screenshots` | **MIT, 8,064★, 18 styles, RTL, locales, ZIP** |

**What is actually paywalled** (by frequency): new device sizes → localisation → HD/4K →
unlimited projects → premium templates → store upload.

**Conclusion:** "free" is table stakes, not a wedge. The wedge is *zero decisions plus
guaranteed spec validity*.

---

## 2. Competitor pricing (V unless noted)

| Tool | Price | Notes |
|---|---|---|
| **AppScreens** | Free · **$99/yr ($8.25/mo)** · $180/yr | Incumbent. 200k users (C), 200+ templates, 1,200 layouts, 80 locales, AI captions + restyle, ASC/Play upload, PPO variants, **MCP + API** |
| AppLaunchpad | Free · $10/mo annual | 1,000+ templates, 10k graphics, iPhone Duo, AI translator |
| Screenshots.pro | Free · $19/mo · $49/mo | 23 devices, clay/3D frames, API on top tier |
| Previewed | Free 720p · **$9.99 one-time** · $19/mo | Proves one-time pricing demand |
| Storeshots | **$3.99 per 24-hour export unlock** | Proves micro-payment demand |
| Rotato | One-time (~$99, price not published) | 3D, 8K, MCP + CLI |
| Hotpot.ai | Credits, $12/1k → $240/20k | Credit friction |
| theagentc.io | **$9.99 per finished set** | Per-output pricing exists |
| screenshotstudio.dev | **Free, MIT** | Mac only, dev-only, no upload |

**Structural facts:**
- Nobody sustains >~$50/mo except agencies. The subscription ceiling is low.
- Every "best tool 2026" article is written by a vendor ranking itself. Review credibility
  in this niche is near zero.

---

## 3. Open-source prior art (verified via GitHub API)

| Repo | ★ | Licence | Verdict |
|---|---|---|---|
| `ParthJadhav/app-store-screenshots` | 8,064 | MIT | Best prior art. AI-agent skill that scaffolds a Next.js connected-canvas editor, 18 styles, Duo/iPad/Watch/TV/Mac, RTL, locales, ZIP. **No hosted product, no AI copy.** Study, do not clone. |
| `fastlane/fastlane` | 42,535 | MIT | `frameit` frames only — output is not a store size and **has alpha**, so App Store Connect rejects it. Requires ImageMagick. Config, not canvas. |
| `fastlane/frameit-frames` | 113 | **none** | Cannot be legally redistributed. |
| `oyeolamilekan/appshots` | 369 | MIT | Browser editor, 6 frames, ZIP. Toy-adjacent. |
| `Pawandeep-prog/Snapframe` | 293 | MIT | React 19 + `html-to-image` + JSZip. Closest spiritual match. Export fidelity is the known weakness. |
| `dotnetdreamer/open-screenshot-generator` | 272 | MIT | 103 templates, CLI, MCP, store uploads, multi-language. Most complete project; no design polish, no hosted SaaS. |
| `Patrick-Kladek/ScreenshotFramer` | 740 | custom, **not OSS** | Native macOS, good UX reference, licence blocks reuse. |
| `pixelsign/apple-device-mockups` | 3,675 | MIT | Generic frames. Must not imitate Apple IP. |

**Takeaway:** the *editor* is a solved, free commodity. Do not build one as the product.
Build the decision layer.

---

## 4. Conversion evidence

| Finding | Number | Source | Confidence |
|---|---|---|---|
| Screenshot programme including **reordering** | **+61%** conversion | SplitMetrics / OLBG case study | High |
| Second test: removed headline from shot 1, added feature bubbles | **+45%** | same | High |
| Biggest win = two newest features moved into **first three slots** | qualitative | same | High |
| "People don't often scroll past the 3rd screen" | qualitative | same | High |
| Text-first slot 1 vs device-only slot 1 | **39.8% vs 31.3%** CVR | Shotlingo 200-app study (C) | Low–medium |
| Feature callouts on slots 2–4 | **37.7% vs 31.2%** | same | Low–medium |
| Localisation lift, Tier-1 markets | 15–25% | vendor blog | Low |
| Localisation prevalence | 75% of top apps | AppTweak | Medium |
| Custom Product Pages lift | up to +8.6% | AppTweak | Medium |
| Rating 3.6 → 4.2 | ~60% higher conversion | AppTweak | Medium |

**Rules that repeat across independent sources:**
1. Slot 1 states an **outcome**, not a dashboard. Text-first beats device-first.
2. Slots 1–3 carry nearly all decision weight. Order beats polish.
3. 3–5 word headlines. Sentences are unreadable at thumbnail size.
4. One feature per frame.
5. Framed + captioned wins on iOS; **unframed wins on Play**.
6. Localisation is the largest untapped lift.
7. A screenshot set cannot outrun a 3.6★ rating.

**Explicitly unproven — do not claim:** "gradients/dark mode convert better," "device
frames increase conversion" (contradicted by Google's own guidance), "video previews lift
conversion," "Apple indexes screenshot captions as keywords."

---

## 5. User pain points (verbatim)

| Quote | Source |
|---|---|
| "With my Photoshop templates I easily spend an afternoon or a day designing and exporting App Store screenshots. And even small changes could mean starting over the export process." | HN 9823059 |
| "Making screenshots has always been my least favorite part of an app. I'd spend hours fiddling in Figma and nothing would ever be quite how I wanted." | HN 47922553 |
| "I didn't want to buy 'yet another software'." | HN 46601966 |
| "I just burned a full day doing screenshots for Google Play only to realise that I can't upload them because my ratios were off." | AppLaunchpad testimonial (C) |
| "couldn't find a 'decent' way of creating app screenshots for both stores without paying… it took me the whole evening." | AppLaunchpad testimonial (C) |
| "The screenshots do not show the actual app in use in the majority of the screenshots." | App Review rejection quoted on HN 49038645 |

**Pain map:**

| Pain | Frequency | Product answer |
|---|---|---|
| "It eats a day" | Very high | Zero-decision generation in <2 min |
| "Sizes/ratios wrong → redo" | Very high | Spec-valid by construction |
| "Re-export every release is brutal" | High | Project file + re-render |
| "Every new device breaks my set" | Rising | Sizes as data, new classes added centrally |
| "I don't want another subscription" | High | It is free |
| "App Review rejected my screenshots" | Medium | Pre-flight validator |
| "Mine looks amateur" | High | 12 excellent templates |

---

## 6. YouTube landscape (views as of Nov 2026)

| Title | Channel | Views | Insight |
|---|---|---|---|
| How to Create App Store Screenshots – Fast & Easy | Sean Allen | 57,906 | Canonical walkthrough, affiliate link |
| My New Way To Create App Store Screenshots | Sean Allen | 37,705 | "giant Sketch file with layers everywhere… it was a mess" |
| Design Stunning App Store Screenshots in Minutes | Sergei Chyrkov | 35,320 | "first impression decides whether people click" |
| **This Claude skill automates App Store screenshots** | **Adam Lyttle** | **32,380** | **Agent-driven generation has real demand; free is the entry point** |
| How to Create App Store Screenshots (No Designer) | Design Xstream | 21,958 | "no design skills needed" |
| How to Create Screenshots That Get More Downloads | App Masters | 15,181 | Claims +30% downloads from one A/B test |
| …and 9 more | — | 1k–9.7k | Mostly affiliate reviews |

**Insights:**
- At least 8 of 15 use discount codes or `?via=` links. Every "best tool" ranking is paid.
- The winning promise is **time** ("minutes," "30 seconds"), not beauty.
- Agent/LLM workflows already have 32k-view traction — that is the competitive frontier.
- **Android/Play tutorial content is dramatically underserved.** A credible
  "one input → both stores, each policy-correct" demo is a gap.

---

## 7. Timing: the iPhone Duo deadline

Apple added an **iPhone Duo** size class:
- outer **1398×2034**
- inner **2007×2853**
- **required from April 2027** for apps built with the **iOS 27.1 SDK or later**

Every existing screenshot set in the store becomes non-compliant. This is a dated,
high-intent search event roughly five months out from the research date, and it is the
single best launch hook available.

**Action:** ship a free "Duo readiness / rejection scanner" as a standalone tool first and
rank for it.
