# 06 — Analyzer specification

> The analyzer is the actual IP. It runs in the browser, in under a second, with no network.
> It is what makes ordering and captioning feel intelligent without AI.

---

## 1. Contract

```ts
// src/core/schema/analysis.ts
export interface ScreenAnalysis {
  id: string;
  width: number; height: number;
  cropped: { top: number; bottom: number };      // pixels removed
  quality: {
    hasKeyboard: boolean;
    isEmpty: boolean;            // empty state / "0 items"
    hasError: boolean;           // red-dominant alert region
    hasDebugBanner: boolean;
    hasSystemDialog: boolean;
    hasToast: boolean;
    hasPII: boolean;             // email / phone / long number patterns
    isSplashOrLogin: boolean;
    textHeavy: boolean;          // >60% of area is text-like edges
    luminance: number;            // 0..1 mean
    contrast: number;            // std dev
  };
  palette: string[];             // 5 hex, sorted by dominance
  isDark: boolean;
  richness: number;              // 0..1 visual density score
  hash: string;                  // perceptual hash (dHash 64-bit hex)
  descriptors: ScreenDescriptor; // what AI sees
  score: number;                 // ranking score
  slot: number | null;           // assigned 1..N
  reasons: string[];             // human-readable explanation, shown in UI
}

export interface ScreenDescriptor {
  kind: "list" | "chart" | "map" | "camera" | "form" | "detail" | "settings"
      | "paywall" | "onboarding" | "calendar" | "player" | "chat" | "unknown";
  hasChart: boolean;
  hasMap: boolean;
  hasPhoto: boolean;
  hasNumbers: boolean;         // large numeric KPIs
  rowCount: number;            // approximate list rows
  dominantTone: "light" | "dark" | "colourful" | "monochrome";
  focal: "top" | "middle" | "bottom";
  summary: string;             // one generated line, e.g. "chart, 3 KPI cards, dark"
}
```

---

## 2. Chrome cropping

Per-source-device insets, chosen by aspect ratio, refined by edge detection.

```
iOS 1179×2556 : top 132, bottom 102   (status bar, home indicator)
iOS 1320×2868 : top 148, bottom 114
Android 1080×2400 : top 96, bottom 48
```

Refinement: after applying the nominal inset, walk down from the nominal top edge and stop
at the first row whose row-variance exceeds a threshold — that is the first content row.
Clamp to ±40 px of nominal so a dark app doesn't crop into the UI.

**Never** leave a carrier name, clock, or battery icon in the output. It is the fastest
way to look unpolished, and several competitors ship it.

---

## 3. Quality gates (heuristic detection)

All operate on a downscaled 256-wide luminance copy — cheap and stable.

| Gate | Signal |
|---|---|
| `hasKeyboard` | Bottom 30% region contains ≥3 horizontal bands of high-contrast repeating small glyphs with regular vertical pitch ~ (h/12). Fallback: a large uniform light area with a grid. |
| `isEmpty` | Centre 60% region: edge density < 4% and colour variance < 0.03, plus a short centred text block. |
| `hasError` | ≥8% of pixels within hue 350–15° and saturation > 0.55 in a contiguous region. |
| `hasDebugBanner` | A saturated full-width strip in the top 12% with high-contrast small text. |
| `hasSystemDialog` | A centred rounded rectangle with a flat, high-contrast scrim behind it covering >35% of the canvas. |
| `hasToast` | A short pill near the bottom third, elevated, with a shadow. |
| `hasPII` | Reserved: requires OCR. v1 sets `false` and relies on `hasKeyboard`/`isEmpty` + a user-facing warning. |
| `isSplashOrLogin` | <2 distinct colour regions AND (<5% edge density OR a centred logo cluster) — a logo on white. |
| `textHeavy` | Edge density > 55% with low colour variance. |

Thresholds live in one exported const object so they can be tuned against a fixture set
without touching logic.

---

## 4. Palette extraction

```
1. Downscale to 64px wide.
2. Quantise to 5 bits/channel.
3. Build a histogram; discard near-white (>0.94 luminance) and near-black (<0.06)
   unless they exceed 40% of pixels (dark apps).
4. k-means (k=5), 8 iterations, seeded by the top histogram buckets.
5. Merge clusters with ΔE < 8; return hex sorted by cluster size.
6. Derive: isDark (mean luminance < 0.4), accent (most saturated remaining colour).
```

The accent colour drives template selection and is what makes output look like it belongs
to the app rather than a stock template.

---

## 5. Perceptual hash + dedupe

dHash: greyscale → 9×8 → compare adjacent pixels → 64-bit string. Hamming distance < 6
means "same screen" (e.g. two variants of the same list). Drop the lower-scoring duplicate.

This is also the cache key for AI copy: `hash(appMeta + screenHashes + tone)`.

---

## 6. Ranking and slot assignment

```ts
score =
    0.30 * uniqueness        // 1 - normalised min Hamming distance to other screens
  + 0.25 * richness          // edge density + colour variety, mapped 0..1
  + 0.20 * heroReadiness     // hasChart || hasMap || hasPhoto || hasNumbers || focal
  + 0.15 * flowPosition      // earlier in the upload order scores higher
  - 0.25 * artifacts         // any quality gate triggered
  - 0.10 * textHeavy
```

**Hard exclusions** (never placed, regardless of score):
`hasKeyboard`, `hasSystemDialog`, `hasError`, `hasDebugBanner`, `hasToast`,
`isSplashOrLogin`, `isEmpty` unless fewer than 3 screens total.

**Slot semantics** (this is what makes the set look professionally art-directed):

| Slot | Job |
|---|---|
| 1 | "What is this app" — strongest hero, biggest claim, brand moment |
| 2 | The core loop |
| 3–5 | The differentiators, one feature per frame |
| 6+ | Secondary features, platforms, integrations |

Additional rule: **slot 1 must not be the same `kind` as slot 2** (two lists back to back
is the classic amateur tell).

---

## 7. Explainability

Every decision emits a reason string. The UI shows it under each thumbnail:

- "Chosen first: chart + 3 KPIs, most unique screen, 94% richness."
- "Skipped: keyboard open (bottom 34% is a keypad)."
- "Skipped: duplicate of screenshot 2."
- "Skipped: empty state — no data visible."

This is the trust mechanism. Automated ordering that cannot explain itself feels random
and gets overridden, which destroys the product's value.

---

## 8. Performance budget

| Step | Budget |
|---|---|
| decode + downscale 8 screenshots | < 250 ms |
| gates + palette + hash | < 200 ms |
| rank + assign | < 10 ms |
| **total** | **< 500 ms for 8 screens** |

Use `createImageBitmap` with `resizeWidth` to decode directly at the analysis size. Never
decode a 1320×2868 image at full resolution for analysis.
