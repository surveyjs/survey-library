import { describe, test, expect } from "vitest";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { compareStates, compareDirs } from "./state-compare.ts";
import { toStateJson, stateFilePath } from "./state-dump.ts";
import { runnerRoot } from "./build.ts";

const dump = (data: any, calc: any = {}): any => ({ data: data, calc: calc });

describe("state-compare", () => {
  test("equal dumps with a different key order: no difference", () => {
    const a = dump({ a: 1, m: { r1: { c1: "x", c2: [1, { p: 2, q: 3 }] }, r2: {} } }, { v1: 1, v2: { x: 1, y: 2 } });
    const b = dump({ m: { r2: {}, r1: { c2: [1, { q: 3, p: 2 }], c1: "x" } }, a: 1 }, { v2: { y: 2, x: 1 }, v1: 1 });
    expect(compareStates(a, b)).toEqual({ data: [], calc: [] });
  });
  test("a changed nested value names its data key; arrays compare in order", () => {
    expect(compareStates(dump({ a: 1, m: { r1: { c1: "x" } } }), dump({ a: 1, m: { r1: { c1: "y" } } }))).toEqual({ data: ["m"], calc: [] });
    expect(compareStates(dump({ p: [1, 2] }), dump({ p: [2, 1] }))).toEqual({ data: ["p"], calc: [] });
  });
  test("a key in one dump only is a difference, in either direction", () => {
    expect(compareStates(dump({ a: 1 }), dump({ a: 1, b: 2 }))).toEqual({ data: ["b"], calc: [] });
    expect(compareStates(dump({ a: 1, b: 2 }), dump({ a: 1 }))).toEqual({ data: ["b"], calc: [] });
    expect(compareStates(dump({}, { v1: 1 }), dump({}, {}))).toEqual({ data: [], calc: ["v1"] });
  });
  test("a calculated value that differs names it", () => {
    expect(compareStates(dump({ a: 1 }, { v1: 1, v2: "x" }), dump({ a: 1 }, { v1: 1, v2: "y" }))).toEqual({ data: [], calc: ["v2"] });
  });
  test("NaN goes through the same conversion on both sides: it equals NaN and differs from null", () => {
    expect(toStateJson(NaN)).toEqual({ $nonJson: "NaN" });
    expect(toStateJson({ a: [1, undefined], b: Infinity })).toEqual({ a: [1, { $nonJson: "undefined" }], b: { $nonJson: "Infinity" } });
    expect(compareStates(dump({}, { v: toStateJson(NaN) }), dump({}, { v: toStateJson(NaN) }))).toEqual({ data: [], calc: [] });
    expect(compareStates(dump({}, { v: toStateJson(NaN) }), dump({}, { v: toStateJson(null) }))).toEqual({ data: [], calc: ["v"] });
  });
  test("two dirs: per id, a total, ids in one dir only reported, not compared; the script exits 1 when something differs", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "perf-state-compare-"));
    const write = (dir: string, id: string, d: any): void => {
      const file = stateFilePath(path.join(root, dir), id);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify(d));
    };
    write("a", "f/answer/one", dump({ a: 1 }, { v: 1 }));
    write("b", "f/answer/one", dump({ a: 1 }, { v: 1 }));
    write("a", "f/answer/two", dump({ a: 1 }, { v: 1 }));
    write("b", "f/answer/two", dump({ a: 2 }, { v: 2 }));
    write("a", "f/load/only-a", dump({}));
    write("b", "f/records/x@q", dump({}));
    const res = compareDirs(path.join(root, "a"), path.join(root, "b"));
    expect(res.ids).toEqual([{ id: "f/answer/one", data: [], calc: [] }, { id: "f/answer/two", data: ["a"], calc: ["v"] }]);
    expect(res.onlyA).toEqual(["f/load/only-a"]);
    expect(res.onlyB).toEqual(["f/records/x@q"]);
    expect(res.total).toBe(2);
    const script = path.join(runnerRoot, "perf", "harness", "node", "state-compare.ts");
    const differ = spawnSync(process.execPath, [script, path.join(root, "a"), path.join(root, "b")], { encoding: "utf8" });
    expect(differ.status).toBe(1);
    expect(differ.stdout).toMatch(/f\/answer\/two: data a; calc v/);
    expect(differ.stdout).toMatch(/only in .*: f\/load\/only-a/);
    expect(differ.stdout).toMatch(/2 differences in 2 ids compared/);
    // No difference, but an id dumped on one side only (a failed or skipped run): exit 2, not 0.
    fs.rmSync(path.join(root, "a", "f", "answer", "two.json"));
    fs.rmSync(path.join(root, "b", "f", "answer", "two.json"));
    const oneSided = spawnSync(process.execPath, [script, path.join(root, "a"), path.join(root, "b")], { encoding: "utf8" });
    expect(oneSided.status).toBe(2);
    expect(oneSided.stdout).toMatch(/0 differences in 1 id compared/);
    fs.rmSync(path.join(root, "a", "f", "load"), { recursive: true });
    fs.rmSync(path.join(root, "b", "f", "records"), { recursive: true });
    const same = spawnSync(process.execPath, [script, path.join(root, "a"), path.join(root, "b")], { encoding: "utf8" });
    expect(same.stderr).toBe("");
    expect(same.status).toBe(0);
    expect(same.stdout).toMatch(/0 differences in 1 id compared/);
    fs.rmSync(root, { recursive: true, force: true });
  });
  test("nothing to compare, or a dir that does not exist: exit 2 with a message, not a stack", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "perf-state-compare-"));
    fs.mkdirSync(path.join(root, "a"));
    fs.mkdirSync(path.join(root, "b"));
    const script = path.join(runnerRoot, "perf", "harness", "node", "state-compare.ts");
    const empty = spawnSync(process.execPath, [script, path.join(root, "a"), path.join(root, "b")], { encoding: "utf8" });
    expect(empty.status).toBe(2);
    expect(empty.stdout).toMatch(/0 differences in 0 ids compared/);
    const missing = spawnSync(process.execPath, [script, path.join(root, "a"), path.join(root, "none")], { encoding: "utf8" });
    expect(missing.status).toBe(2);
    expect(missing.stderr.trim()).toBe("not a directory: " + path.join(root, "none"));
    fs.rmSync(root, { recursive: true, force: true });
  });
});
