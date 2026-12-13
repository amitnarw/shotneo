/**
 * Generate abstract WebP art placeholders for the `art` background family.
 *
 * These are programmatic abstract textures: noise fields, gradients, soft
 * blobs, iridescent swirls. NO text, NO logos, NO trademarks, NO faces.
 *
 * Each output is a ~120–200 KB WebP at 1320×2868 (shotneo design size).
 * Run:  node scripts/generate-art.mjs
 */

import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
const canvasMod = await import("@napi-rs/canvas");
const { Canvas } = canvasMod;

const ROOT = join(fileURLToPath(new URL("..", import.meta.url)));
const OUT = ROOT + "/src/assets/art";
const W = 1320;
const H = 2868;

mkdirSync(OUT, { recursive: true });

const presets = [
  { id: "art-01", name: "glass-swell", base: "#0f172a" },
  { id: "art-02", name: "iridescent-foil", base: "#7c3aed" },
  { id: "art-03", name: "painted-plaster", base: "#f8fafc" },
  { id: "art-04", name: "deep-swell", base: "#020617" },
  { id: "art-05", name: "sand-drift", base: "#f5f3e4" },
  { id: "art-06", name: "ink-wash", base: "#111827" },
  { id: "art-07", name: "pearlescent", base: "#fce7f3" },
  { id: "art-08", name: "graphite-haze", base: "#374151" },
  { id: "art-09", name: "amber-glow", base: "#f59e0b" },
  { id: "art-10", name: "deep-forest", base: "#064e3b" },
  { id: "art-11", name: "dusty-rose", base: "#fda4af" },
  { id: "art-12", name: "slate-mist", base: "#4b5563" },
  { id: "art-13", name: "lavender-drift", base: "#e9d5ff" },
  { id: "art-14", name: "midnight-ore", base: "#1e1b4b" },
];

function parseHex(hex) {
  const h = hex.replace("#", "");
  const n = Number.parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function noise(canvas, ctx, seed, amount) {
  const image = ctx.createImageData(W, H);
  let a = seed >>> 0;
  for (let i = 0; i < image.data.length; i += 4) {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const v = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    const n = Math.floor((v - 0.5) * 2 * amount + 128);
    image.data[i] = n;
    image.data[i + 1] = n;
    image.data[i + 2] = n;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

function drawBlob(ctx, cx, cy, rx, ry, rot) {
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(rot) * rx, cy + Math.sin(rot) * ry);
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    const a = rot + (i / steps) * Math.PI * 2;
    const r = 0.7 + Math.sin(i * 1.3) * 0.3;
    ctx.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r);
  }
  ctx.closePath();
}

for (const p of presets) {
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext("2d");
  const base = parseHex(p.base);

  ctx.fillStyle = `rgb(${base.r},${base.g},${base.b})`;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 12; i++) {
    const c = Math.floor((base.r + i * 18) % 256);
    const g = Math.floor((base.g + i * 23) % 256);
    const b = Math.floor((base.b + i * 31) % 256);
    ctx.fillStyle = `rgba(${c},${g},${b},${0.06 + (i % 5) * 0.04})`;
    const cx = (i / 12) * W + (i * 77) % W;
    const cy = (i / 12) * H + (i * 131) % H;
    const rx = 150 + (i * 91) % 400;
    const ry = 120 + (i * 61) % 300;
    drawBlob(ctx, cx, cy, rx, ry, i * 0.9);
    ctx.fill();
  }

  noise(canvas, ctx, p.id.length, 26);

  try {
    ctx.filter = "blur(4px)";
    ctx.filter = "none";
    noise(canvas, ctx, p.id.length * 31, 14);
  } catch {
    // blur may not be supported; fine.
  }

  const buf = canvas.toBuffer("image/webp", { quality: 0.88 });
  writeFileSync(`${OUT}/${p.id}.webp`, buf);
  console.log(`${p.id}.webp -> ${(buf.length / 1024).toFixed(0)} KB`);
}

console.log("done");
