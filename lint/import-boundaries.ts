import { dirname, relative, resolve, sep } from "node:path";
import type { Rule } from "eslint";

const workspaces = ["shared", "cms", "app", "admin"];

/** The folders of each workspace. A folder imports from itself and from the folders after it. */
const layers: Record<string, string[]> = {
  shared: ["ui", "api"],
  app: ["pages", "layouts", "features", "components", "stores", "lib"],
  admin: ["pages", "layouts", "features", "components", "stores", "lib"],
  cms: ["pages", "layouts", "components", "plugins", "adapters", "lib"],
};

interface Place {
  workspace: string;
  /** Undefined for a file next to the folders, such as `shared/tokens.ts` or `astro.config.ts`. */
  folder?: string;
  feature?: string;
}

function locate(root: string, path: string): Place | undefined {
  const [workspace = "", ...rest] = relative(root, path).split(sep);
  if (!workspaces.includes(workspace)) return undefined;
  if (workspace !== "shared" && rest.shift() !== "src") return { workspace };
  if (rest.length < 2) return { workspace };
  return { workspace, folder: rest[0], feature: rest[0] === "features" ? rest[1] : undefined };
}

function forbidden(from: Place, to: Place): boolean {
  if (from.workspace !== to.workspace) return to.workspace !== "shared";
  if (!from.folder || !to.folder) return false;
  if (from.feature && to.feature) return from.feature !== to.feature;
  const order = layers[from.workspace] ?? [];
  return order.indexOf(to.folder) < order.indexOf(from.folder);
}

/** Keeps the folders described in docs/architecture.md, and the direction of imports between them. */
export const importBoundaries: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      folder:
        "Unknown folder '{{folder}}' in {{workspace}}. See 'Folders' in docs/architecture.md.",
      import: "{{from}} must not import {{to}}. See 'Folders' in docs/architecture.md.",
    },
  },
  create(context) {
    const from = locate(context.cwd, context.filename);
    if (!from) return {};
    const name = ({ workspace, folder, feature }: Place) =>
      [workspace, folder, feature].filter(Boolean).join("/");

    const check = (node: Rule.Node) => {
      const source = "source" in node ? node.source : undefined;
      if (source?.type !== "Literal" || typeof source.value !== "string") return;
      const specifier = source.value;
      const path = specifier.startsWith(".")
        ? resolve(dirname(context.filename), specifier)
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
        const { workspace, folder } = from;
        if (folder && !layers[workspace]?.includes(folder)) {
          context.report({ node, messageId: "folder", data: { workspace, folder } });
        }
      },
      ImportDeclaration: check,
      ImportExpression: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};
