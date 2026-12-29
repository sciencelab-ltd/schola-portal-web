import svelte from "@astrojs/svelte";
import { colors } from "@openschola/shared/tokens.ts";
import UnoCSS from "@unocss/astro";
import { AstroPWAIntegration as AstroPWA } from "@vite-pwa/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  build: { format: "file" },
  trailingSlash: "never",
  devToolbar: { enabled: false },
  server: { port: 5173 },
  vite: { server: { proxy: { "/api": "http://localhost:1114" } } },
  integrations: [
    UnoCSS(),
    svelte(),
    AstroPWA({
      // UpdateNotice.svelte registers the service worker and asks before a new version takes over.
      registerType: "prompt",
      manifest: {
        name: "OpenSchola",
        short_name: "OpenSchola",
        description: "Ứng dụng của học sinh Trường THPT Chuyên Lương Văn Chánh",
        lang: "vi",
        display: "standalone",
        theme_color: colors.surface[0],
        background_color: colors.surface[0],
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      generateSW: {
        // Only the built pages and their files are cached. `/api` matches no route, so the service
        // worker never answers for it; class data kept for offline use gets its own per-account store.
        globPatterns: ["**/*.{html,css,js,woff2}"],
        // Cloudflare answers it with status 404, which would make the service worker fail to install.
        globIgnores: ["404.html"],
        // The default would answer every unknown navigation, `/api/*` included, with index.html.
        navigateFallback: null,
        // Pages keep their state in the query string, for example `/lich?ngay=2027-01-04`.
        ignoreURLParametersMatching: [/./],
      },
      includeManifestIcons: false,
    }),
  ],
});
