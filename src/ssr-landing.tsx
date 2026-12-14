/**
 * SSR entry for prerendering the landing page (docs/23, item 4).
 *
 * This file is inert until the deploy pipeline runs the SSR build and injects
 * the rendered markup into dist/index.html. It deliberately renders
 * LandingScreen on its own instead of going through the hash router.
 */
export { default } from "./app/LandingScreen";
