import { describe, test, expect } from "vitest";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { runnerRoot } from "../harness/node/build.ts";
import { resultSchema } from "../manifest.ts";
import { getFixture } from "../fixtures/index.ts";

// 01 check 8 extended to the core entry points (02): run.ts and scenario-process.ts load in plain Node with nothing
// on stderr, and write a result file of 00's format.
describe("the core runner", () => {
  test("run.ts with PERF_ONLY runs one scenario in a child process and writes the result file", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-core-"));
    const file = path.join(dir, "core.json");
    const res = spawnSync(process.execPath, [path.join(runnerRoot, "perf", "core", "run.ts")], {
      encoding: "utf8",
      env: Object.assign({}, process.env, { PERF_ONLY: "calculations/load/model,large/load/model", PERF_RESULT_FILE: file, PERF_CORE_DIR: "" })
    });
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
    const result = JSON.parse(fs.readFileSync(file, "utf8"));
    expect(result.schema).toBe(resultSchema);
    expect(result.suite).toBe("core");
    expect(result.requested).toEqual({ only: ["calculations/load/model", "large/load/model"], notInSuite: [] });
    expect(result.results.map((r: any) => r.id)).toEqual(["calculations/load/model", "large/load/model"]);
    const r = result.results[0];
    expect(r.samples.length).toBeGreaterThanOrEqual(5);
    expect(r.median).toBeGreaterThan(0);
    expect("calibration" in r).toBe(false);
    expect(r.counters.expressionRuns.kind).toBe("work");
    expect(result.fixtures.calculations.hash).toMatch(/^[0-9a-f]{40}$/);
    expect(result.machine.key).toMatch(/^[a-z0-9.-]+$/);
    expect(result.failed).toEqual([]);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  test("run.ts refuses PERF_ONLY=calibration as an id in no suite, and writes no result file", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-core-"));
    const file = path.join(dir, "core.json");
    const res = spawnSync(process.execPath, [path.join(runnerRoot, "perf", "core", "run.ts")], {
      encoding: "utf8",
      env: Object.assign({}, process.env, { PERF_ONLY: "calibration", PERF_RESULT_FILE: file, PERF_CORE_DIR: "" })
    });
    expect(res.status).not.toBe(0);
    expect(res.stderr).toMatch(/PERF_ONLY names ids that are in no suite: calibration/);
    expect(fs.existsSync(file)).toBe(false);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  test("extra/* is exempt from the warning rule (D03): an invalid expression is counted, not a failure", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-extra-"));
    const json = path.join(dir, "local survey.json");
    fs.writeFileSync(json, JSON.stringify({ elements: [{ type: "radiogroup", name: "a", choices: [1, 2] }, { type: "text", name: "b", visibleIf: "{a} = = 1" }] }));
    const file = path.join(dir, "core.json");
    const res = spawnSync(process.execPath, [path.join(runnerRoot, "perf", "core", "run.ts")], {
      encoding: "utf8",
      env: Object.assign({}, process.env, { PERF_EXTRA_JSON: json, PERF_ONLY: "extra/local survey/load/model", PERF_RESULT_FILE: file, PERF_CORE_DIR: "" })
    });
    expect(res.stderr).toBe("");
    const result = JSON.parse(fs.readFileSync(file, "utf8"));
    expect(result.failed).toEqual([]);
    expect(result.incomplete).toBeNull();
    expect(result.results[0].local).toBe(true);
    expect(result.results[0].info.warnings).toBeGreaterThan(0);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  test("PERF_STATE_DIR: one state file per scenario whose setup makes a survey, written after the counter run; none for load/model; a relative dir is the caller's", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-state-"));
    const stateDir = path.join(dir, "state");
    const file = path.join(dir, "core.json");
    const res = spawnSync(process.execPath, [path.join(runnerRoot, "perf", "core", "run.ts")], {
      encoding: "utf8", cwd: dir,
      env: Object.assign({}, process.env, { PERF_ONLY: "calculations/answer/first,calculations/load/model", PERF_RESULT_FILE: file, PERF_CORE_DIR: "",
        PERF_STATE_DIR: "state" })
    });
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
    const fixture = getFixture("calculations");
    expect(fs.existsSync(path.join(stateDir, "calculations", "load", "model.json"))).toBe(false);
    const state = JSON.parse(fs.readFileSync(path.join(stateDir, "calculations", "answer", "first.json"), "utf8"));
    expect(Object.keys(state).sort()).toEqual(["calc", "data"]);
    expect(state.data[fixture.meta.firstAnswer.name]).toEqual(fixture.meta.firstAnswer.value);
    expect(Object.keys(state.calc).sort()).toEqual(fixture.json.calculatedValues.map((cv: any) => cv.name).sort());
    // Local only: the result file does not mention it.
    expect(fs.readFileSync(file, "utf8")).not.toMatch(/PERF_STATE_DIR|stateDir|"calc"/);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  test("without PERF_STATE_DIR nothing but the result file is written, in the caller's dir or in the checkout", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-state-"));
    const file = path.join(dir, "core.json");
    const env: any = Object.assign({}, process.env, { PERF_ONLY: "calculations/answer/first", PERF_RESULT_FILE: file, PERF_CORE_DIR: "" });
    delete env.PERF_STATE_DIR;
    const untracked = (): string => spawnSync("git", ["status", "--porcelain", "--untracked-files=all", "--ignored"], { cwd: runnerRoot, encoding: "utf8" }).stdout;
    const before = untracked();
    const res = spawnSync(process.execPath, [path.join(runnerRoot, "perf", "core", "run.ts")], { encoding: "utf8", env: env, cwd: dir });
    expect(res.stderr).toBe("");
    expect(res.status).toBe(0);
    expect(fs.readdirSync(dir)).toEqual(["core.json"]);
    expect(untracked()).toBe(before);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  test("scenario-process.ts runs a records scenario on the runner's build, which has paging", () => {
    const res = spawnSync(process.execPath, ["--expose-gc", path.join(runnerRoot, "perf", "core", "scenario-process.ts"), "records-1k/load/model"], {
      encoding: "utf8", env: Object.assign({}, process.env, { PERF_CORE_DIR: "" })
    });
    expect(res.stderr).toBe("");
    const msg = JSON.parse(res.stdout.trim());
    // On the runner's build paging exists, so the scenario runs.
    expect(msg.type).toBe("entry");
  });
});
