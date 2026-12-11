import { resolve, dirname } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { createEsmConfig, createUmdConfig } from "../../rollup.helpers.mjs";
import fs from "fs-extra";
import process from "process";
import pkg from "./package.json" with { type: "json" };

const __dirname = dirname(fileURLToPath(import.meta.url));
const buildPath = resolve(__dirname, "build");

// survey-core/ai: the SurveyJS AI protocol client, the step core (prompt assembly in the browser) and
// SurveyAIPlugin. A form without AI loads none of it. survey-core is external, the way collaboration's is: the
// plugin drives the caller's SurveyModel, so it must share one module closure with it.
//
// REQUIRES a prior "npm run build": tsconfig.ai.json resolves the "survey-core" types through paths -> ./build.

// typings stub for consumers on classic (moduleResolution: node) resolution, which ignores the exports map
fs.outputFileSync(
  resolve(buildPath, "ai", "index.d.ts"),
  "export * from \"../typings/entries/ai\";"
);

export default (options = {}) => {
  return [
    createEsmConfig({
      input: {
        "ai/index": resolve("./entries/ai.ts")
      },
      sharedFileName: "ai/index-shared.mjs",
      tsconfig: fileURLToPath(new URL("./tsconfig.ai.json", import.meta.url)),
      external: ["survey-core"],
      dir: resolve(buildPath, "./fesm"),
      version: pkg.version,
      noEmitOnError: !options.watch,
    }),
    createUmdConfig({
      input: {
        "ai/index": resolve("./entries/ai.ts")
      },
      tsconfig: fileURLToPath(new URL("./tsconfig.ai.json", import.meta.url)),
      external: ["survey-core"],
      declarationDir: resolve(buildPath, "./typings"),
      dir: resolve(buildPath),
      emitMinified: process.env.emitMinified === "true",
      globalName: "SurveyAI",
      globals: { "survey-core": "Survey" },
      version: pkg.version,
      noEmitOnError: !options.watch,
    }),
  ];
};
