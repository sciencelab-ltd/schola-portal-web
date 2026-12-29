# Design

OpenSchola uses [Material 3 Expressive](https://m3.material.io/) as its only design system, with Be Vietnam Pro, Material Symbols Rounded and the blue of LVC, in a light and a dark theme. Components are not built yet. Each one arrives with the first feature that needs it.

## Where values live

The library "LVC" in the Penpot file "openschola" owns the colors and the type styles. [`shared/tokens.ts`](shared/tokens.ts) is its copy in code and the only place with raw values; this page does not repeat them. When a sample board in Penpot and the library differ, the library wins.

- `morning` and `afternoon` mark the two halves of a school day. They never carry the meaning alone: add a word or an icon.
- Text on a color uses its `on-` role. Tests require a contrast of 4.5:1 for these pairs in both themes.
- Spacing follows a 4 px grid, and corners the shape scale of Material 3. Values of the drawings that lie between two steps wait for the designer.

## Three levels of expression

| Level | For | Priority |
| --- | --- | --- |
| Quiet | Grades, exam schedule | Reading the number correctly |
| Standard | Today, map | The next action |
| Expressive | News, clubs | Pictures and a rhythm of their own |

## Interaction

- **Touch:** a target is at least 44 × 44 px, and 48 is preferred.
- **Focus:** all sites share one ring for `:focus-visible`. It lies outside the element, because the ring inside a filled button, as drawn in Penpot, has too little contrast. Never remove it.
- **Motion:** keep it short and never make the student wait for it. With `prefers-reduced-motion`, changes happen at once.

## When Penpot changes

1. Read the library "LVC", not the boards.
2. Update `shared/tokens.ts`, and the revision and date at its top. Load a new font weight in [`BaseLayout.astro`](shared/ui/BaseLayout.astro).
3. Run `scripts/verify.sh`. A failed contrast test goes back to the designer; do not adjust the color in code.

## Not in this repository

The emblem of the school and the logo of Science Lab need a confirmed permission first, because the repository is public. The icons of `app` are placeholders until then.
