/**
 * Vite config for the landing-page SSR bundle (docs/23, item 5).
 *
 *   npx vite build --config vite.ssr.config.ts
 *
 * Not part of `npm run build` yet: the prerender step is wired into deploy
 * after this branch merges. Output goes to dist-ssr/ so it never ships.
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    ssr: "src/ssr-landing.tsx",
    outDir: "dist-ssr",
    rollupOptions: {
      output: { format: "es" },
    },
  },
});
