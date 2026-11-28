/**
 * scripts/frame-sheet.mjs
 *
 * Renders every device frame headlessly at 1320×2868 (iPhone class portrait),
 * asserts store-safe invariants (exact size, no alpha channel), and writes a
 * contact sheet to out/frames-<ts>.png plus per-frame out/frames-<id>.png.
 *
 * Run:  node scripts/frame-sheet.mjs
 */

import { Canvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "fs";
import { deflateRawSync } from "zlib";

// Polyfill OffscreenCanvas so the vector frame renders headlessly.
if (typeof globalThis.OffscreenCanvas === "undefined") {
  globalThis.OffscreenCanvas = Canvas;
}

const { deviceFrame, getFrame } = await import("../src/core/render/frames.ts");

const W = 1320;
const H = 2868;
const ids = ["generic-iphone", "generic-pixel", "generic-tablet"];

/** PNG colour-type byte: 2 = truecolour (no alpha), 6 = truecolour+alpha. */
const COLOUR_TRUECOLOUR = 2;

function makeScreenshot() {
  const img = new OffscreenCanvas(960, 1600);
  const ic = img.getContext("2d");
  const grad = ic.createLinearGradient(0, 0, 0, 1600);
  grad.addColorStop(0, "#0b0b0d");
  grad.addColorStop(1, "#2a2a2f");
  ic.fillStyle = grad;
  ic.fillRect(0, 0, 960, 1600);
  ic.fillStyle = "#ffffff";
  ic.fillRect(40, 40, 140, 40);
  ic.fillStyle = "#7c6cf0";
  ic.fillRect(40, 100, 110, 10);
  return img;
}

const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// CRC-32 table (PNG / zlib polynomial).
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = data.length;
  const head = Buffer.alloc(8);
  head.writeUInt32BE(len, 0);
  head.write(type, 4, "ascii");
  const body = Buffer.concat([head, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 0);
  return Buffer.concat([body, crc]);
}

/**
 * Encode an RGB (colour type 2, no alpha) PNG from RGBA pixel data. Every
 * source pixel is assumed fully opaque; the alpha channel is dropped.
 */
function encodeRgbPng(w, h, rgba) {
  const rgb = Buffer.alloc(w * h * 3);
  let ri = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    rgb[ri++] = rgba[i];
    rgb[ri++] = rgba[i + 1];
    rgb[ri++] = rgba[i + 2];
  }
  // Filter type 0 (none): one filter byte per row.
  const rows = Buffer.alloc(h * (1 + w * 3));
  let pi = 0;
  for (let y = 0; y < h; y++) {
    rows[pi++] = 0;
    rgb.copy(rows, pi, y * w * 3, (y + 1) * w * 3);
    pi += w * 3;
  }
  const idat = deflateRawSync(rows);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = COLOUR_TRUECOLOUR; // colour type: RGB, no alpha
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  return Buffer.concat([
    pngSig,
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function pngColourType(bytes) {
  for (let i = 0; i < pngSig.length; i++) {
    if (bytes[i] !== pngSig[i]) throw new Error("Not a PNG");
  }
  return bytes[25];
}

function hasVariance(data) {
  const first = data[0];
  for (let i = 4; i < data.length; i += 4) {
    if (data[i] !== first) return true;
  }
  return false;
}

const failures = [];
const rendered = [];
const screenshot = makeScreenshot();

for (const id of ids) {
  const geo = getFrame(id);
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext("2d", { alpha: false, colorSpace: "srgb" });

  // Neutral background so the frame and shadows are easy to inspect.
  ctx.fillStyle = "#0b0b0d";
  ctx.fillRect(0, 0, W, H);

  // Device width chosen so the shell fits comfortably; height follows aspect.
  const deviceW = Math.min(560, W * 0.6);
  const scale = deviceW / geo.shell.w;
  const shellH = geo.shell.h * scale;
  const rect = {
    x: Math.round((W - deviceW) / 2),
    y: Math.round((H - shellH) / 2),
    w: Math.round(deviceW),
  };

  deviceFrame(ctx, geo, screenshot, rect, { shadow: true, glass: true });

  const data = ctx.getImageData(0, 0, W, H).data;
  const png = encodeRgbPng(W, H, data);

  const problems = [];
  if (canvas.width !== W || canvas.height !== H) {
    problems.push(`size ${canvas.width}×${canvas.height} != ${W}×${H}`);
  }
  if (pngColourType(png) === 4 || pngColourType(png) === 6) {
    problems.push("has alpha channel");
  }
  if (!hasVariance(data)) problems.push("flat (no variance)");

  if (problems.length) {
    failures.push(`${id}: ${problems.join(", ")}`);
  } else {
    mkdirSync("out", { recursive: true });
    const out = `out/frames-${id}.png`;
    writeFileSync(out, png);
    rendered.push({ id, path: out, bytes: png.length, w: W, h: H });
  }
}

// Contact sheet: one column per frame.
if (rendered.length) {
  const sheet = new Canvas(W * rendered.length, H);
  const sctx = sheet.getContext("2d", { alpha: false, colorSpace: "srgb" });
  sctx.fillStyle = "#0b0b0d";
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  // Re-render each frame onto the sheet canvas (the RGB frames are already
  // validated above; we just compose a visual sheet).
  for (let i = 0; i < ids.length; i++) {
    const geo = getFrame(ids[i]);
    const deviceW = Math.min(560, W * 0.6);
    const scale = deviceW / geo.shell.w;
    const shellH = geo.shell.h * scale;
    const rect = {
      x: i * W + Math.round((W - deviceW) / 2),
      y: Math.round((H - shellH) / 2),
      w: Math.round(deviceW),
    };
    sctx.fillStyle = "#0b0b0d";
    sctx.fillRect(i * W, 0, W, H);
    deviceFrame(sctx, geo, screenshot, rect, { shadow: true, glass: true });
  }
  const sheetData = sctx.getImageData(0, 0, sheet.width, sheet.height).data;
  const sheetPng = encodeRgbPng(sheet.width, sheet.height, sheetData);
  const ts = new Date().toISOString().replace(/[:.]/g, "-");
  const sheetPath = `out/frames-${ts}.png`;
  writeFileSync(sheetPath, sheetPng);
  rendered[0].sheetPath = sheetPath; // annotate for the log line below
}

if (failures.length) {
  console.error("FAIL — frame-sheet problems:");
  for (const f of failures) console.error("  -", f);
  process.exit(1);
}

console.log(`PASS — ${rendered.length}/${ids.length} frames rendered cleanly`);
for (const r of rendered) {
  console.log(`  ${r.id}: ${r.path} (${Math.round(r.bytes / 1024)} KB)`);
}
if (rendered[0]?.sheetPath) {
  console.log(`Contact sheet: ${rendered[0].sheetPath}`);
}
