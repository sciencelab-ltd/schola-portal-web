import { ESLint } from "eslint";
import { expect, it } from "vitest";

const eslint = new ESLint();

async function violations(filePath: string, code: string): Promise<(string | undefined)[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(({ messageId, message }) => messageId ?? message);
}

it.each([
  ["app/src/pages/lich.astro", '---\nimport "../../../admin/src/lib/a.ts";\n---\n'],
  ["app/src/pages/lich.astro", '---\nimport "@openschola/admin/src/lib/a.ts";\n---\n'],
  ["cms/src/pages/a.astro", '---\nimport "../../../app/src/lib/a.ts";\n---\n'],
  ["shared/ui/A.svelte", '<script>import "../../app/src/lib/a.ts";</script>'],
  ["shared/api/a.ts", 'import "../ui/A.svelte";'],
  ["app/src/features/posts/A.svelte", '<script>import "../schedule/a.ts";</script>'],
  ["app/src/features/posts/parts/a.ts", 'export * from "../../schedule/a.ts";'],
  ["app/src/components/a.ts", 'import type { A } from "../features/posts/a.ts";'],
  ["app/src/lib/a.ts", 'export { a } from "../stores/a.ts";'],
  ["app/src/lib/a.ts", 'export const a = () => import("../components/a.ts");'],
  ["app/astro.config.ts", 'import "../admin/astro.config.ts";'],
  // The browser scripts of an Astro file.
  ["app/src/features/posts/A.astro", '<script>import "../schedule/a.ts";</script>'],
  // The index file of a folder.
  ["app/src/lib/a.ts", 'import "../stores";'],
  ["app/src/features/posts/a.ts", 'import "..";'],
  ["shared/api/a.ts", 'import "@openschola/shared/ui";'],
  ["app/src/components/A.svelte", '<script>import "../stores/a.ts";</script>'],
  ["app/src/pages/a.astro", '---\nimport "./b.astro";\n---\n'],
  ["cms/src/pages/a.astro", '---\nimport "../adapters/postgres.ts";\n---\n'],
  ["cms/src/plugins/a.ts", 'import "../adapters/s3.ts";'],
])("rejects an import in %s: %s", async (file, code) => {
  expect(await violations(file, code)).toEqual(["import"]);
});

it.each([
  "app/src/utils/a.ts",
  "admin/src/hooks/a.ts",
  "shared/helpers/a.ts",
  "app/src/a.ts",
  "shared/a.ts",
])("rejects the place of %s", async (file) => {
  expect(await violations(file, "export {};")).toEqual(["folder"]);
});

it.each([
  ["app/src/pages/index.astro", '---\nimport "../features/posts/A.svelte";\n---\n'],
  ["app/src/features/posts/parts/a.ts", 'import "../a.ts";\nimport "../../../lib/a.ts";'],
  ["app/src/features/posts/a.ts", 'import "@openschola/shared/api/client.ts";\nimport "zod";'],
  ["shared/ui/A.svelte", '<script>import "../api/client.ts";</script>'],
  ["shared/ui/a.ts", 'import "../tokens.ts";'],
  ["shared/ui/a.ts", 'import "../assets/brand/science-lab-128.png";'],
  ["app/src/features/posts/A.astro", '<script>import "../../lib/a.ts";</script>'],
  ["app/src/pages/a.astro", '---\nimport "../features/posts";\n---\n'],
  ["cms/src/adapters/a.ts", 'import "./s3.ts";\nimport "../lib/a.ts";'],
  ["cms/src/live.config.ts", 'import "./lib/a.ts";'],
])("accepts %s: %s", async (file, code) => {
  expect(await violations(file, code)).toEqual([]);
});
