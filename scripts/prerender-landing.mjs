/**
 * Post-build prerender for the landing page (docs/23, item 6).
 *
 *   npx vite build --config vite.ssr.config.ts
 *   npm run build
 *   node scripts/prerender-landing.mjs
 *
 * Renders LandingScreen to static markup and injects it into dist/index.html
 * so crawlers see the FAQ, sizes and template names without running JS.
 * Inert until the deploy script calls it (after merge).
 */
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const entry = resolve("dist-ssr/ssr-landing.js");
const mod = await import(pathToFileURL(entry).href);
const LandingScreen = mod.default;

const content = renderToString(createElement(LandingScreen, { onBuild: () => {} }));

const htmlPath = "dist/index.html";
const html = await readFile(htmlPath, "utf-8");
if (!html.includes('<div id="root"></div>')) {
  throw new Error(`Could not find the #root placeholder in ${htmlPath}`);
}

const prerendered = html.replace('<div id="root"></div>', `<div id="root">${content}</div>`);
await writeFile(htmlPath, prerendered);
console.log(`Prerendered landing page into ${htmlPath}`);
