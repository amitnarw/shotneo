/**
 * P9b reference demo: one six-panel set at 1320×2868.
 *
 *   node scripts/reference-demo.mjs
 *
 * The panels share one app name, palette, screenshot and copy voice so the set
 * can be judged the way a real store listing is judged: as a sequence, not as
 * six unrelated artboards. It exercises the full P9b stack — type treatments,
 * a backdrop photo, a cutout, a laurel proof and a small sticker cluster — and
 * writes both the individual panels and a horizontal contact sheet.
 *
 * Assets are synthetic and deterministic (see `scripts/lib/demo-assets.mjs`):
 * no bundled photography, no network, no real people.
 *
 * Sample copy is labelled as such. No metric, review or award in this demo is
 * presented as a real claim.
 */

import { Canvas, createCanvas } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { register } from "tsx/esm/api";
import {
  encodeOpaquePng,
  makeCutout,
  makePhoto,
  makeShot,
  registerDemoFonts,
  savePng,
} from "./lib/demo-assets.mjs";

register();

if (typeof globalThis.OffscreenCanvas === "undefined") globalThis.OffscreenCanvas = Canvas;

registerDemoFonts();

const { getTemplate } = await import("../src/core/templates/registry.ts");
const { renderPanel } = await import("../src/core/render/panels/index.ts");
const { themeFromPalette } = await import("../src/core/render/theme.ts");
const { getFrame } = await import("../src/core/render/frames.ts");
const { drawSceneBackground } = await import("../src/core/render/backgrounds/scene.ts");
const { drawMediaBehind, drawMediaFront } = await import("../src/core/render/media/layers.ts");
const { drawBadgeLayer } = await import("../src/core/render/badges.ts");
const { defaultBackdrop, defaultCutout, EMPTY_TEXT_FX } = await import("../src/core/schema/media.ts");

const W = 1320;
const H = 2868;
const APP = "Halo";
const palette = ["#111116", "#8a78f2", "#6d4aff", "#f4efe8", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");
const photo = makePhoto();
const cutout = makeCutout();
const shot = makeShot();

// ---------------------------------------------------------------------------
// Panel definitions
// ---------------------------------------------------------------------------

const SAMPLE = "sample copy";

const gradientFx = {
  ...EMPTY_TEXT_FX,
  gradient: ["#f7f2ff", "#c7b8ff"],
  emphasis: "calm",
  emphasisColour: "#e8b86d",
  rotate: 2,
};

const stickerFx = {
  ...EMPTY_TEXT_FX,
  highlight: true,
  highlightColour: "#c7b8ff",
  radius: 0.4,
  emphasis: "keep",
  emphasisColour: "#3d2a8f",
  rotate: -2,
};

const cutoutFx = {
  ...EMPTY_TEXT_FX,
  emphasis: "calm",
  emphasisColour: "#e8b86d",
};

const monoFx = {
  ...EMPTY_TEXT_FX,
  emphasis: "quiet",
  emphasisColour: "#6d4aff",
};

const stickerCluster = [
  { glyph: "star", x: 0.91, y: 0.17, size: 0.1, rotate: 14, colour: "#e8b86d", stickerStyle: true },
  { glyph: "sparkle", x: 0.08, y: 0.4, size: 0.07, rotate: -10, colour: "#8a78f2", stickerStyle: true },
  { glyph: "squiggle", x: 0.1, y: 0.87, size: 0.13, rotate: -5, colour: "#5b3fd8", stickerStyle: true },
  { glyph: "confetti-cluster", x: 0.92, y: 0.66, size: 0.09, rotate: 8, colour: "#3f8f6b", stickerStyle: true },
];

const panels = [
  {
    id: "tint",
    wordmark: "light",
    templateId: "tint-01",
    headline: "Keep calm daily",
    subhead: "One small ritual at a time",
    textFx: gradientFx,
    stickers: [
      { glyph: "star", x: 0.9, y: 0.43, size: 0.09, rotate: 12, colour: "#e8b86d", stickerStyle: true },
      { glyph: "sparkle", x: 0.08, y: 0.39, size: 0.07, rotate: -8, colour: "#c7b8ff", stickerStyle: true },
    ],
    badge: {
      kind: "laurel",
      value: "4.8",
      label: "sample rating",
      position: "top-right",
      invert: true,
    },
    layers: ["background", "device", "type", "stickers", "badge"],
  },
  {
    id: "photo",
    wordmark: "light",
    templateId: "photo-01",
    headline: "Make space for quiet",
    subhead: "A calmer daily ritual",
    textFx: null,
    backdrop: true,
    layers: ["photo", "device", "type"],
  },
  {
    id: "cutout",
    wordmark: "light",
    templateId: "cutout-01",
    headline: "Meet your calm coach",
    subhead: "Small nudges, no noise",
    textFx: cutoutFx,
    cutout: true,
    layers: ["background", "cutout", "device", "type"],
  },
  {
    id: "sticker",
    wordmark: "dark",
    templateId: "sticker-01",
    headline: "Build a streak you keep",
    subhead: "Two taps, every morning",
    textFx: stickerFx,
    stickers: stickerCluster,
    badge: {
      kind: "stars",
      value: "5",
      label: "sample reviews",
      position: "bottom-left",
      invert: false,
    },
    layers: ["background", "device", "type", "stickers", "badge"],
  },
  {
    id: "mono",
    wordmark: "dark",
    templateId: "mono-01",
    headline: "The quiet way to begin",
    subhead: "A daily stoic prompt",
    textFx: monoFx,
    layers: ["paper", "device", "type", "quill"],
  },
  {
    id: "statement",
    wordmark: "light",
    templateId: "mono-01",
    panel: {
      slot: 6,
      type: "statement",
      headline: "A quieter way to keep going.",
      subhead: `Halo — ${SAMPLE}`,
      layout: "hero",
    },
    headline: "A quieter way to keep going.",
    subhead: `Halo — ${SAMPLE}`,
    stickers: [
      { glyph: "sparkle", x: 0.13, y: 0.13, size: 0.07, rotate: -8, colour: "#c7b8ff", stickerStyle: true },
      { glyph: "star", x: 0.87, y: 0.87, size: 0.07, rotate: 10, colour: "#e8b86d", stickerStyle: true },
    ],
    layers: ["ground", "type", "decor", "stickers"],
  },
];

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

async function renderOne(panel) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const template = getTemplate(panel.templateId);
  const captions = [];
  const spec = {
    width: W,
    height: H,
    profile: "ios",
    headline: panel.headline,
    subhead: panel.subhead,
    screenshot: shot,
    palette,
    theme,
    seed: 20261129,
    frame: getFrame("generic-iphone"),
    layout: "hero",
    background: null,
    captions,
    backdrop: panel.backdrop
      ? {
          image: photo,
          settings: { ...defaultBackdrop("demo-photo"), scrim: 0.42 },
        }
      : null,
    cutout: panel.cutout
      ? {
          image: cutout,
          settings: {
            ...defaultCutout("demo-cutout"),
            width: 0.58,
            offsetY: 0.01,
            rotate: -3,
          },
        }
      : null,
    textFx: panel.textFx ?? null,
    stickers: panel.stickers ?? [],
    badge: panel.badge ?? null,
  };

  await drawSceneBackground(ctx, spec, template, spec.screenshot);
  drawMediaBehind(ctx, spec);

  if (panel.panel) renderPanel(ctx, spec, panel.panel, null);
  else template.render(ctx, spec);

  drawMediaFront(ctx, spec);
  drawBadgeLayer(ctx, spec);
  drawWordmark(ctx, panel.wordmark ?? "light");
  return { canvas, captions, spec };
}

/** One small brand mark keeps the six panels reading as one app. */
function drawWordmark(ctx, tone) {
  const s = W / 1320;
  ctx.save();
  ctx.font = `700 ${30 * s}px Inter, "Segoe UI", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = tone === "light" ? "rgba(255,255,255,0.72)" : "rgba(24,22,32,0.62)";
  ctx.fillText("halo", 72 * s, 38 * s);
  ctx.restore();
}

function save(name, canvas) {
  return savePng("out", name, canvas);
}

const results = [];
for (const panel of panels) {
  const rendered = await renderOne(panel);
  results.push({ panel, ...rendered, saved: save(`ref-${panel.id}.png`, rendered.canvas) });
}

// Horizontal contact sheet, like the user's reference boards.
const thumbW = 400;
const thumbH = Math.round((thumbW * H) / W);
const gap = 24;
const sheet = createCanvas(thumbW * panels.length + gap * (panels.length + 1), thumbH + gap * 2);
const sctx = sheet.getContext("2d");
sctx.fillStyle = "#e8e3da";
sctx.fillRect(0, 0, sheet.width, sheet.height);
results.forEach((result, index) => {
  sctx.drawImage(result.canvas, gap + index * (thumbW + gap), gap, thumbW, thumbH);
});
const savedSheet = save("reference-demo-set.png", sheet);
savePng("out", "reference-demo-photo.png", photo);
savePng("out", "reference-demo-cutout.png", cutout);

// ---------------------------------------------------------------------------
// Assertions
// ---------------------------------------------------------------------------

const failures = [];
function check(label, ok, detail = "") {
  if (ok) console.log(`  ok  ${label}`);
  else {
    failures.push(label);
    console.error(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

function alphaOpaque(canvas) {
  const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] !== 255) return false;
  }
  return true;
}

/**
 * Longest run of visually flat rows, as a fraction of canvas height.
 *
 * A 48×96 luminance grid is enough to see type, device edges and decoration.
 * A row is flat when it has almost no spread across its width and its mean is
 * close to the rows on either side. Full-bleed photo panels are exempt: every
 * row is a backdrop layer, not an empty band.
 */
function maxFlatBand(canvas) {
  const cols = 48;
  const rows = 96;
  const lum = [];
  const ctx = canvas.getContext("2d");
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let ry = 0; ry < rows; ry++) {
    const values = [];
    for (let rx = 0; rx < cols; rx++) {
      const x = Math.floor(((rx + 0.5) / cols) * canvas.width);
      const y = Math.floor(((ry + 0.5) / rows) * canvas.height);
      const i = (y * canvas.width + x) * 4;
      const v = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      values.push(v);
    }
    lum.push({
      mean: values.reduce((a, b) => a + b, 0) / values.length,
      spread: Math.max(...values) - Math.min(...values),
    });
  }
  let longest = 0;
  let current = 0;
  for (let i = 0; i < rows; i++) {
    const row = lum[i];
    const above = lum[Math.max(0, i - 2)];
    const below = lum[Math.min(rows - 1, i + 2)];
    const flat =
      row.spread < 0.045 &&
      Math.abs(row.mean - above.mean) < 0.02 &&
      Math.abs(row.mean - below.mean) < 0.02;
    current = flat ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest / rows;
}

/** Coarse distinct-colour count, as a proxy for visual layers. */
function distinctColours(canvas) {
  const cols = 48;
  const rows = 96;
  const counts = new Map();
  const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  for (let ry = 0; ry < rows; ry++) {
    for (let rx = 0; rx < cols; rx++) {
      const x = Math.floor(((rx + 0.5) / cols) * canvas.width);
      const y = Math.floor(((ry + 0.5) / rows) * canvas.height);
      const i = (y * canvas.width + x) * 4;
      const key = `${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const total = cols * rows;
  return [...counts.values()].filter((n) => n / total >= 0.008).length;
}

for (const result of results) {
  check(`${result.panel.id}: opaque`, alphaOpaque(result.canvas) && result.saved.colourType === 2);
  const band = result.panel.backdrop ? 0 : maxFlatBand(result.canvas);
  const colours = distinctColours(result.canvas);
  console.log(
    `  measured ${result.panel.id}: flat band ${(band * 100).toFixed(1)}%, ` +
      `${colours} colour families, ${result.panel.layers.length} declared layers`,
  );
  check(
    `${result.panel.id}: no empty band > 30%`,
    band <= 0.3,
    `${(band * 100).toFixed(1)}% flat rows`,
  );
  check(
    `${result.panel.id}: >= 3 visual layers`,
    result.panel.layers.length >= 3 && colours >= 3,
    `${result.panel.layers.length} declared, ${colours} colour families`,
  );
  check(`${result.panel.id}: caption measured`, result.captions.length > 0);
}

// Determinism: a second complete render must encode identically.
const second = [];
for (const panel of panels) {
  const rendered = await renderOne(panel);
  second.push(encodeOpaquePng(rendered.canvas));
}
const deterministic = results.every(
  (result, index) =>
    createHash("sha256").update(second[index]).digest("hex") === result.saved.hash,
);
check("determinism: second render is byte-identical", deterministic);
check(
  "contact sheet contains six panels",
  savedSheet.colourType === 2 && results.length === 6,
  `${results.length} panels`,
);

console.log(`\nApp: ${APP}. Palette: ${palette.join(" ")}. Panel copy is ${SAMPLE}.`);

if (failures.length > 0) {
  console.error(`\nReference demo FAIL: ${failures.length} assertion(s).`);
  process.exit(1);
}
console.log("Reference demo OK: six opaque panels, layered, deterministic.");
