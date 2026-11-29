/**
 * Deterministic synthetic demo assets.
 *
 * These stand in for photography while the product is being demonstrated: a
 * photo-like dusk landscape, a mascot cutout with real alpha, and a plausible
 * app screen. Everything is drawn from canvas geometry and a seeded PRNG — no
 * network, no third-party art, no real people. Reusing one generator keeps the
 * P8, P9 and reference demos visually consistent.
 */

import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const INTER = join("node_modules", "@fontsource", "inter", "files");
const SERIF = join("node_modules", "@fontsource", "instrument-serif", "files");

/** Register the same faces the browser build uses for previews. */
export function registerDemoFonts() {
  for (const weight of [400, 500, 600, 700, 800]) {
    try {
      GlobalFonts.registerFromPath(join(INTER, `inter-latin-${weight}-normal.woff`));
    } catch {
      // A missing weight falls back to the nearest registered face.
    }
  }
  try {
    GlobalFonts.registerFromPath(join(SERIF, "instrument-serif-latin-400-normal.woff"));
  } catch {
    // Serif is only used by the mono template.
  }
}

/** mulberry32 — small, fast, and stable across Node versions. */
export function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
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

/** A far ridge line with a little midpoint displacement, returned as points. */
function ridgePoints(width, baseY, amplitude, seed, steps = 7) {
  let points = [
    { x: 0, y: baseY },
    { x: width, y: baseY },
  ];
  const random = rng(seed);
  for (let pass = 0; pass < steps; pass++) {
    const next = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      next.push(a);
      next.push({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2 + (random() - 0.5) * amplitude * Math.pow(0.55, pass),
      });
    }
    next.push(points[points.length - 1]);
    points = next;
  }
  return points;
}

/**
 * A photo-like dusk landscape: layered sky, low sun, cloud bands, four ridges,
 * foreground silhouettes and soft grain. 1400×2000, deterministic.
 */
export function makePhoto(width = 1400, height = 2000) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const u = width / 1400;

  // Sky: indigo to a warm horizon, with a cool band above the glow.
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#10152e");
  sky.addColorStop(0.26, "#2c3358");
  sky.addColorStop(0.48, "#6c5872");
  sky.addColorStop(0.62, "#c47b61");
  sky.addColorStop(0.7, "#f0b06e");
  sky.addColorStop(0.78, "#8b5a55");
  sky.addColorStop(0.9, "#2c2438");
  sky.addColorStop(1, "#12121e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Airglow around the sun, low on the right third.
  const sunX = width * 0.46;
  const sunY = height * 0.57;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, width * 0.52);
  glow.addColorStop(0, "rgba(255,236,190,0.95)");
  glow.addColorStop(0.18, "rgba(255,205,140,0.55)");
  glow.addColorStop(0.5, "rgba(246,170,110,0.18)");
  glow.addColorStop(1, "rgba(246,170,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // The disc itself, with a slightly flattened edge.
  ctx.beginPath();
  ctx.arc(sunX, sunY, width * 0.055, 0, Math.PI * 2);
  ctx.fillStyle = "#fff4d6";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sunX, sunY, width * 0.07, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,220,160,0.24)";
  ctx.fill();

  // Haze crossing the disc: a real low sun is never a clean vector circle.
  const sunHaze = ctx.createLinearGradient(0, sunY - width * 0.06, 0, sunY + width * 0.08);
  sunHaze.addColorStop(0, "rgba(246,176,118,0)");
  sunHaze.addColorStop(0.52, "rgba(246,176,118,0.5)");
  sunHaze.addColorStop(1, "rgba(246,176,118,0)");
  ctx.fillStyle = sunHaze;
  ctx.fillRect(0, sunY - width * 0.06, width, width * 0.14);
  for (const [dy, ry, alpha] of [
    [width * 0.012, width * 0.014, 0.28],
    [width * 0.038, width * 0.01, 0.2],
  ]) {
    ctx.save();
    ctx.translate(sunX, sunY + dy);
    ctx.scale(1, ry / (width * 0.16));
    const streak = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.16);
    streak.addColorStop(0, `rgba(255,214,168,${alpha})`);
    streak.addColorStop(1, "rgba(255,214,168,0)");
    ctx.fillStyle = streak;
    ctx.beginPath();
    ctx.arc(0, 0, width * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Cloud bands: soft, stretched, warmer near the sun.
  const clouds = [
    [0.16, 0.2, 0.36, 0.03, 0.18],
    [0.58, 0.16, 0.3, 0.024, 0.14],
    [0.3, 0.32, 0.44, 0.036, 0.16],
    [0.78, 0.38, 0.36, 0.028, 0.12],
    [0.46, 0.49, 0.5, 0.04, 0.2],
    [0.12, 0.55, 0.26, 0.024, 0.12],
  ];
  for (const [cx, cy, rx, ry, alpha] of clouds) {
    ctx.save();
    ctx.translate(cx * width, cy * height);
    ctx.scale(1, ry / rx);
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * width);
    cloud.addColorStop(0, `rgba(255,222,190,${alpha})`);
    cloud.addColorStop(0.55, `rgba(255,210,175,${alpha * 0.45})`);
    cloud.addColorStop(1, "rgba(255,210,175,0)");
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.arc(0, 0, rx * width, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Four ridges, far to near. Each has a slightly different silhouette seed.
  const ridges = [
    { y: 0.66, amp: 0.055, colour: "#6b5368", seed: 11 },
    { y: 0.72, amp: 0.075, colour: "#46384f", seed: 23 },
    { y: 0.79, amp: 0.09, colour: "#2a2334", seed: 37 },
    { y: 0.87, amp: 0.07, colour: "#17141f", seed: 51 },
  ];
  ridges.forEach((ridge, index) => {
    const points = ridgePoints(width, height * ridge.y, height * ridge.amp, ridge.seed, 7);
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(points[0].x, points[0].y);
    for (const point of points) ctx.lineTo(point.x, point.y);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fillStyle = ridge.colour;
    ctx.fill();

    // A thin rim light on the far ridges catches the sun.
    if (index < 2) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (const point of points) ctx.lineTo(point.x, point.y);
      ctx.strokeStyle = index === 0 ? "rgba(255,196,140,0.28)" : "rgba(255,178,130,0.16)";
      ctx.lineWidth = 2.5 * u;
      ctx.stroke();
    }
  });

  // Foreground treeline: simple conifer silhouettes, deliberately irregular.
  const random = rng(91);
  ctx.fillStyle = "#0b0b12";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.91);
  for (let x = 0; x <= width; x += 26 * u) {
    const h = (0.035 + random() * 0.05) * height;
    ctx.lineTo(x, height * 0.93 - h);
    ctx.lineTo(x + 13 * u, height * 0.935);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Haze just above the horizon keeps the ridges from stacking flat.
  const haze = ctx.createLinearGradient(0, height * 0.6, 0, height * 0.8);
  haze.addColorStop(0, "rgba(255,190,140,0)");
  haze.addColorStop(0.55, "rgba(255,190,140,0.2)");
  haze.addColorStop(1, "rgba(255,190,140,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, height * 0.6, width, height * 0.2);

  // Vignette.
  const vignette = ctx.createRadialGradient(
    width / 2,
    height * 0.48,
    width * 0.2,
    width / 2,
    height * 0.48,
    width * 0.85,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.34)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Soft grain: sparse light and dark flecks, deterministic.
  const grain = rng(7);
  for (let i = 0; i < 9000; i++) {
    const x = grain() * width;
    const y = grain() * height;
    const light = grain() > 0.48;
    ctx.fillStyle = light ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.055)";
    ctx.fillRect(x, y, 1.4 * u, 1.4 * u);
  }

  return canvas;
}

/**
 * A rounded mascot cutout with a face and real alpha. No real person, no
 * third-party art: a friendly bean with eyes, blush and a smile.
 */
export function makeCutout(width = 900, height = 1200) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height * 0.52;
  const bodyW = width * 0.56;
  const bodyH = height * 0.52;

  // Body: a soft pear/bean silhouette.
  const body = ctx.createLinearGradient(cx - bodyW, cy - bodyH, cx + bodyW, cy + bodyH);
  body.addColorStop(0, "#a89bff");
  body.addColorStop(0.42, "#8a78f2");
  body.addColorStop(1, "#5c49cf");
  ctx.beginPath();
  ctx.moveTo(cx, cy - bodyH * 0.62);
  ctx.bezierCurveTo(cx + bodyW * 0.55, cy - bodyH * 0.6, cx + bodyW * 0.62, cy + bodyH * 0.1, cx + bodyW * 0.35, cy + bodyH * 0.48);
  ctx.bezierCurveTo(cx + bodyW * 0.15, cy + bodyH * 0.66, cx - bodyW * 0.15, cy + bodyH * 0.66, cx - bodyW * 0.35, cy + bodyH * 0.48);
  ctx.bezierCurveTo(cx - bodyW * 0.62, cy + bodyH * 0.1, cx - bodyW * 0.55, cy - bodyH * 0.6, cx, cy - bodyH * 0.62);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();

  // Rim light along the top-left edge.
  ctx.save();
  ctx.clip();
  const rim = ctx.createLinearGradient(cx - bodyW * 0.5, cy - bodyH * 0.6, cx - bodyW * 0.1, cy);
  rim.addColorStop(0, "rgba(255,255,255,0.5)");
  rim.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Little feet.
  ctx.fillStyle = "#4b3bb0";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * bodyW * 0.22, cy + bodyH * 0.62, bodyW * 0.16, bodyH * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face plate.
  ctx.beginPath();
  ctx.ellipse(cx, cy + bodyH * 0.02, bodyW * 0.42, bodyH * 0.34, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#241d3d";
  ctx.fill();

  // Eyes with catchlights.
  for (const side of [-1, 1]) {
    const ex = cx + side * bodyW * 0.17;
    const ey = cy - bodyH * 0.04;
    ctx.beginPath();
    ctx.arc(ex, ey, bodyW * 0.075, 0, Math.PI * 2);
    ctx.fillStyle = "#fdfbff";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + bodyW * 0.012, ey + bodyH * 0.008, bodyW * 0.034, 0, Math.PI * 2);
    ctx.fillStyle = "#1b1730";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - bodyW * 0.012, ey - bodyH * 0.014, bodyW * 0.012, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  }

  // Smile.
  ctx.beginPath();
  ctx.arc(cx, cy + bodyH * 0.07, bodyW * 0.12, 0.16 * Math.PI, 0.84 * Math.PI);
  ctx.strokeStyle = "#fdfbff";
  ctx.lineWidth = bodyW * 0.03;
  ctx.lineCap = "round";
  ctx.stroke();

  // Blush.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * bodyW * 0.24, cy + bodyH * 0.07, bodyW * 0.07, bodyH * 0.035, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,150,178,0.5)";
    ctx.fill();
  }

  // A small leaf sprout, so the mascot has a silhouette detail.
  ctx.beginPath();
  ctx.moveTo(cx + bodyW * 0.02, cy - bodyH * 0.61);
  ctx.quadraticCurveTo(cx + bodyW * 0.16, cy - bodyH * 0.78, cx + bodyW * 0.3, cy - bodyH * 0.7);
  ctx.quadraticCurveTo(cx + bodyW * 0.17, cy - bodyH * 0.58, cx + bodyW * 0.02, cy - bodyH * 0.61);
  ctx.closePath();
  ctx.fillStyle = "#9fe3b3";
  ctx.fill();

  return canvas;
}

/** A plausible calm-habits app screen, so the device has real content. */
export function makeShot() {
  const w = 952;
  const h = 2064;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#101016";
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = "#f3f3f0";
  ctx.font = `800 78px Inter, Segoe UI, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText("Today", 64, 196);
  ctx.fillStyle = "#8b8b96";
  ctx.font = `400 38px Inter, Segoe UI, sans-serif`;
  ctx.fillText("3 of 5 habits done", 64, 252);

  ctx.fillStyle = "#1b1b22";
  roundRect(ctx, 48, 320, w - 96, 460, 40);
  ctx.fill();

  ctx.strokeStyle = "#26262f";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(w / 2, 510, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#8a78f2";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(w / 2, 510, 128, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.24);
  ctx.stroke();

  ctx.fillStyle = "#f3f3f0";
  ctx.font = `800 82px Inter, Segoe UI, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText("62%", w / 2, 536);
  ctx.fillStyle = "#8b8b96";
  ctx.font = `400 34px Inter, Segoe UI, sans-serif`;
  ctx.fillText("this week", w / 2, 580);
  ctx.textAlign = "left";

  const rows = [
    ["Morning run", "5 day streak", true],
    ["Read 20 pages", "12 day streak", true],
    ["Meditate", "3 day streak", false],
    ["No sugar", "1 day streak", false],
  ];
  let y = 850;
  for (const [title, sub, done] of rows) {
    ctx.fillStyle = "#17171d";
    roundRect(ctx, 48, y, w - 96, 168, 32);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(120, y + 84, 32, 0, Math.PI * 2);
    ctx.fillStyle = done ? "#8a78f2" : "#2a2a34";
    ctx.fill();
    ctx.fillStyle = "#f3f3f0";
    ctx.font = `600 40px Inter, Segoe UI, sans-serif`;
    ctx.fillText(title, 184, y + 72);
    ctx.fillStyle = "#8b8b96";
    ctx.font = `400 32px Inter, Segoe UI, sans-serif`;
    ctx.fillText(sub, 184, y + 122);
    y += 196;
  }

  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, h - 140, w, 140);
  ctx.fillStyle = "#8a78f2";
  roundRect(ctx, w / 2 - 40, h - 86, 80, 10, 5);
  ctx.fill();
  return canvas;
}

// ---------------------------------------------------------------------------
// Opaque PNG output (colour type 2), shared by the demos.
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

export function encodeOpaquePng(canvas) {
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

export function savePng(outDir, name, canvas) {
  mkdirSync(outDir, { recursive: true });
  const buffer = encodeOpaquePng(canvas);
  const colourType = buffer[25];
  if (colourType !== 2) throw new Error(`${name}: expected PNG colour type 2, got ${colourType}`);
  writeFileSync(join(outDir, name), buffer);
  const hash = createHash("sha256").update(buffer).digest("hex");
  console.log(
    `${name.padEnd(26)} ${(buffer.length / 1024).toFixed(0).padStart(5)} KB  colour type ${colourType}  ${hash.slice(0, 12)}`,
  );
  return { buffer, hash, colourType };
}
