import type { Rule } from "eslint";
import { isKnownClass } from "../uno.config.ts";

// The Astro and Svelte parsers add node types that ESLint does not describe.
// biome-ignore lint/suspicious/noExplicitAny: see above
type Node = any;

/** Looks like a utility class, wherever the string is: `bg-blue-500`, `p-[13px]`, `i-symbols:x`. */
const utility =
  /^(?:[\w-]+:)*-?(?:(?:bg|text|border|[pm][xytrbl]?|gap|rounded|type|shadow|font|fill|stroke)-[\w[#]|[\w-]+-\[|i-symbols:)/;
const utilityPrefix = /(?:^|\s)(?:[\w-]+-|i-symbols:)$/;
const rawColor =
  /#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})\b|\b(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\(/i;
const paintAttributes = /^(?:fill|stroke|color|bgcolor|stop-color|flood-color|lighting-color)$/i;
/** Their argument is a CSS selector, where `#add` is an ID. */
const selectorMethods = /^(?:querySelector(?:All)?|closest|matches)$/;
const inheritedPaint = /^(?:none|currentColor|inherit|transparent|url\(#[\w-]+\))$/i;

function attributeName(node: Node): string | undefined {
  const name = node.key?.name ?? node.name;
  if (name?.type === "JSXNamespacedName") return `${name.namespace.name}:${name.name.name}`;
  return typeof name === "string" ? name : name?.name;
}

/** The attribute whose value contains the node, if any. */
function enclosingAttribute(node: Node): string | undefined {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === "JSXAttribute" || parent.type === "SvelteAttribute") {
      return attributeName(parent);
    }
    if (parent.type === "SvelteStartTag" || parent.type === "JSXOpeningElement") return undefined;
  }
  return undefined;
}

/** Stops design values that do not come from shared/tokens.ts. Stylelint covers the CSS. */
export const designTokens: Rule.RuleModule = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      class: 'Class "{{name}}" is not generated from shared/tokens.ts (see uno.config.ts).',
      dynamic: "Write class names in full and choose between them; UnoCSS cannot see joined names.",
      color: 'Raw color in "{{value}}". Use a color role from shared/tokens.ts.',
      style: "No inline style. Use classes made from the design tokens.",
      paint: 'Paint "{{value}}" is not allowed. Use currentColor and a text-* class.',
    },
  },
  create(context) {
    const checkText = (node: Node, value: string) => {
      const attribute = enclosingAttribute(node);
      if (attribute === "style") return;
      if (attribute && paintAttributes.test(attribute)) {
        if (!inheritedPaint.test(value)) {
          context.report({ node, messageId: "paint", data: { value } });
        }
        return;
      }
      const isSelector =
        node.parent.type === "CallExpression" &&
        selectorMethods.test(node.parent.callee.property?.name ?? "");
      if (attribute !== "href" && !isSelector && rawColor.test(value)) {
        context.report({ node, messageId: "color", data: { value } });
        return;
      }
      // In `class={state === "open" ? "bg-surface" : ""}`, "open" is not a class.
      const isClass =
        (attribute === "class" || attribute === "class:list") &&
        !["BinaryExpression", "MemberExpression", "CallExpression"].includes(node.parent.type);
      for (const name of value.split(/\s+/).filter(Boolean)) {
        if ((isClass || utility.test(name)) && !isKnownClass(name)) {
          context.report({ node, messageId: "class", data: { name } });
        }
      }
    };

    const checkAttribute = (node: Node) => {
      if (attributeName(node) === "style") context.report({ node, messageId: "style" });
    };

    const isClassAttribute = (node: Node) => enclosingAttribute(node)?.startsWith("class") ?? false;

    return {
      Literal(node: Node) {
        if (typeof node.value === "string") checkText(node, node.value);
      },
      TemplateElement(node: Node) {
        const text: string = node.value.cooked ?? "";
        const joined =
          !node.tail &&
          ((utilityPrefix.test(text) && isClassAttribute(node)) ||
            utility.test(`${text.split(/\s/).at(-1)}x`));
        if (joined) context.report({ node, messageId: "dynamic" });
        else checkText(node, text);
      },
      SvelteLiteral(node: Node) {
        const siblings: Node[] = node.parent.value;
        const next = siblings[siblings.indexOf(node) + 1];
        const previous = siblings[siblings.indexOf(node) - 1];
        const joined = (next && /\S$/.test(node.value)) || (previous && /^\S/.test(node.value));
        if (joined && attributeName(node.parent) === "class") {
          context.report({ node, messageId: "dynamic" });
        } else checkText(node, node.value);
      },
      "BinaryExpression[operator='+']"(node: Node) {
        if (isClassAttribute(node)) context.report({ node, messageId: "dynamic" });
      },
      "JSXAttribute[name.namespace.name='class'] Property > Identifier.key"(node: Node) {
        if (!node.parent.computed) checkText(node, node.name);
      },
      SvelteDirective(node: Node) {
        const name = node.key.name.name;
        if (node.kind === "Class" && !isKnownClass(name)) {
          context.report({ node, messageId: "class", data: { name } });
        }
      },
      JSXAttribute: checkAttribute,
      SvelteAttribute: checkAttribute,
      SvelteStyleDirective(node: Node) {
        context.report({ node, messageId: "style" });
      },
    } as Rule.RuleListener;
  },
};
