import { describe, expect, test } from "vitest";
import "../../src/question_checkbox";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { plain } from "./container-kit";

/* How the Dynamic Panel and the matrix (matrixdynamic) build, count and pad their records, side by side, as master does
   it. Each case runs over both types and reads its result from one table per section: a change of the rules changes a
   cell, not a test.
   - "// dp-02:" marks a cell the next rules change, with their result: a padded record is created and stored at the
     build, the count follows the stored value whatever sets it, and clear() restores the authored count. "open:" marks
     a cell they leave undecided. "// dp-01:" marks a cell the per-record build changes.
   - "// differs:" marks a created record that shows no static default, with the other type's result.
   A Dynamic Panel on the first page builds its panels when the survey is created (the page's first rendering); a matrix
   builds its rows when they are read. */

type Kind = "md" | "pd";
const kinds: Array<Kind> = ["md", "pd"];
// a: a static default; e: a defaultValueExpression; x: an expression question.
const elements = [
  { type: "text", name: "a", defaultValue: "ad" },
  { type: "text", name: "e", defaultValueExpression: "'ed'" },
  { type: "expression", name: "x", expression: "'xv'" }
];
// A record as the built objects hold it: a given (no key: no value), e and x computed.
const r = (a?: string): any => a === undefined ? { e: "ed", x: "xv" } : { a, e: "ed", x: "xv" };
const toColumn = (el: any): any => { const res = Object.assign({}, el); res.cellType = el.type; delete res.type; return res; };
const ownerJson = (kind: Kind, extra: any = {}, inner: Array<any> = elements): any => Object.assign(kind === "pd" ?
  { type: "paneldynamic", name: "q", templateElements: inner } :
  { type: "matrixdynamic", name: "q", columns: inner.map(toColumn) }, extra);
// count: panelCount / rowCount; min: minPanelCount / minRowCount; any other key as given.
const opts = (kind: Kind, o: { [key: string]: any }): any => {
  const res: any = {};
  Object.keys(o).forEach(key => {
    if (key === "count") res[kind === "pd" ? "panelCount" : "rowCount"] = o.count;
    else if (key === "min") res[kind === "pd" ? "minPanelCount" : "minRowCount"] = o.min;
    else res[key] = o[key];
  });
  return res;
};
interface IKit { survey: SurveyModel, q: any, kind: Kind, events: number }
const kitOf = (kind: Kind, survey: SurveyModel): IKit => {
  const kit: IKit = { survey, q: survey.getQuestionByName("q"), kind, events: 0 };
  survey.onValueChanged.add((_, o) => { if (o.name === "q") kit.events++; });
  return kit;
};
const create = (kind: Kind, o: any = {}, inner: Array<any> = elements): IKit =>
  kitOf(kind, new SurveyModel({ elements: [ownerJson(kind, opts(kind, o), inner)] }));
const objects = (kit: IKit): Array<any> => kit.kind === "pd" ? kit.q.panels : kit.q.visibleRows;
const build = (kit: IKit): void => { kit.q.onFirstRendering(); objects(kit); };
const inObject = (kit: IKit, obj: any, name: string): Question => kit.kind === "pd" ? obj.getQuestionByName(name) : obj.getQuestionByColumnName(name);
const shownOf = (kit: IKit, names: Array<string> = ["a", "e", "x"]): Array<any> => objects(kit).map((obj: any) => {
  const res: any = {};
  names.forEach(n => { const v = inObject(kit, obj, n).value; if (v !== undefined) res[n] = v; });
  return res;
});
const dataOf = (kit: IKit): any => plain(kit.survey.data.q);
const countName = (kit: IKit): string => kit.kind === "pd" ? "panelCount" : "rowCount";
const add = (kit: IKit): void => { if (kit.kind === "pd") kit.q.addPanel(); else kit.q.addRow(); };
const setCount = (kit: IKit, val: number): void => { if (kit.kind === "pd") kit.q.panelCount = val; else kit.q.rowCount = val; };

/* One flow: the call, then the first build (rendering, then reading the objects).
   data, ev: survey.data and the onValueChanged count of the call; built, bev: the same for the build; shown: what the
   built objects show; count: the panelCount / rowCount getter; json: the count in toJSON(), its default when left out;
   prop: getPropertyValue of the count. */
interface IObs { data: any, ev: number, built: any, bev: number, shown: Array<any>, count: number, json: number, prop: number }
// built is data, shown is built, json and prop are count, when left out.
interface IPin { count: number, json?: number, prop?: number, ev: number, data: any, bev: number, built?: any, shown?: Array<any> }
type IPins = { [flow: string]: { md: IPin, pd: IPin } };
const observe = (kit: IKit, call: (kit: IKit) => void, names?: Array<string>): IObs => {
  kit.events = 0;
  call(kit);
  const res: any = { data: dataOf(kit), ev: kit.events };
  kit.events = 0;
  build(kit);
  res.built = dataOf(kit);
  res.bev = kit.events;
  res.shown = shownOf(kit, names);
  res.count = kit.kind === "pd" ? kit.q.panelCount : kit.q.rowCount;
  res.json = kit.q.toJSON()[countName(kit)] ?? kit.q.getDefaultPropertyValue(countName(kit));
  res.prop = kit.q.getPropertyValue(countName(kit));
  return res;
};
const check = (obs: IObs, pin: IPin): void => {
  const built = "built" in pin ? pin.built : pin.data;
  expect(obs.data, "survey.data after the call").toStrictEqual(pin.data);
  expect(obs.ev, "onValueChanged of the call").toBe(pin.ev);
  expect(obs.built, "survey.data once the objects are built").toStrictEqual(built);
  expect(obs.bev, "onValueChanged of the build").toBe(pin.bev);
  expect(obs.shown, "what the built objects show").toStrictEqual("shown" in pin ? pin.shown : built);
  expect(obs.count, "the count").toBe(pin.count);
  expect(obs.json, "the count in toJSON()").toBe(pin.json ?? pin.count);
  expect(obs.prop, "the count property").toBe(pin.prop ?? pin.count);
};

const values: { [name: string]: () => any } = {
  "[]": () => [],
  "a shorter value": () => [{ a: "1" }],
  "a longer value": () => [{ a: "1" }, { a: "2" }, { a: "3" }],
  "undefined": () => undefined
};
// survey.data = with undefined assigns {}.
const paths: { [name: string]: (kit: IKit, val: any) => void } = {
  "survey.data =": (kit, val) => { kit.survey.data = val === undefined ? {} : { q: val }; },
  "survey.setValue": (kit, val) => { kit.survey.setValue("q", val); },
  "survey.mergeData": (kit, val) => { kit.survey.mergeData({ q: val }); },
  "question.value =": (kit, val) => { kit.q.value = val; }
};
const timings: { [name: string]: (kit: IKit) => void } = {
  "right after the survey is created": () => { },
  "after the objects are built": kit => { build(kit); }
};

const assignPins: IPins = {
  "survey.data = [], right after the survey is created, count 2": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = a shorter value, right after the survey is created, count 2": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, right after the survey is created, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 0, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.setValue [], right after the survey is created, count 2": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.setValue a shorter value, right after the survey is created, count 2": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, right after the survey is created, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData [], right after the survey is created, count 2": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData a shorter value, right after the survey is created, count 2": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.mergeData a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, right after the survey is created, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 0, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = [], right after the survey is created, count 2": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = a shorter value, right after the survey is created, count 2": {
    // dp-02: shows [r("1")], stored
    md: { count: 2, ev: 1, data: [{ a: "1" }], bev: 2, built: [r("1"), r("ad")] },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, right after the survey is created, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = [], after the objects are built, count 2": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built, count 2": {
    md: { count: 1, ev: 1, data: [r("1")], bev: 0 },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, after the objects are built, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.setValue [], after the objects are built, count 2": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    // dp-02: no object
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.setValue a shorter value, after the objects are built, count 2": {
    md: { count: 1, ev: 2, data: [r("1")], bev: 0 },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, after the objects are built, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData [], after the objects are built, count 2": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData a shorter value, after the objects are built, count 2": {
    md: { count: 1, ev: 1, data: [r("1")], bev: 0 },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.mergeData a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, after the objects are built, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = [], after the objects are built, count 2": {
    // dp-02: no object
    md: { count: 2, ev: 4, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = a shorter value, after the objects are built, count 2": {
    // dp-02: shows [r("1")], stored
    md: { count: 2, ev: 4, data: [r("1"), r("ad")], bev: 0 },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, after the objects are built, count 2": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 4, data: [r("ad"), r("ad")], bev: 0 },
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: [], bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: [{ a: "1" }], bev: 2, built: [r("1"), r("ad")] },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.setValue [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.setValue a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "1" }], bev: 2, built: [r("1"), r("ad")] },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: [], bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: [{ a: "1" }], bev: 2, built: [r("1"), r("ad")] },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.mergeData a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "1" }], bev: 2, built: [r("1"), r("ad")] },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.setValue [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.setValue a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 2, data: [r("1"), r("ad")], bev: 0 },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 2, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.mergeData a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.mergeData a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "question.value = a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 },
    // dp-02: shows [r("1"), r("ad")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, prop: 2, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 },
    // dp-02: shows [r("ad"), r("ad")], stored
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  }
};

describe("records build and count: an assignment against the count 2", () => {
  const owners: { [name: string]: any } = { "count 2": { count: 2 }, "count 2, min 2": { count: 2, min: 2 } };
  Object.keys(owners).forEach(owner => {
    Object.keys(timings).forEach(timing => {
      Object.keys(paths).forEach(path => {
        Object.keys(values).forEach(value => {
          const flow = path + " " + value + ", " + timing + ", " + owner;
          kinds.forEach(kind => {
            test(flow + " [" + kind + "]", () => {
              const kit = create(kind, owners[owner]);
              timings[timing](kit);
              check(observe(kit, k => paths[path](k, values[value]())), assignPins[flow][kind]);
            });
          });
        });
      });
    });
  });
});

const clearPins: IPins = {
  "survey.clear() after an answer, count 2": {
    // dp-02: the authored count: shows [r("ad"), r("ad")], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() after an answer, count 2": {
    md: { count: 2, ev: 4, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() built, nothing answered, count 2": {
    // dp-02: the authored count: shows [r("ad"), r("ad")], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() built, nothing answered, count 2": {
    md: { count: 2, ev: 4, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() nothing built, count 2": {
    md: { count: 2, ev: 0, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() nothing built, count 2": {
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() after an answer, count 2, min 1": {
    // dp-02: the authored count: shows [r("ad"), r("ad")], stored
    md: { count: 1, ev: 1, data: [r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() after an answer, count 2, min 1": {
    md: { count: 2, ev: 4, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() built, nothing answered, count 2, min 1": {
    // dp-02: the authored count: shows [r("ad"), r("ad")], stored
    md: { count: 1, ev: 1, data: [r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() built, nothing answered, count 2, min 1": {
    md: { count: 2, ev: 4, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() nothing built, count 2, min 1": {
    // dp-02: the authored count: shows [r("ad"), r("ad")], stored
    md: { count: 1, ev: 0, data: undefined, bev: 2, built: [r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() nothing built, count 2, min 1": {
    md: { count: 2, ev: 1, data: undefined, bev: 2, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  }
};

describe("records build and count: a clear", () => {
  const owners: { [name: string]: any } = { "count 2": { count: 2 }, "count 2, min 1": { count: 2, min: 1 } };
  const setups: { [name: string]: (kit: IKit) => void } = {
    "after an answer": kit => { build(kit); inObject(kit, objects(kit)[0], "a").value = "z"; },
    "built, nothing answered": kit => { build(kit); },
    "nothing built": () => { }
  };
  const calls: { [name: string]: (kit: IKit) => void } = {
    "survey.clear()": kit => { kit.survey.clear(); },
    "question.clearValue()": kit => { kit.q.clearValue(); }
  };
  Object.keys(owners).forEach(owner => {
    Object.keys(setups).forEach(setup => {
      Object.keys(calls).forEach(call => {
        const flow = call + " " + setup + ", " + owner;
        kinds.forEach(kind => {
          test(flow + " [" + kind + "]", () => {
            const kit = create(kind, owners[owner]);
            setups[setup](kit);
            check(observe(kit, calls[call]), clearPins[flow][kind]);
          });
        });
      });
    });
  });
  // The survey's rule for a plain question with a default value: undefined is an empty value, not a clear.
  test("the survey's rule: a plain question with a default value takes undefined as an empty value", () => {
    const json = { elements: [{ type: "text", name: "t", defaultValue: "td" }] };
    const read = (survey: SurveyModel): any => ({ value: survey.getQuestionByName("t").value, data: plain(survey.data) });
    let survey = new SurveyModel(json);
    survey.setValue("t", undefined);
    expect(read(survey), "#1: survey.setValue(undefined)").toStrictEqual({ value: undefined, data: {} });
    survey = new SurveyModel(json);
    survey.getQuestionByName("t").value = undefined;
    expect(read(survey), "#2: question.value = undefined").toStrictEqual({ value: undefined, data: {} });
    survey = new SurveyModel(json);
    survey.data = {};
    expect(read(survey), "#3: survey.data = {}").toStrictEqual({ value: undefined, data: {} });
    survey = new SurveyModel(json);
    survey.setValue("t", "x");
    survey.setValue("t", undefined);
    expect(read(survey), "#4: survey.setValue(undefined) after an answer").toStrictEqual({ value: undefined, data: {} });
    survey = new SurveyModel(json);
    survey.setValue("t", "x");
    survey.getQuestionByName("t").clearValue();
    expect(read(survey), "#5: question.clearValue() after an answer").toStrictEqual({ value: undefined, data: {} });
    survey = new SurveyModel(json);
    survey.setValue("t", "x");
    survey.clear();
    expect(read(survey), "#6: survey.clear() after an answer restores the default").toStrictEqual({ value: "td", data: { t: "td" } });
  });
});

const countSetFromCodePins: IPins = {
  "then survey.data = []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "then survey.clear()": {
    // dp-02: the authored count: shows [r("ad"), r("ad")], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "then question.value = []": {
    // dp-02: no object
    md: { count: 3, ev: 6, data: [r("ad"), r("ad"), r("ad")], bev: 0 },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [r("ad"), r("ad"), r("ad")]
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  }
};

describe("records build and count: the count property", () => {
  const calls: { [name: string]: (kit: IKit) => void } = {
    "then survey.data = []": kit => { kit.survey.data = { q: [] }; },
    "then survey.clear()": kit => { kit.survey.clear(); },
    "then question.value = []": kit => { kit.q.value = []; }
  };
  Object.keys(calls).forEach(call => {
    kinds.forEach(kind => {
      test("the count 2 raised to 3 from code after the build, " + call + " [" + kind + "]", () => {
        const kit = create(kind, { count: 2 });
        build(kit);
        setCount(kit, 3);
        expect(kit.q.toJSON()[countName(kit)], "#1: toJSON() gives the live count").toBe(3);
        // differs: the matrix's rowCount property is the live count; the Dynamic Panel's keeps the authored 2.
        expect(kit.q.getPropertyValue(countName(kit)), "#2: the count property").toBe(kind === "pd" ? 2 : 3);
        expect(dataOf(kit), "#3: the records follow the count").toStrictEqual([r("ad"), r("ad"), r("ad")]);
        check(observe(kit, calls[call]), countSetFromCodePins[call][kind]);
      });
    });
  });
  /* The count each type keeps for a clear and for a write from code follows a removal. a only: the template has no
     expression; with e and x the matrix's kept rows write what they compute, the padded record with it. */
  const removalPins: { [template: string]: { md: any, pd: any } } = {
    "a, e and x": {
      md: { shown: [{ a: "1" }, { a: "ad" }], data: [r("1"), r("ad")] },
      // dp-02: one object
      pd: { shown: [{ a: "1" }], data: [r("1")] }
    },
    "a only": {
      // differs: the second row shows "ad", which survey.data doesn't hold; the Dynamic Panel shows one panel.
      // dp-02: one object
      md: { shown: [{ a: "1" }, { a: "ad" }], data: [{ a: "1" }] },
      pd: { shown: [{ a: "1" }], data: [{ a: "1" }] }
    }
  };
  kinds.forEach(kind => {
    Object.keys(removalPins).forEach(template => {
      test("the count 3, one object removed, then question.value = a shorter value, then survey.clear(), the template " + template + " [" + kind + "]", () => {
        const inner = template === "a only" ? [elements[0]] : elements;
        const kit = kitOf(kind, new SurveyModel({ elements: [ownerJson(kind, opts(kind, { count: 3 }), inner)] }));
        build(kit);
        if (kind === "pd") kit.q.removePanel(0); else kit.q.removeRow(0);
        expect(kit.q.getPropertyValue(countName(kit)), "#1: the count property follows the removal").toBe(2);
        kit.q.value = [{ a: "1" }];
        const pin = removalPins[template][kind];
        expect(shownOf(kit, ["a"]), "#2: what the objects show").toStrictEqual(pin.shown);
        expect(dataOf(kit), "#3: stored").toStrictEqual(pin.data);
        kit.survey.clear();
        // dp-02: the authored count 3, each with "ad", stored (both types lowered the count they keep on the removal)
        expect(shownOf(kit, ["a"]), "#4: survey.clear()").toStrictEqual(kind === "pd" ? [{ a: "ad" }, { a: "ad" }] : []);
        const cleared = template === "a only" ? { a: "ad" } : r("ad");
        expect(dataOf(kit), "#5: stored after survey.clear()").toStrictEqual(kind === "pd" ? [cleared, cleared] : undefined);
      });
    });
  });
});

const laterPins: IPins = {
  "data set before the JSON, []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "data set before the JSON, a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 0, data: [r("1")], bev: 0 }
  }
};

// The Dynamic Panel on page 2 is not built until the page is shown.
const laterPagePins: IPins = {
  "a question on page 2, survey.data = []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, survey.data = a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, survey.data = undefined": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, survey.setValue []": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, survey.setValue a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, survey.setValue undefined": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, survey.mergeData []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, survey.mergeData a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, survey.mergeData undefined": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, question.value = []": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, question.value = a shorter value": {
    // dp-02: shows [r("1")]
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "ad" }], bev: 1, built: [r("1"), r("ad")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, question.value = undefined": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  }
};

describe("records build and count: data set before the JSON, a question on a later page", () => {
  kinds.forEach(kind => {
    ["[]", "a shorter value"].forEach(value => {
      test("data set before the JSON, " + value + " [" + kind + "]", () => {
        const survey = new SurveyModel();
        survey.data = { q: values[value]() };
        survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 2 }))] });
        check(observe(kitOf(kind, survey), () => { }), laterPins["data set before the JSON, " + value][kind]);
      });
    });
  });
  kinds.forEach(kind => {
    Object.keys(paths).forEach(path => {
      ["[]", "a shorter value", "undefined"].forEach(value => {
        const flow = "a question on page 2, " + path + " " + value;
        test(flow + ", then the page is shown [" + kind + "]", () => {
          const kit = kitOf(kind, new SurveyModel({ pages: [{ elements: [{ type: "text", name: "t" }] },
            { elements: [ownerJson(kind, opts(kind, { count: 2 }))] }] }));
          paths[path](kit, values[value]());
          check(observe(kit, k => { k.survey.nextPage(); }), laterPagePins[flow][kind]);
        });
      });
    });
  });
});

const afterAnswerPins: IPins = {
  "survey.data = {}, a, e and x": {
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    // dp-02: open: no object, or as clear(): shows [r("ad"), r("ad")], stored
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = { q: [] }, a, e and x": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 1, data: [r(), r()], bev: 0 }
  },
  "survey.data = {}, a only": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    pd: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.data = { q: [] }, a only": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 0, data: [], bev: 0, shown: [{}, {}] }
  }
};

describe("records build and count: survey.data replaced after an answer", () => {
  kinds.forEach(kind => {
    ["a, e and x", "a only"].forEach(template => {
      ["survey.data = {}", "survey.data = { q: [] }"].forEach(call => {
        const flow = call + ", " + template;
        test("the count 2, built, a answered, then " + call + ", the template " + template + " [" + kind + "]", () => {
          const kit = create(kind, { count: 2 }, template === "a only" ? [elements[0]] : elements);
          build(kit);
          inObject(kit, objects(kit)[0], "a").value = "z";
          check(observe(kit, k => { k.survey.data = call === "survey.data = {}" ? {} : { q: [] }; }, template === "a only" ? ["a"] : undefined), afterAnswerPins[flow][kind]);
        });
      });
    });
  });
});

describe("records build and count: the objects an assignment keeps", () => {
  // Per assigned length: is each object that existed the same after it, what the objects show (a), what is stored and
  // the onValueChanged count.
  const keptPins: { [flow: string]: { md: any, pd: any } } = {
    "question.value = 1 record": {
      // dp-02: one object: same [true], shows [{ a: "n1" }], stores [r("n1")]
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "ad" }], data: [r("n1"), r("ad")], ev: 4 },
      pd: { same: [true, false], shown: [{ a: "n1" }], data: [r("n1")], ev: 2 }
    },
    "question.value = 2 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 }
    },
    "question.value = 3 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 6 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 6 }
    },
    "survey.data = 1 record": {
      md: { same: [false, false], shown: [{ a: "n1" }], data: [r("n1")], ev: 1 },
      pd: { same: [true, false], shown: [{ a: "n1" }], data: [r("n1")], ev: 2 }
    },
    "survey.data = 2 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 }
    },
    "survey.data = 3 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 6 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 6 }
    }
  };

  kinds.forEach(kind => {
    ["question.value =", "survey.data ="].forEach(path => {
      [1, 2, 3].forEach(len => {
        const flow = path + " " + len + (len === 1 ? " record" : " records");
        test("two built objects, then " + flow + " [" + kind + "]", () => {
          const kit = create(kind, { count: 2 });
          kit.survey.data = { q: [{ a: "1" }, { a: "2" }] };
          build(kit);
          const before = [].concat(objects(kit));
          kit.events = 0;
          paths[path](kit, [{ a: "n1" }, { a: "n2" }, { a: "n3" }].slice(0, len));
          const after = objects(kit);
          expect(before.map((obj, i) => after[i] === obj), "the same objects").toStrictEqual(keptPins[flow][kind].same);
          expect(shownOf(kit, ["a"]), "what they show").toStrictEqual(keptPins[flow][kind].shown);
          expect(dataOf(kit), "stored").toStrictEqual(keptPins[flow][kind].data);
          expect(kit.events, "onValueChanged").toBe(keptPins[flow][kind].ev);
        });
      });
    });
  });
  // c's choice h is shown while f is 1. Record 0 hides it (f: 2), the value is assigned, then record 0 shows it again.
  const choicePins: { [len: number]: { md: any, pd: any } } = {
    // dp-02: one object: stores [{ f: 1, c: ["a", "h"] }]
    1: { md: [{ f: 1, c: ["a", "h"] }, {}], pd: [{ f: 1, c: ["a", "h"] }] },
    2: { md: [{ f: 1, c: ["a", "h"] }, { f: 1 }], pd: [{ f: 1, c: ["a", "h"] }, { f: 1 }] },
    3: { md: [{ f: 1, c: ["a", "h"] }, { f: 1 }, { f: 1 }], pd: [{ f: 1, c: ["a", "h"] }, { f: 1 }, { f: 1 }] }
  };
  kinds.forEach(kind => {
    [1, 2, 3].forEach(len => {
      test("a checkbox answer of a hidden choice survives an assignment of " + len + " records [" + kind + "]", () => {
        const inner = [{ type: "text", name: "f" },
          { type: "checkbox", name: "c", choices: ["a", { value: "h", visibleIf: "{" + (kind === "pd" ? "panel" : "row") + ".f} = 1" }] }];
        const kit = kitOf(kind, new SurveyModel({ elements: [ownerJson(kind, opts(kind, { count: 2 }), inner)] }));
        kit.survey.data = { q: [{ f: 1, c: ["a", "h"] }, { f: 1 }] };
        build(kit);
        const obj = objects(kit)[0];
        inObject(kit, obj, "f").value = 2;
        expect(plain(inObject(kit, obj, "c").value), "#1: h is hidden, and its answer goes").toStrictEqual(["a"]);
        expect(dataOf(kit), "#2: stored").toStrictEqual([{ f: 2, c: ["a"] }, { f: 1 }]);
        kit.q.value = dataOf(kit).concat([{ f: 1 }]).slice(0, len);
        expect(objects(kit)[0], "#3: the object stays").toBe(obj);
        inObject(kit, obj, "f").value = 1;
        expect(plain(inObject(kit, obj, "c").value), "#4: h is shown again, and its answer comes back").toStrictEqual(["a", "h"]);
        expect(dataOf(kit), "#5: stored").toStrictEqual(choicePins[len][kind]);
      });
    });
  });
});

const pagedPins: IPins = {
  "survey.data = a shorter value": {
    md: { count: 1, ev: 1, data: [r("1")], bev: 0 },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value": {
    md: { count: 3, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] },
    pd: { count: 3, prop: 2, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] }
  },
  "survey.data = []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, prop: 2, ev: 0, data: [], bev: 0 }
  },
  "question.value = a shorter value": {
    // dp-02: count 1
    md: { count: 2, ev: 3, data: [r("1"), { a: "ad", x: "xv" }], bev: 0, shown: [r("1")] },
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value": {
    md: { count: 3, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] },
    pd: { count: 3, prop: 2, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] }
  },
  "question.value = []": {
    // dp-02: count 0
    md: { count: 2, ev: 3, data: [r("ad"), { a: "ad", x: "xv" }], bev: 0, shown: [r("ad")] },
    pd: { count: 0, prop: 2, ev: 1, data: undefined, bev: 0, shown: [] }
  }
};

describe("records build and count: an assignment under paging (pageSize 1, the count 2)", () => {
  kinds.forEach(kind => {
    ["survey.data =", "question.value ="].forEach(path => {
      ["a shorter value", "a longer value", "[]"].forEach(value => {
        test(path + " " + value + " [" + kind + "]", () => {
          const kit = create(kind, { count: 2, pageSize: 1 });
          build(kit);
          check(observe(kit, k => paths[path](k, values[value]())), pagedPins[path + " " + value][kind]);
        });
      });
    });
  });
});

const defaultRecordPins: IPins = {
  "survey.data = a shorter value, right after the survey is created": {
    md: { count: 2, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1"), r("dv")] },
    // dp-02: shows [r("1"), r("dv")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = [], right after the survey is created": {
    md: { count: 2, ev: 0, data: [], bev: 1, built: [r("dv"), r("dv")] },
    pd: { count: 2, ev: 1, data: [r("dv"), r("dv")], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built": {
    md: { count: 2, ev: 4, data: [r("1"), r("dv")], bev: 0 },
    // dp-02: shows [r("1"), r("dv")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = [], after the objects are built": {
    md: { count: 2, ev: 4, data: [r("dv"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("dv"), r("dv")], bev: 0 }
  },
  "survey.setValue a shorter value, right after the survey is created": {
    // dp-02: data [{ a: "1" }] after the call; the build stores [{ a: "1" }, { a: "dv" }]
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 1, built: [r("1"), r("dv")] },
    // dp-02: shows [r("1"), r("dv")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue [], right after the survey is created": {
    md: { count: 2, ev: 0, data: undefined, bev: 1, built: [r("dv"), r("dv")] },
    pd: { count: 2, ev: 2, data: [r("dv"), r("dv")], bev: 0 }
  },
  "survey.setValue a shorter value, after the objects are built": {
    md: { count: 2, ev: 4, data: [r("1"), r("dv")], bev: 0 },
    // dp-02: shows [r("1"), r("dv")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue [], after the objects are built": {
    md: { count: 2, ev: 4, data: [r("dv"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 2, data: [r("dv"), r("dv")], bev: 0 }
  },
  "question.value = a shorter value, right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "1" }], bev: 2, built: [r("1"), r("dv")] },
    // dp-02: shows [r("1"), r("dv")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = [], right after the survey is created": {
    md: { count: 2, ev: 0, data: undefined, bev: 2, built: [r("dv"), r("dv")] },
    pd: { count: 2, ev: 0, data: [r("dv"), r("dv")], bev: 0 }
  },
  "question.value = a shorter value, after the objects are built": {
    md: { count: 2, ev: 1, data: [r("1"), r("dv")], bev: 0 },
    // dp-02: shows [r("1"), r("dv")], stored
    pd: { count: 1, prop: 2, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = [], after the objects are built": {
    md: { count: 2, ev: 0, data: [r("dv"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("dv"), r("dv")], bev: 0 }
  }
};

const hiddenPaddingPins: IPins = {
  "survey.data = a shorter value": {
    md: { count: 2, ev: 0, data: [{ a: "y" }], bev: 1, built: [{ a: "y" }, { s: "sd" }] },
    // dp-02: shows [{ a: "y" }, { s: "sd" }], stored
    pd: { count: 1, prop: 2, ev: 0, data: [{ a: "y" }], bev: 0 }
  },
  "survey.data = []": {
    md: { count: 2, ev: 0, data: [], bev: 1, built: [{ s: "sd" }, { s: "sd" }] },
    // dp-02: shows [{ s: "sd" }, { s: "sd" }], stored
    // differs: the panels hold no static default; the matrix shows [{ s: "sd" }, { s: "sd" }]
    pd: { count: 2, ev: 0, data: [], bev: 0, shown: [{}, {}] }
  },
  "question.value = a shorter value": {
    md: { count: 2, ev: 1, data: [{ a: "y" }], bev: 1, built: [{ a: "y" }, { s: "sd" }] },
    // dp-02: shows [{ a: "y" }, { s: "sd" }], stored
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "y" }], bev: 0 }
  },
  "question.value = []": {
    // dp-02: shows [{ s: "sd" }, { s: "sd" }], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    // dp-02: shows [{ s: "sd" }, { s: "sd" }], stored
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  }
};

// onHidden; h: a static default its own condition hides (a template question; a matrix's detail question). s: a shown one.
const hiddenKit = (kind: Kind, o: any): IKit => {
  const h = { type: "text", name: "h", defaultValue: "hd", visibleIf: "{" + (kind === "pd" ? "panel" : "row") + ".a} = 'x'" };
  const inner: Array<any> = [{ type: "text", name: "a" }, { type: "text", name: "s", defaultValue: "sd" }];
  const json = kind === "pd" ? ownerJson(kind, opts(kind, o), inner.concat([h])) :
    ownerJson(kind, Object.assign(opts(kind, o), { detailPanelMode: "underRow", detailElements: [h] }), inner);
  return kitOf(kind, new SurveyModel({ clearInvisibleValues: "onHidden", elements: [json] }));
};
describe("records padding: the minimum 2 with a default record (defaultRowValue / defaultPanelValue { a: \"dv\" })", () => {
  kinds.forEach(kind => {
    ["survey.data =", "survey.setValue", "question.value ="].forEach(path => {
      Object.keys(timings).forEach(timing => {
        ["a shorter value", "[]"].forEach(value => {
          const flow = path + " " + value + ", " + timing;
          test(flow + " [" + kind + "]", () => {
            const kit = create(kind, { count: 0, min: 2, [kind === "pd" ? "defaultPanelValue" : "defaultRowValue"]: { a: "dv" } });
            timings[timing](kit);
            check(observe(kit, k => paths[path](k, values[value]())), defaultRecordPins[flow][kind]);
          });
        });
      });
    });
  });
  kinds.forEach(kind => {
    ["survey.data =", "question.value ="].forEach(path => {
      ["a shorter value", "[]"].forEach(value => {
        const flow = path + " " + value;
        test("clearInvisibleValues onHidden: a padded record and a default its own condition hides, " + flow + " [" + kind + "]", () => {
          const kit = hiddenKit(kind, { count: 0, min: 2 });
          check(observe(kit, k => paths[path](k, value === "[]" ? [] : [{ a: "y" }]), ["a", "s"]), hiddenPaddingPins[flow][kind]);
        });
      });
    });
  });
});

const staticAssignPins: IPins = {
  "survey.data = [], right after the survey is created": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 0, data: [], bev: 0, shown: [{}, {}] }
  },
  "survey.data = a shorter value, right after the survey is created": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, prop: 2, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.data = undefined, right after the survey is created": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.setValue [], right after the survey is created": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.setValue a shorter value, right after the survey is created": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "survey.setValue undefined, right after the survey is created": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 1, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.mergeData [], right after the survey is created": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 0, data: [], bev: 0, shown: [{}, {}] }
  },
  "survey.mergeData a shorter value, right after the survey is created": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, prop: 2, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.mergeData undefined, right after the survey is created": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "question.value = [], right after the survey is created": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "question.value = a shorter value, right after the survey is created": {
    // dp-02: shows [{ a: "1" }], stored
    md: { count: 2, ev: 1, data: [{ a: "1" }], bev: 1, built: [{ a: "1" }, { a: "ad" }] },
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "question.value = undefined, right after the survey is created": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 1, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.data = [], after the objects are built": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 0, data: [], bev: 0, shown: [{}, {}] }
  },
  "survey.data = a shorter value, after the objects are built": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, prop: 2, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.data = undefined, after the objects are built": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.setValue [], after the objects are built": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.setValue a shorter value, after the objects are built": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "survey.setValue undefined, after the objects are built": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "survey.mergeData [], after the objects are built": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    // dp-02: no object
    pd: { count: 2, ev: 0, data: [], bev: 0, shown: [{}, {}] }
  },
  "survey.mergeData a shorter value, after the objects are built": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, prop: 2, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.mergeData undefined, after the objects are built": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "question.value = [], after the objects are built": {
    // dp-02: no object
    md: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: no object
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  },
  "question.value = a shorter value, after the objects are built": {
    // dp-02: shows [{ a: "1" }], stored
    md: { count: 2, ev: 1, data: [{ a: "1" }], bev: 0, shown: [{ a: "1" }, { a: "ad" }] },
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "question.value = undefined, after the objects are built": {
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    // dp-02: open: no object, or as clear(): shows [{ a: "ad" }, { a: "ad" }], stored
    // differs: the panels hold no static default; the matrix shows [{ a: "ad" }, { a: "ad" }]
    pd: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{}, {}] }
  }
};

const staticClearPins: IPins = {
  "survey.clear() after an answer": {
    // dp-02: the authored count: shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.clearValue() after an answer": {
    // dp-02: the authored count: shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.clear() built, nothing answered": {
    // dp-02: the authored count: shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.clearValue() built, nothing answered": {
    // dp-02: the authored count: shows [{ a: "ad" }, { a: "ad" }], stored
    md: { count: 2, ev: 1, data: undefined, bev: 0, shown: [{ a: "ad" }, { a: "ad" }] },
    pd: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.clear() nothing built": {
    md: { count: 2, ev: 0, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.clearValue() nothing built": {
    md: { count: 2, ev: 1, data: undefined, bev: 1, built: [{ a: "ad" }, { a: "ad" }] },
    pd: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  }
};

const staticDefaultRecordPins: IPins = {
  "survey.data = a shorter value, right after the survey is created": {
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    md: { count: 2, ev: 0, data: [{ a: "1" }], bev: 0, shown: [{ a: "1" }, { a: "dv" }] },
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    pd: { count: 1, prop: 2, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.data = [], right after the survey is created": {
    // dp-02: shows [{ a: "dv" }, { a: "dv" }], stored
    md: { count: 2, ev: 0, data: [], bev: 0, shown: [{ a: "dv" }, { a: "dv" }] },
    pd: { count: 2, ev: 1, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built": {
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    md: { count: 2, ev: 0, data: [{ a: "1" }], bev: 0, shown: [{ a: "1" }, { a: "dv" }] },
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    pd: { count: 1, prop: 2, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.data = [], after the objects are built": {
    // dp-02: shows [{ a: "dv" }, { a: "dv" }], stored
    md: { count: 2, ev: 0, data: [], bev: 0, shown: [{ a: "dv" }, { a: "dv" }] },
    pd: { count: 2, ev: 1, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "survey.setValue a shorter value, right after the survey is created": {
    // dp-02: data [{ a: "1" }] after the call; the build stores [{ a: "1" }, { a: "dv" }]
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "survey.setValue [], right after the survey is created": {
    // dp-02: shows [{ a: "dv" }, { a: "dv" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{ a: "dv" }, { a: "dv" }] },
    pd: { count: 2, ev: 2, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "survey.setValue a shorter value, after the objects are built": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "survey.setValue [], after the objects are built": {
    // dp-02: shows [{ a: "dv" }, { a: "dv" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{ a: "dv" }, { a: "dv" }] },
    pd: { count: 2, ev: 2, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "question.value = a shorter value, right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "1" }], bev: 1, built: [{ a: "1" }, { a: "dv" }] },
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "question.value = [], right after the survey is created": {
    md: { count: 2, ev: 0, data: undefined, bev: 1, built: [{ a: "dv" }, { a: "dv" }] },
    pd: { count: 2, ev: 0, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "question.value = a shorter value, after the objects are built": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    // dp-02: shows [{ a: "1" }, { a: "dv" }], stored
    pd: { count: 1, prop: 2, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "question.value = [], after the objects are built": {
    // dp-02: shows [{ a: "dv" }, { a: "dv" }], stored
    md: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{ a: "dv" }, { a: "dv" }] },
    pd: { count: 2, ev: 0, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  }
};

/* The template a only: no computed field, so a built row writes nothing back, and the matrix's padded record is shown
   but not stored once the rows are built. */
describe("records build and count: a template with a static default only", () => {
  const A = [elements[0]];
  kinds.forEach(kind => {
    Object.keys(timings).forEach(timing => {
      Object.keys(paths).forEach(path => {
        ["[]", "a shorter value", "undefined"].forEach(value => {
          const flow = path + " " + value + ", " + timing;
          test(flow + ", count 2 [" + kind + "]", () => {
            const kit = create(kind, { count: 2 }, A);
            timings[timing](kit);
            check(observe(kit, k => paths[path](k, values[value]()), ["a"]), staticAssignPins[flow][kind]);
          });
        });
      });
    });
  });
  const setups: { [name: string]: (kit: IKit) => void } = {
    "after an answer": kit => { build(kit); inObject(kit, objects(kit)[0], "a").value = "z"; },
    "built, nothing answered": kit => { build(kit); },
    "nothing built": () => { }
  };
  const calls: { [name: string]: (kit: IKit) => void } = {
    "survey.clear()": kit => { kit.survey.clear(); },
    "question.clearValue()": kit => { kit.q.clearValue(); }
  };
  kinds.forEach(kind => {
    Object.keys(setups).forEach(setup => {
      Object.keys(calls).forEach(call => {
        const flow = call + " " + setup;
        test(flow + ", count 2 [" + kind + "]", () => {
          const kit = create(kind, { count: 2 }, A);
          setups[setup](kit);
          check(observe(kit, calls[call], ["a"]), staticClearPins[flow][kind]);
        });
      });
    });
  });
  kinds.forEach(kind => {
    ["survey.data =", "survey.setValue", "question.value ="].forEach(path => {
      Object.keys(timings).forEach(timing => {
        ["a shorter value", "[]"].forEach(value => {
          const flow = path + " " + value + ", " + timing;
          test("the minimum 2 with a default record { a: \"dv\" }, " + flow + " [" + kind + "]", () => {
            const kit = create(kind, { count: 0, min: 2, [kind === "pd" ? "defaultPanelValue" : "defaultRowValue"]: { a: "dv" } }, A);
            timings[timing](kit);
            check(observe(kit, k => paths[path](k, values[value]()), ["a"]), staticDefaultRecordPins[flow][kind]);
          });
        });
      });
    });
  });
});

const storedPins: IPins = {
  "survey.data =, right after the survey is created": {
    md: { count: 1, ev: 0, data: [{ e: "se" }], bev: 1, built: [{ e: "se", x: "xv" }] },
    pd: { count: 1, prop: 3, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "question.value =, right after the survey is created": {
    // dp-02: shows [{ e: "se", x: "xv" }], stored
    md: { count: 3, ev: 1, data: [{ e: "se" }], bev: 2, built: [{ e: "se", x: "xv" }, r("ad"), r("ad")] },
    pd: { count: 1, prop: 3, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "survey.data =, after the objects are built": {
    md: { count: 1, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 },
    pd: { count: 1, prop: 3, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "question.value =, after the objects are built": {
    // dp-02: shows [{ e: "se", x: "xv" }], stored
    md: { count: 3, ev: 5, data: [{ e: "se", x: "xv" }, r("ad"), r("ad")], bev: 0 },
    pd: { count: 1, prop: 3, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "the count raised to 3": {
    md: { count: 3, ev: 1, data: [{ e: "se", x: "xv" }, r("ad"), r("ad")], bev: 0 },
    pd: { count: 3, prop: 1, ev: 1, data: [{ e: "se", x: "xv" }, r("ad"), r("ad")], bev: 0 }
  },
  "addRow / addPanel": {
    md: { count: 2, ev: 1, data: [{ e: "se", x: "xv" }, r("ad")], bev: 0 },
    pd: { count: 2, prop: 1, ev: 1, data: [{ e: "se", x: "xv" }, r("ad")], bev: 0 }
  }
};

const clearHiddenPins: IPins = {
  "after an answer": {
    // dp-02: the authored count: shows [{ s: "sd" }, { s: "sd" }], stored without h
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    // dp-01: h not stored
    pd: { count: 2, ev: 1, data: [{ s: "sd", h: "hd" }, { s: "sd", h: "hd" }], bev: 0, shown: [{ s: "sd" }, { s: "sd" }] }
  },
  "built, nothing answered": {
    // dp-02: the authored count: shows [{ s: "sd" }, { s: "sd" }], stored without h
    md: { count: 2, ev: 0, data: undefined, bev: 0, shown: [{ s: "sd" }, { s: "sd" }] },
    // dp-01: h not stored
    pd: { count: 2, ev: 1, data: [{ s: "sd", h: "hd" }, { s: "sd", h: "hd" }], bev: 0, shown: [{ s: "sd" }, { s: "sd" }] }
  }
};

describe("records stored or created: per record", () => {
  // Record 0 is stored without a: it takes no static default. The others are created.
  kinds.forEach(kind => {
    Object.keys(timings).forEach(timing => {
      ["survey.data =", "question.value ="].forEach(path => {
        const flow = path + ", " + timing;
        test("one stored record and the count 3, " + flow + " [" + kind + "]", () => {
          const kit = create(kind, { count: 3 });
          timings[timing](kit);
          check(observe(kit, k => paths[path](k, [{ e: "se" }])), storedPins[flow][kind]);
        });
      });
    });
    test("one stored record and the count 1, then the count raised to 3 [" + kind + "]", () => {
      const kit = create(kind, { count: 1 });
      kit.survey.data = { q: [{ e: "se" }] };
      build(kit);
      check(observe(kit, k => setCount(k, 3)), storedPins["the count raised to 3"][kind]);
    });
    test("one stored record and the count 1, then addRow / addPanel [" + kind + "]", () => {
      const kit = create(kind, { count: 1 });
      kit.survey.data = { q: [{ e: "se" }] };
      build(kit);
      check(observe(kit, add), storedPins["addRow / addPanel"][kind]);
    });
  });
  kinds.forEach(kind => {
    ["after an answer", "built, nothing answered"].forEach(setup => {
      test("clearInvisibleValues onHidden: survey.clear() and a default its own condition hides, " + setup + " [" + kind + "]", () => {
        const kit = hiddenKit(kind, { count: 2 });
        build(kit);
        expect(dataOf(kit), "#1: the created records leave h out").toStrictEqual([{ s: "sd" }, { s: "sd" }]);
        if (setup === "after an answer") inObject(kit, objects(kit)[0], "a").value = "x";
        check(observe(kit, k => k.survey.clear(), ["a", "s"]), clearHiddenPins[setup][kind]);
      });
    });
  });
});

const writeBackPins: IPins = {
  "survey.data =": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value =": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  }
};

describe("records write-back", () => {
  kinds.forEach(kind => {
    ["survey.data =", "question.value ="].forEach(path => {
      test("a stored record without the keys the objects compute, " + path + " [" + kind + "]", () => {
        const kit = create(kind, { count: 1 });
        check(observe(kit, k => paths[path](k, [{ a: "1" }])), writeBackPins[path][kind]);
      });
    });
  });
  // An inner matrix with defaultRowValue in the template / the detail panel (Bug#8819).
  const innerPins: { [rec: string]: { md: any, pd: any } } = {
    // The matrix stores the inner records when the detail panel is first shown; the Dynamic Panel when it is created.
    "created": {
      md: { created: [{}], shown: [{ im: [{ c1: "dr" }] }] },
      pd: { created: [{ im: [{ c1: "dr" }] }], shown: [{ im: [{ c1: "dr" }] }] }
    },
    "stored": {
      md: { created: [{ a: "1" }], shown: [{ a: "1", im: [{ c1: "dr" }] }] },
      // differs: the inner matrix shows its default row, and the record never stores it; the matrix stores it when its detail panel is shown.
      pd: { created: [{ a: "1" }], shown: [{ a: "1" }] }
    }
  };
  kinds.forEach(kind => {
    ["created", "stored"].forEach(rec => {
      test("an inner matrix with defaultRowValue in a " + rec + " record [" + kind + "]", () => {
        const inner = { type: "matrixdynamic", name: "im", rowCount: 1, minRowCount: 1, defaultRowValue: { c1: "dr" }, columns: [{ name: "c1", cellType: "text" }] };
        const json = kind === "pd" ? { type: "paneldynamic", name: "q", panelCount: 1, templateElements: [{ type: "text", name: "a" }, inner] } :
          { type: "matrixdynamic", name: "q", rowCount: 1, detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], detailElements: [inner] };
        const kit = kitOf(kind, new SurveyModel({ elements: [json] }));
        if (rec === "stored") kit.survey.data = { q: [{ a: "1" }] };
        const pin = innerPins[rec][kind];
        expect(dataOf(kit), "#1: survey.data").toStrictEqual(pin.created);
        build(kit);
        expect(dataOf(kit), "#2: survey.data once the objects are built").toStrictEqual(pin.created);
        const obj = objects(kit)[0];
        let im: any;
        if (kind === "pd") im = obj.getQuestionByName("im"); else { obj.showDetailPanel(); im = obj.detailPanel.getQuestionByName("im"); }
        im.onFirstRendering();
        expect(plain(im.value), "#3: the inner matrix").toStrictEqual([{ c1: "dr" }]);
        expect(dataOf(kit), "#4: survey.data once the inner matrix is shown").toStrictEqual(pin.shown);
      });
    });
  });
  // e's onQuestionCreated / onMatrixCellCreated, onDynamicPanelAdded and onMatrixRowAdded read question.value and
  // survey.data. The data is set before the JSON, so the first build has a stored record; then one record is added.
  const readPins: { md: Array<any>, pd: Array<any> } = {
    md: ["build",
      { event: "onQuestionCreated", value: [{ a: "1" }], data: [{ a: "1" }] },
      { event: "onMatrixCellCreated", value: [{ a: "1" }], data: [{ a: "1" }] },
      "add",
      { event: "onQuestionCreated", value: [r("1")], data: [r("1")] },
      { event: "onMatrixCellCreated", value: [r("1")], data: [r("1")] },
      { event: "onMatrixRowAdded", value: [r("1"), r("ad")], data: [r("1"), r("ad")] }],
    // The handlers read the stored value, as the matrix's do. The first one is the template's own question.
    pd: [{ event: "onQuestionCreated", data: [{ a: "1" }] },
      { event: "onQuestionCreated", value: [{ a: "1" }], data: [{ a: "1" }] },
      { event: "onDynamicPanelAdded", value: [r("1")], data: [r("1")] },
      "build",
      "add",
      { event: "onQuestionCreated", value: [r("1")], data: [r("1")] },
      { event: "onDynamicPanelAdded", value: [r("1"), r("ad")], data: [r("1"), r("ad")] }]
  };
  kinds.forEach(kind => {
    test("question.value read by a handler while the objects are built [" + kind + "]", () => {
      const survey = new SurveyModel();
      const log: Array<any> = [];
      const read = (event: string): void => { log.push(plain({ event, value: survey.getQuestionByName("q").value, data: survey.data.q })); };
      survey.onDynamicPanelAdded.add(() => read("onDynamicPanelAdded"));
      survey.onMatrixRowAdded.add(() => read("onMatrixRowAdded"));
      survey.onQuestionCreated.add((_, o) => { if (o.question.name === "e") read("onQuestionCreated"); });
      survey.onMatrixCellCreated.add((_, o) => { if (o.columnName === "e") read("onMatrixCellCreated"); });
      survey.data = { q: [{ a: "1" }] };
      survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 2 }))] });
      const kit = kitOf(kind, survey);
      log.push("build");
      build(kit);
      log.push("add");
      add(kit);
      expect(log, "the reads").toStrictEqual(readPins[kind]);
      expect(dataOf(kit), "stored").toStrictEqual([r("1"), r("ad")]);
    });
  });
  // A handler assigns question.value = [{ a: "h1" }, { a: "h2" }] once, during the first build (the data set before the
  // JSON) or during an add. fired: whether the event ran inside that build.
  const assignedPins: { [flow: string]: { md: any, pd: any } } = {
    "onDynamicPanelAdded, the first build": {
      md: { fired: false, data: [r("1")] },
      pd: { fired: true, data: [r("h1"), r("h2")] }
    },
    "onDynamicPanelAdded, an add": {
      md: { fired: false, data: [r("1"), r("ad")] },
      pd: { fired: true, data: [r("h1"), r("h2")] }
    },
    "onQuestionCreated, the first build": {
      md: { fired: true, data: [r("h1"), r("h2")] },
      pd: { fired: true, data: [r("h1"), r("h2")] }
    },
    "onQuestionCreated, an add": {
      md: { fired: true, data: [r("h1"), r("h2")] },
      pd: { fired: true, data: [r("h1"), r("h2")] }
    },
    "onMatrixCellCreated, the first build": {
      md: { fired: true, data: [r("h1"), r("h2")] },
      pd: { fired: false, data: [r("1")] }
    },
    "onMatrixCellCreated, an add": {
      md: { fired: true, data: [r("h1"), r("h2")] },
      pd: { fired: false, data: [r("1"), r("ad")] }
    },
    "onMatrixRowAdded, the first build": {
      md: { fired: false, data: [r("1")] },
      pd: { fired: false, data: [r("1")] }
    },
    "onMatrixRowAdded, an add": {
      md: { fired: true, data: [r("h1"), r("h2")] },
      pd: { fired: false, data: [r("1"), r("ad")] }
    }
  };
  kinds.forEach(kind => {
    ["onDynamicPanelAdded", "onQuestionCreated", "onMatrixCellCreated", "onMatrixRowAdded"].forEach(event => {
      ["the first build", "an add"].forEach(when => {
        const flow = event + ", " + when;
        test("question.value assigned by a handler of " + flow + " [" + kind + "]", () => {
          const survey = new SurveyModel();
          let isActive = when === "the first build";
          let fired = false;
          (<any>survey)[event].add((_: any, o: any) => {
            if (event === "onQuestionCreated" && o.question.name !== "e" || event === "onMatrixCellCreated" && o.columnName !== "e") return;
            if (fired || !isActive) return;
            fired = true;
            survey.getQuestionByName("q").value = [{ a: "h1" }, { a: "h2" }];
          });
          survey.data = { q: [{ a: "1" }] };
          survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 2 }))] });
          const kit = kitOf(kind, survey);
          if (when === "an add") {
            build(kit);
            isActive = true;
            add(kit);
          } else {
            build(kit);
          }
          const pin = assignedPins[flow][kind];
          expect(fired, "the handler ran during the build").toBe(pin.fired);
          expect(dataOf(kit), "stored").toStrictEqual(pin.data);
          expect(plain(kit.q.value), "question.value").toStrictEqual(pin.data);
          expect(shownOf(kit), "what the objects show").toStrictEqual(pin.shown || pin.data);
        });
      });
    });
  });
});

describe("records emptiness", () => {
  // A required owner whose only record holds an inner matrix's padded records (rowCount 2).
  const emptyPins = {
    md: { isEmpty: true, hasErrors: true },
    // differs: the record counts as an answer, required passes; the matrix's row is empty and required fails.
    pd: { isEmpty: false, hasErrors: false }
  };
  kinds.forEach(kind => {
    test("a record that holds only an inner matrix's padded records [" + kind + "]", () => {
      const inner = { type: "matrixdynamic", name: "im", rowCount: 2, columns: [{ name: "c1", cellType: "text" }] };
      const json = kind === "pd" ? { type: "paneldynamic", name: "q", isRequired: true, panelCount: 1, templateElements: [inner] } :
        { type: "matrixdynamic", name: "q", isRequired: true, rowCount: 1, detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], detailElements: [inner] };
      const kit = kitOf(kind, new SurveyModel({ elements: [json] }));
      build(kit);
      const obj = objects(kit)[0];
      if (kind === "pd") obj.getQuestionByName("im").onFirstRendering(); else { obj.showDetailPanel(); obj.detailPanel.getQuestionByName("im").onFirstRendering(); }
      expect(dataOf(kit), "#1: stored").toStrictEqual([{ im: [{}, {}] }]);
      expect(kit.q.isEmpty(), "#2: isEmpty").toBe(emptyPins[kind].isEmpty);
      expect(kit.q.hasErrors(false), "#3: required").toBe(emptyPins[kind].hasErrors);
      expect(kit.q.isAnswered, "#4: isAnswered").toBe(false);
    });
  });
});

describe("records build: one write per build", () => {
  // A handler of the last object's x reads question.value and survey.data during the first build of the count 3.
  const midBuildPins = {
    // differs: a row writes its static default while the build runs.
    md: { reads: [{ value: [{ a: "ad" }, { a: "ad" }, { a: "ad" }], data: [{ a: "ad" }, { a: "ad" }, { a: "ad" }] }], ev: 2 },
    pd: { reads: [{}], ev: 1 }
  };
  kinds.forEach(kind => {
    test("the records a handler reads while the first build runs, and its writes [" + kind + "]", () => {
      const survey = new SurveyModel();
      const reads: Array<any> = [];
      let created = 0;
      survey.onQuestionCreated.add((_, o) => {
        if (o.question.name === "x" && !!o.question.parentQuestion && ++created === 3) reads.push(plain({ value: survey.getQuestionByName("q").value, data: survey.data.q }));
      });
      let events = 0;
      survey.onValueChanged.add(() => events++);
      survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 3 }))] });
      const kit = kitOf(kind, survey);
      build(kit);
      expect(reads, "#1: the reads").toStrictEqual(midBuildPins[kind].reads);
      expect(events, "#2: onValueChanged").toBe(midBuildPins[kind].ev);
      expect(dataOf(kit), "#3: stored").toStrictEqual([r("ad"), r("ad"), r("ad")]);
    });
  });
  // e's onQuestionCreated assigns question.value = [{ a: "h1" }, { a: "h2" }] once, while the count is raised from 1 to 3.
  const raisePins = {
    // open: the matrix shows four rows against the count 2.
    md: { count: 2, shown: [r("h1"), r("h2"), r("ad"), r("ad")] },
    pd: { count: 2, shown: [r("h1"), r("h2")] }
  };
  kinds.forEach(kind => {
    test("question.value assigned by a handler while the count is raised [" + kind + "]", () => {
      const survey = new SurveyModel();
      let isActive = false;
      survey.onQuestionCreated.add((_, o) => {
        if (!isActive || o.question.name !== "e") return;
        isActive = false;
        survey.getQuestionByName("q").value = [{ a: "h1" }, { a: "h2" }];
      });
      survey.data = { q: [{ a: "1" }] };
      survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 1 }))] });
      const kit = kitOf(kind, survey);
      build(kit);
      isActive = true;
      setCount(kit, 3);
      expect(dataOf(kit), "#1: stored").toStrictEqual([r("h1"), r("h2")]);
      expect(plain(kit.q.value), "#2: question.value").toStrictEqual([r("h1"), r("h2")]);
      expect(kit.q[countName(kit)], "#3: the count").toBe(raisePins[kind].count);
      expect(shownOf(kit), "#4: what the objects show").toStrictEqual(raisePins[kind].shown);
    });
  });
  test("survey.clear() called by a handler while the count is raised gives the template defaults, as outside a build [pd]", () => {
    const cleared = (isDuringBuild: boolean): any => {
      const kit = create("pd", { count: 1 });
      kit.survey.data = { q: [{ a: "1" }] };
      build(kit);
      let isActive = isDuringBuild;
      kit.survey.onQuestionCreated.add((_, o) => {
        if (!isActive || o.question.name !== "e") return;
        isActive = false;
        kit.survey.clear();
      });
      if (isDuringBuild) setCount(kit, 3);
      else kit.survey.clear();
      return { count: kit.q.panelCount, stored: dataOf(kit), shown: shownOf(kit) };
    };
    expect(cleared(true), "#1").toStrictEqual({ count: 1, stored: [r("ad")], shown: [r("ad")] });
    expect(cleared(true), "#2: as outside a build").toStrictEqual(cleared(false));
  });
  // a's onQuestionCreated sets a's own value to "z" once, during the first build (one stored record) or during an add.
  const ownWritePins: { [when: string]: { md: any, pd: any } } = {
    // differs: the row's question takes "z" before its row is attached, and the record's value replaces it.
    "the first build": { md: [r("1")], pd: [r("z")] },
    "an add": { md: [r("1"), r("ad")], pd: [r("1"), r("z")] }
  };
  kinds.forEach(kind => {
    ["the first build", "an add"].forEach(when => {
      test("a question's value set by a handler while its object is built, " + when + " [" + kind + "]", () => {
        const survey = new SurveyModel();
        let isActive = when === "the first build";
        survey.onQuestionCreated.add((_, o) => {
          if (!isActive || o.question.name !== "a" || !o.question.parentQuestion) return;
          isActive = false;
          o.question.value = "z";
        });
        survey.data = { q: [{ a: "1" }] };
        survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 1 }))] });
        const kit = kitOf(kind, survey);
        build(kit);
        if (when === "an add") {
          isActive = true;
          add(kit);
        }
        expect(dataOf(kit), "#1: stored").toStrictEqual(ownWritePins[when][kind]);
        expect(shownOf(kit), "#2: what the objects show").toStrictEqual(ownWritePins[when][kind]);
      });
    });
  });
  kinds.forEach(kind => {
    test("the first build of two created records fires no record events [" + kind + "]", () => {
      const survey = new SurveyModel();
      const events = { changed: 0, changing: 0 };
      survey.onDynamicPanelValueChanged.add(() => events.changed++);
      survey.onDynamicPanelValueChanging.add(() => events.changing++);
      survey.onMatrixCellValueChanged.add(() => events.changed++);
      survey.onMatrixCellValueChanging.add(() => events.changing++);
      survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 2 }))] });
      build(kitOf(kind, survey));
      expect(events).toStrictEqual({ changed: 0, changing: 0 });
      expect(plain(survey.data.q), "stored").toStrictEqual([r("ad"), r("ad")]);
    });
  });
  // An inner matrix with rowCount 1 and a column default: the panels store its rows in the build's one write.
  const innerMatrixPins = { md: 2, pd: 1 };
  kinds.forEach(kind => {
    test("the first build of two objects with an inner matrix [" + kind + "]", () => {
      const inner = [{ type: "text", name: "a", defaultValue: "ad" },
        { type: "matrixdynamic", name: "im", rowCount: 1, columns: [{ name: "c1", cellType: "text", defaultValue: "cd" }] }];
      const survey = new SurveyModel();
      let events = 0;
      survey.onValueChanged.add(() => events++);
      survey.fromJSON({ elements: [ownerJson(kind, opts(kind, { count: 2 }), inner)] });
      const kit = kitOf(kind, survey);
      build(kit);
      if (kind === "pd") kit.q.panels.forEach((panel: any) => panel.getQuestionByName("im").onFirstRendering());
      expect(events, "onValueChanged").toBe(innerMatrixPins[kind]);
      expect(dataOf(kit), "stored").toStrictEqual([{ a: "ad", im: [{ c1: "cd" }] }, { a: "ad", im: [{ c1: "cd" }] }]);
    });
  });
  kinds.forEach(kind => {
    test("the count lowered from 3 to 1 [" + kind + "]", () => {
      const kit = create(kind, { count: 3 });
      build(kit);
      kit.events = 0;
      setCount(kit, 1);
      expect(kit.events, "onValueChanged").toBe(1);
      expect(dataOf(kit), "stored").toStrictEqual([r("ad")]);
      expect(shownOf(kit), "shown").toStrictEqual([r("ad")]);
    });
  });
  test("a handler that throws while panels are built leaves no build state behind [pd]", () => {
    const kit = create("pd", { count: 1 });
    build(kit);
    let isThrowing = true;
    kit.survey.onQuestionCreated.add((_, o) => {
      if (!isThrowing || o.question.name !== "e") return;
      isThrowing = false;
      throw new Error("handler error");
    });
    expect(() => setCount(kit, 3), "#1: the throw reaches the caller").toThrow("handler error");
    expect(kit.q.isAddingNewPanels, "#2: no panels are being built").toBe(false);
    kit.q.value = [{ a: "1" }, { a: "2" }];
    expect(kit.q.panelCount, "#3: the count follows an assignment").toBe(2);
    expect(shownOf(kit), "#4: the panels show it").toStrictEqual([r("1"), r("2")]);
    setCount(kit, 3);
    expect(dataOf(kit), "#5: a later build stores as usual").toStrictEqual([r("1"), r("2"), r("ad")]);
    expect(shownOf(kit), "#6: and shows it").toStrictEqual([r("1"), r("2"), r("ad")]);
  });
  test("a question added to the template at runtime, then given a default, keeps the count [pd]", () => {
    const kit = create("pd", { count: 2 });
    build(kit);
    kit.events = 0;
    kit.q.template.addNewQuestion("text", "n").defaultValue = "nd";
    expect(kit.q.panelCount, "#1: the count").toBe(2);
    expect(dataOf(kit), "#2: stored").toStrictEqual([Object.assign(r("ad"), { n: "nd" }), Object.assign(r("ad"), { n: "nd" })]);
    expect(kit.events, "#3: onValueChanged").toBe(2);
  });
});
