/**
 * Analyzer throughput, measured in Node against the committed fixtures.
 *
 *   npx tsx scripts/perf-analyze.ts
 *
 * The browser does one 256 px decode per screenshot and then exactly this work, so
 * this isolates the CPU cost from decoding and rendering. Target: 8 screens in under
 * 500 ms (docs/06-analyzer.md 8).
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { analyzeRaster } from "../src/core/analyze";
import { rankScreens } from "../src/core/analyze/rank";
import { ANALYSIS_WIDTH } from "../src/core/schema/analysis";
import type { Raster } from "../src/core/analyze";

const FIXTURES = "tests/fixtures/screens";
const RUNS = 25;

async function rasterFor(file: string): Promise<{ id: string; raster: Raster }> {
  const image = await loadImage(join(FIXTURES, file));
  const height = Math.max(1, Math.round((image.height * ANALYSIS_WIDTH) / image.width));
  const canvas = createCanvas(ANALYSIS_WIDTH, height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, ANALYSIS_WIDTH, height);
  const data = ctx.getImageData(0, 0, ANALYSIS_WIDTH, height).data;
  return {
    id: file,
    raster: { width: ANALYSIS_WIDTH, height, data: new Uint8ClampedArray(data) },
  };
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;
}

const files = readdirSync(FIXTURES).filter((file) => file.endsWith(".png")).slice(0, 8);
const inputs = await Promise.all(files.map(rasterFor));

function pass(): number {
  const analyses = inputs.map((input) => analyzeRaster(input));
  rankScreens(analyses);
  return performance.now();
}

// Warm up the JIT before measuring.
for (let i = 0; i < 5; i++) pass();

const timings: number[] = [];
for (let i = 0; i < RUNS; i++) {
  const start = performance.now();
  pass();
  timings.push(performance.now() - start);
}

const median = percentile(timings, 0.5);
const p95 = percentile(timings, 0.95);
const worst = Math.max(...timings);

console.log(`analyzer: ${inputs.length} screens x ${RUNS} runs`);
console.log(`  median ${median.toFixed(1)} ms`);
console.log(`  p95    ${p95.toFixed(1)} ms`);
console.log(`  worst  ${worst.toFixed(1)} ms`);
console.log(`  per screen (median) ${(median / inputs.length).toFixed(1)} ms`);
console.log(median < 500 ? "PASS: under the 500 ms budget" : "FAIL: over the 500 ms budget");
if (median >= 500) process.exitCode = 1;
