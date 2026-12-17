import { resolve, dirname } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { createEsmConfig, createUmdConfig } from "../../rollup.helpers.mjs";
import fs from "fs-extra";
import process from "process";
import pkg from "./package.json" with { type: "json" };

const __dirname = dirname(fileURLToPath(import.meta.url));
const buildPath = resolve(__dirname, "build");

// survey-core/ai/adapters: the neutral prompt in the terms of Anthropic Messages, OpenAI Chat Completions and the OpenAI
// Responses API, and their answers back - for a browser's onPrompt and an AI server's provider. survey-core is external.
//
// REQUIRES a prior "npm run build": tsconfig.ai.adapters.json resolves the "survey-core" types through paths -> ./build.

// typings stub for consumers on classic (moduleResolution: node) resolution, which ignores the exports map
fs.outputFileSync(
  resolve(buildPath, "ai", "adapters", "index.d.ts"),
  "export * from \"../../typings/entries/ai/adapters\";"
);

export default (options = {}) => {
  return [
    createEsmConfig({
      input: {
        "ai/adapters/index": resolve("./entries/ai/adapters.ts")
      },
      sharedFileName: "ai/adapters/index-shared.mjs",
      tsconfig: fileURLToPath(new URL("./tsconfig.ai.adapters.json", import.meta.url)),
      external: ["survey-core"],
      dir: resolve(buildPath, "./fesm"),
      version: pkg.version,
      noEmitOnError: !options.watch,
    }),
    createUmdConfig({
      input: {
        "ai/adapters/index": resolve("./entries/ai/adapters.ts")
      },
      tsconfig: fileURLToPath(new URL("./tsconfig.ai.adapters.json", import.meta.url)),
      external: ["survey-core"],
      declarationDir: resolve(buildPath, "./typings"),
      dir: resolve(buildPath),
      emitMinified: process.env.emitMinified === "true",
      globalName: "SurveyAIAdapters",
      globals: { "survey-core": "Survey" },
      version: pkg.version,
      noEmitOnError: !options.watch,
    }),
  ];
};
