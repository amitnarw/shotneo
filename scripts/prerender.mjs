/**
 * Post-build prerender for the public routes (docs/23, docs/21).
 *
 *   npx vite build --config vite.ssr.config.ts
 *   npm run build            (vite build -> SSR build -> this script)
 *
 * Renders each public route through the real React Router tree and injects
 * the markup into its own dist/<route>/index.html with route-specific
 * title/description/canonical/OG tags, so crawlers (including the ones that
 * run no JavaScript) see full page HTML at real URLs. `/build` stays a
 * client-only shell (canvas needs `window`) and is served by the SPA
 * fallback in public/_redirects.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { renderToString } from "react-dom/server";

const SITE = "https://shotneo.com";
const DESCRIPTION =
  "Make App Store and Google Play screenshots in your browser. Free, no account, and nothing is uploaded.";

const ROUTES = [
  {
    path: "/",
    file: "dist/index.html",
    title: "shotneo: App Store and Google Play screenshots",
    description: DESCRIPTION,
    expect: "Add your phone screenshots",
  },
  {
    path: "/validate",
    file: "dist/validate/index.html",
    title: "Check your screenshots — shotneo validator",
    description:
      "Check App Store and Google Play screenshots against the stores' size, alpha, aspect and count rules, free in your browser. Nothing is uploaded.",
    expect: "Drop PNGs here",
  },
  {
    path: "/privacy",
    file: "dist/privacy/index.html",
    title: "Privacy — shotneo",
    description:
      "shotneo runs in your browser. Your screenshots are never uploaded, there is no account and no database. Read exactly what the one optional network call sends.",
    expect: "never uploaded",
  },
  {
    path: "/terms",
    file: "dist/terms/index.html",
    title: "Terms of use — shotneo",
    description:
      "shotneo is a free tool that turns screenshots you supply into store-ready images, all in your browser. Terms of use.",
    expect: "Terms of use",
  },
  {
    path: "/legal/device-frames",
    file: "dist/legal/device-frames/index.html",
    title: "Device frames — shotneo",
    description:
      "Every phone shell in shotneo is a simple shape drawn in code, not Apple artwork. Why we draw our own frames.",
    expect: "Device frames",
  },
];

const entry = resolve("dist-ssr/ssr.js");
const mod = await import(pathToFileURL(entry).href);
if (typeof mod.createStaticElement !== "function") {
  throw new Error(`dist-ssr bundle does not export createStaticElement (${entry})`);
}

const shell = await readFile("dist/index.html", "utf-8");
if (!shell.includes('<div id="root"></div>')) {
  throw new Error("Could not find the #root placeholder in dist/index.html");
}

function setTitle(html, title) {
  if (!/<title>[^<]*<\/title>/.test(html)) throw new Error("index.html has no <title> to replace");
  return html.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
}

function setMeta(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`index.html has no ${label} meta to replace`);
  return html.replace(pattern, replacement);
}

function withRouteMeta(html, route) {
  const url = route.path === "/" ? `${SITE}/` : `${SITE}${route.path}`;
  let out = setTitle(html, route.title);
  out = setMeta(
    out,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${route.description}" />`,
    "description",
  );
  out = setMeta(
    out,
    /<link rel="canonical" href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${url}" />`,
    "canonical",
  );
  out = setMeta(
    out,
    /<meta property="og:title" content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${route.title}" />`,
    "og:title",
  );
  out = setMeta(
    out,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${route.description}" />`,
    "og:description",
  );
  out = setMeta(
    out,
    /<meta property="og:url" content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${url}" />`,
    "og:url",
  );
  out = setMeta(
    out,
    /<meta name="twitter:title" content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${route.title}" />`,
    "twitter:title",
  );
  out = setMeta(
    out,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${route.description}" />`,
    "twitter:description",
  );
  return out;
}

for (const route of ROUTES) {
  const element = await mod.createStaticElement(route.path);
  const content = renderToString(element);
  if (!content || !content.includes(route.expect)) {
    throw new Error(
      `Prerender of ${route.path} did not contain ${JSON.stringify(route.expect)} (got ${content.length} chars)`,
    );
  }
  const html = withRouteMeta(shell, route).replace(
    '<div id="root"></div>',
    `<div id="root">${content}</div>`,
  );
  const file = join(process.cwd(), route.file);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
  console.log(`Prerendered ${route.path} -> ${route.file}`);
}
