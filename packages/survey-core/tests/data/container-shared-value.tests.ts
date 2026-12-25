import { describe, expect, test, afterEach } from "vitest";
import { Base } from "../../src/base";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import "../../src/question_checkbox";
import "../../src/question_multipletext";
import { QuestionTextModel } from "../../src/question_text";
import { ComponentCollection } from "../../src/question_custom";
import { ChoicesRestful } from "../../src/choicesRestful";
import { ContainerName, IContainer, containerNames, fixedNames, titles, prefixes, createContainer, clearContainers, logEvents, plain, toColumn } from "./container-kit";

// Questions with one valueName share an answer. Each asks its own container - the survey, a record, a composite - who
// shares it. The survey's result is the reference: a sharer in the same container counts, one outside it doesn't.

const allNames = containerNames.concat(fixedNames);
const isCell = (name: ContainerName): boolean => name === "matrixCell" || name === "fixedCell";
// "{P.x}" is a name of the container
const withPrefix = (elements: Array<any>, name: ContainerName): Array<any> => JSON.parse(JSON.stringify(elements).split("{P.").join("{" + prefixes[name]));
const inSurvey = (func: () => any): any => { const res = func(); clearContainers(); return res; };

interface ISharedCase {
  title: string;
  elements: Array<any>;
  data: any;
  // The container's value afterwards: the same in every container
  expected: any;
  act: (c: IContainer) => void;
  survey?: any;
  // The question types can't be cells
  noCell?: boolean;
}
const clean = (c: IContainer): void => { c.survey.clearIncorrectValues(); };
const complete = (c: IContainer): void => { c.survey.doComplete(); };
const text = (name: string, extra?: any): any => Object.assign({ type: "text", name }, extra);
const shared = (type: string, name: string, extra?: any): any => Object.assign({ type, name, valueName: "v" }, extra);
const checkboxes = [shared("checkbox", "q1", { choices: [1, 2] }), shared("checkbox", "q2", { choices: [3, 4] })];
const dropdowns = [shared("dropdown", "q1", { choices: ["a"] }), shared("dropdown", "q2", { choices: ["b"] })];
const matrices = ["a", "b"].map((col, i) => shared("matrixdropdown", "q" + (i + 1), { rows: ["r1"], columns: [{ name: col, cellType: "text" }] }));
const panels = ["a", "b"].map((name, i) => shared("paneldynamic", "q" + (i + 1), { templateElements: [text(name)] }));
const multiple = ["a", "b"].map((name, i) => shared("multipletext", "q" + (i + 1), { items: [{ name }] }));
const oneHides = [shared("text", "q1", { visibleIf: "{P.x} empty" }), shared("text", "q2"), text("x")];
const bothHide = [shared("text", "q1", { visibleIf: "{P.x} empty" }), shared("text", "q2", { visibleIf: "{P.x} empty" }), text("x")];
const setX = (c: IContainer): void => { c.q("x").value = 1; };

const cases: Array<ISharedCase> = [
  { title: "checkboxes with different choices, clearIncorrectValues", elements: checkboxes, data: { v: [1, 3] }, expected: { v: [1, 3] }, act: clean },
  { title: "checkboxes with different choices, completion", elements: checkboxes, data: { v: [1, 3] }, expected: { v: [1, 3] }, act: complete },
  { title: "a value that no sharer has among its choices stays", elements: checkboxes, data: { v: [1, 9] }, expected: { v: [1, 9] }, act: clean },
  { title: "dropdowns with different choices, clearIncorrectValues", elements: dropdowns, data: { v: "b" }, expected: { v: "b" }, act: clean },
  { title: "dropdowns with different choices, completion", elements: dropdowns, data: { v: "b" }, expected: { v: "b" }, act: complete },
  { title: "matrixdropdown with different columns", elements: matrices, data: { v: { r1: { a: 1, b: 2 } } }, expected: { v: { r1: { a: 1, b: 2 } } }, act: clean, noCell: true },
  { title: "Dynamic Panels with different templates", elements: panels, data: { v: [{ a: 1, b: 2 }] }, expected: { v: [{ a: 1, b: 2 }] }, act: clean, noCell: true },
  { title: "multiple text with different items", elements: multiple, data: { v: { a: 1, b: 2 } }, expected: { v: { a: 1, b: 2 } }, act: clean, noCell: true },
  { title: "one hidden, the other visible, onHidden", elements: oneHides, data: { v: "z" }, expected: { v: "z", x: 1 }, act: setX, survey: { clearInvisibleValues: "onHidden" } },
  { title: "one hidden, the other visible, onComplete", elements: oneHides, data: { v: "z" }, expected: { v: "z", x: 1 }, act: c => { setX(c); complete(c); } },
  { title: "both hidden, onHidden", elements: bothHide, data: { v: "z" }, expected: { x: 1 }, act: setX, survey: { clearInvisibleValues: "onHidden" } },
  { title: "both hidden, onComplete", elements: bothHide, data: { v: "z" }, expected: { x: 1 }, act: c => { setX(c); complete(c); } },
];

describe("two questions with one value name in one container", () => {
  afterEach(() => { clearContainers(); });
  cases.forEach(item => {
    allNames.filter(name => !item.noCell || !isCell(name)).forEach(name => {
      test(item.title + ": " + titles[name], () => {
        const container = createContainer(name, withPrefix(item.elements, name), { survey: item.survey });
        container.setValue(plain(item.data));
        item.elements.forEach(el => {
          const q: any = container.q(el.name);
          q.visibleRows;
          q.panels;
        });
        item.act(container);
        expect(container.stored()).toEqual(item.expected);
      });
    });
  });
  allNames.forEach(name => {
    test("a checkbox with Other doesn't take the other's choice for its own text: " + titles[name], () => {
      const elements = [shared("checkbox", "q1", { choices: [1, 2], showOtherItem: true }), shared("checkbox", "q2", { choices: [3, 4] })];
      const container = createContainer(name, elements, {});
      container.setValue({ v: [1, 3] });
      expect([(<any>container.q("q1")).isOtherSelected, container.q("q2").value], "#1").toEqual([false, [1, 3]]);
      expect(container.stored(), "#2: only shown").toEqual({ v: [1, 3] });
    });
  });
});

describe("onMatrixCellCreating reads the cells before it", () => {
  test("a cell is filled already, a shared value included", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, columns: [{ name: "a", cellType: "text" },
      { name: "b", valueName: "vb", cellType: "text" }, { name: "c", valueName: "v", cellType: "text" }, { name: "d", valueName: "v", cellType: "text" }, { name: "e", cellType: "text" }] }] });
    const read: { [name: string]: Array<any> } = {};
    survey.onMatrixCellCreating.add((_, options) => { read[options.columnName] = options.row.cells.map((cell: any) => cell.question.value); });
    survey.data = { m: [{ a: 1, vb: 2, v: 3, e: 4 }] };
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    expect([read.b, read.c, read.d.slice(0, 2), read.e], "#1").toEqual([[1], [1, 2], [1, 2], [1, 2, 3, 3]]);
    expect(row.cells.map(cell => cell.question.value), "#2").toEqual([1, 2, 3, 3, 4]);
    expect(survey.data, "#3").toEqual({ m: [{ a: 1, vb: 2, v: 3, e: 4 }] });
  });
});

describe("a matrix row is built", () => {
  test("a column that reads a shared value finds it: showing the rows clears nothing and raises no cell event", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, columns: [
      { name: "b", valueName: "v", cellType: "text" }, { name: "c", valueName: "v", cellType: "text" }, { name: "d", cellType: "text", visibleIf: "{row.v} empty" },
      { name: "e", cellType: "expression", expression: "{row.v} + 1" }] }] });
    survey.data = { m: [{ v: 2, d: "keep", e: 3 }] };
    const log = logEvents(survey, ["onMatrixCellValueChanging", "onMatrixCellValueChanged"]);
    (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows;
    expect(survey.data, "#1").toEqual({ m: [{ v: 2, d: "keep", e: 3 }] });
    expect(log.log, "#2").toEqual([]);
  });
  test("a checkbox with Other asks a later column whose name is the value name", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, columns: [
      { name: "a", valueName: "b", cellType: "checkbox", choices: [1], showOtherItem: true }, { name: "b", cellType: "checkbox", choices: [2] }] }] });
    survey.data = { m: [{ b: [1, 2] }] };
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    expect((<any>row.cells[0].question).isOtherSelected, "#1").toBe(false);
    expect(survey.data, "#2").toEqual({ m: [{ b: [1, 2] }] });
  });
});

describe("a composite that edits an object", () => {
  afterEach(() => { clearContainers(); });
  test("the object keeps its own elements and arrays", () => {
    ComponentCollection.Instance.add({ name: "compitems", elementsJSON: [{ type: "matrixdynamic", name: "items", rowCount: 0, columns: [{ name: "name", cellType: "text" }] }] });
    const root: any = new Base();
    root.nested = new Base();
    root.nested.items = root.nested["createNewArray"]("items");
    const survey = new SurveyModel({ elements: [{ type: "compitems", name: "nested" }] });
    survey.editingObj = root;
    const matrix = (<any>survey.getQuestionByName("nested")).contentPanel.getQuestionByName("items");
    const element = new QuestionTextModel("a");
    root.nested.items.push(element);
    expect(root.nested.items[0] === element, "#1").toBe(true);
    matrix.visibleRows[0].cells[0].question.value = "b";
    expect(element.name, "#2").toBe("b");
  });
});

describe("question types that share a value", () => {
  afterEach(() => { clearContainers(); });
  // A composite doesn't show "Other" for a stored value, a lone dropdown included.
  containerNames.filter(name => name !== "composite").forEach(name => {
    test("a dropdown with Other and a text: " + titles[name], () => {
      const c = createContainer(name, [shared("dropdown", "q1", { choices: [1, 2], showOtherItem: true }), shared("text", "q2")]);
      c.setValue({ v: "foo" });
      expect([(<any>c.q("q1")).isOtherSelected, c.q("q2").value]).toEqual([true, "foo"]);
    });
  });
});

describe("a question outside the container with the same value name", () => {
  afterEach(() => { clearContainers(); });
  const inner = containerNames.filter(name => name !== "survey").concat(fixedNames);
  const outer = [shared("checkbox", "w1", { choices: [1, 2] }), shared("checkbox", "w2", { choices: [7, 8] })];
  inner.forEach(name => {
    test("doesn't keep a wrong value inside: " + titles[name], () => {
      const c = createContainer(name, [shared("checkbox", "q1", { choices: [1, 2] })], { outer });
      c.setValue({ v: [1, 9] });
      c.q("q1");
      c.survey.clearIncorrectValues();
      expect(c.stored()).toEqual({ v: [1] });
    });
    test("doesn't keep a hidden answer inside, and one inside doesn't keep a hidden answer outside: " + titles[name], () => {
      const c = createContainer(name, [shared("text", "q1", { visibleIf: "{x} != 1" }), text("q2")],
        { outer: [shared("text", "w1", { visibleIf: "{x} != 2" }), text("x")], survey: { clearInvisibleValues: "onHidden" } });
      c.survey.setValue("v", "out");
      c.q("q1").value = "in";
      c.survey.setValue("x", 1);
      expect([c.stored()?.v, c.survey.getValue("v")], "#1: the inner one hides").toEqual([undefined, "out"]);
      c.survey.setValue("x", 0);
      c.q("q1").value = "in";
      c.survey.setValue("x", 2);
      expect([c.stored()?.v, c.survey.getValue("v")], "#2: the outer one hides").toEqual(["in", undefined]);
    });
  });
});

describe("the ready state", () => {
  afterEach(() => { clearContainers(); });
  const setReady = (q: Question, val: boolean): void => {
    (<any>q).getIsQuestionReady = (): boolean => val;
    (<any>q).updateIsReady();
  };
  allNames.forEach(name => {
    test("a question waits for a sharer in its container: " + titles[name], () => {
      const c = createContainer(name, [shared("text", "q1"), shared("text", "q2")]);
      const q2 = c.q("q2");
      setReady(c.q("q1"), false);
      expect(q2.isReady, "#1").toBe(false);
      setReady(c.q("q1"), true);
      expect(q2.isReady, "#2").toBe(true);
    });
    if (name === "survey") return;
    test("a question doesn't wait for a survey question with its value name: " + titles[name], () => {
      const c = createContainer(name, [shared("text", "q1")], { outer: [shared("text", "w1")] });
      const q1 = c.q("q1");
      setReady(<Question>c.survey.getQuestionByName("w1"), false);
      (<any>q1).updateIsReady();
      expect(q1.isReady).toBe(true);
    });
  });
});

// Nested records questions A and B over one value: an edit in one shows in the other, and is announced as in the survey.
describe("records questions that share a value inside a container", () => {
  afterEach(() => { clearContainers(); });
  const names: Array<ContainerName> = ["dynamicPanel", "matrixDetail", "fixedDetail", "composite"];
  const events = ["onValueChanged", "onDynamicPanelValueChanged", "onDynamicPanelValueChanging", "onMatrixCellValueChanged", "onMatrixCellValueChanging",
    "onDynamicPanelAdded", "onDynamicPanelRemoved", "onMatrixRowAdded", "onMatrixRowRemoved"];
  interface INested { edit(index: number, name: string, val: any): void, add(): void, remove(index: number): void, values(name: string): Array<any> }
  const nested = (q: Question): INested => {
    if (q.isDescendantOf("paneldynamic")) {
      const pd = <QuestionPanelDynamicModel>q;
      return { edit: (index, name, val) => { pd.panels[index].getQuestionByName(name).value = val; }, add: () => { pd.addPanel(); },
        remove: index => { pd.removePanel(index); }, values: name => pd.panels.map(p => p.getQuestionByName(name).value) };
    }
    const m = <QuestionMatrixDynamicModel>q;
    return { edit: (index, name, val) => { m.visibleRows[index].getQuestionByColumnName(name).value = val; }, add: () => { m.addRow(); },
      remove: index => { m.removeRow(index); }, values: name => m.visibleRows.map(r => r.getQuestionByColumnName(name).value) };
  };
  const panel = (name: string, elements: Array<any>): any => shared("paneldynamic", name, { templateElements: elements });
  const matrix = (name: string, elements: Array<any>): any => shared("matrixdynamic", name, { rowCount: 0, columns: elements.map(toColumn) });
  const kinds: { [name: string]: Array<any> } = {
    "two Dynamic Panels": [panel("A", [text("a"), text("c")]), panel("B", [text("a"), text("d")])],
    "two matrices": [matrix("A", [text("a"), text("c")]), matrix("B", [text("a"), text("d")])],
    "a Dynamic Panel and a matrix": [panel("A", [text("a"), text("c")]), matrix("B", [text("a"), text("d")])]
  };
  const start = (name: ContainerName, elements: Array<any>, data: any): { c: IContainer, A: INested, B: INested } => {
    const c = createContainer(name, elements);
    c.setValue(plain(data));
    const A = nested(c.q("A"));
    const B = nested(c.q("B"));
    A.values("a");
    B.values("a");
    return { c, A, B };
  };
  const steps: Array<{ title: string, run: (A: INested, B: INested) => void }> = [
    { title: "edit in A", run: A => { A.edit(0, "a", 7); } },
    { title: "edit in B", run: (_, B) => { B.edit(1, "a", 8); } },
    { title: "the same value again", run: A => { A.edit(0, "a", 7); } },
    { title: "add in A", run: A => { A.add(); } },
    { title: "edit the new record in B", run: (_, B) => { B.edit(2, "a", 9); } },
    { title: "add in B", run: (_, B) => { B.add(); } },
    { title: "a field A doesn't have", run: (_, B) => { B.edit(0, "d", "x"); } },
    { title: "remove in A", run: A => { A.remove(0); } },
    { title: "remove in B", run: (_, B) => { B.remove(0); } }
  ];
  // What happens in every step: the stored value, what A and B show, and the inner events (an outer one is the container's own).
  const play = (name: ContainerName, elements: Array<any>): Array<any> => {
    const { c, A, B } = start(name, elements, { v: [{ a: 1 }, { a: 2 }] });
    const log: Array<string> = [];
    events.filter(event => event !== "onValueChanged").forEach(event => {
      (<any>c.survey)[event].add((_: any, options: any) => {
        const q = options.question;
        if (q === c.owner) return;
        log.push(event + ":" + q.name + ":" + (options.name ?? options.columnName ?? ""));
      });
    });
    return steps.map(step => {
      log.splice(0, log.length);
      step.run(A, B);
      return { step: step.title, stored: plain(c.stored().v), A: A.values("a"), B: B.values("a"), log: log.slice() };
    });
  };
  Object.keys(kinds).forEach(kind => {
    names.forEach(name => {
      test(kind + " in " + titles[name] + ": edits, added and removed records and their events, as in the survey", () => {
        const expected = inSurvey(() => play("survey", kinds[kind]));
        const actual = play(name, kinds[kind]);
        expected.forEach((step: any, i: number) => { expect(actual[i], step.step).toEqual(step); });
        actual.forEach(step => { expect(step.A, step.step + ": A and B agree").toEqual(step.B); });
      });
      test(kind + " in " + titles[name] + ": an edit changes the survey's value once", () => {
        const count = (containerName: ContainerName): number => {
          const { c, A } = start(containerName, kinds[kind], { v: [{ a: 1 }, { a: 2 }] });
          const log = logEvents(c.survey, ["onValueChanged"]);
          A.edit(0, "a", 7);
          return log.count("onValueChanged");
        };
        expect(inSurvey(() => count("survey")), "the survey").toBe(1);
        expect(count(name)).toBe(1);
      });
    });
  });
  names.forEach(name => {
    test("a record one of them hides stays, for the other shows it: " + titles[name], () => {
      const c = createContainer(name, [Object.assign(panel("A", [text("a")]), { templateVisibleIf: "{panel.a} != 1" }), panel("B", [text("a")])],
        { survey: { clearInvisibleValues: "onComplete" } });
      c.setValue({ v: [{ a: 1 }, { a: 2 }] });
      nested(c.q("A")).values("a");
      nested(c.q("B")).values("a");
      complete(c);
      expect(c.stored()).toEqual({ v: [{ a: 1 }, { a: 2 }] });
    });
    test("an edit in one runs the triggers of the other: " + titles[name], () => {
      const run = (containerName: ContainerName): any => {
        const { c, A } = start(containerName, [matrix("A", [text("a"), text("k")]), panel("B", [text("a"), text("k"), text("r", { resetValueIf: "{panel.k} = 5" })])], { v: [{ k: 1, r: "x" }] });
        A.edit(0, "k", 5);
        return plain(c.stored());
      };
      const expected = inSurvey(() => run("survey"));
      expect(expected, "the survey").toEqual({ v: [{ k: 5 }] });
      expect(run(name)).toEqual(expected);
    });
    test("{panel.x} reads a field only the sharer has, and expression fields follow an edit: " + titles[name], () => {
      const run = (containerName: ContainerName): any => {
        const { c, A, B } = start(containerName, [
          panel("A", [text("a"), { type: "expression", name: "e", expression: "{panel.d} + 1" }]),
          panel("B", [text("a"), text("d", { inputType: "number" }), { type: "expression", name: "f", expression: "{panel.a} * 2" }])], { v: [{ a: 1, d: 1 }] });
        B.edit(0, "d", 5);
        A.edit(0, "a", 4);
        return [A.values("e"), B.values("f"), plain(c.stored())];
      };
      const expected = inSurvey(() => run("survey"));
      expect(expected, "the survey").toEqual([[6], [8], { v: [{ a: 4, d: 5, e: 6, f: 8 }] }]);
      expect(run(name)).toEqual(expected);
    });
  });
});

// A record without an object: its page was never opened. It gives what an opened one gives, and what the survey gives.
describe("records that were never opened", () => {
  type Place = "panel" | "column" | "detail";
  const places: Array<Place> = ["panel", "column", "detail"];
  const count = 3;
  const createSurvey = (place: Place | "survey", elements: Array<any>, data: any, pageSize: number, json?: any): SurveyModel => {
    const owner: any = place === "panel" ? { type: "paneldynamic", name: "O", templateElements: elements } :
      { type: "matrixdynamic", name: "O", rowCount: 0, columns: place === "column" ? elements.map(toColumn) : [{ name: "col", cellType: "text" }] };
    if (place === "detail") {
      owner.detailPanelMode = "underRow";
      owner.detailElements = elements;
    }
    if (pageSize > 0) owner.pageSize = pageSize;
    const survey = new SurveyModel(Object.assign({ elements: (place === "survey" ? elements : [owner]).concat([text("x"), text("y")]) }, json));
    survey.data = place === "survey" ? plain(data) : { O: Array.from({ length: count }, () => plain(data)) };
    if (place === "panel") {
      (<QuestionPanelDynamicModel>survey.getQuestionByName("O")).panels;
    }
    if (place === "column" || place === "detail") {
      const rows = (<QuestionMatrixDynamicModel>survey.getQuestionByName("O")).visibleRows;
      if (place === "detail") rows.forEach(row => { row.showDetailPanel(); });
    }
    return survey;
  };
  // The answer afterwards in the survey, in every record not paged, and paged: in the opened record and in the others.
  const check = (place: Place, elements: Array<any>, data: any, act: (survey: SurveyModel) => void, expected: any, json?: any, unopened: any = expected): void => {
    const run = (where: Place | "survey", pageSize: number): any => {
      const survey = createSurvey(where, elements, data, pageSize, json);
      act(survey);
      return where === "survey" ? survey.getValue("v") : survey.getValue("O").map((record: any) => record.v);
    };
    const all = Array.from({ length: count }, () => expected);
    expect(run("survey", 0), "the survey").toEqual(expected);
    expect(run(place, 0), "not paged").toEqual(all);
    expect(run(place, 1), "paged").toEqual(all.map((_, i) => i === 0 ? expected : unopened));
  };
  const set = (...values: Array<[string, number]>): ((survey: SurveyModel) => void) => (survey: SurveyModel): void => {
    values.forEach(val => { survey.setValue(val[0], val[1]); });
  };
  places.forEach(place => {
    ["onHidden", "onHiddenContainer"].forEach(clearInvisibleValues => {
      const json = { clearInvisibleValues };
      const title = place + ", " + clearInvisibleValues + ": ";
      // Known limitation: an unopened row keeps the answer a detail question hides, a question that shares nothing included.
      const kept = place === "detail" ? "z" : undefined;
      test(title + "a question that shares nothing hides", () => {
        check(place, [shared("text", "h1", { visibleIf: "{x} != 1" })], { v: "z" }, set(["x", 1]), undefined, json, kept);
      });
      test(title + "one of two sharers hides, the first and the second", () => {
        check(place, [shared("text", "h1", { visibleIf: "{x} != 1" }), shared("text", "h2")], { v: "z" }, set(["x", 1]), "z", json);
        check(place, [shared("text", "h1"), shared("text", "h2", { visibleIf: "{x} != 1" })], { v: "z" }, set(["x", 1]), "z", json);
      });
      test(title + "both hide, one after the other and together", () => {
        const elements = [shared("text", "h1", { visibleIf: "{x} != 1" }), shared("text", "h2", { visibleIf: "{y} != 1" })];
        check(place, elements, { v: "z" }, set(["x", 1], ["y", 1]), undefined, json, kept);
        check(place, elements, { v: "z" }, set(["y", 1], ["x", 1]), undefined, json, kept);
        const together = [shared("text", "h1", { visibleIf: "{x} != 1" }), shared("text", "h2", { visibleIf: "{x} != 1" })];
        check(place, together, { v: "z" }, set(["x", 1]), undefined, json, kept);
      });
      test(title + "two sharers with opposite conditions swap", () => {
        // The questions run in turn: the first hides before the second shows, so nobody shows the answer in between.
        const first = [shared("text", "h1", { visibleIf: "{x} != 1" }), shared("text", "h2", { visibleIf: "{x} = 1" })];
        check(place, first, { v: "z" }, set(["x", 1]), undefined, json, kept);
        // The second shows before the first hides, and the way back is the first case.
        const second = [shared("text", "h1", { visibleIf: "{x} = 1" }), shared("text", "h2", { visibleIf: "{x} != 1" })];
        check(place, second, { v: "z" }, set(["x", 1]), "z", json);
        check(place, second, { v: "z" }, set(["x", 1], ["x", 0]), undefined, json, kept);
      });
    });
    test(place + ", onComplete: one hidden, both hidden, a swap", () => {
      const act = (survey: SurveyModel): void => { survey.setValue("x", 1); survey.doComplete(); };
      check(place, [shared("text", "h1", { visibleIf: "{x} != 1" }), shared("text", "h2")], { v: "z" }, act, "z");
      check(place, [shared("text", "h1", { visibleIf: "{x} != 1" }), shared("text", "h2", { visibleIf: "{x} != 1" })], { v: "z" }, act, undefined);
      check(place, [shared("text", "h1", { visibleIf: "{x} != 1" }), shared("text", "h2", { visibleIf: "{x} = 1" })], { v: "z" }, act, "z");
    });
    [clean, complete].forEach(func => {
      const act = (survey: SurveyModel): void => { func(<any>{ survey }); };
      const actTitle = func === clean ? "clearIncorrectValues" : "completion";
      test(place + ", " + actTitle + ": question types with different rules", () => {
        check(place, [shared("dropdown", "q1", { choices: [1, 2] }), shared("text", "q2")], { v: "foo" }, act, "foo");
        check(place, checkboxes, { v: [1, 3] }, act, [1, 3]);
        check(place, [shared("dropdown", "q1", { choices: [1, 2] }), shared("dropdown", "q2", { choicesLazyLoadEnabled: true })], { v: 7 }, act, 7);
      });
      test(place + ", " + actTitle + ": a sharer whose choices come from a request", () => {
        const proto: any = ChoicesRestful.prototype;
        const sendRequest = proto.sendRequest;
        proto.sendRequest = function (): void { };
        ChoicesRestful.clearCache();
        try {
          check(place, [shared("checkbox", "q1", { choices: [1, 2] }), shared("checkbox", "q2", { choicesByUrl: { url: "http://test/numbers" } })], { v: [1, 3] }, act, [1, 3]);
        } finally {
          proto.sendRequest = sendRequest;
          ChoicesRestful.clearCache();
        }
      });
      if (place === "column") return;
      test(place + ", " + actTitle + ": a sharer that holds records", () => {
        check(place, [shared("checkbox", "q1", { choices: [1, 2] }), shared("paneldynamic", "q2", { templateElements: [text("a")] })], { v: [{ a: 1 }] }, act, [{ a: 1 }]);
      });
    });
  });
  (<Array<Place>>["panel", "column"]).forEach(place => {
    test(place + ", onHidden: questions with one name", () => {
      const json = { clearInvisibleValues: "onHidden" };
      const elements = [text("a", { valueName: "v", visibleIf: "{x} = 5" }), text("a", { valueName: "w", visibleIf: "{x} != 9" })];
      check(place, elements, { v: 1, w: 2 }, set(["x", 1]), 1, json);
    });
  });
  test("panel, onHidden: questions with one name and no value name", () => {
    check("panel", [text("v", { visibleIf: "{x} != 1" }), text("v")], { v: "z" }, set(["x", 1]), "z", { clearInvisibleValues: "onHidden" });
  });
  test("panel, onHidden: a sharer in a hidden panel doesn't keep the answer", () => {
    check("panel", [shared("text", "h1", { visibleIf: "{x} != 1" }), { type: "panel", name: "p", visible: false, elements: [shared("text", "h2")] }],
      { v: "z" }, set(["x", 1]), undefined, { clearInvisibleValues: "onHidden" });
  });
  test("a hidden owner: a visible sharer in it doesn't keep the answer", () => {
    [0, 1].forEach(pageSize => {
      const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "O", pageSize, visibleIf: "{x} != 1", clearIfInvisible: "none",
        templateElements: [shared("text", "h1"), shared("text", "h2")] }, text("x")] });
      survey.data = { O: [{ v: "z" }, { v: "z" }, { v: "z" }] };
      (<QuestionPanelDynamicModel>survey.getQuestionByName("O")).panels;
      survey.setValue("x", 1);
      survey.doComplete();
      expect(survey.data.O, "pageSize " + pageSize).toEqual([{}, {}, {}]);
    });
  });
  // The records of a survey whose owner is not paged and paged: the same result is expected.
  const checkOwner = (owner: any, records: Array<any>, act: (survey: SurveyModel) => void, expected: Array<any>): void => {
    [0, 1].forEach(pageSize => {
      const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [Object.assign({ name: "O", pageSize }, owner), text("x"), text("y")] });
      survey.data = { O: plain(records) };
      const question: any = survey.getQuestionByName("O");
      expect((question.panels || question.visibleRows).length, "the objects are built, pageSize " + pageSize).toBe(pageSize || records.length);
      act(survey);
      expect(survey.getValue("O"), "pageSize " + pageSize).toEqual(expected);
    });
  };
  const hidingSharers = [shared("text", "h1", { visibleIf: "{y} != 1" }), shared("text", "h2")];
  const numbered = [1, 2, 3].map(k => ({ v: "z", k }));
  test("onHidden: a sharer in a hidden owner doesn't keep the answer", () => {
    checkOwner({ type: "paneldynamic", clearIfInvisible: "none", visibleIf: "{x} != 1", templateElements: hidingSharers.concat(text("k")) },
      numbered, set(["x", 1], ["y", 1], ["x", 0]), [{ k: 1 }, { k: 2 }, { k: 3 }]);
  });
  test("onHidden: a sharer in a panel templateVisibleIf hides doesn't keep the answer", () => {
    checkOwner({ type: "paneldynamic", clearIfInvisible: "none", templateVisibleIf: "{x} != 1 or {panel.k} = 1", templateElements: hidingSharers.concat(text("k")) },
      numbered, set(["x", 1], ["y", 1], ["x", 0]), [{ v: "z", k: 1 }, { k: 2 }, { k: 3 }]);
  });
  const hiddenRows = { clearIfInvisible: "none", rowsVisibleIf: "{x} != 1 or {row.k} = 1", columns: hidingSharers.concat(text("k")).map(toColumn) };
  test("onHidden: a sharer in a row rowsVisibleIf hides doesn't keep the answer", () => {
    const owner = Object.assign({ type: "matrixdynamic", rowCount: 0 }, hiddenRows);
    checkOwner(owner, numbered, set(["x", 1], ["y", 1], ["x", 0]), [{ v: "z", k: 1 }, { k: 2 }, { k: 3 }]);
    const act = (survey: SurveyModel): void => { set(["x", 1], ["y", 1])(survey); survey.doComplete(); };
    checkOwner(owner, numbered, act, [{ v: "z", k: 1 }, { k: 2 }, { k: 3 }]);
  });
  test("onHidden: a sharer in a hidden row of a matrix with fixed rows doesn't keep the answer", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [Object.assign({ type: "matrixdropdown", name: "O", rows: ["r1", "r2"] }, hiddenRows)] });
    survey.data = { O: { r1: { v: "z", k: 1 }, r2: { v: "z", k: 2 } } };
    expect((<any>survey.getQuestionByName("O")).visibleRows).toHaveLength(2);
    set(["x", 1], ["y", 1])(survey);
    expect(survey.getValue("O")).toEqual({ r1: { v: "z", k: 1 }, r2: { k: 2 } });
  });
  test("onHidden: a value name that looks like the place of a sharer of another one doesn't mix their states", () => {
    checkOwner({ type: "paneldynamic", templateElements: [shared("text", "h1", { visibleIf: "{x} = 9" }), shared("text", "h2", { visibleIf: "{x} = 8" }),
      text("v/1", { visibleIf: "{y} != 1" }), text("1/v", { visibleIf: "{y} != 1" })] },
    [{ v: "z", "v/1": 1, "1/v": 1 }, { v: "z", "v/1": 1, "1/v": 1 }], set(["x", 1], ["x", 2]), [{ v: "z", "v/1": 1, "1/v": 1 }, { v: "z", "v/1": 1, "1/v": 1 }]);
  });
  test("a quiet validation judges a question on another page that shares its value with one whose choices are loaded lazily", () => {
    const lazy = shared("dropdown", "q2", { choicesLazyLoadEnabled: true });
    const short = shared("text", "q1", { validators: [{ type: "text", minLength: 3 }] });
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "O", pageSize: 1, templateElements: [short, lazy] }] });
    survey.data = { O: [{ v: "abc" }, { v: "abcd" }, { v: "abc" }] };
    const owner = <any>survey.getQuestionByName("O");
    owner.pageIndex = 1;
    owner.panels[0].getQuestionByName("q1").value = "a";
    owner.pageIndex = 0;
    expect(survey.getValue("O")[1], "#1: the edit is stored").toEqual({ v: "a" });
    expect(survey.validate(false), "#2: quiet").toBe(false);
    survey.setValue("O", [{ v: "abc" }, { v: "abcd" }, { v: "abc" }]);
    expect(survey.validate(false), "#3: corrected").toBe(true);
  });
  test("a panel around the question hides under onHiddenContainer: the answer goes, whoever shares it", () => {
    ["panel", "detail"].forEach((place: Place) => {
      const kept = place === "detail" ? "z" : undefined;
      check(place, [{ type: "panel", name: "p", visibleIf: "{x} != 1", elements: [shared("text", "h1", { visibleIf: "{y} != 5" }), text("t")] }, shared("text", "h2")],
        { v: "z" }, set(["x", 1]), undefined, { clearInvisibleValues: "onHiddenContainer" }, kept);
    });
  });
  test("known limitation: a row whose detail panel was never opened doesn't know the detail question that shares a column's answer", () => {
    const run = (pageSize: number, isOpened: boolean): any => {
      const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "O", rowCount: 0, pageSize, detailPanelMode: "underRow",
        columns: [{ name: "c", cellType: "dropdown", choices: [1, 2] }], detailElements: [{ type: "dropdown", name: "d", valueName: "c", choices: [3, 4] }] }] });
      survey.data = { O: [{ c: 3 }, { c: 3 }] };
      const rows = (<QuestionMatrixDynamicModel>survey.getQuestionByName("O")).visibleRows;
      if (isOpened) rows.forEach(row => { row.showDetailPanel(); });
      survey.doComplete();
      return survey.data.O;
    };
    expect(run(0, true), "#1: opened").toEqual([{ c: 3 }, { c: 3 }]);
    expect(run(0, false), "#2: not opened").toEqual([{}, {}]);
    expect(run(1, false), "#3: a row that was never built is judged by the template").toEqual([{}, { c: 3 }]);
  });
});

describe("the survey", () => {
  test("a question in a choice's panel and one outside it don't keep each other's answer", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [
      { type: "checkbox", name: "cb", choices: [{ value: 1, elements: [shared("text", "in")] }] },
      shared("text", "out", { visibleIf: "{x} != 1" }), text("x")] });
    survey.data = { cb: [1], v: "z" };
    expect((<Question>survey.getQuestionByName("in"))?.isVisible, "#1").toBe(true);
    survey.setValue("x", 1);
    expect(survey.data, "#2").toEqual({ cb: [1], x: 1 });
  });
  test("two questions in the panel of one choice: the visible one keeps the answer", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [
      { type: "checkbox", name: "cb", choices: [{ value: 1, elements: [shared("text", "in1", { visibleIf: "{x} != 1" }), shared("text", "in2")] }] }, text("x")] });
    survey.data = { cb: [1], v: "z" };
    expect((<Question>survey.getQuestionByName("in2"))?.isVisible, "#1").toBe(true);
    survey.setValue("x", 1);
    expect(survey.data, "#2").toEqual({ cb: [1], v: "z", x: 1 });
  });
});
