import { describe, expect, test } from "vitest";
import "../../src/question_checkbox";
import "../../src/question_dropdown";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionMatrixDropdownModel } from "../../src/question_matrixdropdown";
import { settings } from "../../src/settings";
import { plain } from "./container-kit";
import { ComponentCollection } from "../../src/question_custom";

/* How the Dynamic Panel and the matrix (matrixdynamic) build, count and pad their records, side by side. Each case runs
   over both types and reads its result from one table per section: a change of the rules changes a cell, not a test.
   The rules: the count follows the stored value, at least the minimum, whatever sets it; a padded record is created and
   stored; clear() restores the authored count; an absent value (undefined, null, data without the key) restores it too,
   and stores the padded records only when they hold a default or a computed field; [] is an empty value.
   - "// differs:" marks a cell where the types still differ, with the reason.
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
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.data = a shorter value, right after the survey is created, count 2": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, right after the survey is created, count 2": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.setValue [], right after the survey is created, count 2": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "survey.setValue a shorter value, right after the survey is created, count 2": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 5, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, right after the survey is created, count 2": {
    md: { count: 2, ev: 2, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.mergeData [], right after the survey is created, count 2": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.mergeData a shorter value, right after the survey is created, count 2": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.mergeData a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, right after the survey is created, count 2": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.value = [], right after the survey is created, count 2": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "question.value = a shorter value, right after the survey is created, count 2": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value, right after the survey is created, count 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 4, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, right after the survey is created, count 2": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.data = [], after the objects are built, count 2": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built, count 2": {
    md: { count: 1, ev: 2, data: [r("1")], bev: 0 },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, after the objects are built, count 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.setValue [], after the objects are built, count 2": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "survey.setValue a shorter value, after the objects are built, count 2": {
    md: { count: 1, ev: 2, data: [r("1")], bev: 0 },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.setValue a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 5, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, after the objects are built, count 2": {
    md: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.mergeData [], after the objects are built, count 2": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.mergeData a shorter value, after the objects are built, count 2": {
    md: { count: 1, ev: 2, data: [r("1")], bev: 0 },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.mergeData a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, after the objects are built, count 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.value = [], after the objects are built, count 2": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "question.value = a shorter value, after the objects are built, count 2": {
    md: { count: 1, ev: 2, data: [r("1")], bev: 0 },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value, after the objects are built, count 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 4, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, after the objects are built, count 2": {
    md: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.data = [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.data = a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "ad" }], bev: 1, built: [r("1"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 }
  },
  "survey.data = a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.setValue [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 2, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.setValue a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 2, data: [{ a: "1" }, { a: "ad" }], bev: 1, built: [r("1"), r("ad")] },
    pd: { count: 2, ev: 3, data: [r("1"), r("ad")], bev: 0 }
  },
  "survey.setValue a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 5, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 2, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.mergeData [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.mergeData a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "ad" }], bev: 1, built: [r("1"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 }
  },
  "survey.mergeData a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 0, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.value = [], right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.value = a shorter value, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "ad" }], bev: 1, built: [r("1"), r("ad")] },
    pd: { count: 2, ev: 2, data: [r("1"), r("ad")], bev: 0 }
  },
  "question.value = a longer value, right after the survey is created, count 2, min 2": {
    md: { count: 3, ev: 1, data: [{ a: "1" }, { a: "2" }, { a: "3" }], bev: 1, built: [r("1"), r("2"), r("3")] },
    pd: { count: 3, ev: 4, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, right after the survey is created, count 2, min 2": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.data = [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 }
  },
  "survey.data = a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.data = undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.setValue [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.setValue a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 3, data: [r("1"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 3, data: [r("1"), r("ad")], bev: 0 }
  },
  "survey.setValue a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 5, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.setValue undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 2, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.mergeData [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.mergeData a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("1"), r("ad")], bev: 0 }
  },
  "survey.mergeData a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 1, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "survey.mergeData undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.value = [], after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.value = a shorter value, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 2, data: [r("1"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 2, data: [r("1"), r("ad")], bev: 0 }
  },
  "question.value = a longer value, after the objects are built, count 2, min 2": {
    md: { count: 3, ev: 6, data: [r("1"), r("2"), r("3")], bev: 0 },
    pd: { count: 3, ev: 4, data: [r("1"), r("2"), r("3")], bev: 0 }
  },
  "question.value = undefined, after the objects are built, count 2, min 2": {
    md: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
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
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() after an answer, count 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() built, nothing answered, count 2": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() built, nothing answered, count 2": {
    md: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() nothing built, count 2": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() nothing built, count 2": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() after an answer, count 2, min 1": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() after an answer, count 2, min 1": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() built, nothing answered, count 2, min 1": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() built, nothing answered, count 2, min 1": {
    md: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.clear() nothing built, count 2, min 1": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "question.clearValue() nothing built, count 2, min 1": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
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
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "then survey.clear()": {
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "then question.value = []": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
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
        expect(kit.q.getPropertyValue(countName(kit)), "#2: the count property is the live count").toBe(3);
        expect(dataOf(kit), "#3: the records follow the count").toStrictEqual([r("ad"), r("ad"), r("ad")]);
        check(observe(kit, calls[call]), countSetFromCodePins[call][kind]);
      });
    });
  });
  // A removal and a write from code move the count; a clear restores the authored one. a only: the template has no expression.
  const removalPins: { [template: string]: any } = { "a, e and x": [r("1")], "a only": [{ a: "1" }] };
  kinds.forEach(kind => {
    Object.keys(removalPins).forEach(template => {
      test("the count 3, one object removed, then question.value = a shorter value, then survey.clear(), the template " + template + " [" + kind + "]", () => {
        const inner = template === "a only" ? [elements[0]] : elements;
        const kit = kitOf(kind, new SurveyModel({ elements: [ownerJson(kind, opts(kind, { count: 3 }), inner)] }));
        build(kit);
        if (kind === "pd") kit.q.removePanel(0); else kit.q.removeRow(0);
        expect(kit.q.getPropertyValue(countName(kit)), "#1: the count property follows the removal").toBe(2);
        kit.q.value = [{ a: "1" }];
        expect(shownOf(kit, ["a"]), "#2: what the objects show").toStrictEqual([{ a: "1" }]);
        expect(dataOf(kit), "#3: stored").toStrictEqual(removalPins[template]);
        kit.survey.clear();
        expect(shownOf(kit, ["a"]), "#4: survey.clear() gives the authored count").toStrictEqual([{ a: "ad" }, { a: "ad" }, { a: "ad" }]);
        const cleared = template === "a only" ? { a: "ad" } : r("ad");
        expect(dataOf(kit), "#5: stored after survey.clear()").toStrictEqual([cleared, cleared, cleared]);
      });
    });
  });
});

const laterPins: IPins = {
  "data set before the JSON, []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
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
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "a question on page 2, survey.data = a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, survey.data = undefined": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, survey.setValue []": {
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] }
  },
  "a question on page 2, survey.setValue a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, survey.setValue undefined": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, survey.mergeData []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "a question on page 2, survey.mergeData a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, survey.mergeData undefined": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "a question on page 2, question.value = []": {
    md: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 0, data: undefined, bev: 0, shown: [] }
  },
  "a question on page 2, question.value = a shorter value": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 1, built: [r("1")] },
    pd: { count: 1, ev: 1, data: [r("1")], bev: 0 }
  },
  "a question on page 2, question.value = undefined": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 1, built: [r("ad"), r("ad")] },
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
    md: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("ad"), r("ad")], bev: 0 }
  },
  "survey.data = { q: [] }, a, e and x": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.data = {}, a only": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.data = { q: [] }, a only": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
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
      md: { same: [true, false], shown: [{ a: "n1" }], data: [r("n1")], ev: 2 },
      pd: { same: [true, false], shown: [{ a: "n1" }], data: [r("n1")], ev: 2 }
    },
    "question.value = 2 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 }
    },
    "question.value = 3 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 6 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 4 }
    },
    "survey.data = 1 record": {
      md: { same: [true, false], shown: [{ a: "n1" }], data: [r("n1")], ev: 2 },
      pd: { same: [true, false], shown: [{ a: "n1" }], data: [r("n1")], ev: 2 }
    },
    "survey.data = 2 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }], data: [r("n1"), r("n2")], ev: 4 }
    },
    "survey.data = 3 records": {
      md: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 6 },
      pd: { same: [true, true], shown: [{ a: "n1" }, { a: "n2" }, { a: "n3" }], data: [r("n1"), r("n2"), r("n3")], ev: 1 }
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
    1: { md: [{ f: 1, c: ["a", "h"] }], pd: [{ f: 1, c: ["a", "h"] }] },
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
    md: { count: 1, ev: 2, data: [r("1")], bev: 0 },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "survey.data = a longer value": {
    md: { count: 3, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] },
    pd: { count: 3, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] }
  },
  "survey.data = []": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "question.value = a shorter value": {
    md: { count: 1, ev: 2, data: [r("1")], bev: 0 },
    pd: { count: 1, ev: 2, data: [r("1")], bev: 0 }
  },
  "question.value = a longer value": {
    md: { count: 3, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] },
    pd: { count: 3, ev: 3, data: [r("1"), { a: "2", x: "xv" }, { a: "3", x: "xv" }], bev: 0, shown: [r("1")] }
  },
  "question.value = []": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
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
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 1, built: [r("1"), r("dv")] },
    pd: { count: 2, ev: 1, data: [r("1"), r("dv")], bev: 0 }
  },
  "survey.data = [], right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "dv" }, { a: "dv" }], bev: 1, built: [r("dv"), r("dv")] },
    pd: { count: 2, ev: 1, data: [r("dv"), r("dv")], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built": {
    md: { count: 2, ev: 1, data: [r("1"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("1"), r("dv")], bev: 0 }
  },
  "survey.data = [], after the objects are built": {
    md: { count: 2, ev: 1, data: [r("dv"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 1, data: [r("dv"), r("dv")], bev: 0 }
  },
  "survey.setValue a shorter value, right after the survey is created": {
    md: { count: 2, ev: 2, data: [{ a: "1" }, { a: "dv" }], bev: 1, built: [r("1"), r("dv")] },
    pd: { count: 2, ev: 3, data: [r("1"), r("dv")], bev: 0 }
  },
  "survey.setValue [], right after the survey is created": {
    md: { count: 2, ev: 2, data: [{ a: "dv" }, { a: "dv" }], bev: 1, built: [r("dv"), r("dv")] },
    pd: { count: 2, ev: 2, data: [r("dv"), r("dv")], bev: 0 }
  },
  "survey.setValue a shorter value, after the objects are built": {
    md: { count: 2, ev: 3, data: [r("1"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 3, data: [r("1"), r("dv")], bev: 0 }
  },
  "survey.setValue [], after the objects are built": {
    md: { count: 2, ev: 2, data: [r("dv"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 2, data: [r("dv"), r("dv")], bev: 0 }
  },
  "question.value = a shorter value, right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 1, built: [r("1"), r("dv")] },
    pd: { count: 2, ev: 2, data: [r("1"), r("dv")], bev: 0 }
  },
  "question.value = [], right after the survey is created": {
    md: { count: 2, ev: 0, data: [{ a: "dv" }, { a: "dv" }], bev: 1, built: [r("dv"), r("dv")] },
    pd: { count: 2, ev: 0, data: [r("dv"), r("dv")], bev: 0 }
  },
  "question.value = a shorter value, after the objects are built": {
    md: { count: 2, ev: 2, data: [r("1"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 2, data: [r("1"), r("dv")], bev: 0 }
  },
  "question.value = [], after the objects are built": {
    md: { count: 2, ev: 0, data: [r("dv"), r("dv")], bev: 0 },
    pd: { count: 2, ev: 0, data: [r("dv"), r("dv")], bev: 0 }
  }
};

const hiddenPaddingPins: IPins = {
  "survey.data = a shorter value": {
    md: { count: 2, ev: 1, data: [{ a: "y" }, { s: "sd" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "y" }, { s: "sd" }], bev: 0 }
  },
  "survey.data = []": {
    md: { count: 2, ev: 1, data: [{ s: "sd" }, { s: "sd" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ s: "sd" }, { s: "sd" }], bev: 0 }
  },
  "question.value = a shorter value": {
    md: { count: 2, ev: 1, data: [{ a: "y" }, { s: "sd" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "y" }, { s: "sd" }], bev: 0 }
  },
  "question.value = []": {
    md: { count: 2, ev: 0, data: [{ s: "sd" }, { s: "sd" }], bev: 0 },
    pd: { count: 2, ev: 0, data: [{ s: "sd" }, { s: "sd" }], bev: 0 }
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
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.data = a shorter value, right after the survey is created": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.data = undefined, right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.setValue [], right after the survey is created": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "survey.setValue a shorter value, right after the survey is created": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "survey.setValue undefined, right after the survey is created": {
    md: { count: 2, ev: 2, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 2, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.mergeData [], right after the survey is created": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.mergeData a shorter value, right after the survey is created": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.mergeData undefined, right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.value = [], right after the survey is created": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "question.value = a shorter value, right after the survey is created": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "question.value = undefined, right after the survey is created": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.data = [], after the objects are built": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.data = undefined, after the objects are built": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.setValue [], after the objects are built": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "survey.setValue a shorter value, after the objects are built": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "survey.setValue undefined, after the objects are built": {
    md: { count: 2, ev: 2, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 2, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.mergeData [], after the objects are built": {
    md: { count: 0, ev: 0, data: [], bev: 0 },
    pd: { count: 0, ev: 0, data: [], bev: 0 }
  },
  "survey.mergeData a shorter value, after the objects are built": {
    md: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 0, data: [{ a: "1" }], bev: 0 }
  },
  "survey.mergeData undefined, after the objects are built": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.value = [], after the objects are built": {
    md: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] },
    pd: { count: 0, ev: 1, data: undefined, bev: 0, shown: [] }
  },
  "question.value = a shorter value, after the objects are built": {
    md: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 },
    pd: { count: 1, ev: 1, data: [{ a: "1" }], bev: 0 }
  },
  "question.value = undefined, after the objects are built": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  }
};

const staticClearPins: IPins = {
  "survey.clear() after an answer": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.clearValue() after an answer": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.clear() built, nothing answered": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.clearValue() built, nothing answered": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "survey.clear() nothing built": {
    md: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  },
  "question.clearValue() nothing built": {
    md: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 },
    pd: { count: 2, ev: 0, data: [{ a: "ad" }, { a: "ad" }], bev: 0 }
  }
};

const staticDefaultRecordPins: IPins = {
  "survey.data = a shorter value, right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 }
  },
  "survey.data = [], right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "dv" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "survey.data = a shorter value, after the objects are built": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 }
  },
  "survey.data = [], after the objects are built": {
    md: { count: 2, ev: 1, data: [{ a: "dv" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "survey.setValue a shorter value, right after the survey is created": {
    md: { count: 2, ev: 2, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 2, data: [{ a: "1" }, { a: "dv" }], bev: 0 }
  },
  "survey.setValue [], right after the survey is created": {
    md: { count: 2, ev: 2, data: [{ a: "dv" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 2, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "survey.setValue a shorter value, after the objects are built": {
    md: { count: 2, ev: 2, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 2, data: [{ a: "1" }, { a: "dv" }], bev: 0 }
  },
  "survey.setValue [], after the objects are built": {
    md: { count: 2, ev: 2, data: [{ a: "dv" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 2, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "question.value = a shorter value, right after the survey is created": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 }
  },
  "question.value = [], right after the survey is created": {
    md: { count: 2, ev: 0, data: [{ a: "dv" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 0, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  },
  "question.value = a shorter value, after the objects are built": {
    md: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ a: "1" }, { a: "dv" }], bev: 0 }
  },
  "question.value = [], after the objects are built": {
    md: { count: 2, ev: 0, data: [{ a: "dv" }, { a: "dv" }], bev: 0 },
    pd: { count: 2, ev: 0, data: [{ a: "dv" }, { a: "dv" }], bev: 0 }
  }
};

/* The template a only: no computed field, so a built row writes nothing back; the static default alone makes a padded
   record hold something, so an absent value stores it. */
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
    pd: { count: 1, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "question.value =, right after the survey is created": {
    md: { count: 1, ev: 1, data: [{ e: "se" }], bev: 1, built: [{ e: "se", x: "xv" }] },
    pd: { count: 1, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "survey.data =, after the objects are built": {
    md: { count: 1, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 },
    pd: { count: 1, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "question.value =, after the objects are built": {
    md: { count: 1, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 },
    pd: { count: 1, ev: 1, data: [{ e: "se", x: "xv" }], bev: 0 }
  },
  "the count raised to 3": {
    md: { count: 3, ev: 1, data: [{ e: "se", x: "xv" }, r("ad"), r("ad")], bev: 0 },
    pd: { count: 3, ev: 1, data: [{ e: "se", x: "xv" }, r("ad"), r("ad")], bev: 0 }
  },
  "addRow / addPanel": {
    md: { count: 2, ev: 1, data: [{ e: "se", x: "xv" }, r("ad")], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ e: "se", x: "xv" }, r("ad")], bev: 0 }
  }
};

const clearHiddenPins: IPins = {
  "after an answer": {
    md: { count: 2, ev: 1, data: [{ s: "sd" }, { s: "sd" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ s: "sd" }, { s: "sd" }], bev: 0 }
  },
  "built, nothing answered": {
    md: { count: 2, ev: 1, data: [{ s: "sd" }, { s: "sd" }], bev: 0 },
    pd: { count: 2, ev: 1, data: [{ s: "sd" }, { s: "sd" }], bev: 0 }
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
  // A composite stores "c|o" as { c, o }; its inner o has a static default. The appended record's o stays as assigned.
  kinds.forEach(kind => {
    ["survey.data =", "question.value ="].forEach(path => {
      test("a record appended by an assignment keeps the value of a composite with an inner default, " + path + " [" + kind + "]", () => {
        ComponentCollection.Instance.add({ name: "pinnedpair", elementsJSON: [{ type: "text", name: "c" }, { type: "text", name: "o", defaultValue: "100" }],
          valueToQuestion: (v: any): any => !!v ? (v.c || "") + "|" + (v.o || "") : "",
          valueFromQuestion: (v: any): any => typeof v === "string" || v === undefined ? { c: (v || "").split("|")[0], o: (v || "").split("|")[1] } : v });
        try {
          const json = kind === "pd" ? { type: "paneldynamic", name: "q", minPanelCount: 1, templateElements: [{ type: "pinnedpair", name: "p" }] } :
            { type: "matrixdynamic", name: "q", minRowCount: 1, columns: [{ name: "p", cellType: "pinnedpair" }] };
          const kit = kitOf(kind, new SurveyModel({ elements: [json] }));
          build(kit);
          paths[path](kit, [{ p: "a|15" }, { p: "b|15" }]);
          expect(dataOf(kit), "#1: stored").toStrictEqual([{ p: "a|15" }, { p: "b|15" }]);
          expect(objects(kit).map((obj: any) => inObject(kit, obj, "p").value), "#2: shown").toStrictEqual(["a|15", "b|15"]);
        } finally {
          ComponentCollection.Instance.remove("pinnedpair");
        }
      });
    });
  });
  // An inner matrix with defaultRowValue in the template / the detail panel (Bug#8819).
  const innerPins: { [rec: string]: { md: any, pd: any } } = {
    // The matrix stores the inner records when the detail panel is first shown; the Dynamic Panel when it is created.
    "created": {
      md: { created: [{}], built: [{}], shown: [{ im: [{ c1: "dr" }] }] },
      pd: { created: [{ im: [{ c1: "dr" }] }], built: [{ im: [{ c1: "dr" }] }], shown: [{ im: [{ c1: "dr" }] }] }
    },
    "stored": {
      md: { created: [{ a: "1" }], built: [{ a: "1" }], shown: [{ a: "1", im: [{ c1: "dr" }] }] },
      pd: { created: [{ a: "1", im: [{ c1: "dr" }] }], built: [{ a: "1", im: [{ c1: "dr" }] }], shown: [{ a: "1", im: [{ c1: "dr" }] }] }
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
        expect(dataOf(kit), "#2: survey.data once the objects are built").toStrictEqual(pin.built);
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
    pd: { isEmpty: true, hasErrors: true }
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
    md: { count: 2, shown: [r("h1"), r("h2")] },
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

describe("records count, padding and assignment: one rule for both types", () => {
  const dataRows = (q: any): Array<any> => q.renderedTable.rows.filter((r: any) => !!r.row && !r.isDetailRow && !r.isErrorsRow).map((r: any) => r.row);
  // Three built objects with an open detail panel (matrix), errors and a hidden choice's answer on the first one.
  const keptKit = (kind: Kind): IKit => {
    const inner = [{ type: "text", name: "a" }, { type: "text", name: "req", isRequired: true }, { type: "text", name: "f" },
      { type: "checkbox", name: "c", choices: ["a", { value: "h", visibleIf: "{" + (kind === "pd" ? "panel" : "row") + ".f} = 1" }] }];
    const extra = kind === "md" ? { detailPanelMode: "underRow", detailElements: [{ type: "text", name: "d" }] } : {};
    const kit = kitOf(kind, new SurveyModel({ elements: [ownerJson(kind, Object.assign(opts(kind, { count: 3 }), extra), inner)] }));
    kit.survey.data = { q: [{ a: "1", f: 1, c: ["a", "h"] }, { a: "2" }, { a: "3" }] };
    build(kit);
    return kit;
  };
  kinds.forEach(kind => {
    [1, 5].forEach(len => {
      ["question.value =", "survey.data ="].forEach(path => {
        test("an assignment of " + len + " records to three objects keeps the objects at the shared indexes, " + path + " [" + kind + "]", () => {
          const kit = keptKit(kind);
          const before = [].concat(objects(kit));
          if (kind === "md") { before[0].showDetailPanel(); kit.q.renderedTable; }
          kit.q.hasErrors(true);
          expect(inObject(kit, before[0], "req").errors.length, "#1: errors before").toBe(1);
          inObject(kit, before[0], "f").value = 2;
          const records = [{ a: "n1", f: 2, c: ["a"] }, { a: "n2" }, { a: "n3" }, { a: "n4" }, { a: "n5" }].slice(0, len);
          paths[path](kit, records);
          const after = objects(kit);
          expect(after.length, "#2: the count").toBe(len);
          expect(before.slice(0, len).map((obj, i) => after[i] === obj), "#3: the same objects").toStrictEqual(before.slice(0, len).map(() => true));
          expect(shownOf(kit, ["a"]), "#4: shown").toStrictEqual(records.map(rec => ({ a: rec.a })));
          expect(inObject(kit, after[0], "req").errors.length, "#5: the errors stay").toBe(1);
          inObject(kit, after[0], "f").value = 1;
          expect(plain(inObject(kit, after[0], "c").value), "#6: the hidden choice's answer comes back").toStrictEqual(["a", "h"]);
          if (kind === "md") {
            expect(after[0].isDetailPanelShowing, "#7: the detail panel stays open").toBe(true);
            expect(dataRows(kit.q), "#8: the rendered table shows the rows").toStrictEqual(after);
          }
        });
      });
    });
  });
  // The count changes from removeRow / removePanel, a raised minimum and the count set from code; clear() restores the JSON count.
  kinds.forEach(kind => {
    ["survey.clear()", "clearValue()"].forEach(call => {
      [["a removal", (kit: IKit) => { if (kit.kind === "pd") kit.q.removePanel(0); else kit.q.removeRow(0); }],
        ["the minimum raised to 4", (kit: IKit) => { kit.q[kit.kind === "pd" ? "minPanelCount" : "minRowCount"] = 4; kit.q[kit.kind === "pd" ? "minPanelCount" : "minRowCount"] = 0; }],
        ["the count set to 5 from code", (kit: IKit) => setCount(kit, 5)]].forEach(([change, run]: [string, (kit: IKit) => void]) => {
        test("the count 3, then " + change + ", then " + call + " gives the JSON count with defaults, stored [" + kind + "]", () => {
          const kit = create(kind, { count: 3 });
          build(kit);
          inObject(kit, objects(kit)[0], "a").value = "1";
          run(kit);
          if (call === "survey.clear()") kit.survey.clear(); else kit.q.clearValue();
          expect(kit.q[countName(kit)], "#1: the count").toBe(3);
          expect(dataOf(kit), "#2: stored").toStrictEqual([r("ad"), r("ad"), r("ad")]);
          expect(shownOf(kit), "#3: shown").toStrictEqual([r("ad"), r("ad"), r("ad")]);
        });
      });
    });
  });
  kinds.forEach(kind => {
    test("a required owner loaded with a record that holds only an inner records question's empty record fails required [" + kind + "]", () => {
      const inner = { type: "matrixdynamic", name: "z", rowCount: 0, columns: [{ name: "c1", cellType: "text" }] };
      const json = kind === "pd" ? { type: "paneldynamic", name: "q", isRequired: true, templateElements: [inner] } :
        { type: "matrixdynamic", name: "q", isRequired: true, rowCount: 0, detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], detailElements: [inner] };
      const kit = kitOf(kind, new SurveyModel({ elements: [json] }));
      kit.survey.data = { q: [{ z: [{}] }] };
      expect(kit.q.isEmpty(), "#1: isEmpty").toBe(true);
      expect(kit.q.hasErrors(false), "#2: required").toBe(true);
    });
  });
  // The authored count below the minimum: the minimum's created records, at the load and after clear().
  kinds.forEach(kind => {
    ["at the load", "after survey.clear()", "after clearValue()"].forEach(when => {
      test("the count 1 and the minimum 2, " + when + " [" + kind + "]", () => {
        const kit = create(kind, { count: 1, min: 2 });
        build(kit);
        if (when !== "at the load") {
          inObject(kit, objects(kit)[0], "a").value = "1";
          if (when === "after survey.clear()") kit.survey.clear(); else kit.q.clearValue();
        }
        expect(kit.q[countName(kit)], "#1: the count").toBe(2);
        expect(dataOf(kit), "#2: stored").toStrictEqual([r("ad"), r("ad")]);
        expect(shownOf(kit), "#3: shown").toStrictEqual([r("ad"), r("ad")]);
      });
    });
  });
  // A created record that holds nothing: a template with no default and no computed field.
  const nothingPins: { [flow: string]: any } = {
    "the count 2 at the first build": [{}, {}],
    "the count raised to 3": [{}, {}, {}],
    "an add": [{}, {}, {}],
    "[] with the minimum 2": undefined
  };
  kinds.forEach(kind => {
    Object.keys(nothingPins).forEach(flow => {
      test("a created record that holds nothing, " + flow + " [" + kind + "]", () => {
        const kit = create(kind, flow === "[] with the minimum 2" ? { count: 2, min: 2 } : { count: 2 }, [{ type: "text", name: "t" }]);
        build(kit);
        if (flow === "the count raised to 3") setCount(kit, 3);
        if (flow === "an add") add(kit);
        if (flow === "[] with the minimum 2") kit.q.value = [];
        expect(objects(kit).length, "#1: the objects").toBe(flow === "[] with the minimum 2" ? 2 : nothingPins[flow].length);
        expect(dataOf(kit), "#2: stored").toStrictEqual(nothingPins[flow]);
      });
    });
  });
  kinds.forEach(kind => {
    test("the count expression wins over a shorter assigned value, and pads it [" + kind + "]", () => {
      const kit = create(kind, { [kind === "pd" ? "panelCountExpression" : "rowCountExpression"]: "2" });
      build(kit);
      kit.q.value = [{ a: "1" }];
      expect(kit.q[countName(kit)], "#1: the count").toBe(2);
      expect(dataOf(kit), "#2: stored").toStrictEqual([r("1"), r("ad")]);
    });
  });
  /* Under a view the count and the stored records are the same as without one. A record without an object does not
     compute a defaultValueExpression (only the object does): the template leaves it out. */
  const viewFlows: { [flow: string]: (kit: IKit) => void } = {
    "[]": kit => { kit.q.value = []; },
    "a shorter value under the minimum": kit => { kit.q.value = [{ a: "1" }]; },
    "survey.clear()": kit => { kit.survey.clear(); }
  };
  kinds.forEach(kind => {
    Object.keys(viewFlows).forEach(flow => {
      test("pageSize 1: " + flow + " gives the count and the records it gives without a view [" + kind + "]", () => {
        const result = (pageSize: number): any => {
          const kit = create(kind, Object.assign({ count: 2, min: flow === "a shorter value under the minimum" ? 2 : 0 }, pageSize > 0 ? { pageSize } : {}),
            [elements[0], elements[2]]);
          build(kit);
          inObject(kit, objects(kit)[0], "a").value = "z";
          viewFlows[flow](kit);
          return { count: kit.q[countName(kit)], stored: dataOf(kit) };
        };
        expect(result(1)).toStrictEqual(result(0));
      });
    });
  });
  /* An invisible clear leaves no value; only an explicit clear restores the authored count. An expression question
     of a hidden owner computes its value again after an onHidden clear and stores it: not a padded record. */
  kinds.forEach(kind => {
    ["onHidden", "onComplete"].forEach(mode => {
      test("clearInvisibleValues " + mode + ": a hidden owner leaves no value [" + kind + "]", () => {
        const survey = new SurveyModel({ clearInvisibleValues: mode, elements: [{ type: "text", name: "t" },
          Object.assign(ownerJson(kind, opts(kind, { count: 2 }), elements.slice(0, 2)), { visibleIf: "{t} <> 1" })] });
        const kit = kitOf(kind, survey);
        build(kit);
        inObject(kit, objects(kit)[0], "a").value = "z";
        survey.setValue("t", 1);
        if (mode === "onComplete") survey.doComplete();
        expect(dataOf(kit), "stored").toBeUndefined();
      });
    });
  });
  kinds.forEach(kind => {
    ["survey.data = null", "survey.setData(null)"].forEach(call => {
      test(call + " is an absent value, as survey.data = {} [" + kind + "]", () => {
        const kit = create(kind, { count: 2 });
        build(kit);
        inObject(kit, objects(kit)[0], "a").value = "z";
        if (call === "survey.data = null") kit.survey.data = null; else kit.survey.setData(null);
        expect(objects(kit).length, "#1: the authored count").toBe(2);
        expect(dataOf(kit), "#2: the padded records hold their defaults and computed fields").toStrictEqual([r("ad"), r("ad")]);
      });
    });
  });
  // A question that is never loaded has the type's default count as its authored count.
  kinds.forEach(kind => {
    test("a question created in code: clear() gives the type's default count [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "t" }] });
      const q: any = kind === "pd" ? new QuestionPanelDynamicModel("q") : new QuestionMatrixDynamicModel("q");
      if (kind === "pd") q.template.addNewQuestion("text", "a").defaultValue = "ad"; else q.addColumn("a").defaultValue = "ad";
      survey.pages[0].addElement(q);
      setCount(<any>{ kind, q }, 3);
      const kit = kitOf(kind, survey);
      build(kit);
      inObject(kit, objects(kit)[0], "a").value = "1";
      survey.clear();
      const count = kind === "pd" ? 0 : 2;
      expect(kit.q[countName(kit)], "#1: the count").toBe(count);
      expect(dataOf(kit), "#2: stored").toStrictEqual(count > 0 ? [{ a: "ad" }, { a: "ad" }] : undefined);
    });
  });
  // e's onQuestionCreated assigns once while one object is added; the result is the assignment's, as outside an add.
  const addAssignments: { [name: string]: (kit: IKit) => void } = {
    "question.value = [h1]": kit => { kit.q.value = [{ a: "h1" }]; },
    "question.value = []": kit => { kit.q.value = []; },
    "survey.setValue [h1, h2]": kit => { kit.survey.setValue("q", [{ a: "h1" }, { a: "h2" }]); },
    "survey.clear()": kit => { kit.survey.clear(); }
  };
  kinds.forEach(kind => {
    Object.keys(addAssignments).forEach(name => {
      test("a handler's " + name + " during an add gives what it gives outside the add [" + kind + "]", () => {
        const result = (isDuringAdd: boolean): any => {
          const kit = create(kind, { count: 1 });
          kit.survey.data = { q: [{ a: "1" }] };
          build(kit);
          let isActive = isDuringAdd;
          kit.survey.onQuestionCreated.add((_, o) => {
            if (!isActive || o.question.name !== "e") return;
            isActive = false;
            addAssignments[name](kit);
          });
          if (isDuringAdd) add(kit); else addAssignments[name](kit);
          return { count: kit.q[countName(kit)], stored: dataOf(kit), shown: shownOf(kit) };
        };
        expect(result(true)).toStrictEqual(result(false));
      });
    });
  });
  /* The rows a shorter value removes leave visibleRows and the rendered table too, also when the rows that stay already
     match the count. A hidden row makes visibleRows a list of its own, not the built rows. */
  ["question.value =", "survey.data ="].forEach(path => {
    test("a shorter value with a hidden row: visibleRows and the rendered table hold only the rows that stay, " + path + " [md]", () => {
      const kit = kitOf("md", new SurveyModel({ elements: [ownerJson("md", { rowCount: 3, rowsVisibleIf: "{row.a} <> 'h'" }, [{ type: "text", name: "a" }])] }));
      kit.survey.data = { q: [{ a: "1" }, { a: "h" }, { a: "3" }] };
      build(kit);
      expect(kit.q.visibleRows.length, "#1: the visible rows before").toBe(2);
      paths[path](kit, [{ a: "1" }, { a: "h" }]);
      const positions = (rows: Array<any>): Array<number> => rows.map(row => kit.q.allRows.indexOf(row));
      expect(kit.q.rowCount, "#2: the count").toBe(2);
      expect(positions(kit.q.visibleRows), "#3: visibleRows").toStrictEqual([0]);
      expect(positions(dataRows(kit.q)), "#4: the rendered table").toStrictEqual([0]);
    });
  });
  // The panels a shorter value removes go before the count follows it: the Add button and the count callback follow too.
  ["question.value =", "survey.data ="].forEach(path => {
    test("a shorter value at maxPanelCount: the Add button shows and the count callback fires, " + path + " [pd]", () => {
      const kit = create("pd", { count: 3, maxPanelCount: 3 });
      kit.survey.data = { q: [{ a: "1" }, { a: "2" }, { a: "3" }] };
      build(kit);
      const addBtn = kit.q.footerToolbar.getActionById("sv-pd-add-btn");
      expect(addBtn.visible, "#1: Add at the maximum").toBe(false);
      let calls = 0;
      kit.q.panelCountChangedCallback = () => { calls++; };
      paths[path](kit, [{ a: "1" }]);
      expect(kit.q.panelCount, "#2: the count").toBe(1);
      expect(kit.q.canAddPanel, "#3: canAddPanel").toBe(true);
      expect(addBtn.visible, "#4: Add").toBe(true);
      expect(calls, "#5: panelCountChangedCallback").toBe(1);
    });
  });
  // The authored count above the maximum: the maximum, at the load and after a clear.
  kinds.forEach(kind => {
    ["at the load", "after survey.clear()", "after clearValue()", "the maximum lowered from code, then survey.clear()"].forEach(when => {
      test("the count 4 and the maximum 2, " + when + " [" + kind + "]", () => {
        const maxName = kind === "pd" ? "maxPanelCount" : "maxRowCount";
        const isFromCode = when.indexOf("from code") > -1;
        const kit = create(kind, { count: 4, [maxName]: isFromCode ? 10 : 2 });
        build(kit);
        if (isFromCode) kit.q[maxName] = 2;
        if (when !== "at the load") {
          inObject(kit, objects(kit)[0], "a").value = "1";
          if (when === "after clearValue()") kit.q.clearValue(); else kit.survey.clear();
        }
        expect(kit.q[countName(kit)], "#1: the count").toBe(2);
        expect(objects(kit).length, "#2: the objects").toBe(2);
        expect(dataOf(kit), "#3: stored").toStrictEqual([r("ad"), r("ad")]);
      });
    });
  });
  /* A handler of a row the page rebuild for a hidden record creates assigns a shorter value: the rows are built again for
     it, and the row the rebuild kept for a record that stays on the page stays alive. */
  test("pageSize 2: a value a handler assigns while a hidden record rebuilds the page leaves the kept row alive [md]", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "hide" },
      ownerJson("md", { pageSize: 2, rowsVisibleIf: "{row.a} <> {hide}" }, [{ type: "text", name: "a" }])] });
    const kit = kitOf("md", survey);
    survey.data = { hide: "x", q: [{ a: "1" }, { a: "2" }, { a: "3" }, { a: "4" }] };
    build(kit);
    const kept = kit.q.visibleRows[1];
    let isActive = true;
    survey.onQuestionCreated.add(() => {
      if (!isActive) return;
      isActive = false;
      kit.q.value = [{ a: "1" }, { a: "2" }];
    });
    survey.setValue("hide", "1");
    expect(isActive, "#1: the handler ran").toBe(false);
    expect(kit.q.visibleRows.length, "#2: the rows").toBe(1);
    expect(kit.q.visibleRows[0] === kept, "#3: the kept row").toBe(true);
    expect(kept.cells[0].question.isDisposed, "#4: the kept row is alive").toBe(false);
    expect(shownOf(kit, ["a"]), "#5: shown").toStrictEqual([{ a: "2" }]);
  });
  // A data load brings the count expression's inputs with the records: the expression applies once the load runs its conditions.
  kinds.forEach(kind => {
    test("a data load assigns the records and the count expression's inputs together: the expression applies after the load [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "n", defaultValue: 2 },
        ownerJson(kind, { [kind === "pd" ? "panelCountExpression" : "rowCountExpression"]: "{n}" }, [{ type: "text", name: "a" }])] });
      const kit = kitOf(kind, survey);
      build(kit);
      const records = (len: number): Array<any> => ["1", "2", "3", "4"].slice(0, len).map(a => ({ a }));
      survey.data = { n: 3, q: records(3) };
      expect(kit.q[countName(kit)], "#1: survey.data, the count").toBe(3);
      expect(dataOf(kit), "#2: survey.data, stored").toStrictEqual(records(3));
      survey.mergeData({ n: 4, q: records(4) });
      expect(dataOf(kit), "#3: mergeData, stored").toStrictEqual(records(4));
      survey.data = { n: 2, q: records(3) };
      expect(kit.q[countName(kit)], "#4: the expression wins, the count").toBe(2);
      expect(dataOf(kit), "#5: the expression wins, stored").toStrictEqual(records(2));
    });
  });
  /* An absent value assigned again changes no record: the panels show created records before and after, and stay.
     survey.data runs the assignment twice (SurveyModel.setDataCore), so one load builds the panels once. */
  test("an absent value assigned again keeps the panels that show created records [pd]", () => {
    const kit = create("pd", { count: 2 }, [{ type: "text", name: "a" }]);
    build(kit);
    kit.survey.data = null;
    const panels = kit.q.panels.slice();
    kit.survey.data = null;
    expect(kit.q.panels.length, "#1: the panels").toBe(2);
    expect(kit.q.panels[0] === panels[0] && kit.q.panels[1] === panels[1], "#2: the same panels").toBe(true);
    expect(panels.some((panel: any) => panel.isDisposed), "#3: none disposed").toBe(false);
  });
  /* A handler assigns a shorter value while the question writes an answer of its own: the objects past the value show
     created records, so the answers they held do not come back into the survey. */
  kinds.forEach(kind => {
    [{ type: "text", name: "e" }, { type: "text", name: "e", defaultValueExpression: "'def'" }].forEach(el => {
      test("a shorter value onValueChanged assigns during an answer: the padded record holds no old answer, " +
        (el.defaultValueExpression ? "a default expression" : "no default") + " [" + kind + "]", () => {
        const kit = create(kind, { count: 2, min: 2 }, [{ type: "text", name: "a" }, el]);
        kit.survey.data = { q: [{ a: "1" }, { a: "2" }] };
        build(kit);
        let isActive = true;
        kit.survey.onValueChanged.add((_, o) => {
          if (!isActive || o.name !== "q") return;
          isActive = false;
          kit.q.value = [{ a: "9" }];
        });
        inObject(kit, objects(kit)[1], "e").value = "typed";
        const e = el.defaultValueExpression ? { e: "def" } : {};
        expect(isActive, "#1: the handler ran").toBe(false);
        expect(dataOf(kit), "#2: stored").toStrictEqual([{ a: "9", ...e }, e]);
        expect(shownOf(kit, ["a", "e"]), "#3: shown").toStrictEqual([{ a: "9", ...e }, e]);
        inObject(kit, objects(kit)[0], "a").value = "10";
        expect(dataOf(kit), "#4: stored after the next answer").toStrictEqual([{ a: "10", ...e }, e]);
      });
    });
  });
  /* A reset builds the panels anew: onDynamicPanelAdded announces each new panel, as the first build announces its own.
     survey.clear() builds them twice (the reset, then the clear's data pass): each panel it leaves shown is announced.
     A grown count adds its panels without the event. */
  const announcedOf = (call: (kit: IKit) => void, records: Array<any> = [{ a: "1" }, { a: "2" }]): { kit: IKit, announced: Array<any> } => {
    const kit = create("pd", { count: 2 }, [{ type: "text", name: "a" }]);
    kit.survey.data = { q: records };
    build(kit);
    const announced: Array<any> = [];
    kit.survey.onDynamicPanelAdded.add((_, o) => { announced.push(o.panel); });
    call(kit);
    return { kit, announced };
  };
  const resets: { [name: string]: (kit: IKit) => void } = {
    "clearValue()": kit => kit.q.clearValue(),
    "survey.data = null": kit => { kit.survey.data = null; },
    "survey.data = {}": kit => { kit.survey.data = {}; },
    "survey.clear()": kit => kit.survey.clear()
  };
  Object.keys(resets).forEach(name => {
    test("a reset announces each panel it builds anew, " + name + " [pd]", () => {
      const { kit, announced } = announcedOf(resets[name]);
      expect(kit.q.panels.length, "#1: the panels").toBe(2);
      expect(kit.q.panels.every((panel: any) => announced.indexOf(panel) > -1), "#2: each panel shown is announced").toBe(true);
      if (name !== "survey.clear()") expect(announced.length, "#3: one event per panel").toBe(2);
    });
  });
  // The authored count above the panels shown: the reset builds more panels than it removes, and announces them all.
  [[{ a: "1" }], []].forEach(records => {
    Object.keys(resets).forEach(name => {
      test("a reset to more panels than the " + records.length + " shown announces each of them, " + name + " [pd]", () => {
        const { kit, announced } = announcedOf(resets[name], records);
        expect(kit.q.panels.length, "#1: the panels").toBe(2);
        expect(kit.q.panels.map((panel: any) => announced.indexOf(panel) > -1), "#2: each panel shown is announced").toStrictEqual([true, true]);
        if (name !== "survey.clear()") expect(announced.length, "#3: one event per panel").toBe(2);
      });
    });
  });
  const growths: { [name: string]: (kit: IKit) => void } = {
    "panelCount = 3": kit => { kit.q.panelCount = 3; },
    "a longer value": kit => { kit.q.value = [{ a: "1" }, { a: "2" }, { a: "3" }]; }
  };
  Object.keys(growths).forEach(name => {
    test("a grown count adds its panels without onDynamicPanelAdded, " + name + " [pd]", () => {
      const { kit, announced } = announcedOf(growths[name]);
      expect(kit.q.panels.length, "#1: the panels").toBe(3);
      expect(announced.length, "#2: no event").toBe(0);
    });
  });
  /* A question created in code holds the records its count or its value gives before it joins a survey. The survey gets
     them when the question is first rendered, as a question of its own; until then a merge of other keys keeps them. */
  kinds.forEach(kind => {
    const newQuestion = (): any => {
      const q: any = kind === "pd" ? new QuestionPanelDynamicModel("q") : new QuestionMatrixDynamicModel("q");
      if (kind === "pd") q.template.addNewQuestion("text", "a"); else q.addColumn("a");
      return q;
    };
    const joins: { [name: string]: { call: (q: any) => void, length: number } } = {
      "the count 5": { call: q => setCount(<any>{ kind, q }, 5), length: 5 },
      "a value": { call: q => { q.value = [{ a: "x" }]; }, length: 1 }
    };
    const json = { elements: [{ type: "text", name: "t" }] };
    Object.keys(joins).forEach(name => {
      ["", "onValueChanging"].forEach(checkErrorsMode => {
        test("a question created in code joins the current page with its records, " + name + (checkErrorsMode ? ", checkErrorsMode " + checkErrorsMode : "") + ": survey.data holds them, and mergeData of other keys keeps them [" + kind + "]", () => {
          const survey = new SurveyModel(checkErrorsMode ? { checkErrorsMode, ...json } : json);
          const q = newQuestion();
          joins[name].call(q);
          const records = plain(q.value);
          expect(records.length, "#1: the records before the survey").toBe(joins[name].length);
          const log: Array<string> = [];
          survey.onQuestionAdded.add(() => { log.push("added"); });
          survey.onValueChanging.add((_, o) => { log.push("changing " + o.question?.name); });
          survey.onValueChanged.add((_, o) => { log.push("changed " + o.question?.name); });
          survey.pages[0].addElement(q);
          const kit = kitOf(kind, survey);
          expect(dataOf(kit), "#2: survey.data").toStrictEqual(records);
          // The validation of checkErrorsMode builds the matrix's rows inside the write: they write what they hold, as in any assignment.
          if (!checkErrorsMode) expect(log, "#3: one write, after the question is added").toStrictEqual(["added", "changing q", "changed q"]);
          expect(log.slice(0, 2), "#3: the first write follows the add and names the question").toStrictEqual(["added", "changing q"]);
          survey.mergeData({ t: "1" });
          expect(q[countName(kit)], "#4: mergeData, the count").toBe(records.length);
          expect(dataOf(kit), "#5: mergeData, stored").toStrictEqual(records);
        });
      });
      test("a question created in code joins a page not rendered yet with its records, " + name + ": mergeData of other keys keeps them, and the page's rendering stores them [" + kind + "]", () => {
        const survey = new SurveyModel(json);
        const q = newQuestion();
        joins[name].call(q);
        const records = plain(q.value);
        survey.addNewPage("p2").addElement(q);
        const kit = kitOf(kind, survey);
        survey.mergeData({ t: "1" });
        expect(q[countName(kit)], "#1: mergeData, the count").toBe(records.length);
        expect(plain(q.value), "#2: mergeData, the value").toStrictEqual(records);
        survey.nextPage();
        expect(objects(kit).length, "#3: the objects").toBe(records.length);
        expect(dataOf(kit), "#4: survey.data").toStrictEqual(records);
      });
    });
    const leaves: { [name: string]: (survey: SurveyModel) => void } = {
      "survey.clear()": survey => survey.clear(),
      "survey.data =": survey => { survey.data = { t: "B" }; }
    };
    Object.keys(leaves).forEach(name => {
      test("a removed question joins again after " + name + ": the answers of the data before do not come back [" + kind + "]", () => {
        const survey = new SurveyModel(json);
        const q = newQuestion();
        survey.pages[0].addElement(q);
        q.value = [{ a: "old" }];
        survey.pages[0].removeElement(q);
        leaves[name](survey);
        survey.pages[0].addElement(q);
        const kit = kitOf(kind, survey);
        expect(JSON.stringify(survey.data), "#1: survey.data").not.toContain("old");
        expect(JSON.stringify(q.value ?? null), "#2: the value").not.toContain("old");
        expect(JSON.stringify(shownOf(kit, ["a"])), "#3: shown").not.toContain("old");
      });
    });
    test("a removed question gets a value from code and joins again: survey.data holds it [" + kind + "]", () => {
      const survey = new SurveyModel(json);
      const q = newQuestion();
      survey.pages[0].addElement(q);
      q.value = [{ a: "old" }];
      survey.pages[0].removeElement(q);
      survey.clear();
      q.value = [{ a: "new" }];
      survey.pages[0].addElement(q);
      expect(plain(survey.data), "#1").toStrictEqual({ q: [{ a: "new" }] });
    });
    test("a hidden question created in code joins under clearInvisibleValues onHidden: survey.data holds its records once it shows [" + kind + "]", () => {
      const survey = new SurveyModel({ clearInvisibleValues: "onHidden", ...json });
      const q = newQuestion();
      joins["the count 5"].call(q);
      q.visible = false;
      survey.pages[0].addElement(q);
      expect(survey.data, "#1: hidden").toStrictEqual({});
      q.visible = true;
      expect(plain(survey.data), "#2: shown").toStrictEqual({ q: [{}, {}, {}, {}, {}] });
    });
    // Shown by the container the question is in, not by a visibility of its own.
    ["panel", "nested panel"].forEach(container => {
      ["the count 5", "a value"].forEach(name => {
        test("a question created in code joins a hidden " + container + " under clearInvisibleValues onHidden, " + name + ": survey.data holds its records once the panel shows [" + kind + "]", () => {
          const inner = { type: "panel", name: "p", elements: [{ type: "text", name: "z" }] };
          const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "text", name: "t" },
            { type: "panel", name: "hidden", visible: false, elements: container === "panel" ? [{ type: "text", name: "y" }] : [inner] }] });
          const q = newQuestion();
          joins[name].call(q);
          const records = plain(q.value);
          (<any>survey.getPanelByName(container === "panel" ? "hidden" : "p")).addElement(q);
          expect(survey.data, "#1: hidden").toStrictEqual({});
          (<any>survey.getPanelByName("hidden")).visible = true;
          expect(plain(survey.data), "#2: shown").toStrictEqual({ q: records });
          survey.mergeData({ t: "1" });
          expect(plain(survey.data), "#3: mergeData").toStrictEqual({ t: "1", q: records });
        });
      });
    });
    const clears: { [name: string]: (survey: SurveyModel) => void } = {
      "survey.clearValue()": survey => survey.clearValue("q"),
      "survey.setValue(null)": survey => survey.setValue("q", null),
      "survey.setValue([])": survey => survey.setValue("q", [])
    };
    Object.keys(clears).forEach(name => {
      test("a question created in code on a page not rendered yet, " + name + ": its records are gone and the page's rendering does not store them [" + kind + "]", () => {
        const survey = new SurveyModel(json);
        const q = newQuestion();
        joins["a value"].call(q);
        survey.addNewPage("p2").addElement(q);
        const kit = kitOf(kind, survey);
        clears[name](survey);
        expect(JSON.stringify(q.value ?? null), "#1: the value").not.toContain("x");
        survey.nextPage();
        expect(JSON.stringify(survey.data), "#2: survey.data").not.toContain("x");
        expect(JSON.stringify(shownOf(kit, ["a"])), "#3: shown").not.toContain("x");
      });
    });
  });
  // The records set from code are no answer of the respondent: storing them moves no page and completes nothing.
  ["a value", "a defaultValue"].forEach(name => {
    ["a middle page", "the last page"].forEach(place => {
      ["standard", "questionPerPage"].forEach(mode => {
        test("a Multi-Select Matrix created in code with " + name + " opens on " + place + ", autoAdvanceEnabled, " + mode + ": the survey stays there, and an answer moves it", () => {
          const delay = settings.autoAdvanceDelay;
          settings.autoAdvanceDelay = 0;
          try {
            const pages: Array<any> = [{ elements: [{ type: "text", name: "t" }] }, { name: "p2", elements: [{ type: "html", name: "h" }] }];
            if (place === "a middle page") pages.push({ elements: [{ type: "text", name: "last" }] });
            const survey = new SurveyModel({ autoAdvanceEnabled: true, autoAdvanceAllowComplete: true, questionsOnPageMode: mode, pages });
            const q = new QuestionMatrixDropdownModel("q");
            q.fromJSON({ columns: [{ name: "a", cellType: "dropdown" }], choices: [1, 2], rows: ["r1"] });
            if (name === "a value") q.value = { r1: { a: 1 } }; else q.defaultValue = { r1: { a: 1 } };
            survey.getPageByName("p2").addElement(q, 0);
            survey.getPageByName("p2").removeElement(survey.getQuestionByName("h"));
            survey.performNext();
            const isOnQuestion = (): boolean => survey.state === "running" && (mode === "standard" ? survey.currentPage.name === "p2" : survey.currentSingleQuestion === q);
            expect(isOnQuestion(), "#1: the question stays open").toBe(true);
            expect(plain(survey.data), "#2: survey.data").toStrictEqual({ q: { r1: { a: 1 } } });
            q.visibleRows[0].cells[0].question.value = 2;
            expect(isOnQuestion(), "#3: an answer moves on").toBe(false);
          } finally {
            settings.autoAdvanceDelay = delay;
          }
        });
      });
    });
  });
});

describe("records assignment: the objects, the count and the survey after the value changes", () => {
  const countName = (kind: Kind): string => kind === "pd" ? "panelCount" : "rowCount";
  const minName = (kind: Kind): string => kind === "pd" ? "minPanelCount" : "minRowCount";
  const simple = (kind: Kind, extra: any = {}): any => Object.assign(kind === "pd" ?
    { type: "paneldynamic", name: "q", panelCount: 2, templateElements: [{ type: "text", name: "a" }] } :
    { type: "matrixdynamic", name: "q", rowCount: 2, columns: [{ name: "a", cellType: "text" }] }, extra);
  const build = (kind: Kind, q: any): void => { if (kind === "md") q.visibleRows; };
  const assigns: { [name: string]: (survey: SurveyModel, q: any) => void } = {
    "question.value = a shorter value": (survey, q) => { q.value = [{ a: "x" }]; },
    "question.value = []": (survey, q) => { q.value = []; },
    "question.value = null": (survey, q) => { q.value = null; },
    "survey.data = {}": (survey) => { survey.data = {}; },
    "survey.data = null": (survey) => { survey.data = null; },
    "survey.setValue undefined": (survey) => { survey.setValue("q", undefined); }
  };
  const shownPins: { [name: string]: any } = {
    "question.value = a shorter value": { data: { q: [{ a: "x" }, {}] }, shown: ["x", undefined] },
    "question.value = []": { data: {}, shown: [undefined, undefined] },
    "question.value = null": { data: {}, shown: [undefined, undefined] },
    "survey.data = {}": { data: {}, shown: [undefined, undefined] },
    "survey.data = null": { data: {}, shown: [undefined, undefined] },
    "survey.setValue undefined": { data: {}, shown: [undefined, undefined] }
  };
  const shown = (kind: Kind, q: any): Array<any> => kind === "pd" ? q.panels.map((p: any): any => p.getQuestionByName("a").value) :
    q.visibleRows.map((row: any): any => row.getQuestionByColumnName("a").value);
  kinds.forEach(kind => {
    Object.keys(assigns).forEach(name => {
      test("the objects past a shorter value under the minimum 2 show created records, " + name + " [" + kind + "]", () => {
        const survey = new SurveyModel({ elements: [simple(kind, { [minName(kind)]: 2 })] });
        const q: any = survey.getQuestionByName("q");
        build(kind, q);
        q.value = [{ a: "1" }, { a: "2" }];
        assigns[name](survey, q);
        expect(plain(survey.data), "#1 data").toEqual(shownPins[name].data);
        expect(shown(kind, q), "#2 shown").toEqual(shownPins[name].shown);
      });
    });
    test("the objects past a shorter value under a count expression show created records [" + kind + "]", () => {
      const expression = kind === "pd" ? "panelCountExpression" : "rowCountExpression";
      const survey = new SurveyModel({ elements: [{ type: "text", name: "n", defaultValue: 3 }, simple(kind, { [expression]: "{n}" })] });
      const q: any = survey.getQuestionByName("q");
      build(kind, q);
      q.value = [{ a: "1" }];
      q.value = [];
      expect(plain(survey.data.q), "#1 data").toEqual([{}, {}, {}]);
      expect(shown(kind, q), "#2 shown").toEqual([undefined, undefined, undefined]);
    });
    test("clearInvisibleValues onHidden: hiding a question whose value is longer than its count stores nothing [" + kind + "]", () => {
      const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "text", name: "other" }, simple(kind, { visibleIf: "{other} != 'h'" })] });
      const q: any = survey.getQuestionByName("q");
      build(kind, q);
      q.value = [{ a: "1" }, { a: "2" }, { a: "3" }];
      survey.setValue("other", "h");
      expect(plain(survey.data), "#1 data").toEqual({ other: "h" });
      expect(q.isEmpty(), "#2 empty").toBe(true);
    });
    test("clearValue on a question not rendered yet keeps the authored count and stores nothing [" + kind + "]", () => {
      const survey = new SurveyModel({ pages: [{ elements: [{ type: "text", name: "x" }] }, { elements: [simple(kind)] }] });
      const q: any = survey.getQuestionByName("q");
      q.value = [{ a: "1" }, { a: "2" }, { a: "3" }];
      q.clearValue();
      expect(q[countName(kind)], "#1 count").toBe(2);
      expect(plain(survey.data), "#2 data").toEqual({});
    });
    test("design mode: a default value grows the authored count and never lowers it [" + kind + "]", () => {
      const survey = new SurveyModel();
      survey.setDesignMode(true);
      survey.fromJSON({ elements: [simple(kind, { [countName(kind)]: 3 })] });
      const q: any = survey.getQuestionByName("q");
      q.defaultValue = [{ a: "1" }];
      expect(q.toJSON()[countName(kind)], "#1 a shorter default").toBe(3);
      q.defaultValue = undefined;
      expect(q.toJSON()[countName(kind)], "#2 no default").toBe(3);
    });
    test("a question added to a survey reads its comment from the survey data [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "x" }] });
      survey.data = { "q-Comment": "hi" };
      const q: any = kind === "pd" ? new QuestionPanelDynamicModel("q") : new QuestionMatrixDynamicModel("q");
      q.showCommentArea = true;
      survey.pages[0].addElement(q);
      expect(q.comment).toBe("hi");
    });
    test("a changed valueName shows the survey's value under the new name [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [simple(kind)] });
      const q: any = survey.getQuestionByName("q");
      q.value = [{ a: "1" }];
      q.valueName = "other";
      expect(q.isEmpty(), "#1 the survey holds nothing under other").toBe(true);
      expect(plain(survey.data), "#2 data").toEqual({ q: [{ a: "1" }] });
    });
    test("fromJSON without the count at runtime keeps the authored count that clearValue restores [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [simple(kind, { [countName(kind)]: 3 })] });
      const q: any = survey.getQuestionByName("q");
      build(kind, q);
      kind === "pd" ? q.removePanel(0) : q.removeRow(0);
      q.fromJSON({ title: "t" });
      expect(q[countName(kind)], "#1 the live count").toBe(2);
      q.clearValue();
      expect(q[countName(kind)], "#2 the authored count").toBe(3);
    });
  });
});

describe("records: survey data that does not name the question", () => {
  const simple = (kind: Kind): any => kind === "pd" ?
    { type: "paneldynamic", name: "q", panelCount: 2, templateElements: [{ type: "text", name: "a" }] } :
    { type: "matrixdynamic", name: "q", rowCount: 2, columns: [{ name: "a", cellType: "text" }] };
  const twoPages = (kind: Kind): any => ({ pages: [{ elements: [{ type: "text", name: "name" }] }, { elements: [simple(kind)] }] });
  const showSecondPage = (survey: SurveyModel): any => {
    survey.nextPage();
    const q: any = survey.getQuestionByName("q");
    q.onFirstRendering();
    if (q.getType() === "matrixdynamic") q.visibleRows;
    return q;
  };
  kinds.forEach(kind => {
    test("mergeData of another key leaves a question on a later page as survey.setValue of that key does [" + kind + "]", () => {
      const merged = new SurveyModel(twoPages(kind));
      merged.mergeData({ name: "x" });
      const q: any = merged.getQuestionByName("q");
      expect(q[kind === "pd" ? "panelCount" : "rowCount"], "#1 the authored count").toBe(2);
      const set = new SurveyModel(twoPages(kind));
      set.setValue("name", "x");
      showSecondPage(set);
      showSecondPage(merged);
      expect(plain(merged.data), "#2 data, as setValue gives").toEqual(plain(set.data));
      expect(plain(merged.data.q), "#3 the authored records").toEqual([{}, {}]);
    });
    test("mergeData of another key leaves a question whose rows were read before its page is shown [" + kind + "]", () => {
      const survey = new SurveyModel(twoPages(kind));
      const q: any = survey.getQuestionByName("q");
      if (kind === "md") q.visibleRows;
      survey.mergeData({ name: "x" });
      expect(q[kind === "pd" ? "panelCount" : "rowCount"], "#1 the authored count").toBe(2);
      expect(plain(survey.data), "#2 data").toEqual({ name: "x" });
    });
    const innerJson = (inner: Kind): any => inner === "pd" ?
      { type: "paneldynamic", name: "i", panelCount: 1, templateElements: [{ type: "text", name: "x" }] } :
      { type: "matrixdynamic", name: "i", rowCount: 2, columns: [{ name: "x", cellType: "text" }] };
    test("survey.data with a record that leaves out an inner records question is stored as loaded, without onValueChanged [" + kind + " in pd]", () => {
      const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "o",
        templateElements: [{ type: "text", name: "t" }, innerJson(kind)] }] });
      const changed: Array<string> = [];
      survey.onValueChanged.add((_, options) => { changed.push(options.name); });
      const data = { o: [{ t: "1" }, { t: "2", i: [{ x: "a" }] }] };
      survey.data = JSON.parse(JSON.stringify(data));
      expect(changed, "#1 no onValueChanged during the load").toEqual([]);
      expect(plain(survey.data), "#2 the data as loaded").toEqual(data);
    });
  });
});

describe("records: an object created during the survey's data pass, under clearInvisibleValues onHidden", () => {
  // h has a default and shows only when its object's a is "x": a created record leaves it out.
  const answered = (kind: Kind, o: any): IKit => {
    const kit = hiddenKit(kind, o);
    build(kit);
    inObject(kit, objects(kit)[0], "a").value = "x";
    return kit;
  };
  const calls: { [name: string]: (survey: SurveyModel) => void } = {
    "survey.data = null": survey => { survey.data = null; },
    "survey.data = {}": survey => { survey.data = {}; },
    "survey.data of another key": survey => { survey.data = { other: 1 }; },
    "survey.mergeData of an undefined value": survey => { survey.mergeData({ q: undefined }); },
    "survey.clear()": survey => { survey.clear(); }
  };
  kinds.forEach(kind => {
    Object.keys(calls).forEach(name => {
      test(name + " after an answer: the created records leave out the default their own condition hides [" + kind + "]", () => {
        const kit = answered(kind, { count: 2 });
        const values: Array<any> = [];
        kit.survey.onValueChanged.add((_, options) => { if (options.name === "q") values.push(plain(options.value)); });
        calls[name](kit.survey);
        expect(dataOf(kit), "#1 the stored records").toStrictEqual([{ s: "sd" }, { s: "sd" }]);
        expect(values, "#2 onValueChanged reports the stored records once").toStrictEqual([[{ s: "sd" }, { s: "sd" }]]);
      });
    });
    test("survey.data = { q: [] } after an answer: the minimum's created record leaves out the hidden default [" + kind + "]", () => {
      const kit = answered(kind, { count: 2, min: 1 });
      kit.survey.data = { q: [] };
      expect(dataOf(kit)).toStrictEqual([{ s: "sd" }]);
    });
    test("survey.data with a shorter value after a longer one: the minimum's created record leaves out the hidden default [" + kind + "]", () => {
      const kit = hiddenKit(kind, { count: 1, min: 2 });
      build(kit);
      kit.survey.data = { q: [{ a: "x" }, { a: "x" }] };
      kit.survey.data = { q: [{ a: "y" }] };
      expect(dataOf(kit)).toStrictEqual([{ a: "y" }, { s: "sd" }]);
    });
  });
});
