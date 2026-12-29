import * as typescript from "@typescript-eslint/parser";
import * as astro from "astro-eslint-parser";
import * as svelte from "svelte-eslint-parser";
import { designTokens } from "./lint/design-tokens.ts";

// ESLint only guards the design tokens. Biome does the formatting and the general rules.
const languages = [
  ["{shared,cms,app,admin}/**/*.ts", typescript],
  ["{shared,cms,app,admin}/**/*.astro", astro],
  ["{shared,cms,app,admin}/**/*.svelte", svelte],
];

/** @type {import("eslint").Linter.Config[]} */
export default [
  {
    ignores: ["**/dist", "**/.astro", "**/.emdash", "reports", "shared/tokens.ts"],
  },
  ...languages.map(([files, parser]) => ({
    files: [files],
    languageOptions: { parser, parserOptions: { parser: typescript } },
    plugins: { openschola: { rules: { "design-tokens": designTokens } } },
    rules: { "openschola/design-tokens": "error" },
  })),
];
