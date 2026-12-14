/**
 * P3 bundle-budget script.
 *
 * Parses `dist/` after `npm run build` and asserts:
 *   - main JS bundle < 420 KB
 *   - each font asset < 120 KB
 *   - each WebP image < 350 KB, and the 14 art backgrounds actually emitted
 *     (Batch 0: a variable dynamic import once shipped zero art files
 *     silently — this assertion would have caught it)
 *
 * Exits non-zero if any budget is exceeded.
 */

import { readdirSync, statSync, existsSync } from "fs";
import { join } from "path";

const DIST = join(process.cwd(), "dist");
const MAIN_JS_BUDGET_KB = 420;
const FONT_ASSET_BUDGET_KB = 120;
const IMAGE_ASSET_BUDGET_KB = 350;
const EXPECTED_ART_BACKGROUNDS = 14;

function dirSize(dir) {
  let total = 0;
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      total += dirSize(full);
    } else {
      total += statSync(full).size;
    }
  }
  return total;
}

function findFiles(dir, predicate) {
  const results = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findFiles(full, predicate));
    } else if (predicate(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

async function main() {
  if (!existsSync(DIST)) {
    console.error("Bundle-budget FAIL: dist/ does not exist. Run `npm run build` first.");
    process.exit(1);
  }

  let failures = 0;

  const jsFiles = findFiles(DIST, (name) => name.endsWith(".js"));
  for (const file of jsFiles) {
    const size = statSync(file).size;
    const sizeKB = size / 1024;
    if (sizeKB > MAIN_JS_BUDGET_KB) {
      console.error(`FAIL: ${file} is ${sizeKB.toFixed(1)} KB (budget: ${MAIN_JS_BUDGET_KB} KB)`);
      failures++;
    } else {
      console.log(`OK: ${file} is ${sizeKB.toFixed(1)} KB`);
    }
  }

  const fontFiles = findFiles(DIST, (name) => name.endsWith(".woff2"));
  if (fontFiles.length === 0) {
    console.log("OK: no font assets in dist/ (fonts may be lazy-loaded or not copied)");
  }
  for (const file of fontFiles) {
    const size = statSync(file).size;
    const sizeKB = size / 1024;
    if (sizeKB > FONT_ASSET_BUDGET_KB) {
      console.error(`FAIL: ${file} is ${sizeKB.toFixed(1)} KB (budget: ${FONT_ASSET_BUDGET_KB} KB)`);
      failures++;
    } else {
      console.log(`OK: ${file} is ${sizeKB.toFixed(1)} KB`);
    }
  }

  const imageFiles = findFiles(DIST, (name) => name.endsWith(".webp"));
  for (const file of imageFiles) {
    const sizeKB = statSync(file).size / 1024;
    if (sizeKB > IMAGE_ASSET_BUDGET_KB) {
      console.error(`FAIL: ${file} is ${sizeKB.toFixed(1)} KB (budget: ${IMAGE_ASSET_BUDGET_KB} KB)`);
      failures++;
    }
  }
  const artEmitted = imageFiles.filter((f) => /art-\d\d\.webp$/.test(f)).length;
  if (artEmitted < EXPECTED_ART_BACKGROUNDS) {
    console.error(
      `FAIL: only ${artEmitted} art background(s) in dist (expected ${EXPECTED_ART_BACKGROUNDS}) — static asset imports broken?`,
    );
    failures++;
  } else {
    console.log(`OK: ${artEmitted} art backgrounds emitted, all WebP within ${IMAGE_ASSET_BUDGET_KB} KB`);
  }

  if (failures > 0) {
    console.error(`Bundle-budget FAIL: ${failures} budget violation(s).`);
    process.exit(1);
  }

  console.log("Bundle-budget PASS");
}

main().catch((e) => {
  console.error("Bundle-budget FAIL:", e.message);
  process.exit(1);
});
