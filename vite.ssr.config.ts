/**
 * Vite config for the prerender SSR bundle (docs/23, item 5).
 *
 *   npx vite build --config vite.ssr.config.ts
 *   node scripts/prerender.mjs
 *
 * Part of `npm run build`. Output goes to dist-ssr/ so it never ships.
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  build: {
    ssr: "src/ssr.tsx",
    outDir: "dist-ssr",
    rollupOptions: {
      output: { format: "es" },
    },
  },
});
