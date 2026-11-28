/**
 * Headless render of the OG card and favicons.
 *
 *   node scripts/make-og.mjs
 *
 * Writes public/og.png (1200×630), public/favicon-32.png (32×32) and
 * public/apple-touch-icon.png (180×180) using @napi-rs/canvas — the same canvas
 * stack the renderer uses, so the card is dogfooded end to end.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const canvasMod = await import("@napi-rs/canvas");
const { Canvas, GlobalFonts } = canvasMod;

const ROOT = join(fileURLToPath(new URL("..", import.meta.url)));
const OUT = join(ROOT, "public");

const INTER_BOLD = join(ROOT, "node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2");
const INSTRUMENT = join(
  ROOT,
  "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
);

function registerFont(path, family, weight) {
  try {
    if (existsSync(path)) GlobalFonts.registerFromPath(path, family, { weight, style: "normal" });
  } catch {
    /* font registration is optional; system fallbacks take over */
  }
}

registerFont(INSTRUMENT, "Instrument Serif", 700);
registerFont(INTER_BOLD, "Inter", 800);

const W = 1200;
const H = 630;
const canvas = new Canvas(W, H);
const ctx = canvas.getContext("2d");

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

/* ---------------- background ---------------- */
const bg = ctx.createLinearGradient(0, 0, 0, H);
bg.addColorStop(0, "#0a0a0f");
bg.addColorStop(1, "#14141c");
ctx.fillStyle = bg;
ctx.fillRect(0, 0, W, H);

const glow = ctx.createRadialGradient(160, 340, 0, 160, 340, 320);
glow.addColorStop(0, "rgba(124, 108, 240, 0.16)");
glow.addColorStop(1, "rgba(124, 108, 240, 0)");
ctx.fillStyle = glow;
ctx.fillRect(0, 0, W, H);

const glow2 = ctx.createRadialGradient(1080, 90, 0, 1080, 90, 420);
glow2.addColorStop(0, "rgba(124, 108, 240, 0.09)");
glow2.addColorStop(1, "rgba(124, 108, 240, 0)");
ctx.fillStyle = glow2;
ctx.fillRect(0, 0, W, H);

/* ---------------- wordmark ---------------- */
ctx.fillStyle = "#f3f3f0";
ctx.font = "800 110px 'Instrument Serif', serif";
ctx.textBaseline = "alphabetic";
ctx.fillText("shotwright", 84, 320);

ctx.fillStyle = "#7c6cf0";
ctx.fillRect(84, 272, 5, 26);

/* ---------------- subtitle ---------------- */
ctx.fillStyle = "#a6a6b0";
ctx.font = "600 24px 'Inter', sans-serif";
const lines = [
  "Store-ready screenshots",
  "for the App Store and Google Play.",
  "Everything renders in your browser — nothing is uploaded.",
];
let y = 374;
for (const line of lines) {
  ctx.fillText(line, 84, y);
  y += 36;
}

/* ---------------- device mockup ---------------- */
const pw = 280;
const ph = 560;
const px = W - pw - 64;
const py = (H - ph) / 2;

// Phone shell.
ctx.fillStyle = "#101016";
roundRect(ctx, px, py, pw, ph, 50);
ctx.fill();

// Screen.
const sx = px + 24;
const sy = py + 42;
const sw = pw - 48;
const sh = ph - 84;
const screenGrad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
screenGrad.addColorStop(0, "#14141a");
screenGrad.addColorStop(1, "#0e0e12");
ctx.fillStyle = screenGrad;
roundRect(ctx, sx, sy, sw, sh, 34);
ctx.fill();

// Status bar.
ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
ctx.fillRect(sx + 18, sy + 18, sw - 36, 22);
for (let i = 0; i < 3; i++) {
  ctx.beginPath();
  ctx.arc(sx + 34 + i * 22, sy + 29, 3, 0, Math.PI * 2);
  ctx.fillStyle = i < 2 ? "#f3f3f0" : "rgba(243, 243, 240, 0.45)";
  ctx.fill();
}

// Header.
ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
ctx.fillRect(sx + 18, sy + 60, sw - 36, 50);
ctx.fillStyle = "#f3f3f0";
ctx.font = "700 18px 'Inter', sans-serif";
ctx.fillText("Your app", sx + 34, sy + 96);

// Big metric.
ctx.fillStyle = "#f3f3f0";
ctx.font = "800 40px 'Inter', sans-serif";
ctx.fillText("+38%", sx + 34, sy + 170);
ctx.fillStyle = "#a6a6b0";
ctx.font = "16px 'Inter', sans-serif";
ctx.fillText("completion versus last month", sx + 34, sy + 206);

// Rows.
let ry = sy + 240;
for (let i = 0; i < 3; i++) {
  ctx.fillStyle = i === 1 ? "#1c1c24" : "#16161c";
  roundRect(ctx, sx + 34, ry, sw - 68, 78, 16);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx + 66, ry + 39, 16, 0, Math.PI * 2);
  ctx.fillStyle = i === 1 ? "#7c6cf0" : "#262630";
  ctx.fill();
  ry += 100;
}

// Tab bar.
ctx.fillStyle = "#0b0b10";
ctx.fillRect(sx + 18, sy + sh - 62, sw - 36, 62);
for (let i = 0; i < 4; i++) {
  ctx.beginPath();
  ctx.arc(sx + 42 + i * 46, sy + sh - 36, 12, 0, Math.PI * 2);
  ctx.fillStyle = i === 1 ? "#7c6cf0" : "#262630";
  ctx.fill();
}

// Camera island.
ctx.fillStyle = "#1a1a24";
roundRect(ctx, px + pw / 2 - 46, py + 26, 92, 22, 11);
ctx.fill();
ctx.fillStyle = "#7c6cf0";
ctx.beginPath();
ctx.arc(px + pw / 2 - 14, py + 37, 4.5, 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "#f3f3f0";
ctx.beginPath();
ctx.arc(px + pw / 2 + 10, py + 37, 3.5, 0, Math.PI * 2);
ctx.fill();

mkdirSync(OUT, { recursive: true });

const og = canvas.toBuffer("image/png");
writeFileSync(join(OUT, "og.png"), og);
console.log(`wrote public/og.png (${(og.length / 1024).toFixed(0)} KB)`);

/* ---------------- favicons ---------------- */
function drawMark(ctx, size, accent = "#7c6cf0") {
  ctx.fillStyle = "#101016";
  ctx.fillRect(0, 0, size, size);
  const pad = size * 0.18;
  const m = size - pad * 2;
  ctx.fillStyle = "#f3f3f0";
  roundRect(ctx, pad, pad + size * 0.06, m, m * 0.78, size * 0.12);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(pad + m * 0.78, pad + m * 0.28, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
}

for (const [name, size] of [["favicon-32.png", 32], ["apple-touch-icon.png", 180]]) {
  const icon = new Canvas(size, size);
  const ictx = icon.getContext("2d");
  drawMark(ictx, size);
  const buf = icon.toBuffer("image/png");
  writeFileSync(join(OUT, name), buf);
  console.log(`wrote public/${name} (${(buf.length / 1024).toFixed(0)} KB)`);
}

console.log("done");
