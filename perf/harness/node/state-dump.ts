import * as fs from "node:fs";
import * as path from "node:path";

// The state after an op (PERF_STATE_DIR, local only): survey.data and every calculated value, written by the core
// runner after the counter run and compared between two builds by state-compare.ts. A dump may hold a local form's
// answers (extra/*), so nothing writes one unless PERF_STATE_DIR is set, and the dir is the caller's.
export interface StateDump {
  data: any;
  calc: { [name: string]: any };
}

// The JSON conversion of a dumped value. JSON.stringify writes NaN and Infinity as null and drops undefined; a dump
// keeps them apart from null as { "$nonJson": "NaN" | "Infinity" | "-Infinity" | "undefined" }, so a calculated
// value that turns NaN shows as a difference, and NaN equals NaN (as change detection treats it since 04).
export const nonJsonKey = "$nonJson";

export function toStateJson(value: any): any {
  const text = JSON.stringify(value, (key: string, v: any): any => {
    if (v === undefined || (typeof v === "number" && !isFinite(v))) return { [nonJsonKey]: String(v) };
    return v;
  });
  return JSON.parse(text);
}

export function surveyState(survey: any): StateDump {
  const calc: { [name: string]: any } = {};
  (survey.calculatedValues || []).forEach((cv: any) => { calc[cv.name] = toStateJson(survey.getVariable(cv.name)); });
  return { data: toStateJson(survey.data), calc: calc };
}

// <dir>/<id>.json: the id's "/" parts are folders.
export function stateFilePath(dir: string, id: string): string {
  return path.join(dir, ...id.split("/")) + ".json";
}

export function writeSurveyState(dir: string, id: string, survey: any): void {
  const file = stateFilePath(dir, id);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(surveyState(survey), null, 1));
}
