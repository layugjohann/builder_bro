import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // sandcastle-pro worktrees hold agents' in-progress copies of the repo.
    exclude: [...configDefaults.exclude, ".sandcastle/**"],
  },
});
