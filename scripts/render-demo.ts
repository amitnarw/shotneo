/**
 * Renders the templates to PNG files with a headless canvas, so the render
 * pipeline can be checked without a browser.
 *
 *   npx tsx scripts/render-demo.ts
 */
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getFrame, type Ctx2D } from "../src/core/render/frames";
import { themeFromPalette } from "../src/core/render/theme";
import { TEMPLATES, getTemplate } from "../src/core/templates/registry";
import type { RenderSpec } from "../src/core/schema/template";
import type { Drawable } from "../src/core/render/canvas";

// Register the serif the browser uses so the preview's headline metrics match.
// Inter is deliberately not registered: node canvas resolves one face per family,
// so registering several weights makes every weight render bold. The sans falls
// back to a system UI font, which is close enough for a composition preview.
// (Node canvas also cannot read woff2.)
const files = (pkg: string) => join("node_modules", "@fontsource", pkg, "files");
GlobalFonts.registerFromPath(
  join(files("instrument-serif"), "instrument-serif-latin-400-normal.woff"),
);

const roundRect = (
  ctx: { beginPath(): void; moveTo(x: number, y: number): void; arcTo(a: number, b: number, c: number, d: number, e: number): void; lineTo(x: number, y: number): void; closePath(): void },
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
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
};

/** A plausible habit-tracker screen, so the composition can be judged. */
function fakeScreenshot(): Drawable {
  const w = 952;
  const h = 2064;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#111116";
  ctx.fillRect(0, 0, w, h);

  // Greeting
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "700 74px Inter, Segoe UI, sans-serif";
  ctx.fillText("Today", 64, 200);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 38px Inter, Segoe UI, sans-serif";
  ctx.fillText("3 of 5 habits done", 64, 258);

  // Progress card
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

  // Habit rows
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

    ctx.beginPath();
    ctx.arc(120, y + 84, 32, 0, Math.PI * 2);
    ctx.fillStyle = done ? "#7c6cf0" : "#2a2a34";
    ctx.fill();

    ctx.fillStyle = "#f3f3f0";
    ctx.font = "600 40px Inter, Segoe UI, sans-serif";
    ctx.fillText(title, 184, y + 72);
    ctx.fillStyle = "#8b8b96";
    ctx.font = "400 32px Inter, Segoe UI, sans-serif";
    ctx.fillText(sub, 184, y + 122);

    y += 196;
  }

  // Tab bar
  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, h - 140, w, 140);
  ctx.fillStyle = "#7c6cf0";
  roundRect(ctx, w / 2 - 40, h - 86, 80, 10, 5);
  ctx.fill();

  return canvas as unknown as Drawable;
}

function render(
  file: string,
  templateId: string,
  width: number,
  height: number,
  profile: "ios" | "play",
  headline: string,
  subhead: string | undefined,
): void {
  const shot = fakeScreenshot();
  const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
  const theme = themeFromPalette(palette, "dark");

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const spec: RenderSpec = {
    width,
    height,
    profile,
    headline,
    ...(subhead ? { subhead } : {}),
    screenshot: shot,
    palette,
    theme,
    seed: 12345,
    frame: getFrame("generic-iphone"),
  };

  getTemplate(templateId).render(ctx as unknown as Ctx2D, spec);

  const buffer = canvas.toBuffer("image/png");
  // @napi-rs/canvas always encodes truecolour+alpha (colour type 6). The browser
  // path uses an opaque context and asserts colour type 2, so treat this file as
  // a composition preview only — do not upload it to a store.
  if (buffer[25] !== 2) {
    console.log("note: node canvas wrote an alpha channel; browser export will not");
  }
  writeFileSync(file, buffer);
  console.log(`${file}  ${width}×${height}  ${(buffer.length / 1024).toFixed(0)} KB`);
}

mkdirSync("out", { recursive: true });
for (const template of TEMPLATES) {
  render(
    `out/${template.id}.png`,
    template.id,
    1320,
    2868,
    "ios",
    "Build the streak",
    "Two taps a day, every day",
  );
}
render("out/demo-play.png", "bold-01", 1080, 1920, "play", "Build the streak", undefined);
