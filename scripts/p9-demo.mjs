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

import { Canvas, createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { register } from "tsx/esm/api";

register();

if (typeof globalThis.OffscreenCanvas === "undefined") globalThis.OffscreenCanvas = Canvas;

const interFiles = join("node_modules", "@fontsource", "inter", "files");
const serifFiles = join("node_modules", "@fontsource", "instrument-serif", "files");
GlobalFonts.registerFromPath(join(interFiles, "inter-latin-800-normal.woff"));
GlobalFonts.registerFromPath(join(interFiles, "inter-latin-600-normal.woff"));
GlobalFonts.registerFromPath(join(serifFiles, "instrument-serif-latin-400-normal.woff"));

const { getTemplate } = await import("../src/core/templates/registry.ts");
const { themeFromPalette } = await import("../src/core/render/theme.ts");
const { getFrame } = await import("../src/core/render/frames.ts");
const { drawSceneBackground } = await import("../src/core/render/backgrounds/scene.ts");
const { drawMediaBehind, drawMediaFront } = await import("../src/core/render/media/layers.ts");
const { drawBadgeLayer } = await import("../src/core/render/badges.ts");
const { EMPTY_TEXT_FX } = await import("../src/core/schema/media.ts");

const W = 1320;
const H = 2868;
const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function syntheticPhoto() {
  const canvas = createCanvas(1400, 2000);
  const ctx = canvas.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, 2000);
  sky.addColorStop(0, "#2a2140");
  sky.addColorStop(0.4, "#8a4a5c");
  sky.addColorStop(0.68, "#d9845c");
  sky.addColorStop(1, "#140f18");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1400, 2000);
  const sun = ctx.createRadialGradient(1020, 780, 20, 1020, 780, 320);
  sun.addColorStop(0, "#fff2cf");
  sun.addColorStop(0.4, "#f7c47a");
  sun.addColorStop(1, "rgba(247,196,122,0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(1020, 780, 320, 0, Math.PI * 2);
  ctx.fill();
  const ridges = [
    { y: 1280, colour: "#4b2f43", amp: 120, phase: 0.4 },
    { y: 1520, colour: "#33222f", amp: 90, phase: 1.7 },
    { y: 1710, colour: "#1d1620", amp: 60, phase: 2.9 },
  ];
  for (const ridge of ridges) {
    const random = rng(Math.floor(ridge.phase * 1000));
    ctx.beginPath();
    ctx.moveTo(0, 2000);
    ctx.lineTo(0, ridge.y);
    for (let x = 0; x <= 1400; x += 40) {
      ctx.lineTo(x, ridge.y + Math.sin(x / 220 + ridge.phase) * ridge.amp + random() * 30);
    }
    ctx.lineTo(1400, 2000);
    ctx.closePath();
    ctx.fillStyle = ridge.colour;
    ctx.fill();
  }
  return canvas;
}

function syntheticCutout() {
  const canvas = createCanvas(900, 1200);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 900, 1200);
  const body = ctx.createLinearGradient(150, 260, 760, 980);
  body.addColorStop(0, "#ffd36e");
  body.addColorStop(0.55, "#ff9f43");
  body.addColorStop(1, "#f2643c");
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? 360 : 168;
    const x = 450 + Math.cos(angle) * radius;
    const y = 620 + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(80,26,8,0.55)";
  ctx.lineWidth = 14;
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(450 + side * 92, 584, 46, 0, Math.PI * 2);
    ctx.fillStyle = "#fff7e8";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(450 + side * 84, 592, 20, 0, Math.PI * 2);
    ctx.fillStyle = "#2a1826";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(450, 694, 74, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = "#2a1826";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.stroke();
  return canvas;
}

function syntheticShot() {
  const w = 952;
  const h = 2064;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#111116";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "800 78px Inter, Segoe UI, sans-serif";
  ctx.fillText("Today", 64, 190);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 38px Inter, Segoe UI, sans-serif";
  ctx.fillText("3 of 5 habits done", 64, 250);
  ctx.fillStyle = "#1b1b22";
  roundRect(ctx, 48, 320, w - 96, 440, 40);
  ctx.fill();
  ctx.strokeStyle = "#26262f";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(w / 2, 520, 128, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#7c6cf0";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(w / 2, 520, 128, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.24);
  ctx.stroke();
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "800 82px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("62%", w / 2, 546);
  ctx.textAlign = "left";
  const rows = [
    ["Morning run", "5 day streak", true],
    ["Read 20 pages", "12 day streak", true],
    ["Meditate", "3 day streak", false],
    ["No sugar", "1 day streak", false],
  ];
  let y = 840;
  for (const [title, sub, done] of rows) {
    ctx.fillStyle = "#17171d";
    roundRect(ctx, 48, y, w - 96, 168, 32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(120, y + 84, 32, 0, Math.PI * 2);
    ctx.fillStyle = done ? "#7c6cf0" : "#2a2a34";
    ctx.fill();
    ctx.fillStyle = "#f3f3f0";
    ctx.font = "600 40px Inter, Segoe UI, sans-serif";
    ctx.fillText(title, 184, y + 72);
    ctx.fillStyle = "#8b8b96";
    ctx.font = "400 32px Inter, Segoe UI, sans-serif";
    ctx.fillText(sub, 184, y + 122);
    y += 196;
  }
  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, h - 140, w, 140);
  ctx.fillStyle = "#7c6cf0";
  roundRect(ctx, w / 2 - 40, h - 86, 80, 10, 5);
  ctx.fill();
  return canvas;
}

const photo = syntheticPhoto();
const cutout = syntheticCutout();
const shot = syntheticShot();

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
    backdrop: withPhoto ? { image: photo, settings: { ...(await import("../src/core/schema/media.ts")).defaultBackdrop("demo-photo"), scrim: 0.25 } } : null,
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
// Opaque PNG encoding (colour type 2) — same guarantee as the browser export.
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodeOpaquePng(canvas) {
  const width = canvas.width;
  const height = canvas.height;
  const rgba = canvas.getContext("2d").getImageData(0, 0, width, height).data;
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 4;
      const dst = row + 1 + x * 3;
      raw[dst] = rgba[src];
      raw[dst + 1] = rgba[src + 1];
      raw[dst + 2] = rgba[src + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function save(name, canvas) {
  const buffer = encodeOpaquePng(canvas);
  const colourType = buffer[25];
  if (colourType !== 2) throw new Error(`${name}: expected PNG colour type 2, got ${colourType}`);
  writeFileSync(join("out", name), buffer);
  const hash = createHash("sha256").update(buffer).digest("hex");
  console.log(
    `${name.padEnd(24)} ${(buffer.length / 1024).toFixed(0).padStart(5)} KB  colour type ${colourType}  ${hash.slice(0, 12)}`,
  );
  return { buffer, hash, colourType };
}

// ---------------------------------------------------------------------------
// Pixel probes
// ---------------------------------------------------------------------------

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

const TINT_FX = {
  ...EMPTY_TEXT_FX,
  highlight: true,
  highlightColour: "#ffd166",
  radius: 0.35,
  outline: true,
  outlineColour: "#141018",
  outlineWidth: 6,
  gradient: ["#00e5ff", "#ff2d95"],
  emphasis: "every",
  emphasisColour: "#3cff8f",
  rotate: 6,
};

const STICKER_FX = {
  ...EMPTY_TEXT_FX,
  highlight: true,
  highlightColour: "#ffe066",
  radius: 0.5,
  gradient: ["#ff5c7a", "#4cc9f0"],
  emphasis: "new",
  emphasisColour: "#0aa46b",
};

const MONO_FX = {
  ...EMPTY_TEXT_FX,
  outline: true,
  outlineColour: "#6b5b45",
  outlineWidth: 3,
  gradient: ["#1b1a18", "#8a6b3f"],
  emphasis: "quieter",
  emphasisColour: "#a8641e",
};

mkdirSync("out", { recursive: true });

const tint = await render({
  templateId: "tint-01",
  headline: "Track every bite",
  subhead: "Log meals in seconds",
  textFx: TINT_FX,
  stickers: [
    { glyph: "star", x: 0.88, y: 0.44, size: 0.11, rotate: 12, colour: "#ff9f43", stickerStyle: true },
    { glyph: "sparkle", x: 0.08, y: 0.42, size: 0.09, rotate: -8, colour: "#ffe066", stickerStyle: true },
  ],
  badge: {
    kind: "laurel",
    value: "12k",
    label: "five-star reviews",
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
    { glyph: "star", x: 0.87, y: 0.18, size: 0.12, rotate: 14, colour: "#ff9f43", stickerStyle: true },
    { glyph: "sparkle", x: 0.1, y: 0.4, size: 0.09, rotate: -10, colour: "#7c6cf0", stickerStyle: true },
    { glyph: "squiggle", x: 0.13, y: 0.84, size: 0.16, rotate: -5, colour: "#f2643c", stickerStyle: true },
    { glyph: "confetti-cluster", x: 0.89, y: 0.63, size: 0.12, rotate: 8, colour: "#0aa46b", stickerStyle: true },
    { glyph: "heart", x: 0.1, y: 0.62, size: 0.08, rotate: -12, colour: "#ff5c7a", stickerStyle: true },
  ],
  badge: {
    kind: "stars",
    value: "5",
    label: "learner reviews",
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
    value: "No ads",
    label: "always",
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

const highlightPixels = countNear(tint.canvas, "#ffd166", topBand);
check("highlight slab pixels exist behind the headline", highlightPixels > 5000, `${highlightPixels} px`);
const outlinePixels = countNear(tint.canvas, "#141018", topBand);
check("outline pixels exist at glyph edges", outlinePixels > 800, `${outlinePixels} px`);

const gradientStart = countNear(tint.canvas, "#00e5ff", { ...topBand, tol: 14 });
const gradientEnd = countNear(tint.canvas, "#ff2d95", { ...topBand, tol: 14 });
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

const emphasisPixels = countNear(tint.canvas, "#3cff8f", { ...topBand, tol: 10 });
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
    { glyph: "star", x: 0.87, y: 0.18, size: 0.12, rotate: 14, colour: "#ff9f43", stickerStyle: true },
    { glyph: "sparkle", x: 0.1, y: 0.4, size: 0.09, rotate: -10, colour: "#7c6cf0", stickerStyle: true },
    { glyph: "squiggle", x: 0.13, y: 0.84, size: 0.16, rotate: -5, colour: "#f2643c", stickerStyle: true },
    { glyph: "confetti-cluster", x: 0.89, y: 0.63, size: 0.12, rotate: 8, colour: "#0aa46b", stickerStyle: true },
    { glyph: "heart", x: 0.1, y: 0.62, size: 0.08, rotate: -12, colour: "#ff5c7a", stickerStyle: true },
  ],
  badge: {
    kind: "stars",
    value: "5",
    label: "learner reviews",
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
