# 09 — Template library (22 templates)

> Functionality first: these are defined structurally. Typography, exact spacing and colour
> values are design-phase work; the **slot contract** and **axis values** are what matter now.
> The count grew from 12 to 22 across P8–P10; the compatibility rules below did not change.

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
  profiles: Profile[];              // ["ios"] | ["ios","play"] | ["play"]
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

## 2. The 22

| # | Name | id | Family | Type | Colour | Background | Density | Device | Profiles |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Air | `minimal-01` | minimal | grotesk | accent | solid | hero | straight | ios, play |
| 2 | Pulse | `bold-01` | bold | geometric | full | solid | hero | tilt3d | ios, play |
| 3 | Masthead | `editorial-01` | editorial | serif | duotone | solid | caption | flat | ios, play |
| 4 | Afterglow | `dark-01` | dark | grotesk | accent | mesh | hero | floating | ios, play |
| 5 | Signal | `signal-01` | bold | geometric | accent | mesh | hero | straight | ios, play |
| 6 | Vault | `vault-01` | dark | grotesk | duotone | mesh | hero | straight | ios, play |
| 7 | Paper | `paper-01` | minimal | grotesk | accent | grain | caption | floating | ios |
| 8 | Spread | `spread-01` | editorial | serif | accent | grain | caption | floating | ios |
| 9 | Pop | `pop-01` | playful | rounded | full | mesh | hero | tilt3d | ios |
| 10 | Bubble | `bubble-01` | playful | rounded | full | solid | collage | floating | ios, play |
| 11 | Grid | `grid-01` | minimal | grotesk | accent | mesh | collage | flat | play |
| 12 | Direct | `direct-01` | bold | grotesk | monochrome | solid | hero | flat | play |
| 13 | Full bleed | `photo-01` | editorial | grotesk | full | mesh | hero | tilt3d | ios, play |
| 14 | Cutout | `cutout-01` | playful | geometric | accent | solid | hero | tilt3d | ios, play |
| 15 | Tint | `tint-01` | bold | grotesk | full | mesh | hero | tilt3d | ios, play |
| 16 | Sticker | `sticker-01` | playful | rounded | accent | solid | hero | straight | ios, play |
| 17 | Mono | `mono-01` | editorial | serif | monochrome | grain | hero | straight | ios, play |
| 18 | Collage | `collage-01` | playful | geometric | full | mesh | collage | tilt3d | ios, play |
| 19 | Cards | `cards-01` | minimal | grotesk | duotone | solid | collage | flat | ios, play |
| 20 | Split | `split-01` | editorial | grotesk | full | mesh | hero | tilt3d | ios, play |
| 21 | Burst | `burst-01` | bold | geometric | accent | mesh | hero | tilt3d | ios, play |
| 22 | Panorama | `panorama-01` | editorial | grotesk | full | mesh | hero | tilt3d | ios, play |

The first twelve keep their original gallery order. `photo-01` and `cutout-01` appended after
P8, then `tint-01`/`sticker-01`/`mono-01` after P9, then `collage-01`/`cards-01`/`split-01`/
`burst-01`/`panorama-01` after P10. `MEDIA_TEMPLATE_IDS` in `registry.ts` is the single list
used for that ordering, so a new template cannot silently reshuffle the familiar twelve.

Coverage check: all 5 style families; all 4 device presentations; all 4 legacy background
kinds plus the P2 catalog; 3 density modes; and every template with `play` in its profile is
covered by the Play 20% text-area test (`tests/captions.test.ts`).

---

## 3. Media and decoration capabilities

These are per panel (17 P8) unless noted as set-level (P10). They are layered onto the
existing composition, so a project that never turns them on renders exactly as before.

### Photo backdrop
- One project-level asset library, reusable across panels; 20 assets, 12 MB per file,
  2048 px on the long edge. Photos become JPEG; cutouts stay transparent PNG.
- Controls: cover/contain, scale 0.5–3×, offsets ±0.5, rotation ±15°, opacity 10–100%,
  blur 0–40 design px, duotone (shadow/highlight hex), bottom scrim 0–70%.
- The first upload asks for a one-line rights confirmation. That acknowledgement lives in
  localStorage, never in the project file.

### Cutout
- Transparent PNG of a person, product or mascot. No automatic background removal.
- Placement `behind` (default) or `front` of the device, anchor left/centre/right,
  width 20–120% of the canvas, vertical offset, horizontal flip, ±20° rotation and an
  optional soft shadow.

### Type treatment (`textFx`)
- Applies to the panel's **primary display text** only.
- Per-line highlight slab (never one rectangle behind a wrapped block), outline with width
  1–12 design px, a two-stop gradient constrained to one hue family, emphasis of one
  case-insensitive substring, and headline rotation ±15°.
- Colours are opaque hex or inherited from the theme; each treatment is independent.

### Stickers
- 24 built-in vector glyphs (star, sparkle, heart, arrow, burst, check and so on).
- Per sticker: position 0–1, size 3–40% of canvas width, rotation ±180°, colour, and an
  optional paper outline plus shadow. A panel carries at most 8.

### Proof badge
- Four vector kinds: laurel, stars, ribbon, shield; positioned top-left, top-right or
  bottom-left; optional inverted marks for a dark ground.
- **Only user-typed values are drawn.** If either the value or the label is empty, the
  badge is hidden. The renderer never generates a rating, award or review.

### Seamless panorama (set-level)
- One wide photo is sliced across every panel in order. The nominal slice for panel *i* is
  exactly `[i/n, (i+1)/n]`; a 2% source overlap is drawn outside the canvas edge to hide
  resampling seams without shifting the composition.
- Turning seamless on does not overwrite per-panel backdrops; turning it off (or a missing
  asset) restores them. Each panel keeps its own type, stickers, badge and device.

---

## 4. Layer order

`renderOne()` in `src/core/render/set.ts` is the only compositor. From back to front:

1. **Template background or selected preset** — opaque fill always comes first. With no
   preset, `scene.ts` reproduces the template's pre-P7 background exactly.
2. **Panorama slice or panel backdrop photo** — a panorama slice wins when seamless is on
   and the asset decodes; otherwise the panel's own backdrop is drawn.
3. **Cutout, behind placement.**
4. **Template/panel art** — device shell, frame, shadows, decor; then the **sticker layer**
   (after the device, before type); then panel display text with **textFx**.
5. **Cutout, front placement.**
6. **Proof badge.**
7. **Logo** — always last, so it is never hidden by type or decoration.

The badge and logo sit above the panel; stickers never cover the headline by construction,
and a cutout in front is the only layer allowed over the device.

---

## 5. Why the library stayed finite

AppScreens ships 200+ templates and 1,200 layouts and users still produce mediocre output.
Premium perception is driven by type discipline, restraint and consistent art direction —
not variety. 22 is still small enough for taste aggregation to be meaningful and for golden
image tests to stay tractable.

**Success criterion:** after ~5,000 sessions, six templates should account for ~90% of
picks. Replace the tail rather than growing the library indefinitely.

---

## 6. Text budgets

| Profile | `headline` | `subhead` | Text area of canvas |
|---|---|---|---|
| ios | ≤34 chars, ≤2 lines | ≤60 chars, ≤2 lines | up to ~45% |
| play | ≤26 chars, ≤2 lines | usually absent | **≤20%** |

Every Play-capable template must be authored so caption bounding boxes occupy ≤20% of the
canvas area by construction — enforced by a unit test that sums the caption slot areas.

---

## 7. Design tokens (defined now, values later)

Templates reference tokens, not raw values, so a design pass updates all 22 at once:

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

## 8. Device frame requirement per template

| Device presentation | Frame needed | Notes |
|---|---|---|
| `straight` | yes, generic | most common |
| `floating` | yes, generic + larger shadow, slight rotation 0° | reads as premium |
| `tilt3d` | yes | fake perspective via scale/skew transform, not real 3D |
| `flat` | **none** | crop to rounded rect — required for Play-safe templates |

`tilt3d` is a 2D approximation: `ctx.transform(1, 0, -0.14, 0.94, x, y)` plus a proportional
height scale. Real 3D is out of scope.
