/**
 * The only file that holds raw design values. uno.config.ts turns it into CSS variables and
 * classes, and the lint rules read the same list, so a value outside it cannot be used.
 *
 * PROVISIONAL: the LVC palette is not approved yet. These tones come from the Material 3
 * "tonal spot" scheme of a placeholder blue (#1b5eab). Replace `reference` when Penpot has them.
 */
const reference = {
  primary: {
    10: "#001b3c",
    20: "#05305f",
    30: "#254777",
    40: "#3e5f90",
    80: "#a8c8ff",
    90: "#d5e3ff",
    100: "#ffffff",
  },
  secondary: {
    10: "#121c2b",
    20: "#273141",
    30: "#3d4758",
    40: "#555f71",
    80: "#bdc7dc",
    90: "#d9e3f8",
    100: "#ffffff",
  },
  error: {
    10: "#410002",
    20: "#690005",
    30: "#93000a",
    40: "#ba1a1a",
    80: "#ffb4ab",
    90: "#ffdad6",
    100: "#ffffff",
  },
  neutral: {
    6: "#111318",
    10: "#191c20",
    12: "#1d2024",
    90: "#e1e2e9",
    94: "#ededf4",
    98: "#f9f9ff",
  },
  neutralVariant: { 30: "#43474e", 50: "#74777f", 60: "#8e9199", 80: "#c4c6cf" },
} as const;

const { primary, secondary, error, neutral, neutralVariant } = reference;

/** Material 3 color roles: [light, dark]. */
export const colors = {
  primary: [primary[40], primary[80]],
  "on-primary": [primary[100], primary[20]],
  "primary-container": [primary[90], primary[30]],
  "on-primary-container": [primary[30], primary[90]],
  secondary: [secondary[40], secondary[80]],
  "on-secondary": [secondary[100], secondary[20]],
  "secondary-container": [secondary[90], secondary[30]],
  "on-secondary-container": [secondary[30], secondary[90]],
  error: [error[40], error[80]],
  "on-error": [error[100], error[20]],
  "error-container": [error[90], error[30]],
  "on-error-container": [error[30], error[90]],
  surface: [neutral[98], neutral[6]],
  "surface-container": [neutral[94], neutral[12]],
  "on-surface": [neutral[10], neutral[90]],
  "on-surface-variant": [neutralVariant[30], neutralVariant[80]],
  outline: [neutralVariant[50], neutralVariant[60]],
  "outline-variant": [neutralVariant[80], neutralVariant[30]],
} as const satisfies Record<string, readonly [light: string, dark: string]>;

/** 4 px grid. */
export const spacing = {
  xs: "0.25rem",
  sm: "0.5rem",
  md: "1rem",
  lg: "1.5rem",
  xl: "2rem",
} as const;

export const radius = {
  sm: "0.5rem",
  md: "0.75rem",
  lg: "1rem",
  full: "9999px",
} as const;

/** Material 3 type scale: [font size, line height, weight]. */
export const typography = {
  "headline-medium": ["1.75rem", "2.25rem", 400],
  "title-large": ["1.375rem", "1.75rem", 400],
  "body-large": ["1rem", "1.5rem", 400],
  "body-medium": ["0.875rem", "1.25rem", 400],
  "label-large": ["0.875rem", "1.25rem", 500],
} as const;
