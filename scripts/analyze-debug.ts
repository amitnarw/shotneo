/**
 * Debug view for analyzer tuning: raw signals, hashes and pairwise distances.
 *
 *   npx tsx scripts/analyze-debug.ts
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { layoutFeatures } from "../src/core/analyze/descriptors";
import { measureQuality } from "../src/core/analyze/gates";
import { extractPalette } from "../src/core/analyze/palette";
import { dHash, hamming } from "../src/core/analyze/phash";
import { colourVariance, edgeDensity, rect, toPlane } from "../src/core/analyze/raster";
import type { Raster } from "../src/core/analyze/raster";

const DIR = join("tests", "fixtures", "screens");

async function read(name: string): Promise<Raster> {
  const image = await loadImage(join(DIR, name));
  const width = 256;
  const height = Math.round((image.height * width) / image.width);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height);
  return { width, height, data: data.data };
}

const names = readdirSync(DIR).filter((n) => n.endsWith(".png")).sort();
const rasters: Array<{ name: string; raster: Raster }> = [];
for (const name of names) rasters.push({ name, raster: await read(name) });

const hashes = new Map<string, string>();
for (const { name, raster } of rasters) {
  const plane = toPlane(raster);
  const q = measureQuality(raster, plane);
  const f = layoutFeatures(raster, plane);
  const p = extractPalette(raster);
  const hash = dHash(raster, plane);
  hashes.set(name, hash);

  const centre = rect(plane, 0.2, 0.2, 0.8, 0.8);
  console.log(`\n${name}`);
  console.log(
    `  hash=${hash} palette=${p.palette.join(" ")} dark=${p.isDark} accent=${p.accent}`,
  );
  console.log(
    `  quality: luma=${q.luminance.toFixed(3)} contrast=${q.contrast.toFixed(3)} ` +
      `edges=${edgeDensity(plane, 0.09).toFixed(3)} centreEdges=${edgeDensity(plane, 0.09, centre).toFixed(3)} ` +
      `centreVar=${colourVariance(raster, centre).toFixed(4)}`,
  );
  console.log(
    `  gates: keyboard=${q.hasKeyboard} empty=${q.isEmpty} error=${q.hasError} ` +
      `debug=${q.hasDebugBanner} dialog=${q.hasSystemDialog} toast=${q.hasToast} ` +
      `splash=${q.isSplashOrLogin} textHeavy=${q.textHeavy}`,
  );
  console.log(
    `  features: rows=${f.rowCount} bars=${f.bars} grid=${f.gridLines} chevrons=${f.chevronRows} ` +
      `bubbles=${f.bubbles} fields=${f.fieldBands} photo=${f.photoShare.toFixed(2)} cta=${f.cta} ` +
      `sat=${f.saturation.toFixed(2)} clusters=${f.colourClusters}`,
  );
}

console.log("\ndistances (hamming <= 12)");
for (let i = 0; i < rasters.length; i++) {
  for (let j = i + 1; j < rasters.length; j++) {
    const d = hamming(hashes.get(rasters[i].name) ?? "", hashes.get(rasters[j].name) ?? "");
    if (d <= 12) console.log(`  ${d}  ${rasters[i].name} ~ ${rasters[j].name}`);
  }
}
