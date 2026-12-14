/**
 * Renders static landing/template thumbnails to public/landing/*.png so the
 * landing page and the in-app template gallery paint instantly without running
 * the canvas renderer in every visitor's browser.
 *
 *   npx tsx scripts/make-landing-assets.ts
 *
 * Node canvas writes colour-type 6 (alpha); these are decorative previews only,
 * never store uploads (the browser export asserts colour type 2).
 */
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getFrame, type Ctx2D } from "../src/core/render/frames";
import { themeFromPalette } from "../src/core/render/theme";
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

const FEATURED_HEADLINES: Record<string, [string, string]> = {
  "minimal-01": ["Money, made clear", "See every dollar in one place."],
  "editorial-01": ["Your money, front and centre", "Balance, spending and savings."],
  "bold-01": ["Spend less, save more", "Budgets that keep themselves."],
  "bubble-01": ["Goals you will actually hit", "Save a little, often."],
  "signal-01": ["Insights", "Where your money went this month."],
};

const OUT = join("public", "landing");
mkdirSync(OUT, { recursive: true });

const W = 330;
const H = 717;
const palette = ["#0d1017", "#ffc700", "#f5f7fa", "#151923", "#9aa3b2"];

function renderTemplate(id: string, width: number, height: number) {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) throw new Error(`Unknown template ${id}`);
  const [headline, subhead] =
    FEATURED_HEADLINES[id] ?? ["Money, made clear", "See every dollar in one place."];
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
    screenshot: fakeScreenshot(),
    palette,
    theme: themeFromPalette(palette, "dark"),
    seed: 11,
    frame: getFrame("generic-iphone"),
  };
  template.render(ctx as unknown as Ctx2D, spec);
  return canvas;
}

for (const template of TEMPLATES) {
  const canvas = renderTemplate(template.id, W, H);
  const buf = canvas.toBuffer("image/png");
  writeFileSync(join(OUT, `${template.id}.png`), buf);
  console.log(`${template.id}.png ${(buf.length / 1024).toFixed(0)} KB`);
}

// Hero front: the Air template at 2x, as PNG (fallback) and WebP (preferred).
{
  const canvas = renderTemplate("minimal-01", 660, 1434);
  const png = canvas.toBuffer("image/png");
  writeFileSync(join(OUT, "minimal-01.png"), png);
  const webp = canvas.toBuffer("image/webp");
  writeFileSync(join(OUT, "hero-front.webp"), webp);
  console.log(`hero-front: png ${(png.length / 1024).toFixed(0)} KB, webp ${(webp.length / 1024).toFixed(0)} KB`);
}

// Before image: the raw fake screenshot itself, full size so the hero stays
// crisp on 2x screens (LandingScreen declares 952x2064). Hero-back is the
// same screen downscaled for the smaller back phone.
{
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
