import typescript from "@rollup/plugin-typescript";
import nodeResolve from "@rollup/plugin-node-resolve";
import replace from "@rollup/plugin-replace";
import bannerPlugin from "rollup-plugin-license";
import commonjs from "@rollup/plugin-commonjs";
import pluginVirtual from "@rollup/plugin-virtual";
import pluginAlias from "@rollup/plugin-alias";

import rollupPostcss from "rollup-plugin-postcss";
import postcssUrl from "postcss-url";
import postcssBanner from "postcss-banner";
import postcssDiscardComments from "postcss-discard-comments";

import { resolve, parse, format, basename } from "node:path";
import rollupEsbuild from "rollup-plugin-esbuild";
import { failOnCircularImport } from "./rollup.circular-imports.mjs";

import postcss from "postcss";
import cssnano from "cssnano";
import { minify } from "terser";

// Fonts are referenced as files instead of being inlined as data: URIs: an inlined
// font is refused under `font-src 'self'` (and the fonts used to come from
// fonts.gstatic.com, which that policy refuses too). Anything else keeps the previous
// inlining behavior. The url is rewritten by hand rather than with postcss-url's
// "copy" mode, which silently skips assets whose url escapes the stylesheet folder
// with "../"; the filter is a regexp, not a glob, for the same "../" reason. The
// files themselves are copied next to the emitted css by the package's rollup config
// (see the fs.copySync call in survey-core/rollup.config.mjs).
const rewriteAssetUrl = (folder) => (asset) => folder + "/" + basename(asset.pathname || asset.url);

const postcssUrlRules = [
  { filter: /\.woff2(\?.*)?$/, url: rewriteAssetUrl("fonts") },
  { url: "inline" },
];

function getOwnBanner(version) {
  return [
    "surveyjs - Survey JavaScript library v" + version,
    "Copyright (c) 2015-" + new Date().getFullYear() + " Devsoft Baltic OÜ  - http://surveyjs.io/", // eslint-disable-line surveyjs/eslint-plugin-i18n/only-english-or-code
    "License: MIT (http://www.opensource.org/licenses/mit-license.php)",
  ].join("\n");
}

async function minifyCSS(code) {
  const result = await postcss([
    cssnano(),
    postcssDiscardComments({ removeAllButFirst: true })
  ]).process(code, { from: undefined });
  return result.css;
}

async function minifyJS(code) {
  const result = await minify(code, {
    compress: true,
  });
  return result.code;
}

function pluginOmit(fn) {
  return {
    generateBundle(_, bundle) {
      for (const file of Object.keys(bundle)) {
        if (fn(file)) {
          delete bundle[file];
        }
      }
    }
  };
}

function pluginMinify() {
  return {
    async generateBundle(_, bundle) {
      for await (const e of Object.keys(bundle)) {

        const item = bundle[e];
        const { dir, name } = parse(e);

        if (e.endsWith(".css")) {
          this.emitFile({
            type: "asset",
            fileName: format({ dir, name, ext: ".min.css" }),
            source: await minifyCSS(item.source)
          });
        }

        if (e.endsWith(".js")) {
          this.emitFile({
            type: "asset",
            fileName: format({ dir, name, ext: ".min.js" }),
            source: await minifyJS(item.code)
          });
        }
      }
    }
  };
}

function pluginIgnoreStyles() {
  return {
    name: "ignore-styles",
    load: (id) => {
      if (id.endsWith(".css") || id.endsWith(".scss")) {
        return "";
      }
    }
  };
}

export function createUmdConfig(options) {

  const { input, globalName, external, globals, dir, tsconfig, declarationDir = null, emitMinified, exports, useEsbuild, version, emitCss, virtualModules, aliases, resolve, sourceMap = true, noEmitOnError = true, extraPlugins = [] } = options;

  if (Object.keys(input).length > 1) throw Error("umd config accepts only one input");

  return {
    context: "this",
    input,
    external,
    onwarn: failOnCircularImport,
    plugins: [
      ...extraPlugins,
      pluginVirtual(virtualModules || {}),
      pluginAlias({ entries: aliases || {} }),
      nodeResolve(resolve ? resolve : { browser: true }),
      commonjs(),
      replace({
        preventAssignment: false,
        values: {
          "process.env.RELEASE_DATE": JSON.stringify(new Date().toISOString().slice(0, 10)),
          "process.env.VERSION": JSON.stringify(version),
        }
      }),
      useEsbuild
        ? rollupEsbuild({ tsconfig: tsconfig, charset: "utf8", sourceMap: sourceMap })
        : typescript({
          noEmitOnError: noEmitOnError,
          tsconfig: tsconfig,
          filterRoot: false,
          compilerOptions: {
            inlineSources: sourceMap,
            sourceMap: sourceMap,
            declaration: !!declarationDir,
            declarationDir: declarationDir
          }
        }),
      emitCss
        ? rollupPostcss({
          extract: emitCss,
          minimize: false,
          sourceMap: sourceMap,
          use: {
            sass: {
              api: "modern",
              silenceDeprecations: ["legacy-js-api"], // https://github.com/egoist/rollup-plugin-postcss/issues/463
            }
          },
          plugins: [
            postcssUrl(postcssUrlRules),
            postcssBanner({ banner: getOwnBanner(version), important: true }),
          ],
        })
        : pluginIgnoreStyles(),
      bannerPlugin({
        banner: {
          content: getOwnBanner(version),
          commentStyle: "ignored",
        }
      }),
      emitMinified && pluginMinify(),
    ],
    output: [
      {
        dir: dir,
        format: "umd",
        exports: exports || "named",
        name: globalName,
        globals: globals,
        entryFileNames: "[name].js",
        sourcemap: sourceMap,
      }
    ],
  };
}

export function createEsmConfig(options) {

  const { input, external, dir, tsconfig, sharedFileName, useEsbuild, version, emitCss, virtualModules, aliases, resolve, sourceMap = true, noEmitOnError = true, extraPlugins = [] } = options;

  return {
    context: "this",
    input,
    onwarn: failOnCircularImport,
    plugins: [
      ...extraPlugins,
      pluginVirtual(virtualModules || {}),
      pluginAlias({ entries: aliases || {} }),
      nodeResolve(resolve ? resolve : { browser: true }),
      commonjs(),
      replace({
        preventAssignment: false,
        values: {
          "process.env.RELEASE_DATE": JSON.stringify(new Date().toISOString().slice(0, 10)),
          "process.env.VERSION": JSON.stringify(version),
        }
      }),
      useEsbuild
        ? rollupEsbuild({ tsconfig: tsconfig, charset: "utf8", sourceMap: sourceMap })
        : typescript({
          noEmitOnError: noEmitOnError,
          tsconfig: tsconfig,
          filterRoot: false,
          compilerOptions: {
            inlineSources: sourceMap,
            sourceMap: sourceMap,
            declaration: false,
            declarationDir: null,
            target: "ES2019"
          }
        }),
      emitCss
        ? rollupPostcss({
          extract: emitCss,
          minimize: false,
          sourceMap: sourceMap,
          use: {
            sass: {
              api: "modern",
              silenceDeprecations: ["legacy-js-api"], // https://github.com/egoist/rollup-plugin-postcss/issues/463
            }
          },
          plugins: [
            postcssUrl(postcssUrlRules),
            postcssBanner({ banner: getOwnBanner(version), important: true }),
          ],
        })
        : pluginIgnoreStyles(),
      bannerPlugin({
        banner: {
          content: getOwnBanner(version),
          commentStyle: "ignored",
        }
      })
    ],
    external,
    output: [
      {
        dir,
        entryFileNames: "[name].mjs",
        format: "esm",
        exports: "named",
        sourcemap: sourceMap,
        chunkFileNames: (chunkInfo) => {
          if (!chunkInfo.isEntry) {
            return sharedFileName;
          }
        },
      }
    ],
  };
}

export function createCssConfig(options) {

  const { input, dir, emitMinified, version } = options;

  if (Object.keys(input).length > 1) throw Error("css config accepts only one input");

  const [name, value] = Object.entries(input)[0];

  return {
    input: value,
    output: [{ file: resolve(dir, `${name}.omitted`) }],
    plugins: [
      rollupPostcss({
        extract: true,
        minimize: false,
        sourceMap: true,
        use: {
          sass: {
            api: "modern",
            silenceDeprecations: ["legacy-js-api"], // https://github.com/egoist/rollup-plugin-postcss/issues/463
          }
        },
        plugins: [
          postcssUrl(postcssUrlRules),
          postcssBanner({ banner: getOwnBanner(version), important: true }),
        ],
      }),
      pluginOmit(e => e.endsWith(".omitted")),
      emitMinified && pluginMinify()
    ]
  };
}