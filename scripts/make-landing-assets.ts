/**
 * Renders static landing/template thumbnails to public/landing/*.png so the
 * landing page and the in-app template gallery paint instantly without running
 * the canvas renderer in every visitor's browser.
 *
 *   npx tsx scripts/make-landing-assets.ts          (every template)
 *   npx tsx scripts/make-landing-assets.ts burst-01 (only those tiles)
 *   npx tsx scripts/make-landing-assets.ts --transform (raw→Play fan WebPs)
 *
 * Node canvas writes colour-type 6 (alpha); these are decorative previews only,
 * never store uploads (the browser export asserts colour type 2).
 */
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getFrame, type Ctx2D } from "../src/core/render/frames";
import { drawSceneBackground } from "../src/core/render/backgrounds/scene";
import { themeFromPalette, type Theme } from "../src/core/render/theme";
import { TEMPLATES } from "../src/core/templates/registry";
import type { RenderSpec } from "../src/core/schema/template";
import type { Drawable } from "../src/core/render/canvas";

const files = (pkg: string) => join("node_modules", "@fontsource", pkg, "files");
GlobalFonts.registerFromPath(
  join(files("instrument-serif"), "instrument-serif-latin-400-normal.woff"),
);
for (const weight of [400, 500, 600, 700, 800]) {
  GlobalFonts.registerFromPath(
    join(files("inter"), `inter-latin-${weight}-normal.woff`),
  );
}
// Batch 1 flagships need Archivo (wordmarks/display) and Fraunces (serif
// wordmark + italic emphasis) registered so node renders match the browser.
for (const weight of [700, 800, 900]) {
  GlobalFonts.registerFromPath(
    join(files("archivo"), `archivo-latin-${weight}-normal.woff`),
  );
}
GlobalFonts.registerFromPath(
  join(files("fraunces"), "fraunces-latin-600-normal.woff"),
);
GlobalFonts.registerFromPath(
  join(files("fraunces"), "fraunces-latin-600-italic.woff"),
);
GlobalFonts.registerFromPath(
  join(files("fraunces"), "fraunces-latin-500-italic.woff"),
);
GlobalFonts.registerFromPath(
  join(files("fraunces"), "fraunces-latin-900-normal.woff"),
);

type Ctx = {
  beginPath(): void; moveTo(x: number, y: number): void; arcTo(a: number, b: number, c: number, d: number, e: number): void;
  lineTo(x: number, y: number): void; closePath(): void; fill(): void; stroke(): void;
  fillRect(x: number, y: number, w: number, h: number): void; fillText(t: string, x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): { addColorStop(offset: number, color: string): void };
  arc(x: number, y: number, r: number, s: number, e: number): void;
  fillStyle: string | { addColorStop(offset: number, color: string): void }; strokeStyle: string; lineWidth: number; lineCap: string; font: string; textAlign: string;
};

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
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

/** The money-app home screen, matching src/app/sample.ts (sampleToday). */
function fakeScreenshot(): Drawable {
  const w = 952;
  const h = 2064;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d") as unknown as Ctx;
  const INK = "#f5f7fa";
  const MUTED = "#9aa3b2";
  const SURFACE = "#151923";
  const SURFACE_2 = "#1c2230";
  const LINE = "#262e40";
  const ACCENT = "#ffc700";
  const POSITIVE = "#34d399";

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0d1017");
  bg.addColorStop(1, "#090b0f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Status bar
  ctx.fillStyle = INK;
  ctx.font = "600 34px Inter, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("9:41", 64, 108);
  for (let i = 0; i < 4; i++) ctx.fillRect(w - 216 + i * 18, 96 - i * 6, 10, 14 + i * 6);
  ctx.strokeStyle = MUTED;
  ctx.lineWidth = 3;
  roundRect(ctx, w - 128, 82, 52, 26, 8);
  ctx.stroke();
  ctx.fillStyle = INK;
  roundRect(ctx, w - 122, 88, 36, 14, 4);
  ctx.fill();

  // Header: avatar + greeting + bell
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(108, 226, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#141005";
  ctx.font = "800 46px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A", 108, 244);
  ctx.textAlign = "left";
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, sans-serif";
  ctx.fillText("Good morning", 180, 218);
  ctx.fillStyle = INK;
  ctx.font = "700 44px Inter, sans-serif";
  ctx.fillText("Alex Morgan", 180, 270);
  ctx.fillStyle = SURFACE;
  ctx.beginPath();
  ctx.arc(w - 112, 226, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(w - 112, 220, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(w - 126, 228, 28, 7);
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(w - 84, 198, 9, 0, Math.PI * 2);
  ctx.fill();

  // Balance card + chart
  const cardX = 48;
  const cardY = 346;
  const cardW = w - 96;
  const cardH = 560;
  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  grad.addColorStop(0, "#1d2436");
  grad.addColorStop(1, "#12161f");
  ctx.fillStyle = grad;
  roundRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, sans-serif";
  ctx.fillText("Total balance", cardX + 44, cardY + 84);
  ctx.fillStyle = INK;
  ctx.font = "800 94px Inter, sans-serif";
  ctx.fillText("$48,290.12", cardX + 44, cardY + 196);
  ctx.fillStyle = "rgba(52, 211, 153, 0.16)";
  roundRect(ctx, cardX + 44, cardY + 230, 360, 60, 30);
  ctx.fill();
  ctx.fillStyle = POSITIVE;
  ctx.font = "600 31px Inter, sans-serif";
  ctx.beginPath();
  ctx.moveTo(cardX + 76, cardY + 252);
  ctx.lineTo(cardX + 94, cardY + 252);
  ctx.lineTo(cardX + 85, cardY + 236);
  ctx.closePath();
  ctx.fill();
  ctx.fillText("+$1,240 this month", cardX + 108, cardY + 272);

  const points: Array<[number, number]> = [
    [cardX + 44, cardY + 430],
    [cardX + 190, cardY + 392],
    [cardX + 330, cardY + 414],
    [cardX + 470, cardY + 356],
    [cardX + 610, cardY + 376],
    [cardX + cardW - 44, cardY + 322],
  ];
  const baseline = cardY + 470;
  const smooth = (strokeOnly: boolean) => {
    ctx.beginPath();
    const first = points[0] ?? [0, 0];
    ctx.moveTo(first[0], first[1]);
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i] ?? [0, 0];
      const [nx, ny] = points[i + 1] ?? [x, y];
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    const last = points[points.length - 1] ?? [0, 0];
    ctx.lineTo(last[0], last[1]);
    if (!strokeOnly) {
      ctx.lineTo(last[0], baseline);
      ctx.lineTo(first[0], baseline);
      ctx.closePath();
    }
  };
  const areaGrad = ctx.createLinearGradient(0, cardY + 300, 0, baseline);
  areaGrad.addColorStop(0, "rgba(255, 199, 0, 0.30)");
  areaGrad.addColorStop(1, "rgba(255, 199, 0, 0)");
  ctx.fillStyle = areaGrad;
  smooth(false);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  smooth(true);
  ctx.stroke();
  const lastPt = points[points.length - 1] ?? [0, 0];
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(lastPt[0], lastPt[1], 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Quick actions
  const actions: Array<[string, string]> = [
    ["Send", "up"],
    ["Request", "down"],
    ["Add", "plus"],
    ["More", "dots"],
  ];
  actions.forEach(([label, glyph], i) => {
    const x = 150 + i * 217;
    const y = 1036;
    ctx.fillStyle = SURFACE;
    ctx.beginPath();
    ctx.arc(x, y, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (glyph === "up") {
      ctx.moveTo(x, y + 22); ctx.lineTo(x, y - 22);
      ctx.moveTo(x - 16, y - 8); ctx.lineTo(x, y - 24); ctx.lineTo(x + 16, y - 8);
    } else if (glyph === "down") {
      ctx.moveTo(x, y - 22); ctx.lineTo(x, y + 22);
      ctx.moveTo(x - 16, y + 8); ctx.lineTo(x, y + 24); ctx.lineTo(x + 16, y + 8);
    } else if (glyph === "plus") {
      ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y);
      ctx.moveTo(x, y - 20); ctx.lineTo(x, y + 20);
    } else {
      ctx.moveTo(x - 22, y); ctx.lineTo(x - 21, y);
      ctx.moveTo(x, y); ctx.lineTo(x + 1, y);
      ctx.moveTo(x + 22, y); ctx.lineTo(x + 23, y);
    }
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.font = "500 30px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x, y + 96);
    ctx.textAlign = "left";
  });

  // Recent activity
  ctx.fillStyle = INK;
  ctx.font = "700 42px Inter, sans-serif";
  ctx.fillText("Recent activity", 48, 1278);
  ctx.fillStyle = ACCENT;
  ctx.font = "600 32px Inter, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("See all", w - 48, 1278);
  ctx.textAlign = "left";

  const rows: Array<[string, string, string, boolean]> = [
    ["Blue Bottle Coffee", "Today · Card ••4821", "-$6.50", false],
    ["Salary — Acme Inc", "Monday · Transfer", "+$4,200.00", true],
    ["Whole Foods", "Sunday · Card ••4821", "-$82.14", false],
  ];
  let y = 1326;
  for (const [title, sub, amount, incoming] of rows) {
    ctx.fillStyle = SURFACE;
    roundRect(ctx, 48, y, w - 96, 150, 32);
    ctx.fill();
    ctx.fillStyle = SURFACE_2;
    ctx.beginPath();
    ctx.arc(124, y + 75, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = "700 38px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title.charAt(0), 124, y + 88);
    ctx.textAlign = "left";
    ctx.font = "600 39px Inter, sans-serif";
    ctx.fillText(title, 188, y + 70);
    ctx.fillStyle = MUTED;
    ctx.font = "400 31px Inter, sans-serif";
    ctx.fillText(sub, 188, y + 116);
    ctx.fillStyle = incoming ? POSITIVE : INK;
    ctx.font = "600 39px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(amount, w - 88, y + 88);
    ctx.textAlign = "left";
    y += 174;
  }

  // Tab bar
  const top = h - 168;
  ctx.fillStyle = "#0c0e13";
  ctx.fillRect(0, top, w, 168);
  ctx.fillStyle = LINE;
  ctx.fillRect(0, top, w, 2);
  const labels = ["Home", "Insights", "Card", "You"];
  ctx.font = "600 27px Inter, sans-serif";
  labels.forEach((label, i) => {
    ctx.fillStyle = i === 0 ? ACCENT : "#5b6474";
    ctx.textAlign = "center";
    ctx.fillText(label, 150 + i * 217, top + 126);
    ctx.textAlign = "left";
  });

  return canvas as unknown as Drawable;
}

/** Shared chrome for the extra raw demo screens (Insights / Profile),
 *  matching fakeScreenshot's palette and geometry. */
function fakeScreenChrome(ctx: Ctx, activeTab: number) {
  const w = 952;
  const h = 2064;
  const INK = "#f5f7fa";
  const MUTED = "#9aa3b2";
  const LINE = "#262e40";
  const ACCENT = "#ffc700";

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#0d1017");
  bg.addColorStop(1, "#090b0f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Status bar
  ctx.fillStyle = INK;
  ctx.font = "600 34px Inter, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("9:41", 64, 108);
  for (let i = 0; i < 4; i++) ctx.fillRect(w - 216 + i * 18, 96 - i * 6, 10, 14 + i * 6);
  ctx.strokeStyle = MUTED;
  ctx.lineWidth = 3;
  roundRect(ctx, w - 128, 82, 52, 26, 8);
  ctx.stroke();
  ctx.fillStyle = INK;
  roundRect(ctx, w - 122, 88, 36, 14, 4);
  ctx.fill();

  // Tab bar (labels only — glyphs would be noise at fan size)
  const top = h - 168;
  ctx.fillStyle = "#0c0e13";
  ctx.fillRect(0, top, w, 168);
  ctx.fillStyle = LINE;
  ctx.fillRect(0, top, w, 2);
  ctx.font = "600 27px Inter, sans-serif";
  ctx.textAlign = "center";
  ["Home", "Insights", "Card", "You"].forEach((label, i) => {
    ctx.fillStyle = i === activeTab ? ACCENT : "#5b6474";
    ctx.fillText(label, 150 + i * 217, top + 126);
  });
  ctx.textAlign = "left";
}

function fakeHeader(ctx: Ctx, title: string, sub: string) {
  ctx.fillStyle = "#f5f7fa";
  ctx.font = "700 72px Inter, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(title, 48, 246);
  ctx.fillStyle = "#9aa3b2";
  ctx.font = "400 38px Inter, sans-serif";
  ctx.fillText(sub, 48, 302);
}

/** The Insights screen, matching src/app/sample.ts (sampleInsights). */
function fakeInsightsScreenshot(): Drawable {
  const w = 952;
  const canvas = createCanvas(w, 2064);
  const ctx = canvas.getContext("2d") as unknown as Ctx;
  const INK = "#f5f7fa";
  const MUTED = "#9aa3b2";
  const SURFACE = "#151923";
  const SURFACE_2 = "#1c2230";
  const LINE = "#262e40";
  const ACCENT = "#ffc700";
  const POSITIVE = "#34d399";
  fakeScreenChrome(ctx, 1);
  fakeHeader(ctx, "Insights", "Where the money went in June");

  ctx.fillStyle = SURFACE;
  roundRect(ctx, 48, 336, w - 96, 300, 40);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, sans-serif";
  ctx.fillText("Spent in June", 92, 418);
  ctx.fillStyle = INK;
  ctx.font = "800 92px Inter, sans-serif";
  ctx.fillText("$2,184", 92, 528);
  ctx.fillStyle = POSITIVE;
  ctx.font = "600 32px Inter, sans-serif";
  ctx.fillText("12% less than May", 92, 588);

  const cats: Array<[string, string, number, string]> = [
    ["Groceries", "$612", 0.82, ACCENT],
    ["Bills & utilities", "$510", 0.68, "#5b6474"],
    ["Dining out", "$348", 0.46, "#5b6474"],
    ["Transport", "$290", 0.38, "#5b6474"],
  ];
  let y = 756;
  for (const [label, amount, frac, color] of cats) {
    ctx.fillStyle = INK;
    ctx.font = "600 38px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, 48, y);
    ctx.fillStyle = MUTED;
    ctx.font = "500 36px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(amount, w - 48, y);
    ctx.textAlign = "left";
    ctx.fillStyle = SURFACE_2;
    roundRect(ctx, 48, y + 26, w - 96, 22, 11);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, 48, y + 26, (w - 96) * frac, 22, 11);
    ctx.fill();
    y += 150;
  }

  const cards: Array<[string, string, string]> = [
    ["Saved this month", "$940", "+18%"],
    ["Top category", "Groceries", "$612"],
  ];
  cards.forEach(([label, value, delta], i) => {
    const x = 48 + i * ((w - 96) / 2 + 24);
    const wCard = (w - 144) / 2;
    ctx.fillStyle = SURFACE;
    roundRect(ctx, x, y + 36, wCard, 220, 32);
    ctx.fill();
    ctx.fillStyle = MUTED;
    ctx.font = "400 31px Inter, sans-serif";
    ctx.fillText(label, x + 36, y + 108);
    ctx.fillStyle = INK;
    ctx.font = "700 52px Inter, sans-serif";
    ctx.fillText(value, x + 36, y + 176);
    ctx.fillStyle = i === 0 ? POSITIVE : MUTED;
    ctx.font = "600 30px Inter, sans-serif";
    ctx.fillText(delta, x + 36, y + 222);
  });
  return canvas as unknown as Drawable;
}

/** The Profile screen, matching src/app/sample.ts (sampleProfile). */
function fakeProfileScreenshot(): Drawable {
  const w = 952;
  const canvas = createCanvas(w, 2064);
  const ctx = canvas.getContext("2d") as unknown as Ctx;
  const INK = "#f5f7fa";
  const MUTED = "#9aa3b2";
  const SURFACE = "#151923";
  const LINE = "#262e40";
  const ACCENT = "#ffc700";
  fakeScreenChrome(ctx, 3);
  fakeHeader(ctx, "Account", "Alex Morgan · since March 2024");

  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(w / 2, 550, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#141005";
  ctx.font = "800 88px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("A", w / 2, 582);
  ctx.fillStyle = INK;
  ctx.font = "700 48px Inter, sans-serif";
  ctx.fillText("Alex Morgan", w / 2, 730);
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, sans-serif";
  ctx.fillText("alex@example.com", w / 2, 780);
  ctx.textAlign = "left";

  const rows: Array<[string, string]> = [
    ["Notifications", "Daily at 8:00"],
    ["Appearance", "Dark"],
    ["Card", "•• 4821"],
    ["Export data", "CSV"],
  ];
  const y = 856;
  ctx.fillStyle = SURFACE;
  roundRect(ctx, 48, y, w - 96, rows.length * 128, 32);
  ctx.fill();
  rows.forEach(([label, value], i) => {
    const rowY = y + i * 128;
    ctx.fillStyle = INK;
    ctx.font = "500 38px Inter, sans-serif";
    ctx.fillText(label, 88, rowY + 80);
    ctx.fillStyle = MUTED;
    ctx.font = "400 34px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(value, w - 150, rowY + 80);
    ctx.fillText("›", w - 92, rowY + 82);
    ctx.textAlign = "left";
    if (i < rows.length - 1) {
      ctx.fillStyle = LINE;
      ctx.fillRect(88, rowY + 127, w - 176, 2);
    }
  });

  const btnY = y + rows.length * 128 + 56;
  ctx.fillStyle = ACCENT;
  roundRect(ctx, 48, btnY, w - 96, 104, 28);
  ctx.fill();
  ctx.fillStyle = "#141005";
  ctx.font = "700 40px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Add a card", w / 2, btnY + 68);
  ctx.textAlign = "left";
  return canvas as unknown as Drawable;
}

/** Simple list screen for the extra transform raw captures: header, hero
 *  stat card, then labelled rows. */
function fakeRowsScreenshot(opts: {
  tab: number;
  title: string;
  sub: string;
  heroLabel: string;
  heroValue: string;
  heroDelta: string;
  rows: Array<[string, string]>;
}): Drawable {
  const w = 952;
  const canvas = createCanvas(w, 2064);
  const ctx = canvas.getContext("2d") as unknown as Ctx;
  const INK = "#f5f7fa";
  const MUTED = "#9aa3b2";
  const SURFACE = "#151923";
  const LINE = "#262e40";
  const POSITIVE = "#34d399";
  fakeScreenChrome(ctx, opts.tab);
  fakeHeader(ctx, opts.title, opts.sub);

  ctx.fillStyle = SURFACE;
  roundRect(ctx, 48, 336, w - 96, 290, 40);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, sans-serif";
  ctx.fillText(opts.heroLabel, 92, 418);
  ctx.fillStyle = INK;
  ctx.font = "800 84px Inter, sans-serif";
  ctx.fillText(opts.heroValue, 92, 522);
  ctx.fillStyle = POSITIVE;
  ctx.font = "600 32px Inter, sans-serif";
  ctx.fillText(opts.heroDelta, 92, 578);

  const y = 690;
  ctx.fillStyle = SURFACE;
  roundRect(ctx, 48, y, w - 96, opts.rows.length * 128, 32);
  ctx.fill();
  opts.rows.forEach(([label, value], i) => {
    const rowY = y + i * 128;
    ctx.fillStyle = INK;
    ctx.font = "500 38px Inter, sans-serif";
    ctx.fillText(label, 88, rowY + 80);
    ctx.fillStyle = MUTED;
    ctx.textAlign = "right";
    ctx.fillText(value, w - 88, rowY + 80);
    ctx.textAlign = "left";
    if (i < opts.rows.length - 1) {
      ctx.fillStyle = LINE;
      ctx.fillRect(88, rowY + 127, w - 176, 2);
    }
  });
  return canvas as unknown as Drawable;
}

/** Bar-list screen for the budget transform capture (Insights-style bars). */
function fakeBarsScreenshot(opts: {
  tab: number;
  title: string;
  sub: string;
  heroLabel: string;
  heroValue: string;
  heroDelta: string;
  bars: Array<[string, string, number]>;
}): Drawable {
  const w = 952;
  const canvas = createCanvas(w, 2064);
  const ctx = canvas.getContext("2d") as unknown as Ctx;
  const INK = "#f5f7fa";
  const MUTED = "#9aa3b2";
  const SURFACE = "#151923";
  const SURFACE_2 = "#1c2230";
  const LINE = "#262e40";
  const ACCENT = "#ffc700";
  const POSITIVE = "#34d399";
  fakeScreenChrome(ctx, opts.tab);
  fakeHeader(ctx, opts.title, opts.sub);

  ctx.fillStyle = SURFACE;
  roundRect(ctx, 48, 336, w - 96, 290, 40);
  ctx.fill();
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = MUTED;
  ctx.font = "400 34px Inter, sans-serif";
  ctx.fillText(opts.heroLabel, 92, 418);
  ctx.fillStyle = INK;
  ctx.font = "800 84px Inter, sans-serif";
  ctx.fillText(opts.heroValue, 92, 522);
  ctx.fillStyle = POSITIVE;
  ctx.font = "600 32px Inter, sans-serif";
  ctx.fillText(opts.heroDelta, 92, 578);

  let y = 730;
  for (const [i, [label, amount, frac]] of opts.bars.entries()) {
    ctx.fillStyle = INK;
    ctx.font = "600 38px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(label, 48, y);
    ctx.fillStyle = MUTED;
    ctx.font = "500 36px Inter, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(amount, w - 48, y);
    ctx.textAlign = "left";
    ctx.fillStyle = SURFACE_2;
    roundRect(ctx, 48, y + 26, w - 96, 22, 11);
    ctx.fill();
    ctx.fillStyle = i === 0 ? ACCENT : "#5b6474";
    roundRect(ctx, 48, y + 26, (w - 96) * frac, 22, 11);
    ctx.fill();
    y += 160;
  }
  return canvas as unknown as Drawable;
}

const FEATURED_HEADLINES: Record<string, [string, string]> = {
  "minimal-01": ["Money, made clear", "See every dollar in one place."],
  "editorial-01": ["Your money, front and centre", "Balance, spending and savings."],
  "bold-01": ["Spend less, save more", "Budgets that keep themselves."],
  "bubble-01": ["Goals you will actually hit", "Save a little, often."],
  "signal-01": ["Insights", "Where your money went this month."],
  // Landing-hero fan cards: distinct from the centre card's headline so the
  // fan never repeats the same words three times side by side.
  "burst-01": ["Every spend, sorted.", "Budgets, cards and bills in one place."],
  "collage-01": ["Your whole wallet, in one view.", "Accounts, cards and savings together."],
};

const OUT = join("public", "landing");
mkdirSync(OUT, { recursive: true });

const W = 330;
const H = 717;
const palette = ["#0d1017", "#ffc700", "#f5f7fa", "#151923", "#9aa3b2"];

/**
 * Hero-fan slots, left to right: violet / pink / teal / green / blue — the
 * reference fan runs five saturated solid card colours, so each slot is
 * rendered in its hue. Techniques are fan-only and per template:
 *  - `theme` overrides the derived theme (templates whose scene base or
 *    gradient follows theme.bg/accent: pop, bold, tint, signal);
 *  - `ground` prefills a solid canvas and skips the scene paint (bubble,
 *    whose render draws circles/type over whatever ground exists).
 * Burst/editorial/collage are not used here: their grounds are fixed dark
 * or cream mixes that no palette can saturate (burst 16% into near-black,
 * editorial/collage paper), so violet/green/blue use pop/tint/signal.
 * Production tiles and the builder are unaffected — gallery renders keep
 * the standard palette above. Copy is fan-specific so the fan never
 * repeats the centre card's words.
 */
interface FanSlot {
  id: string;
  palette: string[];
  copy: [string, string];
  theme?: Partial<Theme>;
  ground?: string;
}

const FAN_SLOTS: FanSlot[] = [
  {
    id: "pop-01",
    palette: ["#241a4d", "#6c5ce7", "#171233", "#1d1540", "#cfc8ff"],
    copy: ["Every spend, sorted.", "Budgets, cards and bills in one place."],
    theme: { bg: "#6c5ce7", accent: "#9d8fff", fg: "#ffffff", muted: "#d6d0ff", surface: "#5a48c9" },
  },
  {
    id: "bubble-01",
    palette: ["#3d1020", "#ff8fab", "#2b0a16", "#4a1226", "#ffe0ec"],
    copy: ["Goals you will actually hit", "Save a little, often."],
    ground: "#fb6f92",
    theme: { bg: "#e75480", accent: "#ffc9d9", fg: "#ffffff" },
  },
  {
    id: "bold-01",
    palette: ["#06181d", "#0fb5c9", "#0a2027", "#05141a", "#d8fbff"],
    copy: ["Spend less, save more", "Budgets that keep themselves."],
    theme: { bg: "#00a3b4", accent: "#25cfdf", fg: "#ffffff" },
  },
  {
    id: "tint-01",
    palette: ["#0b2e1f", "#2fbf71", "#0e3a28", "#082018", "#d8ffe9"],
    copy: ["Your money, front and centre", "Balance, spending and savings."],
    theme: { bg: "#12a150", accent: "#3ecf6e", fg: "#ffffff" },
  },
  {
    id: "signal-01",
    palette: ["#10182e", "#2f6bff", "#0c1226", "#1b2748", "#e8efff"],
    copy: ["Your whole wallet, in one view.", "Accounts, cards and savings together."],
    theme: { bg: "#2f6bff", accent: "#8fb0ff", fg: "#ffffff" },
  },
];

interface FanRenderOptions {
  ground?: string;
  theme?: Partial<Theme>;
  copy?: [string, string];
  /** Screenshot to embed instead of the default home screen (transform pairs). */
  screenshot?: Drawable;
}

async function renderTemplate(
  id: string,
  width: number,
  height: number,
  paletteOverride?: string[],
  fan?: FanRenderOptions,
) {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) throw new Error(`Unknown template ${id}`);
  const [headline, subhead] =
    fan?.copy ?? FEATURED_HEADLINES[id] ?? ["Money, made clear", "See every dollar in one place."];
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const spec: RenderSpec = {
    width,
    height,
    profile: "ios",
    headline,
    subhead,
    // Demo app name for the giant wordmark layer on flagship templates.
    wordmark: "Northstar",
    screenshot: fan?.screenshot ?? fakeScreenshot(),
    palette: paletteOverride ?? palette,
    theme: { ...themeFromPalette(paletteOverride ?? palette, "dark"), ...(fan?.theme ?? {}) },
    seed: 11,
    frame: getFrame("generic-iphone"),
  };
  if (fan?.ground) {
    // Fan-only solid ground (bubble): prefill and skip the scene paint;
    // the template draws its motif/type over the flat colour.
    ctx.fillStyle = fan.ground;
    ctx.fillRect(0, 0, width, height);
  } else {
    // Production-true: paint the template's scene base first (editorial's
    // paper, minimal's ground), otherwise scene-based templates render onto
    // transparency and their ink choices look broken on a dark card.
    await drawSceneBackground(ctx as unknown as Ctx2D, spec, template);
  }
  template.render(ctx as unknown as Ctx2D, spec);
  return canvas;
}

async function main() {
// Transform mode (`--transform`): the animated raw→Play conveyor. Seven
// matched pairs: each raw capture is embedded in its own finished template
// render (real 1080×1920, downscaled to 540×960 WebP), so the landing card
// can crossfade raw → finished as it passes the centre beam. Order here is
// the fan's initial left→right order. Into public/landing/transform/.
if (process.argv.includes("--transform")) {
  const dir = join(OUT, "transform");
  mkdirSync(dir, { recursive: true });
  const pairDefs: Array<{
    raw: string;
    shot: Drawable;
    id: string;
    palette?: string[];
    copy?: [string, string];
  }> = [
    {
      raw: "raw-budget",
      shot: fakeBarsScreenshot({
        tab: 1,
        title: "Budget",
        sub: "June, across every account",
        heroLabel: "Left to spend",
        heroValue: "$1,800",
        heroDelta: "of $3,200 planned",
        bars: [
          ["Housing", "$1,400", 0.88],
          ["Dining out", "$348", 0.46],
          ["Transport", "$290", 0.38],
          ["Fun", "$160", 0.21],
        ],
      }),
      id: "dark-01",
    },
    {
      raw: "raw-card",
      shot: fakeRowsScreenshot({
        tab: 2,
        title: "Card",
        sub: "Northstar debit · ••4821",
        heroLabel: "Available balance",
        heroValue: "$2,140",
        heroDelta: "$860 left of $3,000 limit",
        rows: [
          ["Card limit", "$3,000"],
          ["PIN", "Change ›"],
          ["Freeze card", "Off"],
          ["Replacement", "Order new ›"],
        ],
      }),
      id: "editorial-01",
    },
    {
      raw: "raw-goals",
      shot: fakeRowsScreenshot({
        tab: 0,
        title: "Goals",
        sub: "Saving on autopilot",
        heroLabel: "Trip to Kyoto",
        heroValue: "$1,240 of $2,000",
        heroDelta: "62% there — on track",
        rows: [
          ["Flights", "$640"],
          ["Hotel", "$380"],
          ["Food budget", "$220"],
          ["Kyoto rail pass", "$95"],
        ],
      }),
      id: "tint-01",
      copy: ["Every dollar, accounted for", "Balance, spending and savings."],
    },
    { raw: "raw-today", shot: fakeScreenshot(), id: "bold-01" },
    { raw: "raw-insights", shot: fakeInsightsScreenshot(), id: "signal-01" },
    { raw: "raw-profile", shot: fakeProfileScreenshot(), id: "pop-01" },
    {
      raw: "raw-activity",
      shot: fakeRowsScreenshot({
        tab: 0,
        title: "Activity",
        sub: "This week, all accounts",
        heroLabel: "Spent this week",
        heroValue: "$486.20",
        heroDelta: "8% less than last week",
        rows: [
          ["Blue Bottle Coffee", "-$6.50"],
          ["Salary — Acme Inc", "+$4,200.00"],
          ["Whole Foods", "-$82.14"],
          ["Metro transit", "-$12.00"],
        ],
      }),
      id: "bubble-01",
    },
  ];
  for (const def of pairDefs) {
    // Raw cards share the Play render's true 9:16 shape (540×960), so the
    // landing fan can show both at their real proportions with no cropping.
    // The fake phone captures are 952×2064; take the top 952×1692 (which keeps
    // the status bar and header) and scale it to the card frame.
    const rawCanvas = createCanvas(540, 960);
    const rawCtx = rawCanvas.getContext("2d");
    rawCtx.drawImage(def.shot as never, 0, 0, 952, 1692, 0, 0, 540, 960);
    const rawBuf = rawCanvas.toBuffer("image/webp");
    writeFileSync(join(dir, `${def.raw}.webp`), rawBuf);
    console.log(`transform/${def.raw}.webp ${(rawBuf.length / 1024).toFixed(0)} KB`);

    const slot = FAN_SLOTS.find((s) => s.id === def.id);
    const full = await renderTemplate(def.id, 1080, 1920, slot?.palette ?? def.palette, {
      ground: slot?.ground,
      theme: slot?.theme,
      copy: def.copy ?? slot?.copy,
      screenshot: def.shot,
    });
    const canvas = createCanvas(540, 960);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(full as never, 0, 0, 540, 960);
    const buf = canvas.toBuffer("image/webp");
    writeFileSync(join(dir, `play-${def.id}.webp`), buf);
    console.log(`transform/play-${def.id}.webp ${(buf.length / 1024).toFixed(0)} KB`);
  }
  return;
}
// Hero-art mode (`--hero-art`): composite the offline three.js characters
// (out/hero-art/*.png, from scripts/render-hero-art.mjs) into the five
// 1000x1500 hero fan posters: saturated ground, glow, headline, phone
// mockup and the glossy 3D toy on top. Writes WebPs to public/landing/fan/.
if (process.argv.includes("--hero-art")) {
  mkdirSync(join(OUT, "fan"), { recursive: true });
  const posterDefs: Record<
    string,
    {
      art: string;
      ground: [string, string];
      glow: string;
      title: [string, string];
      sub: string;
      phoneX: number;
      phoneRot: number;
      artY: number;
      artSize: number;
    }
  > = {
    "pop-01": {
      art: "cloud",
      ground: ["#8d7dff", "#5b49d8"],
      glow: "rgba(255,255,255,0.20)",
      title: ["Every spend,", "sorted."],
      sub: "Budgets, cards and bills in one place.",
      phoneX: 560,
      phoneRot: 0.09,
      artY: 330,
      artSize: 990,
    },
    "bubble-01": {
      art: "robot",
      ground: ["#ff8a98", "#f25c7c"],
      glow: "rgba(255,255,255,0.22)",
      title: ["Money,", "made clear."],
      sub: "See every dollar in one place.",
      phoneX: 440,
      phoneRot: -0.08,
      artY: 320,
      artSize: 1000,
    },
    "bold-01": {
      art: "blob",
      ground: ["#12c3d6", "#0097b2"],
      glow: "rgba(255,255,255,0.24)",
      title: ["Spend less,", "save more."],
      sub: "Budgets that keep themselves.",
      phoneX: 510,
      phoneRot: -0.05,
      artY: 300,
      artSize: 1040,
    },
    "tint-01": {
      art: "square",
      ground: ["#63df7d", "#1fb45c"],
      glow: "rgba(255,255,255,0.22)",
      title: ["Goals you'll", "actually hit."],
      sub: "Save a little, often.",
      phoneX: 545,
      phoneRot: 0.08,
      artY: 310,
      artSize: 1010,
    },
    "signal-01": {
      art: "laptop",
      ground: ["#5c78ff", "#3348dc"],
      glow: "rgba(255,255,255,0.20)",
      title: ["Your wallet,", "in one view."],
      sub: "Accounts, cards and savings together.",
      phoneX: 455,
      phoneRot: -0.09,
      artY: 330,
      artSize: 1000,
    },
  };
  const shot = fakeScreenshot();
  for (const slot of FAN_SLOTS) {
    const def = posterDefs[slot.id];
    if (!def) continue;
    const art = await loadImage(join("out", "hero-art", `${def.art}.png`));
    const W2 = 1000;
    const H2 = 1500;
    const canvas = createCanvas(W2, H2);
    const ctx = canvas.getContext("2d");
    const g = ctx as unknown as {
      createLinearGradient(x0: number, y0: number, x1: number, y1: number): { addColorStop(o: number, c: string): void };
      createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): { addColorStop(o: number, c: string): void };
      save(): void; restore(): void; translate(x: number, y: number): void; rotate(a: number): void; clip(): void;
      shadowColor: string; shadowBlur: number; shadowOffsetY: number; globalAlpha: number;
      textBaseline: string; imageSmoothingEnabled: boolean; imageSmoothingQuality: string;
    };

    // Ground gradient.
    const bg = g.createLinearGradient(0, 0, 0, H2);
    bg.addColorStop(0, def.ground[0]);
    bg.addColorStop(1, def.ground[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W2, H2);

    // Soft studio bloom behind the character.
    const bloom = g.createRadialGradient(500, 840, 40, 500, 840, 620);
    bloom.addColorStop(0, def.glow);
    bloom.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, W2, H2);

    // Quiet concentric arcs in the upper corner for depth.
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.lineWidth = 3;
    for (const r of [250, 390, 540]) {
      ctx.beginPath();
      ctx.arc(1010, 60, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Fine grain so the flat colour never bands.
    for (let i = 0; i < 5200; i++) {
      const x = (i * 197.13 + (i * i) % 997) % W2;
      const y = (i * 313.71 + (i * i) % 1499) % H2;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.03)";
      ctx.fillRect(x, y, 2, 2);
    }

    // Headline + subline.
    ctx.textAlign = "left";
    g.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 94px Archivo, sans-serif";
    ctx.fillText(def.title[0], 64, 162);
    ctx.fillText(def.title[1], 64, 256);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.font = "600 33px Inter, sans-serif";
    ctx.fillText(def.sub, 64, 322);

    // Phone mockup tucked behind the character.
    const pw = 392;
    const ph = pw * (2064 / 952);
    g.save();
    g.translate(def.phoneX, 1140);
    g.rotate(def.phoneRot);
    g.shadowColor = "rgba(10, 8, 24, 0.34)";
    g.shadowBlur = 70;
    g.shadowOffsetY = 34;
    ctx.fillStyle = "#14151c";
    roundRect(ctx, -pw / 2 - 16, -ph / 2 - 16, pw + 32, ph + 32, 58);
    ctx.fill();
    g.shadowColor = "transparent";
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    ctx.strokeStyle = "rgba(255,255,255,0.24)";
    ctx.lineWidth = 3;
    roundRect(ctx, -pw / 2 - 16, -ph / 2 - 16, pw + 32, ph + 32, 58);
    ctx.stroke();
    g.save();
    roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 44);
    g.clip();
    ctx.drawImage(shot as never, -pw / 2, -ph / 2, pw, ph);
    g.restore();
    ctx.fillStyle = "#05060a";
    roundRect(ctx, -pw * 0.16, -ph / 2 + 18, pw * 0.32, pw * 0.085, pw * 0.043);
    ctx.fill();
    g.restore();

    // Glossy 3D character on top, with a soft cast shadow.
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.shadowColor = "rgba(12, 8, 28, 0.30)";
    g.shadowBlur = 54;
    g.shadowOffsetY = 28;
    ctx.drawImage(
      art as never,
      W2 / 2 - def.artSize / 2,
      def.artY,
      def.artSize,
      def.artSize,
    );
    g.restore();

    // Bottom vignette so the card sinks into the fan.
    const shade = g.createLinearGradient(0, 1120, 0, H2);
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,0.24)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 1120, W2, 380);

    const buf = canvas.toBuffer("image/webp");
    writeFileSync(join(OUT, "fan", `${slot.id}.webp`), buf);
    console.log(`fan/${slot.id}.webp ${(buf.length / 1024).toFixed(0)} KB`);
  }
  return;
}
// Fan mode (`--fan`): render only the five hero-fan cards at 2x in their
// slot colours (see FAN_SLOTS), into public/landing/fan/.
if (process.argv.includes("--fan")) {
  mkdirSync(join(OUT, "fan"), { recursive: true });
  for (const slot of FAN_SLOTS) {
    const canvas = await renderTemplate(slot.id, 660, 1434, slot.palette, {
      ground: slot.ground,
      theme: slot.theme,
      copy: slot.copy,
    });
    const buf = canvas.toBuffer("image/png");
    writeFileSync(join(OUT, "fan", `${slot.id}.png`), buf);
    console.log(`fan/${slot.id}.png ${(buf.length / 1024).toFixed(0)} KB`);
  }
  return;
}
for (const template of TEMPLATES) {
  // Optional id filter (e.g. `burst-01 collage-01`) re-renders only those
  // tiles; with no ids every template is rendered as before.
  if (process.argv.length > 2 && !process.argv.includes(template.id)) continue;
  const canvas = await renderTemplate(template.id, W, H);
  const buf = canvas.toBuffer("image/png");
  writeFileSync(join(OUT, `${template.id}.png`), buf);
  console.log(`${template.id}.png ${(buf.length / 1024).toFixed(0)} KB`);
}

// Hero front: the Air template at 2x, as PNG (fallback) and WebP (preferred).
if (process.argv.length <= 2 || process.argv.includes("minimal-01")) {
  const canvas = await renderTemplate("minimal-01", 660, 1434);
  const png = canvas.toBuffer("image/png");
  writeFileSync(join(OUT, "minimal-01.png"), png);
  const webp = canvas.toBuffer("image/webp");
  writeFileSync(join(OUT, "hero-front.webp"), webp);
  console.log(`hero-front: png ${(png.length / 1024).toFixed(0)} KB, webp ${(webp.length / 1024).toFixed(0)} KB`);
}

// Before image: the raw fake screenshot itself, full size so the hero stays
// crisp on 2x screens (LandingScreen declares 952x2064). Hero-back is the
// same screen downscaled for the smaller back phone.
if (process.argv.length <= 2) {
  const shot = fakeScreenshot() as unknown as { width: number; height: number };
  const canvas = createCanvas(952, 2064);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(shot as never, 0, 0);
  const buf = canvas.toBuffer("image/png");
  writeFileSync(join(OUT, "before.png"), buf);
  console.log(`before.png ${(buf.length / 1024).toFixed(0)} KB`);

  const small = createCanvas(480, 1041);
  const sctx = small.getContext("2d");
  sctx.drawImage(shot as never, 0, 0, 480, 1041);
  const webp = small.toBuffer("image/webp");
  writeFileSync(join(OUT, "hero-back.webp"), webp);
  console.log(`hero-back.webp ${(webp.length / 1024).toFixed(0)} KB`);
}
}

void main();
