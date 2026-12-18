import { describe, expect, test } from "vitest";
import "../../src/question_matrixdynamic";
import "../../src/question_matrixdropdown";
import "../../src/question_paneldynamic";
import { SurveyModel } from "../../src/survey";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { FakeServerSource, serverRecords, createMatrix, createPanel, flush } from "../data-source/remote-source-integration-helpers";

// Under clearInvisibleValues "onHidden", a record a records question creates holds no static default of a template
// question (a Dynamic Panel's template, a matrix's detail panel) that its own condition hides in that record, as the
// survey gives no default to a question its own visibleIf hides. A matrix column hidden by its condition keeps its
// default. md: a matrixdynamic, fixed: a matrixdropdown with rows r1 and r2, pd: a paneldynamic. Each holds "a" (no
// default), "s" (a static default) and "h" (a static default, shown when a is "x"); a matrix also has the detail
// question "d" (a static default) and the column "hc" (a static default, shown when a is "x").

type Kind = "md" | "fixed" | "pd";
interface IOptions {
  mode?: string;
  // Merged into h's JSON.
  h?: any;
  // Merged into the question's JSON.
  q?: any;
  data?: any;
  // More template or detail elements.
  template?: Array<any>;
  // Survey elements before the question.
  before?: Array<any>;
}
interface IKit { survey: SurveyModel, q: any, kind: Kind }
const itemVar = (kind: Kind): string => kind === "pd" ? "panel" : "row";
function create(kind: Kind, o: IOptions = {}): IKit {
  const h = Object.assign({ type: "text", name: "h", defaultValue: "hd", visibleIf: "{" + itemVar(kind) + ".a} = 'x'" }, o.h);
  const extra = o.template || [];
  const base: any = kind === "pd" ? { type: "paneldynamic", name: "q", panelCount: 0,
    templateElements: [{ type: "text", name: "a" }, { type: "text", name: "s", defaultValue: "sd" }, h].concat(extra) } :
    Object.assign(kind === "md" ? { type: "matrixdynamic", rowCount: 0 } : { type: "matrixdropdown", rows: ["r1", "r2"] }, {
      name: "q", detailPanelMode: "underRow",
      columns: [{ name: "a", cellType: "text" }, { name: "s", cellType: "text", defaultValue: "sd" },
        { name: "hc", cellType: "text", defaultValue: "hcd", visibleIf: "{row.a} = 'x'" }],
      detailElements: [{ type: "text", name: "d", defaultValue: "dd" }, h].concat(extra) });
  const survey = new SurveyModel({ clearInvisibleValues: o.mode || "onHidden", elements: (o.before || []).concat([Object.assign(base, o.q)]) });
  if (o.data !== undefined) survey.setValue("q", o.data);
  return { survey, q: survey.getQuestionByName("q"), kind };
}
const render = (kit: IKit): void => { kit.q.onFirstRendering(); };
const items = (kit: IKit): Array<any> => kit.kind === "pd" ? kit.q.panels : kit.q.visibleRows;
const add = (kit: IKit): void => { if (kit.kind === "pd") kit.q.addPanel(); else kit.q.addRow(); };
const setCount = (kit: IKit, n: number): void => { if (kit.kind === "pd") kit.q.panelCount = n; else kit.q.rowCount = n; };
const countProp = (kit: IKit | Kind): string => (typeof kit === "string" ? kit : kit.kind) === "pd" ? "panelCount" : "rowCount";
const dataOf = (kit: IKit): any => kit.survey.data.q;
// The records at the given indexes (array types) or rows (fixed), the ones stored.
const recordsAt = (kit: IKit, indexes: Array<number>): Array<{ index: number, record: any }> => {
  const data = dataOf(kit);
  if (!data) return [];
  return indexes.map(index => ({ index, record: kit.kind === "fixed" ? data["r" + (index + 1)] : data[index] }))
    .filter(item => !!item.record);
};

interface IPath {
  name: string;
  kinds: Array<Kind>;
  // Merged into the options of the case.
  q?: (kind: Kind) => any;
  data?: (kind: Kind) => any;
  run: (kit: IKit) => void;
  // The indexes of the records the path creates.
  created: Array<number>;
}
const dyn: Array<Kind> = ["md", "pd"];
const all: Array<Kind> = ["md", "fixed", "pd"];
// Every path that creates records. Each creates the records at index 0 and 1, except the paged add (1).
const paths: Array<IPath> = [
  { name: "add, local", kinds: dyn, run: kit => { render(kit); items(kit); add(kit); add(kit); }, created: [0, 1] },
  { name: "add, paged", kinds: dyn, q: () => ({ pageSize: 1 }), data: () => [{ a: "y" }],
    run: kit => { render(kit); items(kit); add(kit); }, created: [1] },
  { name: "count growth", kinds: dyn, run: kit => { render(kit); items(kit); setCount(kit, 2); }, created: [0, 1] },
  { name: "padding at the first render", kinds: dyn, q: k => ({ [countProp(k)]: 2 }), run: kit => { render(kit); }, created: [0, 1] },
  { name: "minRowCount / minPanelCount raised", kinds: dyn,
    run: kit => { render(kit); items(kit); kit.q[kit.kind === "pd" ? "minPanelCount" : "minRowCount"] = 2; }, created: [0, 1] },
  { name: "the question's own defaultValue", kinds: all,
    q: k => ({ defaultValue: k === "fixed" ? { r1: { a: "y" }, r2: { a: "y" } } : [{ a: "y" }, { a: "y" }] }),
    run: kit => { render(kit); }, created: [0, 1] },
  { name: "a matrixdropdown row with nothing stored", kinds: ["fixed"], run: kit => { render(kit); }, created: [0, 1] }
];
const forEachPath = (func: (path: IPath, kind: Kind) => void): void => {
  paths.forEach(path => path.kinds.forEach(kind => func(path, kind)));
};
const optionsOf = (path: IPath, kind: Kind, o: IOptions): IOptions => {
  const res = Object.assign({}, o);
  res.q = Object.assign({}, path.q ? path.q(kind) : {}, o.q);
  if (path.data && res.data === undefined) res.data = path.data(kind);
  return res;
};
/* Runs the path, then checks every created record right after the call and once the objects are built: h by
   expected(index), s, and in a matrix d and hc. */
function checkPath(path: IPath, kind: Kind, o: IOptions, expected: (index: number) => any, extra?: (record: any) => void): void {
  const kit = create(kind, optionsOf(path, kind, o));
  path.run(kit);
  const check = (when: string): number => {
    const records = recordsAt(kit, path.created);
    records.forEach(({ index, record }) => {
      const label = when + ", record " + index;
      expect(record.h, label + ": h").toBe(expected(index));
      expect(record.s, label + ": s").toBe(o.q?.defaultRowValue?.s || o.q?.defaultPanelValue?.s || "sd");
      if (kind !== "pd") {
        expect(record.d, label + ": d").toBe("dd");
        expect(record.hc, label + ": a column keeps its default").toBe("hcd");
      }
      if (extra) extra(record);
    });
    return records.length;
  };
  check("after the call");
  items(kit);
  expect(check("once built"), "the created records once built").toBe(path.created.length);
}

describe("hidden defaults: a created record under onHidden", () => {
  forEachPath((path, kind) => {
    test("holds no default of a template question its condition hides: " + path.name + " [" + kind + "]", () => {
      checkPath(path, kind, {}, () => undefined);
    });
  });
});

describe("hidden defaults: onComplete and none store the default", () => {
  ["onComplete", "none"].forEach(mode => {
    forEachPath((path, kind) => {
      test(mode + ": " + path.name + " [" + kind + "]", () => {
        checkPath(path, kind, { mode }, () => "hd");
      });
    });
  });
});

describe("hidden defaults: the question's own clearIfInvisible", () => {
  forEachPath((path, kind) => {
    test("\"none\" under a survey \"onHidden\" stores it: " + path.name + " [" + kind + "]", () => {
      checkPath(path, kind, { h: { clearIfInvisible: "none" } }, () => "hd");
    });
    test("\"onHidden\" under a survey \"onComplete\" drops it: " + path.name + " [" + kind + "]", () => {
      checkPath(path, kind, { mode: "onComplete", h: { clearIfInvisible: "onHidden" } }, () => undefined);
    });
  });
});

describe("hidden defaults: only the question's own condition counts", () => {
  forEachPath((path, kind) => {
    test("a panel around a question that its condition hides keeps the question's default: " + path.name + " [" + kind + "]", () => {
      const box = { type: "panel", name: "box", visibleIf: "{" + itemVar(kind) + ".a} = 'x'", elements: [{ type: "text", name: "h2", defaultValue: "h2d" }] };
      checkPath(path, kind, { template: [box] }, () => undefined, record => { expect(record.h2, "h2 inside the hidden panel").toBe("h2d"); });
    });
  });
});

describe("hidden defaults: given values stay as given", () => {
  const givenPaths = paths.filter(path => path.name !== "the question's own defaultValue" && path.name !== "a matrixdropdown row with nothing stored");
  const defaultRecord = (kind: Kind, val: any): any => ({ [kind === "pd" ? "defaultPanelValue" : "defaultRowValue"]: val });
  givenPaths.forEach(path => path.kinds.forEach(kind => {
    test("a default record that shows the question keeps its default: " + path.name + " [" + kind + "]", () => {
      checkPath(path, kind, { q: defaultRecord(kind, { a: "x" }) }, () => "hd");
    });
    test("a default record's value for the hidden question is stored: " + path.name + " [" + kind + "]", () => {
      checkPath(path, kind, { q: defaultRecord(kind, { h: "v" }) }, () => "v");
    });
  }));
  dyn.forEach(kind => {
    [false, true].forEach(isPaged => {
      test("copyDefaultValueFromLastEntry from a record that shows the question keeps its default" + (isPaged ? ", paged" : "") + " [" + kind + "]", () => {
        const kit = create(kind, { q: Object.assign({ copyDefaultValueFromLastEntry: true }, isPaged ? { pageSize: 1 } : {}), data: [{ a: "x" }] });
        render(kit); items(kit); add(kit);
        expect(dataOf(kit)[1].a, "copied").toBe("x");
        expect(dataOf(kit)[1].h, "h is shown in the new record").toBe("hd");
      });
    });
  });
  test("the question's own defaultValue: a record that shows the question keeps its default, a given value is stored", () => {
    all.forEach(kind => {
      const kit = create(kind, { q: { defaultValue: kind === "fixed" ? { r1: { a: "x" }, r2: { h: "v" } } : [{ a: "x" }, { h: "v" }] } });
      render(kit); items(kit);
      const records = recordsAt(kit, [0, 1]).map(item => item.record);
      expect(records.map(r => r.h), kind).toEqual(["hd", "v"]);
    });
  });
});

describe("hidden defaults: conditions that read the survey and the index", () => {
  forEachPath((path, kind) => {
    test("a survey value shows the question: " + path.name + " [" + kind + "]", () => {
      checkPath(path, kind, { before: [{ type: "text", name: "x" }], h: { visibleIf: "{x} = 1" } }, () => undefined);
      // x holds 1 before the records are created, the ones created at load included.
      checkPath(path, kind, { before: [{ type: "text", name: "x", defaultValue: 1 }], h: { visibleIf: "{x} = 1" } }, () => "hd");
    });
    // A matrixdropdown's own defaultValue is keyed by row: its records are composed without their index.
    if (kind === "fixed" && path.name === "the question's own defaultValue") return;
    test("the index of the record: " + path.name + " [" + kind + "]", () => {
      const visibleIf = kind === "pd" ? "{panelIndex} = 1" : "{rowIndex} = 2";
      checkPath(path, kind, { h: { visibleIf } }, index => index === 1 ? "hd" : undefined);
    });
  });
});

describe("hidden defaults: a later show", () => {
  test("a built Dynamic Panel takes the default when the question is shown, and loses it when it is hidden again", () => {
    const kit = create("pd");
    render(kit); add(kit);
    expect(dataOf(kit)[0].h, "#1").toBeUndefined();
    kit.q.panels[0].getQuestionByName("a").value = "x";
    expect(dataOf(kit)[0].h, "#2: shown").toBe("hd");
    kit.q.panels[0].getQuestionByName("a").value = "y";
    expect(dataOf(kit)[0].h, "#3: hidden again").toBeUndefined();
  });
  ["md", "fixed"].forEach((kind: Kind) => {
    test("a matrix detail panel shown before the change takes the default [" + kind + "]", () => {
      const kit = create(kind);
      render(kit);
      if (kind === "md") add(kit);
      const row = <MatrixDropdownRowModelBase>items(kit)[0];
      row.showDetailPanel();
      const record = () => kind === "md" ? dataOf(kit)[0] : dataOf(kit).r1;
      expect(record().h, "#1").toBeUndefined();
      row.getQuestionByColumnName("a").value = "x";
      expect(record().h, "#2: shown").toBe("hd");
      expect(row.detailPanel.getQuestionByName("h").value, "#3").toBe("hd");
      row.getQuestionByColumnName("a").value = "y";
      expect(record().h, "#4: hidden again").toBeUndefined();
    });
    test("a matrix detail panel shown after the change does not take the default (no object to take it) [" + kind + "]", () => {
      const kit = create(kind);
      render(kit);
      if (kind === "md") add(kit);
      const row = <MatrixDropdownRowModelBase>items(kit)[0];
      const record = () => kind === "md" ? dataOf(kit)[0] : dataOf(kit).r1;
      row.getQuestionByColumnName("a").value = "x";
      expect(record().h, "#1: no detail panel").toBeUndefined();
      row.showDetailPanel();
      expect(record().h, "#2: the detail panel is built for a stored record").toBeUndefined();
      expect(row.detailPanel.getQuestionByName("h").isVisible, "#3").toBe(true);
    });
  });
});

describe("hidden defaults: the remote add", () => {
  test("matrix: the inserted record holds no hidden detail default", async () => {
    const source = new FakeServerSource(serverRecords(3), ["insert", "update", "remove", "move"]);
    const { survey, question } = await createMatrix(source, { pageSize: 0, detailPanelMode: "underRow",
      detailElements: [{ type: "text", name: "d", defaultValue: "dd" }, { type: "text", name: "h", defaultValue: "hd", visibleIf: "{row.col1} = 'x'" }] });
    survey.clearInvisibleValues = "onHidden";
    question.visibleRows;
    source.reset();
    question.addRow();
    await flush();
    const inserted = source.argsOf("insert")[0][0];
    expect(inserted.d, "#1: the detail default").toBe("dd");
    expect(inserted.h, "#2: no hidden default").toBeUndefined();
  });
  test("panel: the inserted record holds no hidden template default", async () => {
    const source = new FakeServerSource(serverRecords(3), ["insert", "update", "remove", "move"]);
    const { survey, question } = await createPanel(source, { pageSize: 0, templateElements: [{ type: "text", name: "col1" },
      { type: "text", name: "d", defaultValue: "dd" }, { type: "text", name: "h", defaultValue: "hd", visibleIf: "{panel.col1} = 'x'" }] });
    survey.clearInvisibleValues = "onHidden";
    question.panels;
    source.reset();
    question.addPanel();
    await flush();
    const inserted = source.argsOf("insert")[0][0];
    expect(inserted.d, "#1: the template default").toBe("dd");
    expect(inserted.h, "#2: no hidden default").toBeUndefined();
    expect(question.value[3].h, "#3").toBeUndefined();
  });
});

/* Copied from feature/12233-nested-data, tests/nested-data/nested-data-new-record-defaults.tests.ts, "a created record
   holds no default of a question its condition hides": its 6 rows for md and pd (12 tests). Its panel with a valueName
   and dataNesting: "auto" are left out: nested data is not on this branch. d is hidden by a condition that reads no
   record variable. */
describe("hidden defaults: copied from the old branch", () => {
  function createHidden(kind: Kind, json: any, clear: string = "onHidden"): { survey: SurveyModel, q: any } {
    const detail = [{ type: "text", name: "a" },
      { type: "text", name: "d", defaultValue: "dd", visibleIf: "false" },
      { type: "text", name: "r", defaultValue: "rd", visibleIf: "{" + itemVar(kind) + ".a} = 'x'" }];
    const el = kind === "pd" ? Object.assign({ type: "paneldynamic", name: "q", panelCount: 0, templateElements: detail }, json) :
      Object.assign({ type: "matrixdynamic", name: "q", rowCount: 0, detailPanelMode: "underRow",
        columns: [{ name: "c", cellType: "text", defaultValue: "cd", visibleIf: "false" }], detailElements: detail }, json);
    const survey = new SurveyModel({ clearInvisibleValues: clear, elements: [el] });
    return { survey: survey, q: survey.getQuestionByName("q") };
  }
  function buildAll(kind: Kind, q: any): void {
    if (kind === "pd") {
      q.panels;
    } else {
      q.visibleRows.forEach((row: MatrixDropdownRowModelBase) => row.showDetailPanel());
    }
  }
  const surveyDataOf = (survey: SurveyModel): any => survey.data.q === undefined ? undefined : JSON.parse(JSON.stringify(survey.data.q));
  const addOne = (kind: Kind, q: any): void => { if (kind === "pd") q.addPanel(); else q.addRow(); };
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
      data: k => [cell(k, { d: "dd", r: "rd" })] },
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

// The review's cases.
describe("hidden defaults: what the composer leaves to the built object", () => {
  test("a condition on a key the built object computes keeps the default, as the survey gives it", () => {
    dyn.forEach(kind => {
      const computed = [{ type: "expression", name: "ex", expression: "1" }];
      ["{" + itemVar(kind) + ".ex} = 1", "{" + itemVar(kind) + ".dv} = 'x'"].forEach(visibleIf => {
        const kit = create(kind, { h: { visibleIf }, template: computed.concat(<any>[{ type: "text", name: "dv", defaultValueExpression: "'x'" }]) });
        render(kit); items(kit); add(kit); items(kit);
        expect(dataOf(kit)[0].h, kind + ", " + visibleIf).toBe("hd");
      });
    });
  });
  test("a question with visible: false takes no default, as in the survey", () => {
    forEachPath((path, kind) => checkPath(path, kind, { h: { visibleIf: undefined, visible: false } }, () => undefined));
    const kit = create("pd", { h: { visibleIf: undefined, visible: false }, q: { defaultPanelValue: { a: "y" } } });
    render(kit); setCount(kit, 2);
    expect(dataOf(kit), "pd count with defaultPanelValue").toEqual([{ a: "y", s: "sd" }, { a: "y", s: "sd" }]);
  });
  test("design mode keeps the default", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ clearInvisibleValues: "onHidden", elements: [{ type: "matrixdynamic", name: "q", rowCount: 2, detailPanelMode: "underRow",
      columns: [{ name: "a" }], detailElements: [{ type: "text", name: "h", defaultValue: "hd", visibleIf: "{row.a} = 'x'" }] }] });
    const q = <any>survey.getQuestionByName("q");
    expect(q.visibleRows.map((row: any) => row.value.h)).toEqual(["hd", "hd"]);
  });
  test("a question without a survey keeps the default and does not throw", () => {
    const md = new QuestionMatrixDynamicModel("q");
    md.fromJSON({ rowCount: 0, detailPanelMode: "underRow", columns: [{ name: "a" }],
      detailElements: [{ type: "text", name: "h", defaultValue: "hd", visibleIf: "{row.a} = 'x'" }] });
    md.rowCount = 2;
    md.addRow();
    expect(md.value.map((r: any) => r.h), "md").toEqual(["hd", "hd", "hd"]);
    const pd = new QuestionPanelDynamicModel("p");
    pd.fromJSON({ defaultPanelValue: { a: "y" }, templateElements: [{ type: "text", name: "a" },
      { type: "text", name: "h", defaultValue: "hd", visibleIf: "{panel.a} = 'x'" }] });
    expect(() => { pd.panelCount = 2; pd.addPanel(); }, "pd").not.toThrow();
  });
  // Allowed difference: given records build their panels as stored, as a matrix row is built, and the template defaults are in the records.
  test("Dynamic Panel count growth with defaultPanelValue raises no onDynamicPanelValueChanged for the template defaults, as the matrix raises none for its cells", () => {
    ["pd", "md"].forEach((kind: Kind) => {
      const kit = create(kind, { q: kind === "pd" ? { defaultPanelValue: { a: "y" } } : { defaultRowValue: { a: "y" } } });
      render(kit);
      const events: Array<string> = [];
      kit.survey.onDynamicPanelValueChanged.add((_, o) => events.push(o.panelIndex + ":" + o.name));
      kit.survey.onMatrixCellValueChanged.add((_, o) => events.push(o.columnName));
      kit.survey.onValueChanged.add((_, o) => events.push("value " + o.name));
      setCount(kit, 2);
      expect(events, kind).toEqual(["value q"]);
    });
  });
});

describe("hidden defaults: the survey (the reference)", () => {
  const json = (mode: string) => ({ clearInvisibleValues: mode, elements: [{ type: "text", name: "a" },
    { type: "text", name: "h", defaultValue: "hd", visibleIf: "{a} = 'x'" }] });
  test("onHidden: no default at load, the default when shown, none when hidden again", () => {
    const survey = new SurveyModel(json("onHidden"));
    expect(survey.data.h, "#1").toBeUndefined();
    survey.setValue("a", "x");
    expect(survey.data.h, "#2").toBe("hd");
    survey.setValue("a", "y");
    expect(survey.data.h, "#3").toBeUndefined();
  });
  ["onComplete", "none"].forEach(mode => {
    test(mode + ": the default is stored at load", () => {
      expect(new SurveyModel(json(mode)).data.h).toBe("hd");
    });
  });
});
