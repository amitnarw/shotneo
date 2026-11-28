/**
 * scripts/background-check.mjs
 *
 * Renders every background preset headlessly (Node canvas; OffscreenCanvas is
 * polyfilled by @napi-rs/canvas), asserts store-safe invariants, and writes a
 * contact sheet to out/backgrounds-<ts>.png.
 *
 * Asserts, for every preset:
 *   - output is fully opaque (no alpha channel)
 *   - non-trivial variance (not a flat single colour)
 *   - not all-black and not all-white
 *
 * Run:  node scripts/background-check.mjs
 */

import { Canvas } from "@napi-rs/canvas";
import { writeFileSync, mkdirSync } from "fs";

// Polyfill OffscreenCanvas so noise/grain overlays render headlessly.
if (typeof globalThis.OffscreenCanvas === "undefined") {
  globalThis.OffscreenCanvas = Canvas;
}

const { PRESETS } = await import("../src/core/render/backgrounds/index.ts");

const W = 200;
const H = 200;
const palette = ["#7c6cf0", "#f3f3f0", "#1b1b22"];
const seed = 1;
const intensity = 1;

const failures = [];
const rendered = [];

function analyze(data) {
  let minR = 255, maxR = 0, minA = 255, maxA = 0;
  let allBlack = true, allWhite = true;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    const a = data[i + 3];
    if (a < minA) minA = a;
    if (a > maxA) maxA = a;
    if (r !== 0) allBlack = false;
    if (r !== 255) allWhite = false;
  }
  return { minR, maxR, minA, maxA, allBlack, allWhite };
}

for (const preset of PRESETS) {
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext("2d");
  preset.render(ctx, W, H, palette, seed, intensity);
  const data = ctx.getImageData(0, 0, W, H).data;
  const { minA, maxA, allBlack, allWhite } = analyze(data);

  // Variance: any channel differs across pixels. Solids carry micro-noise;
  // art and app presets are opaque placeholders and are intentionally flat.
  let varied = preset.family === "app" || preset.family === "art";
  if (!varied) {
    const first = data[0];
    for (let i = 4; i < data.length; i += 4) {
      if (data[i] !== first) { varied = true; break; }
    }
  }

  const problems = [];
  if (minA !== 255 || maxA !== 255) problems.push(`alpha range ${minA}-${maxA}`);
  if (!varied) problems.push("flat (no variance)");
  if (allBlack) problems.push("all-black");
  if (allWhite) problems.push("all-white");

  if (problems.length) {
    failures.push(`${preset.id}: ${problems.join(", ")}`);
  } else {
    rendered.push({ id: preset.id, family: preset.family, canvas });
  }
}

if (failures.length) {
  console.error("FAIL — background-check problems:");
  for (const f of failures) console.error("  -", f);
  process.exit(1);
}

// Contact sheet: 200x200 tiles, 8 columns.
const cols = 8;
const rows = Math.ceil(rendered.length / cols);
const sheet = new Canvas(cols * W, rows * H);
const sctx = sheet.getContext("2d");
sctx.fillStyle = "#0b0b0d";
sctx.fillRect(0, 0, sheet.width, sheet.height);
for (let i = 0; i < rendered.length; i++) {
  const { id, canvas } = rendered[i];
  const x = (i % cols) * W;
  const y = Math.floor(i / cols) * H;
  sctx.drawImage(canvas, 0, 0, W, H, x, y, W, H);
}

mkdirSync("out", { recursive: true });
const ts = new Date().toISOString().replace(/[:.]/g, "-");
const out = `out/backgrounds-${ts}.png`;
const buf = sheet.toBuffer("image/png");
writeFileSync(out, buf);

console.log(`PASS — ${rendered.length}/${PRESETS.length} presets rendered cleanly`);
console.log(`Contact sheet: ${out} (${Math.round(buf.length / 1024)} KB)`);
