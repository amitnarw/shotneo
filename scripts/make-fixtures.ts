/**
 * Draws the analyzer fixture set into `tests/fixtures/screens/`.
 *
 *   npx tsx scripts/make-fixtures.ts
 *
 * The screens are synthetic on purpose: each one exaggerates exactly one signal
 * (rows, bars, a keypad, a logo) so a failing gate points at a rule, not at a
 * real-world screenshot. Rerun only when the fixtures need to change; the PNGs are
 * committed because they are test data.
 */
import { createCanvas } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 526;
const H = 1140;
const OUT = join("tests", "fixtures", "screens");

type Ctx = ReturnType<ReturnType<typeof createCanvas>["getContext"]>;

function canvas(): ReturnType<typeof createCanvas> {
  return createCanvas(W, H);
}

function roundRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  colour: string,
): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

/** A text stand-in: a short rounded bar. */
function line(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string): void {
  roundRect(ctx, x, y, w, h, h / 2, colour);
}

function statusBar(ctx: Ctx): void {
  line(ctx, 24, 24, 92, 18, "#8b8b96");
  line(ctx, 430, 24, 72, 18, "#8b8b96");
}

function homeIndicator(ctx: Ctx): void {
  line(ctx, (W - 160) / 2, H - 28, 160, 10, "#c7c7cf");
}

function tabBar(ctx: Ctx, dark: boolean, active: number): void {
  const y = H - 110;
  ctx.fillStyle = dark ? "#0b0b10" : "#f2f2f6";
  ctx.fillRect(0, y, W, 110);
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, 70 + i * 110, y + 34, 34, 34, 17, i === active ? "#7c6cf0" : dark ? "#3a3a46" : "#c9c9d2");
  }
}

function save(name: string, draw: (ctx: Ctx) => void): void {
  const c = canvas();
  const ctx = c.getContext("2d");
  draw(ctx);
  writeFileSync(join(OUT, name), c.toBuffer("image/png"));
  console.log(`wrote ${name}`);
}

mkdirSync(OUT, { recursive: true });

// ------------------------------------------------------------------- list, dark
function drawList(ctx: Ctx, variant = 0): void {
  ctx.fillStyle = "#101016";
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx);
  line(ctx, 24, 84, 150, 30, "#f3f3f0");
  line(ctx, 24, 128, 96, 16, "#8b8b96");

  const rows = ["Morning run", "Read 20 pages", "Meditate", "No sugar", "Walk the dog"];
  rows.forEach((_, index) => {
    const y = 200 + index * 150;
    roundRect(ctx, 24, y, W - 48, 128, 22, "#1b1b24");
    roundRect(ctx, 48, y + 40, 48, 48, 24, index === variant ? "#e07a5f" : "#7c6cf0");
    line(ctx, 116, y + 40, 158 + index * 9, 20, "#f3f3f0");
    line(ctx, 116, y + 76, 108, 14, "#8b8b96");
    line(ctx, W - 76, y + 52, 24, 24, "#3a3a46");
  });

  tabBar(ctx, true, 0);
  homeIndicator(ctx);
}

// ------------------------------------------------------------------ chart, light
function drawChart(ctx: Ctx): void {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx);
  line(ctx, 24, 84, 128, 28, "#111118");
  line(ctx, 24, 126, 78, 14, "#9a9aa5");

  // Three KPI cards.
  for (let i = 0; i < 3; i++) {
    const x = 24 + i * 162;
    roundRect(ctx, x, 190, 150, 120, 18, "#f1f1f5");
    line(ctx, x + 18, 220, 54, 34, "#111118");
    line(ctx, x + 18, 270, 84, 12, "#9a9aa5");
  }

  // Five bars, clearly separated.
  const values = [0.34, 0.52, 0.44, 0.72, 0.62];
  values.forEach((value, index) => {
    const h = value * 420;
    const x = 48 + index * 90;
    roundRect(ctx, x, 980 - h, 62, h, 14, index === 3 ? "#7c6cf0" : "#dedee6");
  });

  line(ctx, 32, 1000, W - 64, 3, "#d7d7de");
  line(ctx, 24, 1040, 166, 18, "#9a9aa5");
  tabBar(ctx, false, 1);
  homeIndicator(ctx);
}

// ------------------------------------------------------------------- map, colour
function drawMap(ctx: Ctx): void {
  ctx.fillStyle = "#e7f0e4";
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx);

  roundRect(ctx, 0, 150, 300, 260, 0, "#8fd694");
  roundRect(ctx, 330, 90, 196, 300, 0, "#a8d8f0");
  roundRect(ctx, 0, 430, 220, 320, 0, "#f7d488");
  roundRect(ctx, 250, 470, 276, 260, 0, "#9fd9c0");
  roundRect(ctx, 0, 780, 300, 260, 0, "#a8d8f0");
  roundRect(ctx, 330, 800, 196, 240, 0, "#8fd694");

  // Roads.
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(0, 420);
  ctx.lineTo(W, 400);
  ctx.moveTo(300, 0);
  ctx.lineTo(320, H);
  ctx.moveTo(0, 780);
  ctx.lineTo(W, 760);
  ctx.stroke();

  // Pin.
  roundRect(ctx, 248, 330, 44, 44, 22, "#e74c3c");

  tabBar(ctx, false, 1);
  homeIndicator(ctx);
}

// -------------------------------------------------------------- keyboard, open
function drawKeyboard(ctx: Ctx): void {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx);
  line(ctx, 24, 80, 160, 26, "#111118");

  roundRect(ctx, 24, 150, W - 48, 90, 16, "#f1f1f5");
  line(ctx, 44, 178, 120, 16, "#8b8b96");
  roundRect(ctx, 24, 270, W - 48, 90, 16, "#f1f1f5");
  line(ctx, 44, 298, 96, 16, "#8b8b96");
  line(ctx, 24, 400, W - 48, 60, "#dfe1e6");

  // Keypad: suggestion strip plus four key rows.
  ctx.fillStyle = "#d3d6db";
  ctx.fillRect(0, 660, W, H - 660);

  const rows = [
    { y: 690, keys: 3, h: 44 },
    { y: 800, keys: 10, h: 62 },
    { y: 878, keys: 9, h: 62 },
    { y: 956, keys: 9, h: 62 },
    { y: 1034, keys: 9, h: 62 },
  ];

  rows.forEach((row) => {
    const gap = 12;
    const keyWidth = (W - gap * (row.keys + 1)) / row.keys;
    for (let i = 0; i < row.keys; i++) {
      roundRect(ctx, gap + i * (keyWidth + gap), row.y, keyWidth, row.h, 8, "#ffffff");
    }
  });
}

// ------------------------------------------------------------- empty, centred
function drawEmpty(ctx: Ctx): void {
  ctx.fillStyle = "#fbfbfd";
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx);
  line(ctx, 24, 84, 110, 26, "#111118");
  roundRect(ctx, (W - 96) / 2, 460, 96, 96, 24, "#e4e4ec");
  line(ctx, (W - 190) / 2, 600, 190, 18, "#c3c3cd");
  line(ctx, (W - 140) / 2, 632, 140, 14, "#d6d6de");
  tabBar(ctx, false, 0);
  homeIndicator(ctx);
}

// --------------------------------------------------------------- paywall
function drawPaywall(ctx: Ctx): void {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx);
  line(ctx, 52, 110, 300, 30, "#111118");
  line(ctx, 52, 158, 210, 16, "#9a9aa5");

  const rows = ["Unlimited projects", "Offline access", "Priority support"];
  rows.forEach((_, index) => {
    const y = 260 + index * 130;
    roundRect(ctx, 52, y, 30, 30, 15, "#7c6cf0");
    line(ctx, 100, y + 6, 200 + index * 20, 18, "#5f5f6a");
  });

  roundRect(ctx, 52, 760, W - 104, 84, 42, "#7c6cf0");
  line(ctx, 196, 792, 134, 20, "#ffffff");
  line(ctx, 176, 890, 174, 16, "#9a9aa5");
  line(ctx, 206, 930, 114, 14, "#c3c3cd");
  homeIndicator(ctx);
}

// --------------------------------------------------------------- splash
function drawSplash(ctx: Ctx): void {
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, W, H);
  roundRect(ctx, (W - 110) / 2, 500, 110, 110, 30, "#15151c");
  line(ctx, (W - 180) / 2, 650, 180, 16, "#cfcfd6");
}

// -------------------------------------------------------------- duplicate pair
function drawDupe(ctx: Ctx, variant: number): void {
  ctx.fillStyle = "#0f0f14";
  ctx.fillRect(0, 0, W, H);
  statusBar(ctx);
  line(ctx, 24, 84, 140, 28, "#f3f3f0");

  for (let index = 0; index < 4; index++) {
    const y = 180 + index * 160;
    roundRect(ctx, 24, y, W - 48, 136, 20, "#1c1c24");
    roundRect(ctx, 48, y + 44, 44, 44, 22, "#7c6cf0");
    line(ctx, 112, y + 44, 170, 18, "#f3f3f0");
    line(ctx, 112, y + 78, 120 + (index === 2 ? variant * 6 : 0), 12, "#8b8b96");
  }
  homeIndicator(ctx);
}

save("list-dark.png", (ctx) => drawList(ctx));
save("chart-light.png", drawChart);
save("map-colour.png", drawMap);
save("keyboard-open.png", drawKeyboard);
save("empty-state.png", drawEmpty);
save("paywall.png", drawPaywall);
save("splash-logo.png", drawSplash);
save("duplicate-a.png", (ctx) => drawDupe(ctx, 0));
save("duplicate-b.png", (ctx) => drawDupe(ctx, 1));
