/**
 * Generate abstract WebP art textures for the `art` background family.
 *
 * Programmatic colour fields: soft seeded blobs over the preset base, with a
 * whisper of grain composited on top. NO text, NO logos, NO trademarks.
 *
 * Batch 0 fix: the previous version seeded the noise with `id.length` — every
 * id ("art-01".."art-14") has length 6, so all fourteen seeds were identical,
 * and the full-canvas `putImageData` noise then overwrote the blobs entirely.
 * Every preset here derives its seed from its own id + base colour, draws its
 * blobs from that seed, and composites grain at low alpha instead of opaque.
 *
 * Run:  node scripts/generate-art.mjs
 */

import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
const canvasMod = await import("@napi-rs/canvas");
const { Canvas } = canvasMod;

const ROOT = join(fileURLToPath(new URL("..", import.meta.url)));
// public/art/ is copied verbatim to dist/art/ by Vite and fetched lazily by
// URL — static src imports would crash Node/tsx consumers (parity script).
const OUT = ROOT + "/public/art";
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

/** FNV-1a hash of the preset id + base — a distinct seed per preset. */
function seedFor(p) {
  let h = 0x811c9dc5 >>> 0;
  for (const ch of `${p.id}:${p.base}`) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawBlob(ctx, cx, cy, rx, ry, rot, rng) {
  ctx.beginPath();
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const a = rot + (i / steps) * Math.PI * 2;
    const r = 0.72 + rng() * 0.5;
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

for (const p of presets) {
  const canvas = new Canvas(W, H);
  const ctx = canvas.getContext("2d");
  const base = parseHex(p.base);
  const rng = mulberry32(seedFor(p));

  ctx.fillStyle = `rgb(${base.r},${base.g},${base.b})`;
  ctx.fillRect(0, 0, W, H);

  // Light/dark soft fields drifting from the base, positions from the seed.
  for (let i = 0; i < 16; i++) {
    const lift = (rng() - 0.38) * 90;
    const c = Math.max(0, Math.min(255, Math.round(base.r + lift)));
    const g = Math.max(0, Math.min(255, Math.round(base.g + lift * (0.7 + rng() * 0.5))));
    const b = Math.max(0, Math.min(255, Math.round(base.b + lift * (0.7 + rng() * 0.5))));
    ctx.fillStyle = `rgba(${c},${g},${b},${0.10 + rng() * 0.16})`;
    drawBlob(
      ctx,
      rng() * W,
      rng() * H,
      180 + rng() * 520,
      140 + rng() * 420,
      rng() * Math.PI * 2,
      rng,
    );
    ctx.fill();
  }

  // Grain: rendered on its own surface and composited at low alpha so it
  // textures the fields instead of replacing them.
  const grain = new Canvas(W, H);
  const gctx = grain.getContext("2d");
  const image = gctx.createImageData(W, H);
  const grng = mulberry32(seedFor(p) ^ 0x9e3779b9);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.floor(grng() * 255);
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  gctx.putImageData(image, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.drawImage(grain, 0, 0);
  ctx.restore();

  const buf = canvas.toBuffer("image/webp", { quality: 0.82 });
  writeFileSync(`${OUT}/${p.id}.webp`, buf);
  console.log(`${p.id}.webp -> ${(buf.length / 1024).toFixed(0)} KB`);
}

console.log("done");
