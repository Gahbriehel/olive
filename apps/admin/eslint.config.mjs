import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Design tokens only (docs/architecture.md §6.1): raw Tailwind palette classes
// and arbitrary pixel text sizes are errors everywhere in the admin app.
const RAW_PALETTE =
  "(^|\\s|:)(bg|text|border|divide|ring|fill|stroke|placeholder|from|via|to|shadow|outline|decoration|accent|caret)(-[trblxy])?-(slate|zinc|gray|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]";
const ARBITRARY_TEXT = "text-\\[[0-9.]+(px|rem)\\]";
const tokenMessage =
  "Use design-token utilities (bg-surface, text-fg-muted, bg-primary, ...) instead of raw palette classes or arbitrary text sizes. See docs/architecture.md §6.1.";

// Type and shape scale (docs/architecture.md §6.1): semibold is the heaviest
// weight, and cards stop at rounded-xl.
const HEAVY_WEIGHT = "(^|\\s|:)font-(bold|extrabold|black)(\\s|$)";
const LARGE_RADIUS = "(^|\\s|:)rounded(-[a-z]{1,2})?-(2xl|3xl)(\\s|$)";
const scaleMessage =
  "Use font-semibold at most and rounded-xl at most (cards) or rounded-lg (controls). See docs/architecture.md §6.1.";

// Class names from other UI kits (shadcn) that this theme doesn't define, so
// they silently render nothing. Use the §6.1 tokens instead.
const FOREIGN_TOKEN =
  "(^|\\s|:)(bg|text|border|ring)-(muted-foreground|foreground|background|card|popover|accent|destructive|input)([^a-z-]|$)";
const foreignMessage =
  "This class isn't defined in the theme and renders nothing. Use text-fg / text-fg-muted / bg-surface / border-border (docs/architecture.md §6.1).";

const restrict = (pattern, message) => [
  { selector: `Literal[value=/${pattern}/]`, message },
  { selector: `TemplateElement[value.raw=/${pattern}/]`, message },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...restrict(RAW_PALETTE, tokenMessage),
        ...restrict(ARBITRARY_TEXT, tokenMessage),
        ...restrict(HEAVY_WEIGHT, scaleMessage),
        ...restrict(LARGE_RADIUS, scaleMessage),
        ...restrict(FOREIGN_TOKEN, foreignMessage),
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
