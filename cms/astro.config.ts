import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import node from "@astrojs/node";
import react from "@astrojs/react";
import UnoCSS from "@unocss/astro";
import { defineConfig } from "astro/config";
import emdash, { s3 } from "emdash/astro";
import { postgres } from "emdash/db";
import { dependencies } from "./package.json" with { type: "json" };

// For `astro dev`. The built server never runs this file: it reads the environment of the container.
if (existsSync(".env")) process.loadEnvFile();

const adapter = (file: string) => fileURLToPath(new URL(`./src/adapters/${file}`, import.meta.url));

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  devToolbar: { enabled: false },
  // EmDash stores the language with every entry and defaults to English.
  i18n: { defaultLocale: "vi", locales: ["vi"] },
  vite: {
    plugins: [
      {
        // Without this, Vite bundles a package or not depending on where Bun installed it, and the
        // image, which only has `dependencies`, could miss one.
        name: "bundle-all-but-dependencies",
        apply: "build",
        config: () => ({ ssr: { noExternal: true, external: Object.keys(dependencies) } }),
      },
    ],
  },
  integrations: [
    UnoCSS(),
    react(),
    emdash({
      // Both adapters read the environment when the process starts, so the image holds no secret.
      database: { ...postgres({}), entrypoint: adapter("postgres.ts") },
      storage: { ...s3(), entrypoint: adapter("s3.ts") },
    }),
  ],
});
