import { dirname, relative, resolve, sep } from "node:path";
import type { Rule } from "eslint";

/**
 * The folders of each workspace, and the other folders that each one may import. The table in
 * docs/architecture.md explains them.
 */
const site = {
  pages: ["layouts", "features", "components", "stores", "lib"],
  layouts: ["features", "components", "stores", "lib"],
  features: ["components", "stores", "lib"],
  components: ["lib"],
  stores: ["lib"],
  lib: [],
};
const folders: Record<string, Record<string, string[]>> = {
  shared: { ui: ["api", "assets"], api: [], assets: [] },
  app: site,
  admin: site,
  cms: {
    pages: ["layouts", "components", "plugins", "lib"],
    layouts: ["components", "plugins", "lib"],
    components: ["plugins", "lib"],
    plugins: ["lib"],
    adapters: ["lib"],
    lib: [],
  },
};
/** The only files that lie next to the folders. */
const looseFiles = ["shared/tokens.ts", "cms/live.config.ts"];

interface Place {
  workspace: string;
  folder?: string;
  feature?: string;
  looseFile?: string;
}

function locate(root: string, path: string): Place | undefined {
  const [workspace = "", ...rest] = relative(root, path).split(sep);
  const known = folders[workspace];
  if (!known) return undefined;
  if (workspace !== "shared" && rest.shift() !== "src") return { workspace };
  const [first = "", second] = rest;
  // An import can name the folder itself, which means its index file.
  if (second === undefined && !(first in known)) return { workspace, looseFile: first };
  return { workspace, folder: first, feature: first === "features" ? second : undefined };
}

function forbidden(from: Place, to: Place): boolean {
  if (from.workspace !== to.workspace) return to.workspace !== "shared";
  if (!from.folder || !to.folder) return false;
  if (from.folder !== to.folder) {
    return !folders[from.workspace]?.[from.folder]?.includes(to.folder);
  }
  return to.folder === "pages" || from.feature !== to.feature;
}

/** Keeps the folders described in docs/architecture.md, and the direction of imports between them. */
export const importBoundaries: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      folder: "'{{name}}' has no place in {{workspace}}. See 'Folders' in docs/architecture.md.",
      import: "{{from}} must not import {{to}}. See 'Folders' in docs/architecture.md.",
    },
  },
  create(context) {
    // The scripts in an Astro page are linted as files of their own inside the page.
    const file = context.physicalFilename;
    const from = locate(context.cwd, file);
    if (!from) return {};
    const name = ({ workspace, folder, feature }: Place) =>
      [workspace, folder, feature].filter(Boolean).join("/");

    const check = (node: Rule.Node) => {
      const source = "source" in node ? node.source : undefined;
      if (source?.type !== "Literal" || typeof source.value !== "string") return;
      const specifier = source.value;
      const path = specifier.startsWith(".")
        ? resolve(dirname(file), specifier)
        : specifier.startsWith("@openschola/")
          ? resolve(context.cwd, specifier.slice("@openschola/".length))
          : undefined;
      const to = path && locate(context.cwd, path);
      if (to && forbidden(from, to)) {
        context.report({ node, messageId: "import", data: { from: name(from), to: name(to) } });
      }
    };

    return {
      Program(node) {
        const { workspace, folder, looseFile } = from;
        const misplaced = folder
          ? !(folder in (folders[workspace] ?? {}))
          : looseFile && !looseFiles.includes(`${workspace}/${looseFile}`);
        if (misplaced) {
          const data = { workspace, name: folder ?? looseFile ?? "" };
          context.report({ node, messageId: "folder", data });
        }
      },
      ImportDeclaration: check,
      ImportExpression: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};
