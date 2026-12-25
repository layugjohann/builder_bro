import { defineConfig, mergeConfig } from "vitest/config";
import base from "./vitest.config";

/** Runs only the Gemini recorder, which calls the live API (`npm run record:gemini`). */
export default mergeConfig(
  base,
  defineConfig({ test: { include: ["scripts/record-gemini-responses.ts"] } }),
);
