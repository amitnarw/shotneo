/**
 * Contact sheet: every template in every layout, one image.
 *
 *   npx tsx scripts/layout-sheet.ts
 *
 * Dev tool for T11. Renders at 1/4 store size so proportions hold but the file
 * stays viewable; node canvas writes alpha, which the browser export never does.
 */
import { createCanvas } from "@napi-rs/canvas";
import { GlobalFonts } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getFrame, type Ctx2D } from "../src/core/render/frames";
import { themeFromPalette } from "../src/core/render/theme";
import { TEMPLATES } from "../src/core/templates/registry";
import { LAYOUT_KINDS } from "../src/core/render/layouts";
import type { RenderSpec } from "../src/core/schema/template";
import type { Drawable } from "../src/core/render/canvas";

const files = (pkg: string) => join("node_modules", "@fontsource", pkg, "files");
GlobalFonts.registerFromPath(
  join(files("instrument-serif"), "instrument-serif-latin-400-normal.woff"),
);

const PROFILE = (process.env.PROFILE ?? "ios") as "ios" | "play";
const ONLY = (process.env.ONLY ?? "").split(",").filter(Boolean);
const LAYOUTS = process.env.LAYOUT
  ? (LAYOUT_KINDS.filter((k) => k === process.env.LAYOUT) as typeof LAYOUT_KINDS)
  : LAYOUT_KINDS;
const CELL_W = 300;
const CELL_H = PROFILE === "play" ? 533 : 652;
const PAD = 14;
const LABEL = 26;
const ROW_LABEL = 132;

/** A dark habit screen: header, ring, three rows, tab bar. */
function fakeScreen(): Drawable {
  const w = 660;
  const h = 1432;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  const round = (x: number, y: number, rw: number, rh: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, r);
    ctx.arcTo(x + rw, y + rh, x, y + rh, r);
    ctx.arcTo(x, y + rh, x, y, r);
    ctx.arcTo(x, y, x + rw, y, r);
    ctx.closePath();
  };

  ctx.fillStyle = "#111116";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "700 44px Inter, Segoe UI, sans-serif";
  ctx.fillText("Today", 40, 120);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 22px Inter, Segoe UI, sans-serif";
  ctx.fillText("3 of 5 habits done", 40, 154);

  ctx.fillStyle = "#1b1b22";
  round(28, 190, w - 56, 300, 24);
  ctx.fill();
  ctx.strokeStyle = "#2a2a34";
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(w / 2, 340, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#7c6cf0";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(w / 2, 340, 82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.24);
  ctx.stroke();
  ctx.fillStyle = "#f3f3f0";
  ctx.font = "700 44px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("62%", w / 2, 356);
  ctx.textAlign = "left";

  const rows = ["Morning run", "Read 20 pages", "Meditate", "No sugar"];
  rows.forEach((label, index) => {
    const y = 530 + index * 150;
    ctx.fillStyle = "#1b1b22";
    round(28, y, w - 56, 126, 22);
    ctx.fill();
    ctx.fillStyle = index < 2 ? "#7c6cf0" : "#2a2a34";
    ctx.beginPath();
    ctx.arc(70, y + 63, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f3f3f0";
    ctx.font = "600 26px Inter, Segoe UI, sans-serif";
    ctx.fillText(label, 110, y + 58);
    ctx.fillStyle = "#8b8b96";
    ctx.font = "400 19px Inter, Segoe UI, sans-serif";
    ctx.fillText(index < 2 ? "Done today" : "9 day streak", 110, y + 88);
  });

  ctx.fillStyle = "#0c0c10";
  ctx.fillRect(0, h - 110, w, 110);
  ctx.fillStyle = "#7c6cf0";
  round(w / 2 - 50, h - 66, 100, 8, 4);
  ctx.fill();

  return canvas as unknown as Drawable;
}

function renderCell(templateId: string, layout: (typeof LAYOUT_KINDS)[number]): ReturnType<typeof createCanvas> {
  const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];
  const shot = fakeScreen();
  const canvas = createCanvas(CELL_W, CELL_H);
  const ctx = canvas.getContext("2d");
  const spec: RenderSpec = {
    width: CELL_W,
    height: CELL_H,
    profile: PROFILE,
    headline: layout === "split" ? "Set it once" : "Build the streak",
    subhead: layout === "media" ? undefined : "Two taps a day, every day",
    screenshot: shot,
    palette,
    theme: themeFromPalette(palette, "dark"),
    seed: 12345,
    frame: getFrame("generic-iphone"),
    layout,
  };
  const template = TEMPLATES.find((t) => t.id === templateId);
  if (!template) throw new Error(`no template ${templateId}`);
  template.render(ctx as unknown as Ctx2D, spec);
  return canvas;
}

const chosen = ONLY.length > 0 ? TEMPLATES.filter((t) => ONLY.includes(t.id)) : TEMPLATES;
const cols = LAYOUTS.length;
const rows = chosen.length;
const sheetW = ROW_LABEL + cols * (CELL_W + PAD) + PAD;
const sheetH = LABEL + rows * (CELL_H + PAD) + PAD;
const sheet = createCanvas(sheetW, sheetH);
const ctx = sheet.getContext("2d");

ctx.fillStyle = "#0a0a0d";
ctx.fillRect(0, 0, sheetW, sheetH);
ctx.fillStyle = "#e9e9ef";
ctx.font = "600 13px Inter, Segoe UI, sans-serif";

LAYOUTS.forEach((layout, index) => {
  ctx.fillText(layout.toUpperCase(), ROW_LABEL + index * (CELL_W + PAD), 18);
});

chosen.forEach((template, row) => {
  const y = LABEL + row * (CELL_H + PAD);
  ctx.fillStyle = "#e9e9ef";
  ctx.font = "600 13px Inter, Segoe UI, sans-serif";
  ctx.fillText(template.name, 6, y + 18);
  ctx.fillStyle = "#8b8b96";
  ctx.font = "400 11px Inter, Segoe UI, sans-serif";
  ctx.fillText(template.id, 6, y + 34);

  LAYOUTS.forEach((layout, col) => {
    const cell = renderCell(template.id, layout);
    ctx.drawImage(cell, ROW_LABEL + col * (CELL_W + PAD), y);
  });
});

mkdirSync("out", { recursive: true });
const suffix = [PROFILE, ONLY.length ? ONLY.join("-") : "", process.env.LAYOUT ?? ""].filter(Boolean).join("-");
const out = `out/sheet-${suffix}.png`;
writeFileSync(out, sheet.toBuffer("image/png"));
console.log(`${out}  ${sheetW}x${sheetH}`);
