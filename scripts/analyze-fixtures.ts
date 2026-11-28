/**
 * Prints the analyzer's reading of every fixture. Tuning aid, not part of the app.
 *
 *   npx tsx scripts/analyze-fixtures.ts
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { analyzeRaster } from "../src/core/analyze";
import { rankScreens } from "../src/core/analyze/rank";
import type { ScreenAnalysis } from "../src/core/schema/analysis";

const DIR = join("tests", "fixtures", "screens");

async function read(name: string): Promise<ScreenAnalysis> {
  const image = await loadImage(join(DIR, name));
  const width = 256;
  const height = Math.round((image.height * width) / image.width);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, width, height);
  const data = ctx.getImageData(0, 0, width, height);
  return analyzeRaster({
    id: name,
    raster: { width, height, data: data.data },
    width: image.width,
    height: image.height,
  });
}

const names = readdirSync(DIR).filter((n) => n.endsWith(".png")).sort();
const analyses = [];
for (const name of names) analyses.push(await read(name));
const ranked = rankScreens(analyses);

for (const a of ranked) {
  const gates = Object.entries(a.quality)
    .filter(([key, value]) => value === true && key.startsWith("has"))
    .map(([key]) => key.replace("has", ""));
  console.log(
    [
      a.id.padEnd(22),
      `slot=${a.slot ?? "-"}`.padEnd(8),
      a.descriptors.kind.padEnd(10),
      `rows=${a.descriptors.rowCount}`.padEnd(8),
      `score=${a.score.toFixed(2)}`,
      `crop=${a.cropped.top}/${a.cropped.bottom}`,
      `gates=${gates.join(",") || "-"}`,
      `tone=${a.descriptors.dominantTone}`,
      `hex=${a.palette.slice(0, 2).join(" ")}`,
    ].join(" "),
  );
}
