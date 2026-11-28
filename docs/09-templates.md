# 09 — Template library (12 templates)

> Functionality first: these are defined structurally. Typography, exact spacing and colour
> values are design-phase work; the **slot contract** and **axis values** are what matter now.

---

## 1. Template interface

```ts
// src/core/schema/template.ts
export interface TemplateMeta {
  id: string;                       // "minimal-01"
  name: string;                     // "Air"
  family: StyleFamily;              // minimal | bold | editorial | playful | dark
  typography: TypographyClass;      // geometric | grotesk | serif | rounded
  colour: ColourTreatment;          // monochrome | accent | duotone | full
  background: BackgroundKind;       // solid | mesh | blurApp | grain
  density: Density;                 // hero | caption | collage
  device: DevicePresentation;       // straight | tilt3d | floating | flat
  profiles: Profile[];              // ["ios"] | ["ios","play"]
  paletteAffinity(p: string[]): number;  // 0..1
  slots: SlotSpec[];                // ordered content slots
  draw(ctx: Ctx, spec: RenderSpec): void;
}

export interface SlotSpec {
  key: "headline" | "subhead" | "eyebrow" | "badge" | "screenshot" | "icon";
  box: { x: number; y: number; w: number; h: number };  // in 1320×2868 design space
  maxChars?: number;
  maxLines?: number;
  fontRole?: "display" | "text";
}
```

**Design space:** every template is authored in a **1320×2868** coordinate space. Other
sizes are produced by a single uniform scale factor, so a template never needs per-size
layout code. For non-9:16 targets (iPad 2064×2752, feature graphic 1024×500) the template
declares a layout variant.

---

## 2. The 12

| # | Name | Family | Type | Colour | Background | Density | Device | Profiles |
|---|---|---|---|---|---|---|---|---|
| 1 | Air | minimal | grotesk | monochrome | solid | hero | straight | ios, play |
| 2 | Paper | minimal | grotesk | accent | grain | caption | floating | ios |
| 3 | Signal | bold | geometric | accent | mesh | hero | straight | ios, play |
| 4 | Slate | bold | geometric | duotone | solid | hero | tilt3d | ios |
| 5 | Column | editorial | serif | monochrome | solid | caption | straight | ios |
| 6 | Spread | editorial | serif | accent | grain | caption | floating | ios |
| 7 | Pop | playful | rounded | full | mesh | hero | tilt3d | ios |
| 8 | Bubble | playful | rounded | full | solid | collage | floating | ios, play |
| 9 | Vault | dark | grotesk | duotone | mesh | hero | straight | ios, play |
| 10 | Nightfall | dark | grotesk | accent | blurApp | hero | floating | ios |
| 11 | Grid | minimal | grotesk | accent | mesh | collage | flat | play |
| 12 | Direct | bold | grotesk | monochrome | solid | hero | flat | play |

Coverage check:
- 5 style families ✓
- All 4 device presentations ✓
- All 4 background kinds ✓
- 3 density modes ✓
- 4 Play-only-safe templates (no bezel, low text area) ✓

---

## 3. Why only 12

AppScreens ships 200+ templates and 1,200 layouts and users still produce mediocre output.
Premium perception is driven by type discipline, restraint and consistent art direction —
not variety. A small library also makes taste aggregation meaningful (which of 12 wins, per
category) and makes golden-image testing tractable.

**Success criterion for the library:** after ~5,000 sessions, 6 of the 12 should account for
~90% of picks. Delete the other 6 and replace them with better ones.

---

## 4. Text budgets

| Profile | `headline` | `subhead` | Text area of canvas |
|---|---|---|---|
| ios | ≤34 chars, ≤2 lines | ≤60 chars, ≤2 lines | up to ~45% |
| play | ≤26 chars, ≤2 lines | usually absent | **≤20%** |

Play templates (`11`, `12`, and the `play` variants of `1`, `3`, `9`) must be authored so
that caption bounding boxes occupy ≤20% of the canvas area **by construction** — enforced by
a unit test that sums the caption slot areas.

---

## 5. Design tokens (defined now, values later)

Templates reference tokens, not raw values, so a design pass updates all 12 at once:

```ts
export interface Theme {
  bg: string | BackgroundSpec;
  fg: string;            // primary text
  muted: string;         // subhead
  accent: string;
  surface: string;       // cards, pills
  radius: { device: number; card: number; pill: number };
  type: { display: FontRef; text: FontRef; sizes: { eyebrow; h1; h2; sub } };
  spacing: (n: number) => number;   // 8px base scale
  shadow: (level: 1 | 2 | 3) => ShadowSpec;
}
```

A template declares a `theme(ctx, palette, vibe)` function that derives tokens from the app's
extracted palette. That is what makes output look on-brand without user input.

---

## 6. Device frame requirement per template

| Device presentation | Frame needed | Notes |
|---|---|---|
| `straight` | yes, generic | most common |
| `floating` | yes, generic + larger shadow, slight rotation 0° | reads as premium |
| `tilt3d` | yes | fake perspective via scale/skew transform, not real 3D |
| `flat` | **none** | crop to rounded rect — required for Play-safe templates |

`tilt3d` is a 2D approximation: `ctx.transform(1, 0, -0.14, 0.94, x, y)` plus a proportional
height scale. Real 3D is out of scope.
