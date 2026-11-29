/**
 * P8 media-layer demo and assertions.
 *
 *   node scripts/p8-demo.mjs
 *
 * Generates a synthetic photo and a synthetic cutout mascot at runtime (no
 * bundled photography), renders the two new templates at 1320×2868 with and
 * without media, and writes store-valid, alpha-free PNGs to `out/`.
 *
 * Asserts:
 *   - every output is PNG colour type 2 (truecolour, no alpha);
 *   - a backdrop changes the pixels, and duotone changes them again;
 *   - a cutout changes the pixels, and front vs behind placement differs;
 *   - the same inputs rendered twice produce identical bytes.
 *
 * @napi-rs/canvas always writes colour type 6, so the demo re-encodes the
 * composed RGB pixels itself. That is the same guarantee the browser export
 * asserts in `src/core/render/canvas.ts`.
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
GlobalFonts.registerFromPath(join(serifFiles, "instrument-serif-latin-400-normal.woff"));

const { getTemplate } = await import("../src/core/templates/registry.ts");
const { themeFromPalette } = await import("../src/core/render/theme.ts");
const { getFrame } = await import("../src/core/render/frames.ts");
const { drawSceneBackground } = await import("../src/core/render/backgrounds/scene.ts");
const { drawMediaBehind, drawMediaFront } = await import("../src/core/render/media/layers.ts");
const { defaultBackdrop, defaultCutout } = await import("../src/core/schema/media.ts");
const { cutoutRect } = await import("../src/core/render/media/cutout.ts");

const W = 1320;
const H = 2868;
const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");

// ---------------------------------------------------------------------------
// Synthetic fixtures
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

/** An abstract "dusk landscape": gradient sky, sun, ridges, grain. */
function syntheticPhoto() {
  const canvas = createCanvas(1400, 2000);
  const ctx = canvas.getContext("2d");

  const sky = ctx.createLinearGradient(0, 0, 0, 2000);
  sky.addColorStop(0, "#2a2140");
  sky.addColorStop(0.38, "#8a4a5c");
  sky.addColorStop(0.62, "#d9845c");
  sky.addColorStop(0.8, "#3a2430");
  sky.addColorStop(1, "#140f18");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1400, 2000);

  // Sun.
  const sun = ctx.createRadialGradient(980, 860, 20, 980, 860, 330);
  sun.addColorStop(0, "#fff2cf");
  sun.addColorStop(0.35, "#f7c47a");
  sun.addColorStop(1, "rgba(247,196,122,0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(980, 860, 330, 0, Math.PI * 2);
  ctx.fill();

  // Cloud bands: soft ellipses, so the image never reads as a flat gradient.
  const clouds = [
    [280, 380, 520, 90, 0.2],
    [1020, 300, 440, 70, 0.16],
    [640, 540, 700, 110, 0.18],
    [340, 760, 420, 70, 0.12],
    [1160, 640, 360, 80, 0.14],
    [760, 250, 320, 60, 0.1],
  ];
  for (const [cx, cy, rx, ry, alpha] of clouds) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    cloud.addColorStop(0, `rgba(255,226,196,${alpha})`);
    cloud.addColorStop(0.55, `rgba(255,214,180,${alpha * 0.5})`);
    cloud.addColorStop(1, "rgba(255,214,180,0)");
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ridges.
  const ridges = [
    { y: 1280, colour: "#4b2f43", amp: 120, phase: 0.4 },
    { y: 1500, colour: "#33222f", amp: 90, phase: 1.7 },
    { y: 1690, colour: "#1d1620", amp: 60, phase: 2.9 },
  ];
  for (const ridge of ridges) {
    const random = rng(Math.floor(ridge.phase * 1000));
    ctx.beginPath();
    ctx.moveTo(0, 2000);
    ctx.lineTo(0, ridge.y);
    for (let x = 0; x <= 1400; x += 40) {
      const y = ridge.y + Math.sin(x / 220 + ridge.phase) * ridge.amp + random() * 30;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1400, 2000);
    ctx.closePath();
    ctx.fillStyle = ridge.colour;
    ctx.fill();
  }

  // Grain, deterministic.
  const random = rng(7);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i < 2600; i++) {
    const x = random() * 1400;
    const y = random() * 2000;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  return canvas;
}

/** A star mascot with alpha: the archetypal cutout subject. */
function syntheticCutout() {
  const canvas = createCanvas(900, 1200);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 900, 1200);

  const cx = 450;
  const cy = 620;
  const outer = 360;
  const inner = 168;

  const body = ctx.createLinearGradient(150, 260, 760, 980);
  body.addColorStop(0, "#ffd36e");
  body.addColorStop(0.55, "#ff9f43");
  body.addColorStop(1, "#f2643c");

  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(80,26,8,0.55)";
  ctx.lineWidth = 14;
  ctx.stroke();

  // Face.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(cx + side * 92, cy - 36, 46, 0, Math.PI * 2);
    ctx.fillStyle = "#fff7e8";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + side * 84, cy - 28, 20, 0, Math.PI * 2);
    ctx.fillStyle = "#2a1826";
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy + 74, 74, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.strokeStyle = "#2a1826";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.stroke();

  // Two small floating sparkles, also transparent-backed.
  for (const [sx, sy, size] of [[150, 280, 44], [760, 340, 30]]) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "rgba(255,236,184,0.9)";
    ctx.fillRect(-size / 2, -size / 4, size, size / 2);
    ctx.fillRect(-size / 4, -size / 2, size / 2, size);
    ctx.restore();
  }

  return canvas;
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

/** A plausible app screen, so the device has real content. */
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

async function renderOne({ templateId, withBackdrop, withCutout, duotone, placement, anchor, width }) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const template = getTemplate(templateId);

  const backdropSetting = defaultBackdrop("demo-photo");
  const cutoutSetting = defaultCutout("demo-cutout");

  const spec = {
    width: W,
    height: H,
    profile: "ios",
    headline: "Build the streak",
    subhead: "Two taps a day, every day",
    screenshot: shot,
    palette,
    theme,
    seed: 12345,
    frame: getFrame("generic-iphone"),
    background: null,
    backdrop: withBackdrop
      ? {
          image: photo,
          settings: {
            ...backdropSetting,
            scrim: 0.2,
            duotone: duotone ? ["#0e1626", "#ffd9a8"] : null,
          },
        }
      : null,
    cutout: withCutout
      ? {
          image: cutout,
          settings: {
            ...cutoutSetting,
            ...(placement ? { placement } : {}),
            ...(anchor ? { anchor } : {}),
            ...(width ? { width } : {}),
          },
        }
      : null,
  };

  await drawSceneBackground(ctx, spec, template, spec.screenshot);
  drawMediaBehind(ctx, spec);
  template.render(ctx, spec);
  drawMediaFront(ctx, spec);
  return canvas;
}

// ---------------------------------------------------------------------------
// Opaque PNG encoding (colour type 2)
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
    raw[row] = 0; // filter: none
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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolour, no alpha
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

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
  if (colourType !== 2) {
    throw new Error(`${name}: expected PNG colour type 2, got ${colourType}`);
  }
  writeFileSync(join("out", name), buffer);
  const hash = createHash("sha256").update(buffer).digest("hex");
  console.log(
    `${name.padEnd(26)} ${(buffer.length / 1024).toFixed(0).padStart(5)} KB  colour type ${colourType}  ${hash.slice(0, 12)}`,
  );
  return { buffer, hash };
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

mkdirSync("out", { recursive: true });

const photoHero = await renderOne({
  templateId: "photo-01",
  withBackdrop: true,
  withCutout: false,
  duotone: true,
});
const photoPlain = await renderOne({ templateId: "photo-01", withBackdrop: false });
const photoNoDuotone = await renderOne({
  templateId: "photo-01",
  withBackdrop: true,
  duotone: false,
});

const cutoutHero = await renderOne({
  templateId: "cutout-01",
  withBackdrop: false,
  withCutout: true,
});
const cutoutPlain = await renderOne({ templateId: "cutout-01", withBackdrop: false });
const cutoutFront = await renderOne({
  templateId: "cutout-01",
  withBackdrop: false,
  withCutout: true,
  placement: "front",
  anchor: "right",
  width: 0.74,
});

const savedPhoto = save("p8-photo.png", photoHero);
const savedPhotoPlain = save("p8-photo-plain.png", photoPlain);
const savedNoDuotone = save("p8-photo-no-duotone.png", photoNoDuotone);
const savedCutout = save("p8-cutout.png", cutoutHero);
const savedCutoutPlain = save("p8-cutout-plain.png", cutoutPlain);
const savedCutoutFront = save("p8-cutout-front.png", cutoutFront);

const failures = [];
function check(label, ok, detail = "") {
  if (ok) console.log(`  ok  ${label}`);
  else {
    failures.push(label);
    console.error(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

console.log("\nAssertions");
check(
  "backdrop changes pixels",
  savedPhoto.hash !== savedPhotoPlain.hash,
  `${savedPhoto.hash.slice(0, 12)} vs ${savedPhotoPlain.hash.slice(0, 12)}`,
);
check(
  "duotone changes pixels",
  savedPhoto.hash !== savedNoDuotone.hash,
  `${savedPhoto.hash.slice(0, 12)} vs ${savedNoDuotone.hash.slice(0, 12)}`,
);
check(
  "cutout changes pixels",
  savedCutout.hash !== savedCutoutPlain.hash,
  `${savedCutout.hash.slice(0, 12)} vs ${savedCutoutPlain.hash.slice(0, 12)}`,
);
check(
  "cutout placement default (behind) vs front changes pixels",
  savedCutout.hash !== savedCutoutFront.hash,
  `${savedCutout.hash.slice(0, 12)} vs ${savedCutoutFront.hash.slice(0, 12)}`,
);

// P9 composition bug: the default cutout must sit on the edge opposite the
// device and cover at most ~25% of the device plate at 1320x2868.
const cutoutGeo = cutoutRect(cutout, W, H, defaultCutout("demo-cutout"));
const deviceW = 0.52 * W;
const deviceH = deviceW * (getFrame("generic-iphone").shell.h / getFrame("generic-iphone").shell.w);
const pad = 88;
const device = { x: W - deviceW - pad * 0.35, y: H - deviceH + H * 0.015, w: deviceW, h: deviceH };
const ix = Math.max(0, Math.min(cutoutGeo.x + cutoutGeo.w, device.x + device.w) - Math.max(cutoutGeo.x, device.x));
const iy = Math.max(0, Math.min(cutoutGeo.y + cutoutGeo.h, device.y + device.h) - Math.max(cutoutGeo.y, device.y));
const coverage = (ix * iy) / (device.w * device.h);
check(
  "default cutout covers <= 25% of the device plate",
  coverage <= 0.25,
  `coverage ${(coverage * 100).toFixed(1)}%`,
);
check(
  "default cutout anchors on the opposite edge from the device",
  cutoutGeo.x + cutoutGeo.w / 2 < device.x,
  `cutout centre ${Math.round(cutoutGeo.x + cutoutGeo.w / 2)} vs device left ${Math.round(device.x)}`,
);

// Determinism: the hero and a fresh identical render must encode identically.
const again = await renderOne({
  templateId: "photo-01",
  withBackdrop: true,
  withCutout: false,
  duotone: true,
});
const againBytes = encodeOpaquePng(again);
check(
  "determinism: same inputs twice",
  createHash("sha256").update(againBytes).digest("hex") === savedPhoto.hash,
);

if (failures.length > 0) {
  console.error(`\nP8 demo FAIL: ${failures.length} assertion(s).`);
  process.exit(1);
}
console.log("\nP8 demo OK: opaque output, media layers change pixels, deterministic.");
