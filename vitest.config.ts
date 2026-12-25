import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // sandcastle-pro worktrees hold agents' in-progress copies of the repo.
    exclude: [...configDefaults.exclude, ".sandcastle/**"],
  },
});
