import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  // Keep responsive hero assets separate: phones must not download the desktop image.
  build: { assetsInlineLimit: 0 },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart({
      server: { build: { inlineCss: true } },
      prerender: { enabled: true, autoSubfolderIndex: false, autoStaticPathsDiscovery: false, crawlLinks: false, failOnError: true },
      pages: ["/", "/how-it-works", "/privacy", "/terms"].map(path => ({path, prerender: {enabled: true}})),
    }),
    react(),
  ],
});
