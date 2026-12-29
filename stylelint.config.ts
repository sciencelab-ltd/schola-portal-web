import type { Config } from "stylelint";
import { colors, radius, spacing } from "./shared/tokens.ts";

const variables = (group: string, tokens: object) =>
  Object.keys(tokens).map((name) => `var\\(--${group}-${name}\\)`);
const only = (...values: string[]) => [`/^(?:(?:${values.join("|")})(?:\\s+|$))+$/`];

const color = variables("color", colors);
const known = [...color, ...variables("space", spacing), ...variables("radius", radius)];

const config: Config = {
  ignoreFiles: ["**/dist/**", "**/node_modules/**"],
  overrides: [{ files: ["**/*.{astro,svelte}"], customSyntax: "postcss-html" }],
  rules: {
    "color-no-hex": true,
    "color-named": "never",
    "function-disallowed-list": ["/^(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?$/", "color", "color-mix"],
    // UnoCSS does not process them here, so they would silently do nothing.
    "at-rule-disallowed-list": ["apply", "screen"],
    "declaration-property-value-allowed-list": {
      "/color$|^(?:fill|stroke|background)$/": only(
        ...color,
        "currentColor",
        "transparent",
        "inherit",
        "none",
      ),
      "/^(?:margin|padding|gap|row-gap|column-gap)/": only(
        ...variables("space", spacing),
        "0",
        "auto",
      ),
      "/radius$/": only(...variables("radius", radius), "0"),
    },
    // New variables would be a second source of values, and an unknown one falls back silently.
    // Text gets its size, weight and spacing together, from a `type-*` class.
    "property-disallowed-list": [
      "/^--/",
      "/^font(?:-family|-size|-weight)?$/",
      "line-height",
      "letter-spacing",
    ],
    "declaration-property-value-disallowed-list": {
      "/.*/": [`/var\\((?!${known.map((name) => name.slice(5, -2)).join("\\)|")}\\))/`],
    },
  },
};

export default config;
