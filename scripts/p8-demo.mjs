/**
 * P8 media-layer demo and assertions.
 *
 *   node scripts/p8-demo.mjs
 *
 * Generates a synthetic photo and a synthetic cutout mascot at runtime (no
 * bundled photography), renders the two new templates at 1320×2868 with and
 * without media, and writes store-valid, alpha-free PNGs to `out/`.
 *
 * Asserts:
 *   - every output is PNG colour type 2 (truecolour, no alpha);
 *   - a backdrop changes the pixels, and duotone changes them again;
 *   - a cutout changes the pixels, and front vs behind placement differs;
 *   - the same inputs rendered twice produce identical bytes.
 *
 * @napi-rs/canvas always writes colour type 6, so the demo re-encodes the
 * composed RGB pixels itself. That is the same guarantee the browser export
 * asserts in `src/core/render/canvas.ts`.
 */

import { Canvas, createCanvas } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { register } from "tsx/esm/api";
import {
  encodeOpaquePng,
  makeCutout,
  makePhoto,
  makeShot,
  registerDemoFonts,
  savePng,
} from "./lib/demo-assets.mjs";

register();

if (typeof globalThis.OffscreenCanvas === "undefined") globalThis.OffscreenCanvas = Canvas;

registerDemoFonts();

const { getTemplate } = await import("../src/core/templates/registry.ts");
const { themeFromPalette } = await import("../src/core/render/theme.ts");
const { getFrame } = await import("../src/core/render/frames.ts");
const { drawSceneBackground } = await import("../src/core/render/backgrounds/scene.ts");
const { drawMediaBehind, drawMediaFront } = await import("../src/core/render/media/layers.ts");
const { defaultBackdrop, defaultCutout } = await import("../src/core/schema/media.ts");
const { cutoutRect } = await import("../src/core/render/media/cutout.ts");

const W = 1320;
const H = 2868;
const palette = ["#111116", "#8a78f2", "#f3f3f0", "#1b1b22", "#8b8b96"];
const theme = themeFromPalette(palette, "auto");

const photo = makePhoto();
const cutout = makeCutout();
const shot = makeShot();


// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

async function renderOne({ templateId, withBackdrop, withCutout, duotone, placement, anchor, width }) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  const template = getTemplate(templateId);

  const backdropSetting = defaultBackdrop("demo-photo");
  const cutoutSetting = defaultCutout("demo-cutout");

  const spec = {
    width: W,
    height: H,
    profile: "ios",
    headline: "Build the streak",
    subhead: "Two taps a day, every day",
    screenshot: shot,
    palette,
    theme,
    seed: 12345,
    frame: getFrame("generic-iphone"),
    background: null,
    backdrop: withBackdrop
      ? {
          image: photo,
          settings: {
            ...backdropSetting,
            scrim: 0.2,
            duotone: duotone ? ["#0e1626", "#ffd9a8"] : null,
          },
        }
      : null,
    cutout: withCutout
      ? {
          image: cutout,
          settings: {
            ...cutoutSetting,
            ...(placement ? { placement } : {}),
            ...(anchor ? { anchor } : {}),
            ...(width ? { width } : {}),
          },
        }
      : null,
  };

  await drawSceneBackground(ctx, spec, template, spec.screenshot);
  drawMediaBehind(ctx, spec);
  template.render(ctx, spec);
  drawMediaFront(ctx, spec);
  return canvas;
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

function save(name, canvas) {
  return savePng("out", name, canvas);
}


const photoHero = await renderOne({
  templateId: "photo-01",
  withBackdrop: true,
  withCutout: false,
  duotone: true,
});
const photoPlain = await renderOne({ templateId: "photo-01", withBackdrop: false });
const photoNoDuotone = await renderOne({
  templateId: "photo-01",
  withBackdrop: true,
  duotone: false,
});

const cutoutHero = await renderOne({
  templateId: "cutout-01",
  withBackdrop: false,
  withCutout: true,
});
const cutoutPlain = await renderOne({ templateId: "cutout-01", withBackdrop: false });
const cutoutFront = await renderOne({
  templateId: "cutout-01",
  withBackdrop: false,
  withCutout: true,
  placement: "front",
  anchor: "right",
  width: 0.74,
});

const savedPhoto = save("p8-photo.png", photoHero);
const savedPhotoPlain = save("p8-photo-plain.png", photoPlain);
const savedNoDuotone = save("p8-photo-no-duotone.png", photoNoDuotone);
const savedCutout = save("p8-cutout.png", cutoutHero);
const savedCutoutPlain = save("p8-cutout-plain.png", cutoutPlain);
const savedCutoutFront = save("p8-cutout-front.png", cutoutFront);

const failures = [];
function check(label, ok, detail = "") {
  if (ok) console.log(`  ok  ${label}`);
  else {
    failures.push(label);
    console.error(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

console.log("\nAssertions");
check(
  "backdrop changes pixels",
  savedPhoto.hash !== savedPhotoPlain.hash,
  `${savedPhoto.hash.slice(0, 12)} vs ${savedPhotoPlain.hash.slice(0, 12)}`,
);
check(
  "duotone changes pixels",
  savedPhoto.hash !== savedNoDuotone.hash,
  `${savedPhoto.hash.slice(0, 12)} vs ${savedNoDuotone.hash.slice(0, 12)}`,
);
check(
  "cutout changes pixels",
  savedCutout.hash !== savedCutoutPlain.hash,
  `${savedCutout.hash.slice(0, 12)} vs ${savedCutoutPlain.hash.slice(0, 12)}`,
);
check(
  "cutout placement default (behind) vs front changes pixels",
  savedCutout.hash !== savedCutoutFront.hash,
  `${savedCutout.hash.slice(0, 12)} vs ${savedCutoutFront.hash.slice(0, 12)}`,
);

// P9 composition bug: the default cutout must sit on the edge opposite the
// device and cover at most ~25% of the device plate at 1320x2868.
const cutoutGeo = cutoutRect(cutout, W, H, defaultCutout("demo-cutout"));
const deviceW = 0.52 * W;
const deviceH = deviceW * (getFrame("generic-iphone").shell.h / getFrame("generic-iphone").shell.w);
const pad = 88;
const device = { x: W - deviceW - pad * 0.35, y: H - deviceH + H * 0.015, w: deviceW, h: deviceH };
const ix = Math.max(0, Math.min(cutoutGeo.x + cutoutGeo.w, device.x + device.w) - Math.max(cutoutGeo.x, device.x));
const iy = Math.max(0, Math.min(cutoutGeo.y + cutoutGeo.h, device.y + device.h) - Math.max(cutoutGeo.y, device.y));
const coverage = (ix * iy) / (device.w * device.h);
check(
  "default cutout covers <= 25% of the device plate",
  coverage <= 0.25,
  `coverage ${(coverage * 100).toFixed(1)}%`,
);
check(
  "default cutout anchors on the opposite edge from the device",
  cutoutGeo.x + cutoutGeo.w / 2 < device.x,
  `cutout centre ${Math.round(cutoutGeo.x + cutoutGeo.w / 2)} vs device left ${Math.round(device.x)}`,
);

// Determinism: the hero and a fresh identical render must encode identically.
const again = await renderOne({
  templateId: "photo-01",
  withBackdrop: true,
  withCutout: false,
  duotone: true,
});
const againBytes = encodeOpaquePng(again);
check(
  "determinism: same inputs twice",
  createHash("sha256").update(againBytes).digest("hex") === savedPhoto.hash,
);

if (failures.length > 0) {
  console.error(`\nP8 demo FAIL: ${failures.length} assertion(s).`);
  process.exit(1);
}
console.log("\nP8 demo OK: opaque output, media layers change pixels, deterministic.");
