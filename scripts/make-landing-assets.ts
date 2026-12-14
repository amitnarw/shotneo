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

type Ctx = {
  beginPath(): void; moveTo(x: number, y: number): void; arcTo(a: number, b: number, c: number, d: number, e: number): void;
  lineTo(x: number, y: number): void; closePath(): void; fill(): void; stroke(): void;
  fillRect(x: number, y: number, w: number, h: number): void; fillText(t: string, x: number, y: number): void;
  arc(x: number, y: number, r: number, s: number, e: number): void;
  fillStyle: string; strokeStyle: string; lineWidth: number; lineCap: string; font: string; textAlign: string;
};

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w - r, y + r, r, Math.PI / 2);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w - r, y + h, x + w - r, y + h - r, r, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x + r, y + h - r, r, Math.PI / 2);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y + r, r, Math.PI / 2);
  ctx.closePath();
}

/** The same plausible habit-tracker screen as scripts/render-demo.ts. */
function fakeScreenshot(): Drawable {
  const w = 952;
  const h = 2064;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d") as unknown as Ctx;

  ctx.fillStyle = "#111116";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "700 74px Inter, Segoe UI, sans-serif";
  ctx.fillText("Today", 64, 200);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 38px Inter, Segoe UI, sans-serif";
  ctx.fillText("3 of 5 habits done", 64, 258);

  ctx.fillStyle = "#1b1b22";
  roundRect(ctx, 48, 320, w - 96, 460, 40);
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
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 34px Inter, Segoe UI, sans-serif";
  ctx.fillText("this week", w / 2, 590);
  ctx.textAlign = "left";

  const rows = [
    ["Morning run", "5 day streak", true],
    ["Read 20 pages", "12 day streak", true],
    ["Meditate", "3 day streak", false],
    ["No sugar", "1 day streak", false],
  ] as const;
  let y = 860;
  for (const [title, sub, done] of rows) {
    ctx.fillStyle = "#17171d";
    roundRect(ctx, 48, y, w - 96, 168, 32);
    ctx.fill();
    ctx.fillStyle = done ? "#7c6cf0" : "#2a2a34";
    ctx.beginPath();
    ctx.arc(120, y + 84, 32, 0, Math.PI * 2);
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
  return canvas as unknown as Drawable;
}

const FEATURED_HEADLINES: Record<string, [string, string]> = {
  "minimal-01": ["Your next update", "Habits you tick off daily."],
  "editorial-01": ["The big redesign", "Your habits in one list."],
  "bold-01": ["Launch week", "This version has a simpler home screen."],
  "bubble-01": ["Badges and streaks", "Badges for habits you keep up."],
  "signal-01": ["Insights", "Completion over the last eight weeks."],
};

const OUT = join("public", "landing");
mkdirSync(OUT, { recursive: true });

const W = 330;
const H = 717;
const palette = ["#101016", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];

for (const template of TEMPLATES) {
  const shot = fakeScreenshot();
  const [headline, subhead] = FEATURED_HEADLINES[template.id] ?? ["Build the streak", "Two taps a day, every day"];
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const spec: RenderSpec = {
    width: W,
    height: H,
    profile: "ios",
    headline,
    subhead,
    screenshot: shot,
    palette,
    theme: themeFromPalette(palette, "dark"),
    seed: 11,
    frame: getFrame("generic-iphone"),
  };
  template.render(ctx as unknown as Ctx2D, spec);
  const buf = canvas.toBuffer("image/png");
  writeFileSync(join(OUT, `${template.id}.png`), buf);
  console.log(`${template.id}.png ${(buf.length / 1024).toFixed(0)} KB`);
}

// Before image: the raw fake screenshot itself, full size so the hero stays
// crisp on 2× screens (LandingScreen declares 952×2064).
{
  const shot = fakeScreenshot() as unknown as { width: number; height: number };
  const canvas = createCanvas(952, 2064);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(shot as never, 0, 0);
  const buf = canvas.toBuffer("image/png");
  writeFileSync(join(OUT, "before.png"), buf);
  console.log(`before.png ${(buf.length / 1024).toFixed(0)} KB`);
}
