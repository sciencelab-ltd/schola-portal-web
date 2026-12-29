import svelte from "@astrojs/svelte";
import UnoCSS from "@unocss/astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  build: { format: "file" },
  trailingSlash: "never",
  devToolbar: { enabled: false },
  server: { port: 5174 },
  vite: { server: { proxy: { "/api": "http://localhost:1114" } } },
  integrations: [UnoCSS(), svelte()],
});
