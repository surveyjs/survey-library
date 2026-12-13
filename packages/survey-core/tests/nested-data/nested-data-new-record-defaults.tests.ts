import { describe, expect, test } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { ArrayDataSource } from "../../src/data-source/data-sources";
import "../../src/question_text";

/* One template for every type: a column or question "a" without a default, "s" with a static default, "e" with a
   defaultValueExpression, and the detail part - "d" with a static default and "n" inside a nesting panel (box).
   The Dynamic Matrix and the fixed matrix take "a", "s", "e" as columns and "d", "n" as their detail panel; the
   Dynamic Panel takes all five as its template. */
const detailElements = [{ type: "text", name: "d", defaultValue: "dd" },
  { type: "panel", name: "pn", valueName: "box", elements: [{ type: "text", name: "n", defaultValue: "nd" }] }];
const columns = [{ name: "a", cellType: "text" }, { name: "s", cellType: "text", defaultValue: "sd" },
  { name: "e", cellType: "text", defaultValueExpression: "'ed'" }];
const templateElements = [{ type: "text", name: "a" }, { type: "text", name: "s", defaultValue: "sd" },
  { type: "text", name: "e", defaultValueExpression: "'ed'" }].concat(<any>detailElements);

type Kind = "md" | "fixed" | "pd";
interface IKit { survey: SurveyModel, q: any, kind: Kind, events: number, records?: () => Array<any> }
function create(kind: Kind, json: any, data?: any): IKit {
  const base: any = kind === "pd" ? { type: "paneldynamic", name: "q", templateElements: templateElements } :
    kind === "md" ? { type: "matrixdynamic", name: "q", rowCount: 0, detailPanelMode: "underRow", columns: columns, detailElements: detailElements } :
      { type: "matrixdropdown", name: "q", rows: ["r1", "r2"], detailPanelMode: "underRow", columns: columns, detailElements: detailElements };
  const el = Object.assign(base, json);
  Object.keys(el).forEach(key => { if (el[key] === undefined) delete el[key]; });
  const survey = new SurveyModel({ dataNesting: "auto", elements: [el] });
  if (data !== undefined) survey.data = { q: data };
  const kit: IKit = { survey: survey, q: survey.getQuestionByName("q"), kind: kind, events: 0 };
  survey.onValueChanged.add((_, o) => { if (o.name === "q") kit.events++; });
  return kit;
}
function render(kit: IKit): void { kit.q.onFirstRendering(); }
function items(kit: IKit): Array<any> {
  return kit.kind === "pd" ? (<QuestionPanelDynamicModel>kit.q).panels : (<QuestionMatrixDynamicModel>kit.q).visibleRows;
}
// What the built objects show: a matrix row's detail panel is opened to read it.
function values(kit: IKit): Array<any> {
  return items(kit).map((item: any) => {
    let get: (n: string) => Question;
    if (kit.kind === "pd") {
      get = (n: string) => item.getQuestionByName(n);
    } else {
      const row = <MatrixDropdownRowModelBase>item;
      row.showDetailPanel();
      get = (n: string) => row.getQuestionByColumnName(n) || <Question>row.detailPanel.getQuestionByName(n);
    }
    const res: any = {};
    ["a", "s", "e", "d", "n"].forEach(n => { const val = get(n).value; if (val !== undefined) res[n] = val; });
    return res;
  });
}
function add(kit: IKit): void { kit.events = 0; if (kit.kind === "pd") kit.q.addPanel(); else kit.q.addRow(); }
function count(kit: IKit, n: number): void { kit.events = 0; if (kit.kind === "pd") kit.q.panelCount = n; else kit.q.rowCount = n; }
function dataOf(kit: IKit): any { const data = kit.survey.data.q; return data === undefined ? undefined : JSON.parse(JSON.stringify(data)); }

// A created record: every static default under its data path, "n" under its nesting panel's key.
const statics = { s: "sd", d: "dd", box: { n: "nd" } };
// The same record once its object is built: the defaultValueExpression is computed then.
const built = { s: "sd", e: "ed", d: "dd", box: { n: "nd" } };
// What the built objects of such a record show.
const shown = { s: "sd", e: "ed", d: "dd", n: "nd" };

interface IRow {
  name: string;
  kinds: Array<Kind>;
  run: (kind: Kind) => IKit;
  // survey.data.q right after the call, then the value-changed events of the call.
  data: (kind: Kind) => any;
  events: (kind: Kind) => number;
  // survey.data.q and what the objects show after every object is built (a matrix row's detail panel opened).
  dataAfterBuild?: (kind: Kind) => any;
  shown: (kind: Kind) => Array<any>;
}
const dyn: Array<Kind> = ["md", "pd"];
const all: Array<Kind> = ["md", "fixed", "pd"];
const same = (val: any) => (): any => val;
/* A Dynamic Matrix builds its rows when they are read (visibleRows), a Dynamic Panel its panels on the first render:
   before its rows are built, a matrix's records hold the static defaults only. */
const builtOnRender = (val: any, mdVal: any) => (kind: Kind): any => kind === "pd" ? val : mdVal;
const rows: Array<IRow> = [
  { name: "add, rendered", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); add(kit); return kit; },
    data: same([built]), events: same(1), shown: same([shown]) },
  { name: "add, nothing rendered", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); add(kit); return kit; },
    data: same([built]), events: same(1), shown: same([shown]) },
  /* Under paging the record is stored first and its object built from it: the object's write of the computed
     defaultValueExpression is the second event. */
  { name: "add, paged", kinds: dyn,
    run: k => { const kit = create(k, { pageSize: 1 }, [{ a: "x" }]); render(kit); items(kit); add(kit); return kit; },
    data: same([{ a: "x", e: "ed" }, built]), events: same(2), shown: same([shown]) },
  { name: "a page move after an add", kinds: dyn,
    run: k => { const kit = create(k, { pageSize: 1 }, [{ a: "x" }]); render(kit); items(kit); add(kit); kit.q.prevPage(); kit.q.nextPage(); return kit; },
    data: same([{ a: "x", e: "ed" }, built]), events: same(2), shown: same([shown]) },
  { name: "a sort after an add", kinds: dyn,
    run: k => { const kit = create(k, { allowSort: true }, [{ a: "b" }]); render(kit); items(kit); add(kit); kit.q.sort("a", "asc"); return kit; },
    data: same([{ a: "b", e: "ed" }, built]), events: same(1), shown: same([{ a: "b", e: "ed" }, shown]) },
  { name: "count growth", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); count(kit, 2); return kit; },
    data: same([built, built]), events: same(1), shown: same([shown, shown]) },
  { name: "padding at the first render", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 2 } : { rowCount: 2 }); render(kit); return kit; },
    data: builtOnRender([built, built], [statics, statics]), events: same(0),
    dataAfterBuild: same([built, built]), shown: same([shown, shown]) },
  { name: "a stored record shorter than the count", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 2 } : { rowCount: 2 }, [{ a: "x" }]); render(kit); return kit; },
    data: builtOnRender([{ a: "x", e: "ed" }], [{ a: "x" }]), events: same(0),
    dataAfterBuild: same([{ a: "x", e: "ed" }]), shown: same([{ a: "x", e: "ed" }]) },
  { name: "minRowCount / minPanelCount raised", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); kit.events = 0; if (k === "pd") kit.q.minPanelCount = 2; else kit.q.minRowCount = 2; return kit; },
    data: same([built, built]), events: same(1), shown: same([shown, shown]) },
  { name: "defaultRowValue / defaultPanelValue, add", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0, defaultPanelValue: { a: "dr", s: "drs" } } : { defaultRowValue: { a: "dr", s: "drs" } }); render(kit); items(kit); add(kit); return kit; },
    data: same([{ a: "dr", s: "drs", e: "ed", d: "dd", box: { n: "nd" } }]),
    // The Dynamic Panel stores the built panel, then writes the default record over it.
    events: k => k === "pd" ? 2 : 1,
    shown: same([{ a: "dr", s: "drs", e: "ed", d: "dd", n: "nd" }]) },
  { name: "defaultRowValue / defaultPanelValue, count", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 1, defaultPanelValue: { a: "dr" } } : { rowCount: 1, defaultRowValue: { a: "dr" } }); render(kit); return kit; },
    data: builtOnRender([Object.assign({ a: "dr" }, built)], [Object.assign({ a: "dr" }, statics)]), events: same(0),
    dataAfterBuild: same([Object.assign({ a: "dr" }, built)]), shown: same([Object.assign({ a: "dr" }, shown)]) },
  { name: "copyDefaultValueFromLastEntry", kinds: dyn,
    run: k => { const kit = create(k, { copyDefaultValueFromLastEntry: true }, [{ a: "x", s: "other" }]); render(kit); items(kit); add(kit); return kit; },
    data: same([{ a: "x", s: "other", e: "ed" }, { a: "x", s: "other", e: "ed", d: "dd", box: { n: "nd" } }]),
    events: k => k === "pd" ? 2 : 1,
    shown: same([{ a: "x", s: "other", e: "ed" }, { a: "x", s: "other", e: "ed", d: "dd", n: "nd" }]) },
  // The question's own defaultValue: the template defaults first, then the record.
  { name: "the question's own defaultValue", kinds: all,
    run: k => { const kit = create(k, { defaultValue: k === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }, { s: "y" }] }); render(kit); return kit; },
    data: k => k === "fixed" ? { r1: Object.assign({ a: "x" }, statics) } :
      builtOnRender([Object.assign({ a: "x" }, built), Object.assign({}, built, { s: "y" })],
        [Object.assign({ a: "x" }, statics), Object.assign({}, statics, { s: "y" })])(k),
    events: same(0),
    dataAfterBuild: k => k === "fixed" ? { r1: Object.assign({ a: "x" }, built), r2: built } :
      [Object.assign({ a: "x" }, built), Object.assign({}, built, { s: "y" })],
    shown: k => [Object.assign({ a: "x" }, shown), Object.assign({}, shown, { s: k === "fixed" ? "sd" : "y" })] },
  { name: "assigned inside the added event", kinds: dyn,
    run: k => {
      const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit);
      if (k === "pd") kit.survey.onDynamicPanelAdded.add((_, o) => { o.question.value = [{ a: "p" }, { a: "q" }]; });
      else kit.survey.onMatrixRowAdded.add((_, o) => { o.question.value = [{ a: "p" }, { a: "q" }]; });
      add(kit); return kit;
    },
    data: same([{ a: "p", e: "ed" }, { a: "q", e: "ed" }]), events: same(3), shown: same([{ a: "p", e: "ed" }, { a: "q", e: "ed" }]) },
  // A record the source holds is stored: its objects take no static default, a defaultValueExpression is computed.
  { name: "a stored record without keys", kinds: all,
    run: k => { const kit = create(k, {}, k === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }]); render(kit); return kit; },
    data: k => k === "fixed" ? { r1: { a: "x" } } : builtOnRender([{ a: "x", e: "ed" }], [{ a: "x" }])(k), events: same(0),
    // A fixed row nothing is stored for is a new record.
    dataAfterBuild: k => k === "fixed" ? { r1: { a: "x", e: "ed" }, r2: built } : [{ a: "x", e: "ed" }],
    shown: k => k === "fixed" ? [{ a: "x", e: "ed" }, shown] : [{ a: "x", e: "ed" }] },
  { name: "a fixed matrix with nothing stored", kinds: ["fixed"],
    run: k => { const kit = create(k, {}); render(kit); return kit; },
    data: same(undefined), events: same(0), dataAfterBuild: same({ r1: built, r2: built }), shown: same([shown, shown]) },
  { name: "a fixed row typed into before its detail panel opens", kinds: ["fixed"],
    run: k => { const kit = create(k, {}); render(kit); items(kit)[1].getQuestionByColumnName("a").value = "typed"; return kit; },
    data: same({ r1: built, r2: Object.assign({ a: "typed" }, built) }), events: same(2),
    shown: same([shown, Object.assign({ a: "typed" }, shown)]) },
  { name: "a fixed row typed into after a value pushed from outside", kinds: ["fixed"],
    run: k => { const kit = create(k, {}); render(kit); items(kit); kit.survey.setValue("q", { r1: { a: "x" } }); items(kit)[1].getQuestionByColumnName("a").value = "typed"; return kit; },
    // The outside value cleared r2's cells; the record r2 gets on the input is created with its detail defaults.
    data: same({ r1: { a: "x", e: "ed" }, r2: { a: "typed", e: "ed", d: "dd", box: { n: "nd" } } }), events: same(4),
    shown: same([{ a: "x", e: "ed" }, { a: "typed", e: "ed", d: "dd", n: "nd" }]) },
  { name: "clearValue builds the objects again", kinds: all,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 1 } : k === "md" ? { rowCount: 1 } : {}); render(kit); items(kit); kit.events = 0; kit.q.clearValue(); return kit; },
    // A fixed row's cells stay cleared; the Dynamic Panel's rebuilt value equals the value it had: no event.
    data: k => k === "fixed" ? { r1: { e: "ed", d: "dd", box: { n: "nd" } }, r2: { e: "ed", d: "dd", box: { n: "nd" } } } : [built],
    events: k => k === "fixed" ? 2 : k === "md" ? 1 : 0,
    shown: k => k === "fixed" ? [{ e: "ed", d: "dd", n: "nd" }, { e: "ed", d: "dd", n: "nd" }] : [shown] },
  { name: "survey.clear builds the objects again", kinds: all,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 1 } : k === "md" ? { rowCount: 1 } : {}); render(kit); items(kit); kit.events = 0; kit.survey.clear(); return kit; },
    // The Dynamic Matrix drops its rows.
    data: k => k === "fixed" ? { r1: { e: "ed", d: "dd", box: { n: "nd" } }, r2: { e: "ed", d: "dd", box: { n: "nd" } } } : k === "md" ? undefined : [built],
    events: k => k === "fixed" ? 2 : k === "md" ? 0 : 1,
    shown: k => k === "fixed" ? [{ e: "ed", d: "dd", n: "nd" }, { e: "ed", d: "dd", n: "nd" }] : k === "md" ? [] : [shown] },
  // An empty array keeps the Dynamic Panel's panelCount: its panel is built as for a stored record.
  { name: "an empty array assigned", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 1 } : { rowCount: 1 }); render(kit); items(kit); kit.events = 0; kit.survey.data = { q: [] }; return kit; },
    // survey.data raises no event; the Dynamic Panel's rebuilt panel writes its computed default.
    data: k => k === "pd" ? [{ e: "ed" }] : [], events: k => k === "pd" ? 1 : 0, shown: k => k === "pd" ? [{ e: "ed" }] : [] },
  { name: "an empty array loaded", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 1 } : { rowCount: 1 }, []); render(kit); return kit; },
    data: k => k === "pd" ? [{ e: "ed" }] : [], events: same(0), shown: k => k === "pd" ? [{ e: "ed" }] : [] }
];

describe("a created record holds its template defaults; a stored record holds what the source holds", () => {
  rows.forEach((row: IRow) => {
    row.kinds.forEach((kind: Kind) => {
      test(row.name + " [" + kind + "]", () => {
        const kit = row.run(kind);
        expect(dataOf(kit), "survey.data after the call").toEqual(row.data(kind));
        expect(kit.events, "value-changed events of the call").toBe(row.events(kind));
        // A Dynamic Matrix builds its rows here; their computed defaultValueExpression is a write.
        items(kit);
        kit.events = 0;
        expect(values(kit), "what the built objects show").toEqual(row.shown(kind));
        if (kind !== "pd") expect(kit.events, "opening the detail panels writes nothing").toBe(0);
        const afterBuild = row.dataAfterBuild ? row.dataAfterBuild(kind) : row.data(kind);
        expect(dataOf(kit), "survey.data once every object is built").toEqual(afterBuild);
      });
    });
  });
});

describe("a new matrix row's detail-panel defaults", () => {
  test("are in survey.data when the row is added, and opening the detail panel writes nothing", () => {
    const kit = create("md", {});
    add(kit);
    expect(dataOf(kit)).toEqual([built]);
    expect(kit.events).toBe(1);
    kit.events = 0;
    const row = <MatrixDropdownRowModelBase>items(kit)[0];
    row.showDetailPanel();
    expect(row.detailPanel.getQuestionByName("d").value).toBe("dd");
    expect(row.detailPanel.getQuestionByName("n").value).toBe("nd");
    expect(kit.events).toBe(0);
    expect(dataOf(kit)).toEqual([built]);
  });
  test("a stored row opens its detail panel without them", () => {
    const kit = create("md", {}, [{ a: "x" }]);
    const row = <MatrixDropdownRowModelBase>items(kit)[0];
    kit.events = 0;
    row.showDetailPanel();
    expect(row.detailPanel.getQuestionByName("d").isEmpty()).toBe(true);
    expect(row.detailPanel.getQuestionByName("n").isEmpty()).toBe(true);
    expect(dataOf(kit)).toEqual([{ a: "x", e: "ed" }]);
  });
});

describe("defaultValueExpression is computed by the built question, for a new and a stored record alike", () => {
  all.forEach((kind: Kind) => {
    test(kind, () => {
      const kit = create(kind, kind === "pd" ? { panelCount: 0 } : {}, kind === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }]);
      render(kit);
      if (kind !== "fixed") add(kit);
      const shownValues = values(kit);
      expect(shownValues.map((val: any) => val.e)).toEqual(["ed", "ed"]);
      expect(shownValues[0].s, "a stored record takes no static default").toBeUndefined();
      expect(shownValues[1].s, "a new record takes it").toBe("sd");
    });
  });
});

describe("remote data shows its records with the defaults the objects compute", () => {
  dyn.forEach((kind: Kind) => {
    test(kind, () => {
      const kit = create(kind, {});
      let records: Array<any> = [{ a: "x" }];
      kit.q.dataSource = new ArrayDataSource(() => records, (arr: Array<any>): void => { records = arr; });
      render(kit);
      items(kit);
      add(kit);
      expect(dataOf(kit)).toBeUndefined();
      expect(kit.events).toBe(0);
      // The Dynamic Panel writes what its built panels compute into the source; the matrix writes the added record.
      expect(records).toEqual(kind === "pd" ? [Object.assign({ a: "x" }, built), built] : [{ a: "x" }, statics]);
      expect(values(kit)).toEqual([Object.assign({ a: "x" }, shown), shown]);
    });
  });
});

function surveyDataOf(survey: SurveyModel): any {
  const data = survey.data.q;
  return data === undefined ? undefined : JSON.parse(JSON.stringify(data));
}
describe("a created record merges its template defaults with the records it is given", () => {
  test("a cleared Dynamic Panel stores each nesting panel's default under its own key (scoped duplicate names)", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "paneldynamic", name: "q", panelCount: 1, templateElements: [
      { type: "panel", name: "home", valueName: "home", elements: [{ type: "text", name: "city", defaultValue: "A" }] },
      { type: "panel", name: "work", valueName: "work", elements: [{ type: "text", name: "city", defaultValue: "B" }] }
    ] }] });
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    q.onFirstRendering();
    expect(q.panels.length).toBe(1);
    survey.clear();
    expect(surveyDataOf(survey)).toEqual([{ home: { city: "A" }, work: { city: "B" } }]);
  });

  test("defaultRowValue with a nesting key keeps the nested detail defaults", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "matrixdynamic", name: "q", rowCount: 0,
      detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], defaultRowValue: { box: { m: "v" } },
      detailElements: [{ type: "panel", name: "pn", valueName: "box", elements: [{ type: "text", name: "m" },
        { type: "text", name: "n", defaultValue: "nd" }] }] }] });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    q.onFirstRendering();
    expect(q.visibleRows.length).toBe(0);
    q.addRow();
    const row = <MatrixDropdownRowModelBase>q.visibleRows[0];
    row.showDetailPanel();
    expect(row.detailPanel.getQuestionByName("n").value).toBe("nd");
    expect(surveyDataOf(survey)).toEqual([{ box: { m: "v", n: "nd" } }]);
  });

  test("the question's own defaultValue with a nesting key keeps the nested detail defaults", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "matrixdynamic", name: "q", rowCount: 1,
      detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], defaultValue: [{ box: { m: "v" } }],
      detailElements: [{ type: "panel", name: "pn", valueName: "box", elements: [{ type: "text", name: "m" },
        { type: "text", name: "n", defaultValue: "nd" }] }] }] });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    q.onFirstRendering();
    const row = <MatrixDropdownRowModelBase>q.visibleRows[0];
    row.showDetailPanel();
    expect(row.detailPanel.getQuestionByName("n").value).toBe("nd");
    expect(surveyDataOf(survey)).toEqual([{ box: { m: "v", n: "nd" } }]);
  });

  test("defaultPanelValue with a nesting key keeps the nested template defaults", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "paneldynamic", name: "q", panelCount: 0,
      defaultPanelValue: { box: { m: "v" } },
      templateElements: [{ type: "panel", name: "pn", valueName: "box", elements: [{ type: "text", name: "m" },
        { type: "text", name: "n", defaultValue: "nd" }] }] }] });
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    q.onFirstRendering();
    q.addPanel();
    expect(q.panels[0].getQuestionByName("n").value).toBe("nd");
    expect(surveyDataOf(survey)).toEqual([{ box: { m: "v", n: "nd" } }]);
  });

  test("a column's default keeps its key against a detail question with the same name", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "matrixdynamic", name: "q", rowCount: 0,
      detailPanelMode: "underRow", columns: [{ name: "s", cellType: "text", defaultValue: "sd" }],
      detailElements: [{ type: "text", name: "s", defaultValue: "zz" }] }] });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    q.onFirstRendering();
    expect(q.visibleRows.length).toBe(0);
    q.addRow();
    expect(surveyDataOf(survey)).toEqual([{ s: "sd" }]);
  });

  test("the question's own defaultValue stays a default value before its rows are built", () => {
    const survey = new SurveyModel({ dataNesting: "auto", pages: [
      { name: "page1", elements: [{ type: "text", name: "x" }] },
      { name: "page2", elements: [{ type: "matrixdynamic", name: "q", defaultValue: [{ a: "1" }],
        columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "bd" }] }] }
    ] });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    expect(q.isValueDefault).toBe(true);
    survey.mergeData({ x: "1" });
    expect(survey.getPageByName("page2").wasShown).toBe(false);
  });

  test("an inner matrix's own defaultValue in a new row's detail panel gets its column defaults", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "matrixdynamic", name: "q", rowCount: 0,
      detailPanelMode: "underRow", columns: [{ name: "x", cellType: "text" }],
      detailElements: [{ type: "matrixdynamic", name: "inner", defaultValue: [{ a: "1" }],
        columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "bd" }] }] }] });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    q.onFirstRendering();
    expect(q.visibleRows.length).toBe(0);
    q.addRow();
    const row = <MatrixDropdownRowModelBase>q.visibleRows[0];
    row.showDetailPanel();
    const inner = <QuestionMatrixDynamicModel>row.detailPanel.getQuestionByName("inner");
    inner.onFirstRendering();
    expect(inner.visibleRows.length).toBe(1);
    expect(inner.value).toEqual([{ a: "1", b: "bd" }]);
  });

  test("an untouched new row with detail defaults only asks no confirmation on delete", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "matrixdynamic", name: "q", rowCount: 0,
      confirmDelete: true, detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }],
      detailElements: [{ type: "text", name: "d", defaultValue: "dd" }] }] });
    const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("q");
    q.onFirstRendering();
    expect(q.visibleRows.length).toBe(0);
    q.addRow();
    expect(q.isRequireConfirmOnRowDelete(0)).toBe(false);
  });
});

/* A created record is cleaned as its object's first condition run cleaned a new object's question: under
   clearInvisibleValues "onHidden" a hidden question of the template panel holds no default, its own condition is run
   over the record. A matrix cell keeps its default in a hidden column, as a new row keeps it. */
describe("a created record holds no default of a question its condition hides", () => {
  function createHidden(kind: Kind, json: any, clear: string = "onHidden"): { survey: SurveyModel, q: any } {
    const detail = [{ type: "text", name: "a" },
      { type: "text", name: "d", defaultValue: "dd", visibleIf: "false" },
      { type: "text", name: "r", defaultValue: "rd", visibleIf: "{" + (kind === "pd" ? "panel" : "row") + ".a} = 'x'" },
      { type: "panel", name: "pn", valueName: "box", elements: [{ type: "text", name: "n", defaultValue: "nd", visibleIf: "false" }] }];
    const el = kind === "pd" ? Object.assign({ type: "paneldynamic", name: "q", panelCount: 0, templateElements: detail }, json) :
      Object.assign({ type: "matrixdynamic", name: "q", rowCount: 0, detailPanelMode: "underRow",
        columns: [{ name: "c", cellType: "text", defaultValue: "cd", visibleIf: "false" }], detailElements: detail }, json);
    const survey = new SurveyModel({ dataNesting: "auto", clearInvisibleValues: clear, elements: [el] });
    return { survey: survey, q: survey.getQuestionByName("q") };
  }
  function buildAll(kind: Kind, q: any): void {
    if (kind === "pd") {
      q.panels;
    } else {
      q.visibleRows.forEach((row: MatrixDropdownRowModelBase) => row.showDetailPanel());
    }
  }
  function addOne(kind: Kind, q: any): void { if (kind === "pd") q.addPanel(); else q.addRow(); }
  const cell = (kind: Kind, rec: any): any => kind === "md" ? Object.assign({ c: "cd" }, rec) : rec;
  const hiddenRows: Array<{ name: string, run: (k: Kind) => any, data: (k: Kind) => any }> = [
    { name: "add", run: k => { const t = createHidden(k, {}); t.q.onFirstRendering(); buildAll(k, t.q); addOne(k, t.q); return t; },
      data: k => [cell(k, {})] },
    { name: "add, paged", run: k => { const t = createHidden(k, { pageSize: 1 }); t.survey.data = { q: [{ a: "z" }] }; t.q.onFirstRendering(); buildAll(k, t.q); addOne(k, t.q); return t; },
      data: k => [{ a: "z" }, cell(k, {})] },
    { name: "add, a default record that shows a question", run: k => {
      const t = createHidden(k, k === "pd" ? { defaultPanelValue: { a: "x" } } : { defaultRowValue: { a: "x" } });
      t.q.onFirstRendering(); buildAll(k, t.q); addOne(k, t.q); return t;
    }, data: k => [cell(k, { a: "x", r: "rd" })] },
    { name: "add, cleared on complete only", run: k => { const t = createHidden(k, {}, "onComplete"); t.q.onFirstRendering(); buildAll(k, t.q); addOne(k, t.q); return t; },
      data: k => [cell(k, { d: "dd", r: "rd", box: { n: "nd" } })] },
    { name: "count growth", run: k => { const t = createHidden(k, {}); t.q.onFirstRendering(); buildAll(k, t.q); if (k === "pd") t.q.panelCount = 1; else t.q.rowCount = 1; return t; },
      data: k => [cell(k, {})] },
    { name: "padding", run: k => { const t = createHidden(k, k === "pd" ? { panelCount: 1 } : { rowCount: 1 }); t.q.onFirstRendering(); return t; },
      data: k => [cell(k, {})] }
  ];
  hiddenRows.forEach(row => {
    dyn.forEach((kind: Kind) => {
      test(row.name + " [" + kind + "]", () => {
        const t = row.run(kind);
        expect(surveyDataOf(t.survey), "after the call").toEqual(row.data(kind));
        buildAll(kind, t.q);
        expect(surveyDataOf(t.survey), "once built").toEqual(row.data(kind));
      });
    });
  });
});

test("a filtered matrix's own default records hold the column defaults, rows built or not", () => {
  const survey = new SurveyModel({ calculatedValues: [{ name: "total", expression: "sumInArray({items}, 'x')" }], elements: [{
    type: "matrixdynamic", name: "items", keyName: "k", filterExpression: "{on} = true",
    defaultValue: [0, 1, 2, 3, 4, 5].map(i => ({ k: "r" + i, on: i < 3 })),
    columns: [{ name: "k", cellType: "text" }, { name: "on", cellType: "boolean" }, { name: "x", cellType: "text", defaultValue: 3 }] }] });
  const q = <QuestionMatrixDynamicModel>survey.getQuestionByName("items");
  expect(q.visibleRows.length).toBe(3);
  expect(survey.getVariable("total")).toBe(18);
});
