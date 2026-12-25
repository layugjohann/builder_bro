import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Browser globals the Engine must never touch (ADR-0004).
const browserGlobals = [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
  "indexedDB",
  "IDBFactory",
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "Worker",
  "Image",
  "HTMLElement",
  "File",
  "FileReader",
  "Blob",
  "crypto",
  "performance",
  "requestAnimationFrame",
  "alert",
  "self",
  "globalThis",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // The Engine is pure TypeScript: no React, Next.js or browser APIs (ADR-0004).
    files: ["src/engine/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react/*", "react-dom", "react-dom/*", "next", "next/*", "@react-three/*", "three"],
              message: "The Engine must not import React, Next.js or rendering code (ADR-0004).",
            },
            {
              group: ["@/app/*", "@/components/*", "../app/*", "../../app/*"],
              message: "The Engine must not import UI code (ADR-0004).",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...browserGlobals.map((name) => ({
          name,
          message: "The Engine must not use browser APIs (ADR-0004).",
        })),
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
    // sandcastle-pro worktrees: agents' in-progress copies of the repo.
    ".sandcastle/**",
  ]),
]);

export default eslintConfig;
