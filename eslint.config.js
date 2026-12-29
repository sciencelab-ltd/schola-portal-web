import * as typescript from "@typescript-eslint/parser";
import * as astro from "astro-eslint-parser";
import astroPlugin from "eslint-plugin-astro";
import * as svelte from "svelte-eslint-parser";
import { designTokens } from "./lint/design-tokens.ts";
import { importBoundaries } from "./lint/import-boundaries.ts";

// ESLint only runs the rules of this repository. Biome does the formatting and the general rules.
const languages = [
  ["{shared,cms,app,admin}/**/*.ts", typescript],
  ["{shared,cms,app,admin}/**/*.astro", astro],
  ["{shared,cms,app,admin}/**/*.svelte", svelte],
];

/** @type {import("eslint").Linter.Config[]} */
export default [
  {
    ignores: ["**/dist", "**/.astro", "**/.emdash", "reports", "shared/api/generated"],
  },
  ...languages.map(([files, parser]) => ({
    files: [files],
    languageOptions: { parser, parserOptions: { parser: typescript } },
    plugins: {
      openschola: {
        rules: { "design-tokens": designTokens, "import-boundaries": importBoundaries },
      },
    },
    rules: { "openschola/design-tokens": "error", "openschola/import-boundaries": "error" },
  })),
  // Hands the <script> blocks of Astro files to the rules above as TypeScript.
  {
    files: ["**/*.astro"],
    plugins: { astro: astroPlugin },
    processor: "astro/client-side-ts",
  },
  // The one file with raw values.
  { files: ["shared/tokens.ts"], rules: { "openschola/design-tokens": "off" } },
];
