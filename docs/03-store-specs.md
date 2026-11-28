# 03 — Store specifications (source of truth)

> **Verified November 2026** from App Store Connect Help (page updated 2026-11-20) and
> Play Console Help.
> **Re-verify before launch.** Stores change these annually; that churn is also the moat.
> This document is implemented as data in `src/core/specs/` — never hardcode sizes elsewhere.

---

## 1. Apple App Store

| Item | Requirement |
|---|---|
| Count | **1–10 screenshots per device size** |
| Formats | `.jpeg`, `.jpg`, `.png` |
| Transparency | **Not allowed.** A PNG with an alpha channel is rejected. Flatten to background. |
| Colour | sRGB |
| Scaling | Upload the largest resolution; App Store Connect downscales for smaller slots |

### Device classes and pixel sizes

| Class | Sizes (px, portrait) | Notes |
|---|---|---|
| iPhone — Dynamic Island medium | **1179×2556** or **1206×2622** | **Currently the required slot** |
| iPhone — Dynamic Island large | **1320×2868** (largest accepted), 1290×2796, 1260×2736 | Most teams upload 1320×2868 |
| iPhone — Face ID large | 1284×2778, 1242×2688 | Legacy |
| iPhone — Home button large | 1242×2208 | Legacy |
| iPad 13" | **2064×2752** or **2048×2732** | Required only if iPadOS is supported |
| iPad 11" | 1488×2266, 1512×2316, 1668×2420, 1668×2388, 1640×2360 | |
| iPad 12.9" | 2048×2732 | |
| **iPhone Duo** | **outer 1398×2034 · inner 2007×2853** | Required from **April 2027** for iOS 27.1 SDK+ builds |

> Many third-party guides still quote 6.5"/1242×2688 or claim 1320×2868 is *required*.
> The currently required class is **Dynamic Island medium**. Treat 1320×2868 as the
> largest accepted, not the requirement.

### Policy

**Guideline 2.3.3** (paraphrased): screenshots must show the app in use — not merely title
art, a login page, or a splash screen. **They may include text and image overlays.**

This means captioned marketing art is explicitly legal. The risk is not text; it is
screenshots that do not show real UI. **Never synthesise app UI.**

Enforcement is live: 2026 rejections cite *"The screenshots do not show the actual app in
use in the majority of the screenshots."*

### Product Page Optimization (PPO)

| | Rule |
|---|---|
| Treatments | **3 + original** |
| Testable | Icon, screenshots, app previews |
| Not testable | Name, subtitle, description, keywords, price |
| Concurrency | One test at a time |
| Duration | Max 90 days; no edits after launch; cannot restart |
| Icon constraint | Alternate icon must already exist in the binary |
| Custom product pages | Not supported for PPO testing |

---

## 2. Google Play

| Asset | Rule |
|---|---|
| Phone screenshots | **2–8**, PNG or JPEG, **≤8 MB** each, each side **320–3840 px**, max long:short ratio **2.3:1** |
| Tablets / large screens / Chromebook | **minimum 4** screenshots, 1080–7680 px |
| Foldables | **3–8**, 960–3840 px; require **1:1 inner, 4:3 landscape, 10:16 folded** |
| Wear OS | 1:1, min 384×384; **no device frames, no text, no backgrounds** |
| Android XR | 4–8, 8:5, recommended 3840×2400 |
| **Feature graphic** | **Required.** JPEG or 24-bit PNG (**no alpha**), **1024×500** |
| App icon | 512×512, 32-bit PNG **with** alpha, ≤1024 KB |
| Short description | 80 characters |
| "Highly recommended" | ≥4 screenshots at ≥1080 px (1080×1920 or 1920×1080) for recommendation eligibility |

### Creative policy

- Taglines must occupy **≤ ~20% of the image area**.
- Banned: `#1`, `Best`, `Top`, `Free`, `Download now`, rankings, competitor names, price
  claims, "Free" when IAP exists.
- **Device imagery is discouraged** — the opposite of Apple.
- Must show the real in-app experience.
- **The first 3 screenshots are prioritised** in the listing UI.
- Alt text recommended.

### Store listing experiments

| | Rule |
|---|---|
| Variants | **2 + current listing** (older guides wrongly say 3) |
| Testable | Icon, feature graphic, screenshots; descriptions only in localised experiments |
| Not testable | App name |
| Concurrency | 1 default-graphics experiment **or** up to 5 localised |
| Duration | Min ~1 week recommended; auto-stops at 6 months |
| Custom store listings | Experiments supported here |

> Play's foldable triple-requirement (1:1 + 4:3 + 10:16) triples the asset count. Budget
> for it.

---

## 3. The divergence table (the product's core differentiator)

| | Apple | Google Play |
|---|---|---|
| Device frame | Expected | **Discouraged** |
| Caption density | High is fine | **≤20% of area** |
| Superlatives | Tolerated | **Banned** |
| Extra asset | — | Feature graphic 1024×500 |
| Count | 1–10 | 2–8 (tablets ≥4) |

**Therefore:** one design, two export profiles. See `05-render-engine.md §6`.

---

## 4. Compliance traps to automate

1. PNG with alpha → instant Apple rejection.
2. Wrong aspect ratio on Play (e.g. an iPad-shaped export used as a phone screenshot).
3. Device frames on Play phone shots.
4. Ranking/price claims in Play captions.
5. Text exceeding ~20% of image area on Play.
6. Splash / login / title-art-only screenshots (Apple 2.3.3).
7. Declaring tablet support with fewer than 4 tablet screenshots.
8. Output dimensions that do not exactly match a declared class.

Every one of these must be impossible to produce or caught by the validator before
download.

---

## 5. Implementation shape

```ts
// src/core/specs/types.ts
export type Store = "apple" | "play";

export interface SizeSpec {
  id: string;              // "apple.iphone.di-medium"
  store: Store;
  deviceClass: string;     // "iPhone Dynamic Island (medium)"
  label: string;           // human label for UI
  width: number;
  height: number;
  required?: boolean;      // must be produced for a valid set
  note?: string;
}

export interface StoreRules {
  minCount: number;
  maxCount: number;
  maxBytes?: number;
  minSide?: number;
  maxSide?: number;
  maxAspect?: number;      // long:short
  allowAlpha: boolean;
  featuredAsset?: SizeSpec; // Play 1024x500
  lastVerified: string;    // ISO date
}
```

`src/core/specs/apple.ts` and `play.ts` export `SizeSpec[]` + `StoreRules`.
A single `validateSet()` in `src/core/specs/validate.ts` checks a rendered set against
these rules and returns structured errors — this powers both the UI warning and the
standalone free "will this be rejected?" tool.
