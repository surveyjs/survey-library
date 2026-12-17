import { defineConfig } from "vitest/config";
import * as path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: false,
    include: ["tests/**/*.ts"],
    exclude: [
      "tests/vitest.setup.ts",
      "tests/typings/**",
      "tests/test-helpers.ts",
      "tests/test-baseline.ts",
      "tests/data-source/rebind-conformance.ts",
      "tests/oldTheme.ts",
      "tests/legacy-theme-vars.ts",
      "tests/linter/lint-test-helpers.ts",
      "tests/collaboration/collab-test-helpers.ts",
      "tests/data-source/page-window-helpers.ts",
      "tests/data-source/paging-write-costs-helpers.ts",
      "tests/data-source/remote-source-integration-helpers.ts",
      "tests/linter/lint-fixtures.ts",
      "tests/filter/filter-test-helpers.ts",
      "tests/ai/ai-test-bundle.ts",
      "tests/expressions/oracle/**",
      "node_modules/**",
      "build/**",
    ],
    setupFiles: ["./tests/vitest.setup.ts"],
    // Startup is most of the run: a new jsdom and a reload of all of src for each file.
    // Without isolation a leak can fail an unrelated file; test:isolated tells them apart.
    isolate: false,
  },
  resolve: {
    alias: {
      // The longer path first: the aliases are prefix matches applied in order.
      "survey-core/collaboration": path.resolve(__dirname, "./entries/collaboration.ts"),
      "survey-core/ai/adapters": path.resolve(__dirname, "./entries/ai/adapters.ts"),
      "survey-core/ai/prompts": path.resolve(__dirname, "./entries/ai/prompts.ts"),
      "survey-core/ai": path.resolve(__dirname, "./entries/ai.ts"),
      "survey-core/tester": path.resolve(__dirname, "./entries/tester.ts"),
      "survey-core/query": path.resolve(__dirname, "./entries/query.ts"),
      "survey-core": path.resolve(__dirname, "./entries/index.ts"),
    },
  },
});
