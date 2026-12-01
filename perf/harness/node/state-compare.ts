import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import type { StateDump } from "./state-dump.ts";

// `node perf/harness/node/state-compare.ts <dirA> <dirB>`: compares two PERF_STATE_DIR dumps (state-dump.ts) key by
// key, for example of the same scenarios on two builds. Per id it prints the data keys and the calculated values
// that differ, then a total. Key order is ignored, arrays compare in order. An id dumped in one dir only is listed,
// not compared. Exit code 1 when something differs, 2 when nothing differs but not everything was compared.

export function sameValue(a: any, b: any): boolean {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((v: any, i: number) => sameValue(v, b[i]));
  const keysA = Object.keys(a);
  if (keysA.length !== Object.keys(b).length) return false;
  return keysA.every((k: string) => Object.prototype.hasOwnProperty.call(b, k) && sameValue(a[k], b[k]));
}

// The keys of two objects whose values differ, a key on one side only included; sorted.
function differingKeys(a: any, b: any): Array<string> {
  const x = a || {};
  const y = b || {};
  const keys = Array.from(new Set(Object.keys(x).concat(Object.keys(y)))).sort();
  return keys.filter((k: string) => !(k in x) || !(k in y) || !sameValue(x[k], y[k]));
}

export function compareStates(a: StateDump, b: StateDump): { data: Array<string>, calc: Array<string> } {
  return { data: differingKeys(a.data, b.data), calc: differingKeys(a.calc, b.calc) };
}

// The ids of a dump dir: the .json files under it, "/"-joined, without the extension.
export function dumpIds(dir: string): Array<string> {
  const res: Array<string> = [];
  const walk = (sub: Array<string>): void => {
    fs.readdirSync(path.join(dir, ...sub), { withFileTypes: true }).forEach((e: fs.Dirent) => {
      if (e.isDirectory()) walk(sub.concat([e.name]));
      else if (e.name.endsWith(".json")) res.push(sub.concat([e.name.slice(0, -5)]).join("/"));
    });
  };
  walk([]);
  return res.sort();
}

export interface DirCompare {
  ids: Array<{ id: string, data: Array<string>, calc: Array<string> }>;
  onlyA: Array<string>;
  onlyB: Array<string>;
  // The number of data keys and calculated values that differ, over every id compared.
  total: number;
}

export function compareDirs(dirA: string, dirB: string): DirCompare {
  const a = dumpIds(dirA);
  const b = dumpIds(dirB);
  const read = (dir: string, id: string): StateDump => JSON.parse(fs.readFileSync(path.join(dir, ...id.split("/")) + ".json", "utf8"));
  const ids = a.filter((id: string) => b.indexOf(id) > -1).map((id: string) => Object.assign({ id: id }, compareStates(read(dirA, id), read(dirB, id))));
  return {
    ids: ids,
    onlyA: a.filter((id: string) => b.indexOf(id) < 0),
    onlyB: b.filter((id: string) => a.indexOf(id) < 0),
    total: ids.reduce((sum: number, r: any) => sum + r.data.length + r.calc.length, 0)
  };
}

function main(): void {
  const [dirA, dirB] = process.argv.slice(2);
  if (!dirA || !dirB) {
    console.error("usage: node perf/harness/node/state-compare.ts <dirA> <dirB>");
    process.exit(2);
  }
  const notDir = [dirA, dirB].filter((d: string) => !fs.existsSync(d) || !fs.statSync(d).isDirectory())[0];
  if (notDir) {
    console.error("not a directory: " + notDir);
    process.exit(2);
  }
  const res = compareDirs(dirA, dirB);
  const list = (names: Array<string>): string => names.slice(0, 20).join(", ") + (names.length > 20 ? " ... (" + names.length + ")" : "");
  res.ids.forEach((r: any) => {
    if (r.data.length + r.calc.length === 0) return;
    const parts: Array<string> = [];
    if (r.data.length) parts.push("data " + list(r.data));
    if (r.calc.length) parts.push("calc " + list(r.calc));
    console.log(r.id + ": " + parts.join("; "));
  });
  if (res.onlyA.length) console.log("only in " + dirA + ": " + res.onlyA.join(", "));
  if (res.onlyB.length) console.log("only in " + dirB + ": " + res.onlyB.join(", "));
  console.log(res.total + " differences in " + res.ids.length + (res.ids.length === 1 ? " id" : " ids") + " compared");
  // 1: something differs. 2: no difference, but not everything was compared (nothing at all, or an id dumped on one
  // side only, as when a run failed or skipped it).
  if (res.total > 0) process.exitCode = 1;
  else if (res.ids.length === 0 || res.onlyA.length > 0 || res.onlyB.length > 0) process.exitCode = 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
