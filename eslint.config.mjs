import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    // Code of the video skill, not part of the site.
    ".agents/**",
    "next-env.d.ts",
    // The programmer's Personalizador, kept as he delivered it.
    "public/personalizador/**",
    "src/lib/personalizador/**",
  ]),
]);

export default eslintConfig;
