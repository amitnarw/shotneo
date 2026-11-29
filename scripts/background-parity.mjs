/**
 * P7 background parity check.
 *
 *   node scripts/background-parity.mjs
 *
 * The P7 refactor moved every template's opaque backdrop out of the template and
 * into `drawSceneBackground`. A project with no background selection must still
 * render pixel-for-pixel what it rendered before the refactor.
 *
 * `BEFORE` holds the SHA-256 of each template rendered from commit e721205 with
 * the same spec. The script renders the same spec through the current pipeline
 * (scene helper with `background: null` + template) and asserts the hashes match.
 *
 * Exits non-zero on any mismatch.
 */
import { Canvas, createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { register } from "tsx/esm/api";

// The template registry uses extensionless TypeScript imports. Node's built-in
// type stripping still requires explicit extensions, so register tsx's ESM
// resolver before importing anything from `src/`.
register();

if (typeof globalThis.OffscreenCanvas === "undefined") globalThis.OffscreenCanvas = Canvas;
GlobalFonts.registerFromPath(
  join(
    "node_modules",
    "@fontsource",
    "instrument-serif",
    "files",
    "instrument-serif-latin-400-normal.woff",
  ),
);

const { TEMPLATES } = await import("../src/core/templates/registry.ts");
const { themeFromPalette } = await import("../src/core/render/theme.ts");
const { getFrame } = await import("../src/core/render/frames.ts");
const { drawSceneBackground } = await import("../src/core/render/backgrounds/scene.ts");
const { P7_BASELINE: BEFORE } = await import("../tests/fixtures/background-baseline.ts");

const W = 660;
const H = 1434;
const palette = ["#111116", "#7c6cf0", "#f3f3f0", "#1b1b22", "#8b8b96"];

function shot() {
  const c = createCanvas(330, 716);
  const ctx = c.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 330, 716);
  g.addColorStop(0, "#15151c");
  g.addColorStop(1, "#2c2c36");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 330, 716);
  ctx.fillStyle = "#7c6cf0";
  ctx.fillRect(30, 100, 270, 150);
  ctx.fillStyle = "#f3f3f0";
  ctx.fillRect(30, 40, 150, 24);
  return c;
}

const theme = themeFromPalette(palette, "auto");
let failures = 0;
const baselineIds = new Set(Object.keys(BEFORE));
let checked = 0;

console.log("template        before                                                             after");
for (const template of TEMPLATES) {
  // P8 templates postdate the P7 baseline; they have no pre-P7 pixels to match.
  if (!baselineIds.has(template.id)) continue;
  checked++;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const spec = {
    width: W,
    height: H,
    profile: "ios",
    headline: "Build the streak",
    subhead: "Two taps a day, every day",
    screenshot: shot(),
    palette,
    theme,
    seed: 12345,
    frame: getFrame("generic-iphone"),
    background: null,
  };

  await drawSceneBackground(ctx, spec, template, spec.screenshot);
  template.render(ctx, spec);

  const hash = createHash("sha256").update(canvas.toBuffer("image/png")).digest("hex");
  const expected = BEFORE[template.id];
  const ok = hash === expected;
  if (!ok) failures++;
  console.log(
    `${template.id.padEnd(15)} ${expected ?? "(missing)".padEnd(64)} ${hash} ${ok ? "OK" : "MISMATCH"}`,
  );
}

if (failures > 0) {
  console.error(`\nBackground parity FAIL: ${failures} template(s) changed.`);
  process.exit(1);
}

if (checked !== baselineIds.size) {
  console.error(
    `\nBackground parity FAIL: ${baselineIds.size - checked} recorded template(s) are missing from the registry.`,
  );
  process.exit(1);
}

console.log(`\nBackground parity OK: ${checked} templates byte-identical.`);
