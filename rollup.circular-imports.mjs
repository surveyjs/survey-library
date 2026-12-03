// A runtime import cycle fails the build instead of the warning Rollup prints by default: in a cycle one
// module runs before the other, and whatever it reads from the other while loading (a base class, a
// constant) is not there yet. An import that brings only types never closes a cycle - TypeScript drops it
// from the output - so "import type" breaks a cycle that only types need. A cycle inside node_modules is
// not ours to break and stays a warning.
// Used as onwarn by rollup.helpers.mjs (survey-core, survey-react-ui, survey-js-ui) and by the
// vite.config.ts of survey-vue3-ui. survey-angular-ui builds with ng-packagr, which takes no onwarn: the
// test packages/survey-core/tests/circular-imports.test.ts checks its sources, and those of the others.
// No imports here: vite.config.ts loads this file, and it must not need the root node_modules for that.
export function failOnCircularImport(warning, warn) {
  const ids = warning.ids || [];
  if (warning.code === "CIRCULAR_DEPENDENCY" && ids.some(id => !id.includes("node_modules"))) {
    throw new Error(warning.message + " (a runtime import cycle fails the build: see rollup.circular-imports.mjs)");
  }
  warn(warning);
}
