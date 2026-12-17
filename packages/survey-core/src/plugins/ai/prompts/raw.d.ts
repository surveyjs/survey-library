// The prompts' md and json are imported as text: Vite reads "?raw" itself (the tests), rollup.ai.prompts.config.mjs
// has a plugin for it (the build).
declare module "*?raw" {
  const text: string;
  export default text;
}
