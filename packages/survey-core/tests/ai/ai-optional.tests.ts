import * as fs from "fs";
import * as path from "path";
import { describe, test, expect } from "vitest";
import * as core from "survey-core";
import { settings } from "../../src/settings";

// AI is an optional part of survey-core: its code is survey-core/ai, and the main entry reaches none of it - a form
// without AI loads no protocol code.
const PACKAGE_DIR = path.resolve(__dirname, "../..");
const SUFFIXES = ["", ".ts", "/index.ts"];
// the files a module reaches through relative imports and re-exports, types included: the main bundle has no
// reason to name the AI module's types either
function reachedFiles(entry: string): Array<string> {
  const seen: Array<string> = [];
  const queue: Array<string> = [entry];
  while(queue.length > 0) {
    const file = queue.pop();
    if (seen.indexOf(file) > -1) continue;
    seen.push(file);
    const text = fs.readFileSync(file, "utf8");
    const re = /\b(?:from|import)\s*\(?\s*"(\.[^"]+)"/g;
    let m: RegExpExecArray;
    while((m = re.exec(text)) !== null) {
      const base = path.resolve(path.dirname(file), m[1]);
      const target = SUFFIXES.map(s => base + s).filter(p => fs.existsSync(p) && fs.statSync(p).isFile())[0];
      if (!!target) queue.push(target);
    }
  }
  return seen.map(f => path.relative(PACKAGE_DIR, f).replace(/\\/g, "/"));
}

describe("AI is an optional module of survey-core", () => {
  test("the main entry reaches no file of src/plugins/ai", () => {
    const files = reachedFiles(path.join(PACKAGE_DIR, "entries/index.ts"));
    expect(files.length > 100, "#1: the walk works").toBe(true);
    expect(files.filter(f => f.indexOf("src/plugins/ai/") === 0 || f.indexOf("filter-ai-protocol") > -1), "#2").toEqual([]);
  });
  // a guard: code for particular model APIs reaches only the applications that import survey-core/ai-adapters
  test("survey-core/ai reaches no adapter of a model API", () => {
    const files = reachedFiles(path.join(PACKAGE_DIR, "entries/ai.ts"));
    expect(files.length > 10, "#1: the walk works").toBe(true);
    expect(files.filter(f => f.indexOf("src/plugins/ai/adapters/") === 0), "#2").toEqual([]);
  });
  test("the main bundle has no protocol request and no settings.ai", () => {
    expect([(<any>core).FilterAIServerRequest, (<any>core).FilterAIToolExecutor, (<any>settings).ai]).toEqual([undefined, undefined, undefined]);
  });
});
