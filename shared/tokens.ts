/**
 * The only file that holds raw design values. uno.config.ts turns it into CSS variables and
 * classes, and the lint rules read the same list, so a value outside it cannot be used.
 *
 * Colors and typography: library "LVC" of the Penpot file "openschola", revision 465, read on
 * 2026-12-29. DESIGN.md says how to update them.
 */

/** Material 3 color roles, and the two halves of a school day: [light, dark]. */
export const colors = {
  primary: ["#004e88", "#a0c9ff"],
  "on-primary": ["#ffffff", "#00325a"],
  "primary-container": ["#0966ae", "#0966ae"],
  "on-primary-container": ["#d0e2ff", "#d0e2ff"],
  secondary: ["#49607d", "#b1c8ea"],
  "on-secondary": ["#ffffff", "#1a324d"],
  "secondary-container": ["#c4dcfe", "#344a67"],
  "on-secondary-container": ["#4a617e", "#a3badb"],
  tertiary: ["#793b00", "#ffb785"],
  "on-tertiary": ["#ffffff", "#502500"],
  "tertiary-container": ["#9d4e00", "#9d4e00"],
  "on-tertiary-container": ["#ffdac3", "#ffdac3"],
  error: ["#ba1a1a", "#ffb4ab"],
  "on-error": ["#ffffff", "#690005"],
  "error-container": ["#ffdad6", "#93000a"],
  "on-error-container": ["#93000a", "#ffdad6"],
  surface: ["#f8f9ff", "#101418"],
  "surface-dim": ["#d8dae0", "#101418"],
  "surface-bright": ["#f8f9ff", "#36393e"],
  "surface-container-lowest": ["#ffffff", "#0b0e13"],
  "surface-container-low": ["#f2f3fa", "#191c20"],
  "surface-container": ["#eceef4", "#1d2025"],
  "surface-container-high": ["#e6e8ee", "#272a2f"],
  "surface-container-highest": ["#e1e2e9", "#32353a"],
  "on-surface": ["#191c20", "#e1e2e9"],
  "on-surface-variant": ["#414751", "#c1c7d2"],
  outline: ["#717782", "#8b919c"],
  "outline-variant": ["#c1c7d2", "#414751"],
  "inverse-surface": ["#2e3136", "#e1e2e9"],
  "inverse-on-surface": ["#eff0f7", "#2e3136"],
  "inverse-primary": ["#a0c9ff", "#0061a7"],
  "surface-tint": ["#0061a7", "#a0c9ff"],
  scrim: ["#000000", "#000000"],
  shadow: ["#000000", "#000000"],
  morning: ["#ffe6a2", "#523f0c"],
  "on-morning": ["#392a00", "#ffe6a2"],
  afternoon: ["#d9e4ff", "#273f68"],
  "on-afternoon": ["#102c56", "#d9e4ff"],
} as const satisfies Record<string, readonly [light: string, dark: string]>;

/** 4 px grid. The name is the number of steps: `gap-3` is 12 px. */
export const spacing = {
  1: "0.25rem",
  2: "0.5rem",
  3: "0.75rem",
  4: "1rem",
  5: "1.25rem",
  6: "1.5rem",
  8: "2rem",
} as const;

/** Material 3 shape scale: 4, 8, 12, 16 and 28 px. */
export const radius = {
  xs: "0.25rem",
  sm: "0.5rem",
  md: "0.75rem",
  lg: "1rem",
  xl: "1.75rem",
  full: "9999px",
} as const;

/** [font size, line height, weight]. BaseLayout.astro loads these weights. */
export const typography = {
  "display-large": ["3.5625rem", 1.1, 700],
  "display-small": ["2.25rem", 1.28, 700],
  "headline-large": ["2rem", 1.28, 700],
  "headline-medium": ["1.75rem", 1.28, 700],
  "headline-small": ["1.5rem", 1.28, 700],
  "title-large": ["1.375rem", 1.28, 600],
  "title-medium": ["1rem", 1.28, 600],
  "title-small": ["0.875rem", 1.28, 600],
  "body-large": ["1rem", 1.28, 400],
  "body-medium": ["0.875rem", 1.28, 400],
  "body-small": ["0.75rem", 1.28, 400],
  "label-large": ["0.875rem", 1.28, 500],
  "label-medium": ["0.75rem", 1.28, 500],
  "label-small": ["0.6875rem", 1.28, 500],
} as const;

/** The ring lies outside the element: `on-surface` on `primary` has too little contrast. */
export const focus = { width: "3px", offset: "2px" } as const;
