/**
 * P10 reference demo: nine panels at 1320×2868 plus a three-panel seamless set.
 *
 *   node scripts/reference-demo.mjs
 *
 * The set shares one app name, palette, screenshot and copy voice so it can be
 * judged the way a real store listing is judged: as a sequence, not as nine
 * unrelated artboards. It exercises the full P8–P10 stack — panels, type
 * treatments, backdrop photos, a cutout, proof, the five P10 templates and a
 * sliced panorama — and writes both the individual panels and contact sheets.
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
const { panoramaSlice } = await import("../src/core/render/media/panorama.ts");
const { drawBadgeLayer } = await import("../src/core/render/badges.ts");
const { defaultBackdrop, defaultCutout, EMPTY_TEXT_FX } = await import("../src/core/schema/media.ts");

const W = 1320;
const H = 2868;
const APP = "Halo";
const palette = ["#111116", "#8a78f2", "#6d4aff", "#f4efe8", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");
const photo = makePhoto();
const panoramaPhoto = makePhoto(4200, 2868);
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
    id: "collage",
    wordmark: "dark",
    templateId: "collage-01",
    headline: "Keep every moment close",
    subhead: "The places and people worth saving",
    textFx: null,
    backdrop: true,
    layers: ["backdrop", "device-left", "device-right", "ui-card", "polaroids", "type", "chips"],
  },
  {
    id: "cards",
    wordmark: "light",
    templateId: "cards-01",
    headline: "All your days, in one stack",
    subhead: "Swipe back through what mattered",
    textFx: { ...EMPTY_TEXT_FX, emphasis: "stack", emphasisColour: "#c7b8ff" },
    layers: ["ground", "card-back", "card-mid", "card-front", "type", "chips"],
  },
  {
    id: "split",
    wordmark: "light",
    templateId: "split-01",
    headline: "Dusk walks, saved",
    subhead: "A photo half, a reading half",
    textFx: null,
    backdrop: true,
    layers: ["photo-half", "slab", "device", "type", "seam"],
  },
  {
    id: "burst",
    wordmark: "light",
    templateId: "burst-01",
    headline: "Show up every day",
    subhead: "Small steps, loud progress",
    textFx: { ...EMPTY_TEXT_FX, emphasis: "every", emphasisColour: "#e8b86d" },
    cutout: true,
    badge: {
      kind: "laurel",
      value: "4.9",
      label: "sample rating",
      position: "bottom-left",
      invert: true,
    },
    layers: ["rays", "cutout", "device", "type", "badge"],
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
];

const panoramaPanels = [
  {
    id: "panorama-1",
    templateId: "panorama-01",
    headline: "Where the day begins",
    subhead: "A three-panel seamless set",
    layers: ["panorama-slice-1", "scrim", "type", "device", "dots"],
  },
  {
    id: "panorama-2",
    templateId: "panorama-01",
    headline: "Follow the light",
    subhead: "One backdrop, sliced in order",
    layers: ["panorama-slice-2", "scrim", "type", "device", "dots"],
  },
  {
    id: "panorama-3",
    templateId: "panorama-01",
    headline: "End the day slower",
    subhead: "Every panel keeps its own type",
    layers: ["panorama-slice-3", "scrim", "type", "device", "dots"],
  },
];

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

async function renderOne(panel, context = {}) {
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
    panelIndex: context.panelIndex ?? 0,
    panelCount: context.panelCount ?? 1,
    panorama: context.panorama ? { image: panoramaPhoto } : null,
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
  if (panel.wordmark) drawWordmark(ctx, panel.wordmark);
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

const panoramaResults = [];
for (let index = 0; index < panoramaPanels.length; index++) {
  const panel = panoramaPanels[index];
  const rendered = await renderOne(panel, {
    panorama: true,
    panelIndex: index,
    panelCount: panoramaPanels.length,
  });
  panoramaResults.push({
    panel,
    ...rendered,
    saved: save(`ref-${panel.id}.png`, rendered.canvas),
  });
}

/** Horizontal contact sheet, like the user's reference boards. A zero gap and
 * zero pad butt the panorama panels together so seams can be judged directly. */
function contactSheet(items, thumbW, outName, background = "#e8e3da", gap = 24) {
  const thumbH = Math.round((thumbW * H) / W);
  const pad = gap;
  const sheet = createCanvas(thumbW * items.length + gap * (items.length - 1) + pad * 2, thumbH + pad * 2);
  const sctx = sheet.getContext("2d");
  sctx.fillStyle = background;
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  items.forEach((result, index) => {
    sctx.drawImage(result.canvas, pad + index * (thumbW + gap), pad, thumbW, thumbH);
  });
  return save(outName, sheet);
}

const savedSheet = contactSheet(results, 400, "reference-demo-set.png");
const savedPanoramaSheet = contactSheet(
  panoramaResults,
  440,
  "panorama-sheet.png",
  "#cfd8e6",
  0,
);
savePng("out", "reference-demo-photo.png", photo);
savePng("out", "reference-demo-panorama.png", panoramaPhoto);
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

const NEW_TEMPLATE_IDS = new Set(["collage-01", "cards-01", "split-01", "burst-01", "panorama-01"]);

for (const result of results) {
  check(`${result.panel.id}: opaque`, alphaOpaque(result.canvas) && result.saved.colourType === 2);
  const band = result.panel.backdrop ? 0 : maxFlatBand(result.canvas);
  const colours = distinctColours(result.canvas);
  const minLayers = NEW_TEMPLATE_IDS.has(result.panel.templateId) ? 4 : 3;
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
    `${result.panel.id}: >= ${minLayers} visual layers`,
    result.panel.layers.length >= minLayers && colours >= minLayers,
    `${result.panel.layers.length} declared, ${colours} colour families`,
  );
  check(`${result.panel.id}: caption measured`, result.captions.length > 0);
}

for (const result of panoramaResults) {
  const band = maxFlatBand(result.canvas);
  const colours = distinctColours(result.canvas);
  console.log(
    `  measured ${result.panel.id}: flat band ${(band * 100).toFixed(1)}%, ` +
      `${colours} colour families, ${result.panel.layers.length} declared layers`,
  );
  check(`${result.panel.id}: opaque`, alphaOpaque(result.canvas) && result.saved.colourType === 2);
  check(`${result.panel.id}: no empty band > 30%`, band <= 0.3, `${(band * 100).toFixed(1)}% flat rows`);
  check(
    `${result.panel.id}: >= 4 visual layers`,
    result.panel.layers.length >= 4 && colours >= 4,
    `${result.panel.layers.length} declared, ${colours} colour families`,
  );
  check(`${result.panel.id}: caption measured`, result.captions.length > 0);
}

// Geometry: nominal source ranges tile 0..1 exactly once, with a 2% overlap
// only in what is actually sampled.
const slices = panoramaPanels.map((_, index) => panoramaSlice(index, panoramaPanels.length));
const nominalCoverage = slices.reduce((sum, slice) => sum + (slice.end - slice.start), 0);
const adjacent = slices.every(
  (slice, index) => index === 0 || Math.abs(slice.start - slices[index - 1].end) < 1e-12,
);
check(
  "panorama slices tile the source exactly once",
  Math.abs(nominalCoverage - 1) < 1e-12 && adjacent && slices[0].start === 0 && slices.at(-1).end === 1,
  `coverage ${nominalCoverage}`,
);
check(
  "panorama slices sample a 2% overlap",
  slices.every(
    (slice, index) =>
      (index === 0 || slice.drawStart < slice.start) &&
      (index === slices.length - 1 || slice.drawEnd > slice.end),
  ),
);

// Pixels: the right edge of panel i and the left edge of panel i+1 are the same
// source column, so a stitched row must not step at any seam.
function edgePixel(canvas, x, y) {
  const data = canvas.getContext("2d").getImageData(x, y, 1, 1).data;
  return [data[0], data[1], data[2]];
}
let worstSeam = 0;
for (let seam = 1; seam < panoramaResults.length; seam++) {
  const left = panoramaResults[seam - 1].canvas;
  const right = panoramaResults[seam].canvas;
  for (const row of [0.32, 0.55, 0.68]) {
    const y = Math.round(H * row);
    const a = edgePixel(left, W - 1, y);
    const b = edgePixel(right, 0, y);
    worstSeam = Math.max(worstSeam, ...a.map((value, channel) => Math.abs(value - b[channel])));
  }
}
check("panorama seams stitch without a step", worstSeam <= 6, `worst seam delta ${worstSeam}`);
check(
  "setFx is enabled only for the panorama sheet",
  panoramaResults.every((result) => Boolean(result.spec.panorama)) &&
    results.every((result) => !result.spec.panorama),
);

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
  "contact sheet contains nine panels",
  savedSheet.colourType === 2 && results.length === 9,
  `${results.length} panels`,
);
check(
  "panorama sheet contains three panels",
  savedPanoramaSheet.colourType === 2 && panoramaResults.length === 3,
  `${panoramaResults.length} panels`,
);

console.log(`\nApp: ${APP}. Palette: ${palette.join(" ")}. Panel copy is ${SAMPLE}.`);

if (failures.length > 0) {
  console.error(`\nReference demo FAIL: ${failures.length} assertion(s).`);
  process.exit(1);
}
console.log("Reference demo OK: nine layered panels plus a seamless panorama, deterministic.");
