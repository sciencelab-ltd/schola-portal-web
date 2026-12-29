import { ESLint } from "eslint";
import stylelint from "stylelint";
import { createGenerator } from "unocss";
import { expect, it } from "vitest";
import { colors } from "../../../shared/tokens.ts";
import unoConfig from "../../../uno.config.ts";

const eslint = new ESLint();

async function lintCode(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: `app/src/components/${file}` });
  return (result?.messages ?? []).map(({ messageId, message }) => messageId ?? message);
}

it.each([
  ["a.astro", '<p class="bg-blue-500">x</p>', "class"],
  ["a.astro", '<p class="p-[13px]">x</p>', "class"],
  ["a.astro", '<p class="made-up">x</p>', "class"],
  ["a.astro", '<p class:list={["flex", { "text-[#123456]": true }]}>x</p>', "color"],
  ["a.astro", "<p class:list={[{ grid: true }]}>x</p>", "class"],
  ["a.astro", '<p style="color: red">x</p>', "style"],
  ["a.astro", '<svg fill="red"><path /></svg>', "paint"],
  ["a.astro", '<i class="i-symbols:no-such-icon"></i>', "class"],
  ["a.svelte", '<p class="bg-blue-500">x</p>', "class"],
  ["a.svelte", '<script>let c = "surface";</script><p class="bg-{c}">x</p>', "dynamic"],
  ["a.svelte", '<script>let c = "surface";</script><p class={`bg-${c}`}>x</p>', "dynamic"],
  ["a.svelte", '<script>let c = "surface";</script><p class={"bg-" + c}>x</p>', "dynamic"],
  ["a.svelte", "<p class:made-up={true}>x</p>", "class"],
  ["a.svelte", '<p style:color="red">x</p>', "style"],
  ["a.svelte", '<svg><path stroke="#fff" /></svg>', "paint"],
  ["a.ts", 'export const views = { warning: "bg-amber-200" };', "class"],
  ["a.ts", "export const name = (c: string) => `text-${c}`;", "dynamic"],
  ["a.astro", '<script>document.body.className = "bg-blue-500";</script>', "class"],
  ["a.ts", 'export const ink = "#1b5eab";', "color"],
  ["a.ts", 'export const ink = "oklch(0.5 0.1 250)";', "color"],
])("rejects %s: %s", async (file, code, messageId) => {
  expect(await lintCode(file, code)).toContain(messageId);
});

it.each([
  ["a.astro", '<p class="flex gap-2 bg-surface text-on-surface">x</p>'],
  ["a.astro", '<svg fill="currentColor"><path /></svg><a href="/tin#add">x</a>'],
  ["a.svelte", '<script>let s = "open";</script><p class={s === "open" ? "flex" : "m-0"}>x</p>'],
  ["a.svelte", '<script>let c = "m-0";</script><p class="flex {c}">x</p>'],
  ["a.astro", '<script>document.querySelector("#add")?.closest("#face");</script>'],
  ["a.ts", 'export const type = "text/html"; export const icon = "i-symbols:cloud-off";'],
])("accepts %s: %s", async (file, code) => {
  expect(await lintCode(file, code)).toEqual([]);
});

async function lintCss(file: string, code: string): Promise<string[]> {
  const { results } = await stylelint.lint({ code, codeFilename: `app/src/components/${file}` });
  return (results[0]?.warnings ?? []).map(({ rule }) => rule);
}

it.each([
  ["a.css", "p { color: #123456 }", "color-no-hex"],
  ["a.css", "p { color: red }", "color-named"],
  ["a.css", "p { background: rgb(1 2 3) }", "function-disallowed-list"],
  ["a.css", "p { padding: 13px }", "declaration-property-value-allowed-list"],
  [
    "a.css",
    "p { border: 1px solid var(--color-brand) }",
    "declaration-property-value-disallowed-list",
  ],
  ["a.css", "p { --color-primary: var(--color-error) }", "property-disallowed-list"],
  ["a.css", "p { font-size: 37px }", "property-disallowed-list"],
  ["a.css", "p { font: 37px/1.2 Arial }", "property-disallowed-list"],
  ["a.astro", "<p>x</p><style>p { line-height: 3 }</style>", "property-disallowed-list"],
  ["a.svelte", "<p>x</p><style>p { font-size: 37px }</style>", "property-disallowed-list"],
  ["a.css", "p { @apply bg-surface; }", "at-rule-disallowed-list"],
  ["a.svelte", "<p>x</p><style>p { color: #123456 }</style>", "color-no-hex"],
  [
    "a.astro",
    "<p>x</p><style>p { margin: 13px }</style>",
    "declaration-property-value-allowed-list",
  ],
])("rejects %s: %s", async (file, code, rule) => {
  expect(await lintCss(file, code)).toContain(rule);
});

it("accepts CSS that uses the variables", async () => {
  const css =
    "p { color: var(--color-primary); border: 1px solid var(--color-outline); padding: var(--space-2) 0; border-radius: var(--radius-md) }";
  expect(await lintCss("a.css", css)).toEqual([]);
});

function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

type ColorName = keyof typeof colors;
const names = Object.keys(colors) as ColorName[];
const surfaces = names.filter((name) => /^surface(?!-tint)/.test(name));
const textPairs = names
  .filter((name) => name.startsWith("on-") && !name.startsWith("on-surface"))
  .map((text) => [text, text.slice(3) as ColorName] as const);
const surfacePairs = (["on-surface", "on-surface-variant", "primary"] as const).flatMap((text) =>
  surfaces.map((surface) => [text, surface] as const),
);

it.each([
  ...textPairs,
  ...surfacePairs,
  ["inverse-on-surface", "inverse-surface"],
  ["inverse-primary", "inverse-surface"],
] as const)("%s is readable on %s in both themes", (text, background) => {
  for (const theme of [0, 1] as const) {
    const [dark = 0, light = 0] = [colors[text][theme], colors[background][theme]]
      .map(luminance)
      .sort((a, b) => a - b);
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
  }
});

it("draws icons in the text color", async () => {
  const generator = await createGenerator(unoConfig);
  const { css } = await generator.generate("i-symbols:error", { preflights: false });
  expect(css).toMatch(/background-color:\s*currentColor/i);
});
