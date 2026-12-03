import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";
import { describe, test, expect } from "vitest";

// A runtime import cycle makes Rollup warn "Circular dependency" on build, and one module of the cycle
// runs before the other: whatever it reads from the other while loading (a base class, a constant) is
// not there yet. survey-core and the UI packages have no such cycle, and this test keeps it that way.
// An import that brings only types does not count: TypeScript drops it from the output the same way the
// build does, so "import type" (or an import used in type positions only) never closes a cycle.
//
// All the files of a package are read, not only those an entry reaches, so a module no entry imports
// yet is checked too. A package import ("survey-core", "react", "@angular/core") is another bundle and
// never closes a cycle; survey-js-ui reaches survey-react-ui by a relative path, so the two are one graph.
// The Rollup builds fail on a cycle as well (rollup.circular-imports.mjs at the repository root), but only
// on build and not survey-angular-ui's: ng-packagr takes no onwarn. This test covers it, and runs on push.

interface IPackageSources {
  name: string;
  dirs: Array<string>;
  // survey-vue3-ui imports "@/..." for "<package>/src/..." (the alias of its vite.config.ts).
  srcAlias?: boolean;
  // Angular keeps the type of a constructor parameter as its DI token, so an import used only there
  // stays in the output: emitting decorator metadata keeps such imports here too.
  decoratorMetadata?: boolean;
}

const PACKAGES_DIR = path.resolve(__dirname, "../..");
const PACKAGES: Array<IPackageSources> = [
  { name: "survey-core", dirs: ["src", "entries"] },
  { name: "survey-react-ui", dirs: ["src", "entries"] },
  { name: "survey-js-ui", dirs: ["src", "entries"] },
  { name: "survey-vue3-ui", dirs: ["src"], srcAlias: true },
  { name: "survey-angular-ui", dirs: ["src"], decoratorMetadata: true },
];
const SOURCE_FILE_REGEX = /\.(ts|tsx|vue)$/;
const VUE_SCRIPT_REGEX = /<script\b[^>]*>([\s\S]*?)<\/script>/g;
const RESOLVE_SUFFIXES = ["", ".ts", ".tsx", ".vue", "/index.ts", "/index.tsx"];

function collectFiles(dir: string, res: Array<string>): Array<string> {
  if (!fs.existsSync(dir)) return res;
  fs.readdirSync(dir).forEach(entry => {
    const full = path.join(dir, entry);
    if (fs.statSync(full).isDirectory()) {
      collectFiles(full, res);
    } else if (SOURCE_FILE_REGEX.test(entry) && !entry.endsWith(".d.ts")) {
      res.push(full);
    }
  });
  return res;
}

// isTypeOnly and not phaseModifier: survey-core takes typescript ^5.7, and phaseModifier came in 5.9.
function isTypeOnlyImport(statement: ts.ImportDeclaration): boolean {
  const clause = statement.importClause;
  if (!clause) return false;
  if (clause.isTypeOnly) return true;
  const bindings = clause.namedBindings;
  return !clause.name && !!bindings && ts.isNamedImports(bindings) && bindings.elements.length > 0 &&
    bindings.elements.every(element => element.isTypeOnly);
}
function getModuleSpecifiers(code: string, fileName: string, skipTypeOnly: boolean): Array<string> {
  const res: Array<string> = [];
  ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest).statements.forEach(statement => {
    const isImport = ts.isImportDeclaration(statement);
    if (!isImport && !ts.isExportDeclaration(statement)) return;
    const specifier = statement.moduleSpecifier;
    if (!specifier || !ts.isStringLiteral(specifier)) return;
    if (skipTypeOnly && (isImport ? isTypeOnlyImport(statement) : statement.isTypeOnly)) return;
    res.push(specifier.text);
  });
  return res;
}
// A .ts/.tsx file is read the way the build reads it: TypeScript's output keeps only the imports a value
// comes through. A .vue file's script is read as written, less the imports marked as type-only: what its
// template uses, TypeScript would see as unused and drop.
function getRuntimeImports(file: string, pkg: IPackageSources): Array<string> {
  const content = fs.readFileSync(file, "utf8");
  if (file.endsWith(".vue")) {
    const res: Array<string> = [];
    let match: RegExpExecArray;
    VUE_SCRIPT_REGEX.lastIndex = 0;
    while((match = VUE_SCRIPT_REGEX.exec(content)) !== null) {
      res.push(...getModuleSpecifiers(match[1], file + ".ts", true));
    }
    return res;
  }
  const output = ts.transpileModule(content, {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.ES2020,
      target: ts.ScriptTarget.ES2019,
      jsx: ts.JsxEmit.React,
      experimentalDecorators: true,
      emitDecoratorMetadata: !!pkg.decoratorMetadata,
    },
  }).outputText;
  return getModuleSpecifiers(output, file.replace(/\.tsx?$/, ".js"), false);
}

function buildImportGraph(packageOfFile: Map<string, IPackageSources>): Map<string, Array<string>> {
  const resolve = (from: string, specifier: string, pkg: IPackageSources): string => {
    let base: string;
    if (specifier.startsWith(".")) {
      base = path.resolve(path.dirname(from), specifier);
    } else if (pkg.srcAlias && specifier.startsWith("@/")) {
      base = path.join(PACKAGES_DIR, pkg.name, "src", specifier.substring(2));
    } else {
      return undefined;
    }
    for (const suffix of RESOLVE_SUFFIXES) {
      const candidate = path.normalize(base + suffix);
      if (packageOfFile.has(candidate)) return candidate;
    }
    return undefined;
  };
  const graph = new Map<string, Array<string>>();
  packageOfFile.forEach((pkg, file) => {
    graph.set(file, getRuntimeImports(file, pkg)
      .map(specifier => resolve(file, specifier, pkg))
      .filter(target => !!target));
  });
  return graph;
}

// Tarjan's strongly connected components: each component of two or more files holds a cycle.
function findCycleGroups(graph: Map<string, Array<string>>): Array<Array<string>> {
  const res: Array<Array<string>> = [];
  const index = new Map<string, number>();
  const lowLink = new Map<string, number>();
  const stack: Array<string> = [];
  const onStack = new Set<string>();
  const visit = (node: string): void => {
    index.set(node, index.size);
    lowLink.set(node, index.get(node));
    stack.push(node);
    onStack.add(node);
    graph.get(node).forEach(next => {
      if (!index.has(next)) {
        visit(next);
        lowLink.set(node, Math.min(lowLink.get(node), lowLink.get(next)));
      } else if (onStack.has(next)) {
        lowLink.set(node, Math.min(lowLink.get(node), index.get(next)));
      }
    });
    if (lowLink.get(node) !== index.get(node)) return;
    const group: Array<string> = [];
    let member: string;
    do {
      member = stack.pop();
      onStack.delete(member);
      group.push(member);
    } while(member !== node);
    if (group.length > 1) res.push(group);
  };
  graph.forEach((_, node) => {
    if (!index.has(node)) visit(node);
  });
  return res;
}
// One cycle of a group, as Rollup prints it: the shortest way from the group's first file back to it.
function describeCycle(group: Array<string>, graph: Map<string, Array<string>>): string {
  const toName = (file: string): string => path.relative(PACKAGES_DIR, file).split(path.sep).join("/");
  const members = new Set(group);
  const start = group.slice().sort()[0];
  const previous = new Map<string, string>();
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    for (const next of graph.get(node)) {
      if (next === start) {
        const chain: Array<string> = [start];
        for (let file = node; file !== start; file = previous.get(file)) {
          chain.splice(1, 0, file);
        }
        chain.push(start);
        return chain.map(toName).join(" -> ");
      }
      if (members.has(next) && !previous.has(next)) {
        previous.set(next, node);
        queue.push(next);
      }
    }
  }
  return group.map(toName).sort().join(", ");
}

describe("runtime import cycles", () => {
  test("survey-core and the UI packages import no module back", () => {
    const packageOfFile = new Map<string, IPackageSources>();
    PACKAGES.forEach(pkg => {
      const files: Array<string> = [];
      pkg.dirs.forEach(dir => collectFiles(path.join(PACKAGES_DIR, pkg.name, dir), files));
      expect(files.length, pkg.name + " has sources to check").toBeGreaterThan(0);
      files.forEach(file => packageOfFile.set(path.normalize(file), pkg));
    });
    const graph = buildImportGraph(packageOfFile);
    const cycles = findCycleGroups(graph).map(group => describeCycle(group, graph)).sort();
    expect(cycles).toEqual([]);
  }, 60000);
});
