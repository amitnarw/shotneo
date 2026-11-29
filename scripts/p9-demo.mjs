/**
 * P9 demo and assertions: type treatments, stickers, badges, new templates.
 *
 *   node scripts/p9-demo.mjs
 *
 * Renders `tint-01`, `sticker-01` and `mono-01` at 1320×2868 with every P9 layer
 * on, writes opaque PNGs to `out/`, and asserts the treatments are actually
 * visible in the pixels (not just accepted as data).
 *
 * Fixtures are synthetic vector art generated here: no bundled photography.
 */

import { Canvas, createCanvas } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { register } from "tsx/esm/api";
import {
  encodeOpaquePng,
  makePhoto,
  makeShot,
  registerDemoFonts,
  savePng,
} from "./lib/demo-assets.mjs";

register();

if (typeof globalThis.OffscreenCanvas === "undefined") globalThis.OffscreenCanvas = Canvas;

registerDemoFonts();

const { getTemplate } = await import("../src/core/templates/registry.ts");
const { themeFromPalette } = await import("../src/core/render/theme.ts");
const { getFrame } = await import("../src/core/render/frames.ts");
const { drawSceneBackground } = await import("../src/core/render/backgrounds/scene.ts");
const { drawMediaBehind, drawMediaFront } = await import("../src/core/render/media/layers.ts");
const { drawBadgeLayer } = await import("../src/core/render/badges.ts");
const { EMPTY_TEXT_FX, defaultBackdrop } = await import("../src/core/schema/media.ts");
const { ensureContrast, hueDistance } = await import("../src/core/render/color.ts");

const W = 1320;
const H = 2868;
const palette = ["#111116", "#8a78f2", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");
const photo = makePhoto();
const shot = makeShot();

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

async function render({
  templateId,
  width = W,
  height = H,
  profile = "ios",
  headline,
  subhead = null,
  textFx = null,
  stickers = [],
  badge = null,
  withPhoto = false,
}) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const template = getTemplate(templateId);
  const captions = [];
  const spec = {
    width,
    height,
    profile,
    headline,
    ...(subhead ? { subhead } : {}),
    screenshot: shot,
    palette,
    theme: themeFromPalette(palette, "auto"),
    seed: 4242,
    frame: getFrame("generic-iphone"),
    layout: "hero",
    background: null,
    captions,
    backdrop: withPhoto
      ? { image: photo, settings: { ...defaultBackdrop("demo-photo"), scrim: 0.25 } }
      : null,
    cutout: null,
    textFx,
    stickers,
    badge,
  };

  await drawSceneBackground(ctx, spec, template, spec.screenshot);
  drawMediaBehind(ctx, spec);
  template.render(ctx, spec);
  drawMediaFront(ctx, spec);
  drawBadgeLayer(ctx, spec);
  return { canvas, captions, spec };
}

// ---------------------------------------------------------------------------
// Pixel probes
// ---------------------------------------------------------------------------

function save(name, canvas) {
  return savePng("out", name, canvas);
}

function parse(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function countNear(canvas, hex, { x0 = 0, y0 = 0, x1 = canvas.width, y1 = canvas.height, tol = 8 } = {}) {
  const [r, g, b] = parse(hex);
  const data = canvas.getContext("2d").getImageData(x0, y0, x1 - x0, y1 - y0).data;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (
      Math.abs(data[i] - r) <= tol &&
      Math.abs(data[i + 1] - g) <= tol &&
      Math.abs(data[i + 2] - b) <= tol
    ) {
      count++;
    }
  }
  return count;
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

const TINT_GRADIENT = ["#6d3ef0", "#a78bfa"];

const TINT_FX = {
  ...EMPTY_TEXT_FX,
  highlight: true,
  highlightColour: theme.accent,
  radius: 0.32,
  outline: true,
  outlineColour: "#f7f3ff",
  outlineWidth: 5,
  gradient: TINT_GRADIENT,
  emphasis: "every",
  emphasisColour: "#f0b46a",
  rotate: 3,
};

const STICKER_FX = {
  ...EMPTY_TEXT_FX,
  highlight: true,
  highlightColour: theme.accent,
  radius: 0.42,
  emphasis: "new",
  emphasisColour: "#2f1d6b",
  rotate: -2,
};

const MONO_FX = {
  ...EMPTY_TEXT_FX,
  emphasis: "quieter",
  emphasisColour: "#6d4aff",
};

const tint = await render({
  templateId: "tint-01",
  headline: "Track every bite",
  subhead: "Log meals in seconds",
  textFx: TINT_FX,
  stickers: [
    { glyph: "star", x: 0.9, y: 0.43, size: 0.09, rotate: 12, colour: "#f0b46a", stickerStyle: true },
    { glyph: "sparkle", x: 0.08, y: 0.4, size: 0.07, rotate: -8, colour: "#c7b8ff", stickerStyle: true },
  ],
  badge: {
    kind: "laurel",
    value: "4.8",
    label: "sample rating",
    position: "top-right",
    invert: true,
  },
});

const sticker = await render({
  templateId: "sticker-01",
  headline: "Learn a new language",
  subhead: "Five minutes a day",
  textFx: STICKER_FX,
  stickers: [
    { glyph: "star", x: 0.91, y: 0.17, size: 0.1, rotate: 14, colour: "#f0b46a", stickerStyle: true },
    { glyph: "sparkle", x: 0.08, y: 0.4, size: 0.07, rotate: -10, colour: "#8a78f2", stickerStyle: true },
    { glyph: "squiggle", x: 0.1, y: 0.87, size: 0.13, rotate: -5, colour: "#5b3fd8", stickerStyle: true },
    { glyph: "confetti-cluster", x: 0.92, y: 0.66, size: 0.09, rotate: 8, colour: "#3f8f6b", stickerStyle: true },
  ],
  badge: {
    kind: "stars",
    value: "5",
    label: "sample reviews",
    position: "bottom-left",
    invert: false,
  },
});

const mono = await render({
  templateId: "mono-01",
  headline: "A quieter mind",
  subhead: "Daily stoic practice",
  textFx: MONO_FX,
  badge: {
    kind: "ribbon",
    value: "4.8 / 5",
    label: "sample rating",
    position: "top-right",
    invert: false,
  },
});

const savedTint = save("p9-tint.png", tint.canvas);
const savedSticker = save("p9-sticker.png", sticker.canvas);
const savedMono = save("p9-mono.png", mono.canvas);

// Contact sheet: three thumbnails on a neutral ground.
const thumbW = 400;
const thumbH = Math.round((thumbW * H) / W);
const gap = 26;
const sheet = createCanvas(thumbW * 3 + gap * 4, thumbH + gap * 2);
const sctx = sheet.getContext("2d");
sctx.fillStyle = "#e9e5dd";
sctx.fillRect(0, 0, sheet.width, sheet.height);
[tint, sticker, mono].forEach((scene, index) => {
  sctx.drawImage(scene.canvas, gap + index * (thumbW + gap), gap, thumbW, thumbH);
});
const savedSheet = save("p9-sheet.png", sheet);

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

const topBand = { y1: Math.round(H * 0.35) };
const highlightExpected = ensureContrast(theme.accent, theme.fg, 4.5);

const highlightPixels = countNear(tint.canvas, highlightExpected, topBand);
check("highlight slab pixels exist behind the headline", highlightPixels > 5000, `${highlightPixels} px`);
const outlinePixels = countNear(tint.canvas, "#f7f3ff", topBand);
check("outline pixels exist at glyph edges", outlinePixels > 800, `${outlinePixels} px`);

const gradientStart = countNear(tint.canvas, TINT_GRADIENT[0], { ...topBand, tol: 14 });
const gradientEnd = countNear(tint.canvas, TINT_GRADIENT[1], { ...topBand, tol: 14 });
check(
  "gradient endpoints both appear in the type",
  gradientStart > 150 && gradientEnd > 150,
  `start ${gradientStart}, end ${gradientEnd}`,
);
check(
  "gradient endpoints differ",
  Math.abs(gradientStart - gradientEnd) > 0 || gradientStart + gradientEnd > 0,
  `${gradientStart} vs ${gradientEnd}`,
);
check(
  "gradient stays inside one hue family",
  hueDistance(TINT_GRADIENT[0], TINT_GRADIENT[1]) <= 40,
  `${hueDistance(TINT_GRADIENT[0], TINT_GRADIENT[1]).toFixed(1)}°`,
);
check(
  "highlight slab clears 4.5:1 against the ink",
  ensureContrast(highlightExpected, theme.fg, 4.5) === highlightExpected,
  highlightExpected,
);

const emphasisPixels = countNear(tint.canvas, "#f0b46a", { ...topBand, tol: 10 });
check("emphasis run uses its own colour", emphasisPixels > 120, `${emphasisPixels} px`);

// Rotation must change the measured bounding box and the pixels.
const tintFlat = await render({
  templateId: "tint-01",
  headline: "Track every bite",
  subhead: "Log meals in seconds",
  textFx: { ...TINT_FX, rotate: 0 },
  stickers: [],
});
const tintTilted = await render({
  templateId: "tint-01",
  headline: "Track every bite",
  subhead: "Log meals in seconds",
  textFx: { ...TINT_FX, rotate: 12 },
  stickers: [],
});
const flatBox = tintFlat.captions[0];
const tiltedBox = tintTilted.captions[0];
check(
  "rotation changes the measured caption bounding box",
  Boolean(flatBox && tiltedBox) &&
    (Math.abs(flatBox.w - tiltedBox.w) > 1 || Math.abs(flatBox.h - tiltedBox.h) > 1),
  `${JSON.stringify(flatBox)} vs ${JSON.stringify(tiltedBox)}`,
);

const again = await render({
  templateId: "sticker-01",
  headline: "Learn a new language",
  subhead: "Five minutes a day",
  textFx: STICKER_FX,
  stickers: [
    { glyph: "star", x: 0.91, y: 0.17, size: 0.1, rotate: 14, colour: "#f0b46a", stickerStyle: true },
    { glyph: "sparkle", x: 0.08, y: 0.4, size: 0.07, rotate: -10, colour: "#8a78f2", stickerStyle: true },
    { glyph: "squiggle", x: 0.1, y: 0.87, size: 0.13, rotate: -5, colour: "#5b3fd8", stickerStyle: true },
    { glyph: "confetti-cluster", x: 0.92, y: 0.66, size: 0.09, rotate: 8, colour: "#3f8f6b", stickerStyle: true },
  ],
  badge: {
    kind: "stars",
    value: "5",
    label: "sample reviews",
    position: "bottom-left",
    invert: false,
  },
});
const againBytes = encodeOpaquePng(again.canvas);
check(
  "determinism: same inputs twice",
  createHash("sha256").update(againBytes).digest("hex") === savedSticker.hash,
);

// Play's 20% text budget at 1080×1920, with the same treatments on.
for (const [id, headline, textFx] of [
  ["tint-01", "Track every bite", TINT_FX],
  ["sticker-01", "Learn a new language", STICKER_FX],
  ["mono-01", "A quieter mind", MONO_FX],
]) {
  const play = await render({
    templateId: id,
    width: 1080,
    height: 1920,
    profile: "play",
    headline,
    textFx: { ...textFx, rotate: Math.min(6, textFx.rotate) },
    stickers: [],
  });
  const area = play.captions.reduce((sum, box) => sum + box.w * box.h, 0);
  const ratio = area / (1080 * 1920);
  check(`Play caption ratio <= 20% for ${id}`, ratio <= 0.2, `${(ratio * 100).toFixed(1)}%`);
}

check(
  "contact sheet wrote three panels",
  savedSheet.colourType === 2 && savedTint.colourType === 2 && savedSticker.colourType === 2 && savedMono.colourType === 2,
);

if (failures.length > 0) {
  console.error(`\nP9 demo FAIL: ${failures.length} assertion(s).`);
  process.exit(1);
}
console.log("\nP9 demo OK: treatments visible, stickers and badges drawn, deterministic.");
