/**
 * SSR entry for build-time prerendering (docs/23, item 4).
 *
 *   npx vite build --config vite.ssr.config.ts
 *   node scripts/prerender.mjs
 *
 * Exports createStaticElement(url), which renders the real route tree for
 * one public path to static markup. The prerender script injects that into
 * dist/<route>/index.html. Output goes to dist-ssr/ so it never ships.
 */
export { createStaticElement } from "./router";
