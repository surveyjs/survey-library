import { resolve, dirname } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { createEsmConfig, createUmdConfig } from "../../rollup.helpers.mjs";
import fs from "fs-extra";
import process from "process";
import pkg from "./package.json" with { type: "json" };

const __dirname = dirname(fileURLToPath(import.meta.url));
const buildPath = resolve(__dirname, "build");

// survey-core/ai/prompts: the prompts of survey-core's AI features, data only, for an AI server and for a browser
// that builds the prompts itself. survey-core is external: the expression guide and the functions come from the
// caller's survey-core.
//
// REQUIRES a prior "npm run build": tsconfig.ai.prompts.json resolves the "survey-core" types through paths -> ./build.

// md and json of the prompts are imported as text ("./root.md?raw", as Vite reads them in the tests): the bundle
// carries them as strings, with LF line ends whatever git checked out
function rawText() {
  return {
    name: "survey-raw-text",
    resolveId(source, importer) {
      if (!source.endsWith("?raw") || !importer) return null;
      return resolve(dirname(importer), source.slice(0, -"?raw".length)) + "?raw";
    },
    load(id) {
      if (!id.endsWith("?raw")) return null;
      const text = fs.readFileSync(id.slice(0, -"?raw".length), "utf8").replace(/\r\n/g, "\n");
      return "export default " + JSON.stringify(text) + ";";
    },
  };
}

fs.outputFileSync(
  resolve(buildPath, "ai", "prompts", "index.d.ts"),
  "export * from \"../../typings/entries/ai/prompts\";"
);

export default (options = {}) => {
  return [
    createEsmConfig({
      input: {
        "ai/prompts/index": resolve("./entries/ai/prompts.ts")
      },
      sharedFileName: "ai/prompts/index-shared.mjs",
      tsconfig: fileURLToPath(new URL("./tsconfig.ai.prompts.json", import.meta.url)),
      external: ["survey-core"],
      dir: resolve(buildPath, "./fesm"),
      version: pkg.version,
      noEmitOnError: !options.watch,
      extraPlugins: [rawText()],
    }),
    createUmdConfig({
      input: {
        "ai/prompts/index": resolve("./entries/ai/prompts.ts")
      },
      tsconfig: fileURLToPath(new URL("./tsconfig.ai.prompts.json", import.meta.url)),
      external: ["survey-core"],
      declarationDir: resolve(buildPath, "./typings"),
      dir: resolve(buildPath),
      emitMinified: process.env.emitMinified === "true",
      globalName: "SurveyAIPrompts",
      globals: { "survey-core": "Survey" },
      version: pkg.version,
      noEmitOnError: !options.watch,
      extraPlugins: [rawText()],
    }),
  ];
};
