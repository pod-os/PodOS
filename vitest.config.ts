import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: ["core/vitest.config.ts", "elements/vitest.config.ts"],
  },
});
