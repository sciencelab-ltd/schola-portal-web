import { existsSync, readFileSync } from "node:fs";
import { defineConfig, presetIcons, type Rule } from "unocss";
import { colors, focus, radius, spacing, typography } from "./shared/tokens.ts";

const entries = Object.entries;

const symbolFile = (name: string) =>
  new URL(
    `./shared/node_modules/@material-symbols/svg-400/rounded/${name.replaceAll("-", "_")}.svg`,
    import.meta.url,
  );

const colorVariables = (theme: 0 | 1) =>
  entries(colors)
    .map(([name, values]) => `--color-${name}:${values[theme]}`)
    .join(";");

const spacingProperties = {
  p: "padding",
  px: "padding-inline",
  py: "padding-block",
  m: "margin",
  mx: "margin-inline",
  my: "margin-block",
  gap: "gap",
} as const;

/** Every class is listed one by one: no utility preset, so no default palette or `p-[13px]`. */
const tokenRules: Rule[] = [
  ...Object.keys(colors).flatMap((name): Rule[] => [
    [`bg-${name}`, { "background-color": `var(--color-${name})` }],
    [`text-${name}`, { color: `var(--color-${name})` }],
    [`border-${name}`, { border: `1px solid var(--color-${name})` }],
  ]),
  ...entries(spacingProperties).flatMap(([prefix, property]) =>
    Object.keys(spacing).map(
      (size): Rule => [`${prefix}-${size}`, { [property]: `var(--space-${size})` }],
    ),
  ),
  ...Object.keys(radius).map(
    (name): Rule => [`rounded-${name}`, { "border-radius": `var(--radius-${name})` }],
  ),
  ...entries(typography).map(
    ([name, [size, height, weight]]): Rule => [
      `type-${name}`,
      { "font-size": size, "line-height": height, "font-weight": weight },
    ],
  ),
];

const layoutRules: Rule[] = [
  ["flex", { display: "flex" }],
  ["flex-col", { "flex-direction": "column" }],
  ["items-center", { "align-items": "center" }],
  ["m-0", { margin: "0" }],
  ["min-h-dvh", { "min-height": "100dvh" }],
];

const rules = [...tokenRules, ...layoutRules];
const classNames = new Set(rules.map(([name]) => name));

/** Used by the lint rule: does this class produce CSS? */
export const isKnownClass = (name: string) =>
  classNames.has(name) ||
  (name.startsWith("i-symbols:") && existsSync(symbolFile(name.slice("i-symbols:".length))));

export default defineConfig({
  rules,
  presets: [
    // Inline SVG masks: only the icons in use are shipped, while the icon font alone is 0.9 to 5 MB.
    presetIcons({
      // The files name no color, so the automatic mode would draw them as black images.
      mode: "mask",
      collections: {
        symbols: (name) =>
          existsSync(symbolFile(name)) ? readFileSync(symbolFile(name), "utf8") : undefined,
      },
      extraProperties: { display: "inline-block", "flex-shrink": "0" },
      scale: 1.5,
    }),
  ],
  preflights: [
    {
      getCSS: () => `
        :root{color-scheme:light dark;${colorVariables(0)};
          ${entries(spacing)
            .map(([name, value]) => `--space-${name}:${value}`)
            .join(";")};
          ${entries(radius)
            .map(([name, value]) => `--radius-${name}:${value}`)
            .join(";")}}
        @media (prefers-color-scheme:dark){:root{${colorVariables(1)}}}
        *,::before,::after{box-sizing:border-box}
        body{margin:0;font-family:"Be Vietnam Pro",system-ui,sans-serif}
        button,input,select,textarea{font:inherit}
        :focus-visible{outline:${focus.width} solid var(--color-on-surface);outline-offset:${focus.offset}}
        @media (prefers-reduced-motion:reduce){*,::before,::after{
          animation-duration:.01ms!important;animation-iteration-count:1!important;
          transition-duration:.01ms!important;scroll-behavior:auto!important}}`,
    },
  ],
});
