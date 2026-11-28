# 05 — Render engine specification

> Everything here runs in the browser on `OffscreenCanvas`. No exceptions.

---

## 1. Surface creation and export

```ts
// src/core/render/canvas.ts

export function createSurface(width: number, height: number): {
  ctx: OffscreenCanvasRenderingContext2D;
  canvas: OffscreenCanvas;
} {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d", {
    alpha: false,            // forces opaque backing store
    colorSpace: "srgb",
    willReadFrequently: false,
  })!;
  return { ctx, canvas };
}

export async function exportPng(canvas: OffscreenCanvas): Promise<Blob> {
  const blob = await canvas.convertToBlob({ type: "image/png" });
  await assertOpaqueAndExact(canvas, blob);
  return blob;
}
```

**Hard rules**

1. `canvas.width/height` equal the target store size exactly. Never resize afterwards.
2. `alpha: false` **and** a full-canvas background fill before anything else. Apple
   rejects PNGs with an alpha channel.
3. `colorSpace: "srgb"`. Never P3.
4. Never `drawImage` a canvas into another canvas of a different size.
5. Release references after export (`canvas.width = 0`) so mobile Safari frees memory.

**Post-export assertions** (throw, don't warn):

```ts
async function assertOpaqueAndExact(canvas: OffscreenCanvas, blob: Blob) {
  if (canvas.width !== expectedW || canvas.height !== expectedH) throw new Error("size drift");
  // decode and sample corners + 200 random pixels for alpha !== 255
}
```

Decode via `createImageBitmap(blob)` → draw to a 1×1 probe… simpler and sufficient: after
`alpha:false` the canvas has no alpha channel, so assert the PNG header colour type is 2
(RGB) or 6-with-opaque. Read the IHDR byte at offset 25. Cheap and exact.

---

## 2. Draw order (fixed, do not reorder)

```
1. background        (solid | mesh gradient | grain | blurred app shot)
2. ambient layer     (soft radial light, vignette, glow behind device)
3. device frame      (shadow → shell → screen clip → screenshot → screen highlight)
4. caption block     (eyebrow?, headline, subhead)
5. accents           (underline, pill, badge, feature bullets)
6. branding          (app icon, optional wordmark)
7. grain/scanline    (optional, 3–6% opacity overlay for premium texture)
```

---

## 3. Text engine

Canvas has no wrapping. Implement it once, correctly.

```ts
// src/core/render/text.ts
export interface TextBox { x: number; y: number; w: number; h: number; }
export interface TextStyle {
  fontFamily: string; fontWeight: number; fontSize: number;
  lineHeight: number;          // multiplier
  letterSpacing?: number;      // px
  align?: "left" | "center" | "right";
  maxLines?: number;
  textWrap?: "balance" | "normal";
}

export function wrapText(ctx, text, style, maxWidth): string[];
export function measureBlock(ctx, lines, style): { w: number; h: number };
/** Binary-search font size so the wrapped block fits the box. */
export function fitText(ctx, text, style, box: TextBox, min = 20, max = 160): { fontSize: number; lines: string[] };
```

**Fitting algorithm**

```
lo = min, hi = max, best = min
while lo <= hi:
  mid = (lo + hi) >> 1
  set fontSize = mid
  lines = wrapText(text, maxWidth = box.w)
  if lines.length <= maxLines and measureBlock(lines).h <= box.h:
     best = mid; lo = mid + 1
  else: hi = mid - 1
apply best
if still overflowing at min: truncate with ellipsis and flag a validation warning
```

**Optical corrections** (these are what separate premium from amateur):

- `letterSpacing = -0.02em` at sizes above ~72 px; `+0.01em` below 24 px.
- `lineHeight` 1.02–1.08 for display headlines, 1.35–1.5 for subheads.
- `textWrap: "balance"` — prefer balanced line lengths when there is more than one line
  (greedy wrap, then redistribute words to minimise length variance).
- No widows: never leave a single short word on the last line; drop it to the previous
  line or reduce size by one step.
- Centre alignment only for ≤2 line headlines; left-align longer copy.

**Locale rules**

- German/Finnish expand up to ~30% — allow `maxLines + 1` and a 0.9× size floor.
- Arabic/Hebrew: `ctx.direction = "rtl"` and `ctx.textAlign = "right"`; Canvas performs
  correct shaping via the browser, unlike Satori.
- Japanese/Korean/Chinese: allow line breaks between any characters (no word boundaries);
  CJK does not need spacing corrections.

---

## 4. Device frames

**Legal rule:** generic, self-designed shells only. See `01-decisions.md §D10`.

Frame asset format: a PNG in `public/frames/` with a **transparent screen area** plus a
`frame.json` describing geometry:

```json
{
  "id": "generic-iphone-3cam",
  "screen": { "x": 42, "y": 42, "w": 1116, "h": 2436, "radius": 108 },
  "shell":  { "w": 1200, "h": 2520, "radius": 150 },
  "notch":  "pill",
  "shadow": { "blur": 80, "y": 40, "opacity": 0.22 }
}
```

Drawing:

```ts
function drawDevice(ctx, frame, screenshotBitmap, opts) {
  // 1. shadow
  ctx.save();
  ctx.shadowColor = `rgba(0,0,0,${frame.shadow.opacity})`;
  ctx.shadowBlur = frame.shadow.blur;
  ctx.shadowOffsetY = frame.shadow.y;
  roundRect(ctx, x, y, w, h, r); ctx.fillStyle = "#000"; ctx.fill();
  ctx.restore();

  // 2. screenshot into a rounded clip
  ctx.save();
  roundRect(ctx, sx, sy, sw, sh, screenRadius);
  ctx.clip();
  drawCover(ctx, screenshotBitmap, sx, sy, sw, sh);  // object-fit: cover, top-anchored
  // screen glass highlight
  linearGradient overlay at 8% white, top-left → transparent
  ctx.restore();

  // 3. shell on top
  ctx.drawImage(shellBitmap, x, y, w, h);
}
```

**Screenshot fitting:** the raw capture's aspect rarely matches the frame's screen aspect.
Use `cover`, anchored **top** — the status bar is already cropped, so top-anchoring keeps
the important header content and crops the bottom. Never letterbox inside a frame; a black
bar instantly reads as amateur.

**Corner radii matter.** Store screenshots are viewed at ~120 px wide thumbnails; a frame
with the wrong radius or a visible hard corner looks broken. Keep radii as data.

---

## 5. Backgrounds

Four generators, all code, all deterministic from a seed:

| Type | Implementation |
|---|---|
| `solid` | Flat brand colour |
| `mesh` | 3–5 radial gradients in brand-adjacent hues, composited with `globalCompositeOperation = "lighter"`, then a slight `blur` pass |
| `grain` | Value-noise tile (seeded PRNG) at 3–6% opacity over the mesh — this is what removes the "cheap gradient" look |
| `blurApp` | The screenshot itself scaled to fill and blurred at `ctx.filter = "blur(60px)"`, then darkened 20% — makes the set feel branded |
| `photo` | Reserved; not in v1 |

All generators take `(ctx, w, h, palette, seed)`. Same seed + palette ⇒ byte-identical
output, which is required for golden tests.

---

## 6. Store profiles

One template, two profiles.

| | `ios` | `play` |
|---|---|---|
| Device frame | drawn | **omitted** — screenshot shown as a rounded flat crop, or full-bleed |
| Caption area budget | up to ~45% of canvas | **≤20% of canvas area** |
| Max headline chars | 34 | 26 |
| Subheadline | allowed | usually omitted |
| Superlatives | allowed but discouraged | **blocked by the linter** |
| Background | full art direction | simpler, high contrast |
| Extra output | — | feature graphic 1024×500 |

The template contract exposes `profile: "ios" | "play" | "both"` so the renderer can branch
in one place, not per template.

---

## 7. Size matrix

For each project, produce (configurable):

**Apple**
- 1320×2868 (primary, largest)
- 1179×2556 (required medium)
- 2064×2752 (iPad 13", only if the user opts in)
- 1398×2034 + 2007×2853 (Duo, only if opted in)

**Play**
- 1080×1920 phone
- 1920×1080 phone landscape (optional)
- 1024×500 feature graphic (always)
- 2560×1600 10" tablet (only if opted in)

Default first-run set: **1320×2868 × 5** and **1080×1920 × 5** + feature graphic.
Everything else is opt-in so the first result feels instant.

Render one size at a time, sequentially, yielding to the event loop between each so the UI
stays responsive and memory stays flat.

---

## 8. Determinism requirements (needed for tests and for trust)

- Seeded PRNG only (`mulberry32`). No `Math.random()` anywhere in render code.
- No `Date.now()` in render code.
- Fonts loaded explicitly via `FontFace` + `document.fonts.load()` **before** the first
  render; render throws if the font is not ready.
- Bundled fonts (self-hosted). Never rely on a system font.
- Golden test: hash the PNG bytes for a fixture project. A hash change without an
  intentional template change is a bug.
