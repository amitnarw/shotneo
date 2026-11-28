# 08 — Taste calibration

> The feature that turns "a template gallery" into "your app, in the style you want."
> Only possible because rendering is free and client-side.

---

## 1. Why it works

Competitors show **empty templates with demo content**. The user cannot picture their app
inside. Showing *their own screenshot* in six styles removes that gap entirely.

It also produces a durable signal: which styles actually get chosen, per category and
region. Competitors with 200 templates cannot learn this, because nobody records which of
their 1,200 layouts was used.

---

## 2. Flow

### Default behaviour: instant result, then calibrate

1. User uploads screenshots.
2. Analyzer runs.
3. **Generate the default set immediately** (best-guess from palette + category). The user
   already has a result — nobody bounces waiting.
4. Below it: "Want to see 6 other looks?" → opens calibration.
5. 4 rounds of "pick one of three," then a final full-set comparison.

Rationale: the "instant result" crowd is served, and calibration is opt-in but high-intent.

### Rounds

| Round | Axis | Options |
|---|---|---|
| 1 | **Style family** | Minimal · Bold-type · Editorial · Playful · Dark-premium |
| 2 | **Device presentation** | Framed straight · Tilted 3D · Floating shadow · Flat crop (no frame) |
| 3 | **Background** | Flat brand colour · Mesh gradient · Blurred app · Grain texture |
| 4 | **Density + type** | One big hero · Caption-heavy · Multi-device collage |
| 5 | **Full set comparison** | The two highest-scoring complete sets, at thumbnail size |

Each card shows **slot 1 of the user's own set**, rendered in that style at ~320 px wide.
~14 tiny renders for the whole flow. Then the final set is 30–48 full renders. All free.

---

## 3. Taste vector

```ts
// src/core/schema/taste.ts
export interface TasteVector {
  styleFamily: "minimal" | "bold" | "editorial" | "playful" | "dark";
  devicePresentation: "straight" | "tilt3d" | "floating" | "flat";
  background: "solid" | "mesh" | "blurApp" | "grain";
  density: "hero" | "caption" | "collage";
  typographyClass: "geometric" | "grotesk" | "serif" | "rounded";
  colourTreatment: "monochrome" | "accent" | "duotone" | "full";
  tone: "bold" | "warm" | "technical" | "playful";   // fed to copy
  confidence: number;   // 0..1, grows with rounds completed
}
```

Persisted in `localStorage` under `shotwright.taste`. Not synced. Exported inside the
project file so it survives a device switch.

### How picks map to the vector

- **Round 1 pick** sets `styleFamily` and partially sets `typographyClass` + `colourTreatment`
  (templates declare their own values, so picking a style implies the rest).
- **Rounds 2–4** override individual axes.
- **Confidence** = rounds completed / 4. Below 0.5, the UI still offers calibration;
  above 0.75, calibration hides behind a small "change style" control.

### How the vector is used

1. **Pre-sorts** the template gallery so the user's style is first.
2. **Sets `tone`** for phrase selection and for the Copilot prompt.
3. **Locks the set style** — all slots use one template family; only layout variants within
   that family may differ per slot.
4. **Sets `colourTreatment` and `typographyClass`**, which flow into the project's default
   `TypeStyle`/`ColourStyle`. Panels may still carry their own `PanelStyleOverride`; those
   overrides are persisted in the project file and survive reload (see
   `docs/07-copy-and-ai.md §7`). The taste vector sets the default, never per-panel
   overrides.
5. **Optional default for future projects** on the same device.

### What the vector does not decide

- **Panel set shape.** The vector picks a *style*, not which panels appear or in what
  order. The default set shape (e.g. statement → stat → app → proof → cta, six panels) is
  a template-level default and is still open — see OQ16.
- **Stat / proof content.** `stat.value`/`label` and `proof.quote`/`source` are
  user-typed only; the vector never seeds them (D13: never invent stats).

---

## 4. Guardrails (each of these prevents a specific failure)

| Guardrail | Failure it prevents |
|---|---|
| **Pick per set, never per screenshot** | Mixing six styles → amateur output. Store listings are judged as a whole. |
| **Only vary legible axes** | A 2 px radius difference makes the user feel stupid and quit. Every card must differ obviously at 320 px. |
| **Max 3 options per round** | Beyond 3, pairwise preference data degrades and fatigue rises. |
| **Always offer "Neither"** | Forced choice produces noise. "Neither" → explore a different quadrant. |
| **Always offer "Surprise me"** | Picks the highest-scoring untried style; keeps the flow to one tap for the impatient. |
| **Never show two near-identical cards** | Guarantee a minimum visual distance (palette ΔE + layout difference) between cards in a round. |
| **Cap at 5 rounds** | Beyond that, abandonment exceeds the information gained. |

---

## 5. Aggregation (the compounding asset)

Because there is no backend, aggregate data must be collected **anonymously and minimally**,
and only if privacy-respecting analytics are adopted:

```
event: "taste_pick"
payload: { round, chosenTemplateId, category, locale, optional: rejectedIds }
```

No images, no app names, no identifiers. Stored in PostHog or a tiny Worker endpoint.

What it buys:
- Which templates win per category (Health → Editorial, Finance → Dark-premium, etc.).
- Which templates nobody ever picks → **delete them**. A 12-template library should shrink
  to the 6 that win.
- Default first-guess quality for new users (cold start), by category.

**This is the only part of the product that improves with usage.** It is worth instrumenting
from day one.

---

## 6. Cold start

For a first-time user with no taste vector:

```
palette = analyzer.palette
candidates = templates.filter(t => t.paletteAffinity(palette) > threshold)
           .sort(by affinity + categoryPrior)
           .slice(0, 3)
```

`categoryPrior` starts as a uniform distribution and is replaced by the aggregated data once
available.

---

## 7. Explicit non-goal

**Taste ≠ conversion.** What a user *likes* and what *converts* diverge — the documented
+61% win came from **reordering**, not from prettier design.

Therefore:
- Taste drives **preference, adoption and confidence**.
- Ordering and copy stay driven by **evidence** (slots 1–3 carry the decision; outcome-first
  4-word headlines).
- Never let "the user liked this style" override "slot 1 must state the outcome."

Do not market taste calibration as a conversion optimisation. It is a personalisation and
onboarding feature.
