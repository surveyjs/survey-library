import { describe, expect, test, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { ContainerName, IContainer, containerNames, fixedNames, titles, createContainer, clearContainers, plain } from "./container-kit";

// What master does today when a container's value goes into its questions: pushed from code into a built container,
// or read by questions built later from stored data. Then the paths that create a new record.

const inner = [
  { type: "text", name: "t" },
  { type: "text", name: "d", defaultValue: "def" },
  { type: "text", name: "e", defaultValueExpression: "'ed'" },
  { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
  { type: "dropdown", name: "s", choices: ["a"], showOtherItem: true },
  { type: "dropdown", name: "o", choices: ["a"], showOtherItem: true }
];
// d: a missing key with a static default; e: a missing key with defaultValueExpression; c-Comment, s-Comment: comments
// without a value, then with one; o: a value that is not a choice, from which the question derives its comment.
const withoutValues = { t: "x", "c-Comment": "note", "s-Comment": "other text" };
const withValues = { t: "x", c: "a", "c-Comment": "note", s: "other", "s-Comment": "other text", o: "zz" };
const names = ["t", "d", "e", "c", "s", "o"];
// What the questions show, in the shape of the data: a non-empty value under its name, a comment under name-Comment.
const shownOf = (container: IContainer): any => {
  const res: any = {};
  names.forEach(name => {
    const q = container.q(name);
    if (!q.isEmpty()) res[name] = q.value;
    if (q.comment) res[name + "-Comment"] = q.comment;
  });
  return res;
};
const wrapOf = (name: ContainerName, val: any): any => {
  const container = createContainer(name, []);
  clearContainers();
  return container.wrap(plain(val));
};

interface IPin { stored: any, shown: any, events: number }
interface IPushPins { pushWithout: IPin, pushWith: IPin, buildWithout: IPin, buildWith: IPin }
const W = withoutValues;
const V = withValues;
const derived = { o: "other", "o-Comment": "zz" };
const computed = { e: "ed" };
const statics = { d: "def" };
const matrixPins = {
  pushWithout: { stored: { ...W, ...computed }, shown: { ...W, ...computed }, events: 1 },
  // The row stores the derived value: "zz" becomes "other" with the comment "zz".
  pushWith: { stored: { ...V, ...derived, ...computed }, shown: { ...V, ...derived, ...computed }, events: 1 }
};
const pins: { [name in ContainerName]: IPushPins } = {
  survey: {
    pushWithout: { stored: W, shown: W, events: 0 },
    pushWith: { stored: { ...V, "o-Comment": "zz" }, shown: { ...V, ...derived }, events: 1 },
    buildWithout: { stored: W, shown: W, events: 0 },
    buildWith: { stored: { ...V, "o-Comment": "zz" }, shown: { ...V, ...derived }, events: 0 }
  },
  dynamicPanel: {
    pushWithout: { stored: { ...W, ...computed }, shown: { ...W, ...computed }, events: 1 },
    // A push does not derive o's comment for the question, though the record stores it.
    pushWith: { stored: { ...V, "o-Comment": "zz", ...computed }, shown: { ...V, o: "other", ...computed }, events: 2 },
    buildWithout: { stored: { ...W, ...computed }, shown: { ...W, ...computed }, events: 0 },
    buildWith: { stored: { ...V, "o-Comment": "zz", ...computed }, shown: { ...V, ...derived, ...computed }, events: 0 }
  },
  matrixCell: {
    ...matrixPins,
    // The static default fills the missing key and is written; a comment without a value does not reach its cell.
    buildWithout: { stored: { ...W, ...statics, ...computed }, shown: { t: "x", ...statics, ...computed }, events: 1 },
    buildWith: { stored: { ...V, ...statics, ...computed }, shown: { ...V, ...statics, ...computed }, events: 1 }
  },
  matrixDetail: {
    ...matrixPins,
    // The defaults are shown and not written; no comment reaches its question, with a value or without.
    buildWithout: { stored: W, shown: { t: "x", ...statics, ...computed }, events: 0 },
    buildWith: { stored: V, shown: { t: "x", c: "a", s: "other", o: "zz", ...statics, ...computed }, events: 0 }
  },
  composite: {
    // o keeps "zz" and shows no comment.
    pushWithout: { stored: W, shown: W, events: 1 },
    pushWith: { stored: V, shown: V, events: 1 },
    buildWithout: { stored: W, shown: W, events: 0 },
    buildWith: { stored: V, shown: V, events: 0 }
  },
  fixedCell: undefined,
  fixedDetail: undefined
};
pins.fixedCell = pins.matrixCell;
pins.fixedDetail = pins.matrixDetail;

describe("container push: a value set from code into a built container", () => {
  afterEach(() => { clearContainers(); });
  containerNames.concat(fixedNames).forEach(name => {
    [{ key: "pushWithout", val: withoutValues, text: "comments without values" },
      { key: "pushWith", val: withValues, text: "comments with values" }].forEach(item => {
      test(titles[name] + ", " + item.text, () => {
        const pin: IPin = (<any>pins[name])[item.key];
        const container = createContainer(name, inner);
        container.q("t");
        let events = 0;
        container.survey.onValueChanged.add(() => { events++; });
        container.setValue(plain(item.val));
        expect(events, "onValueChanged of the push").toBe(pin.events);
        expect(plain(container.survey.data), "survey.data after the push").toStrictEqual(container.wrap(pin.stored));
        expect(shownOf(container), "what the questions show").toStrictEqual(pin.shown);
        expect(events, "nothing more is written").toBe(pin.events);
      });
    });
  });
});

describe("container fill: questions built from stored data", () => {
  afterEach(() => { clearContainers(); });
  containerNames.concat(fixedNames).forEach(name => {
    [{ key: "buildWithout", val: withoutValues, text: "comments without values" },
      { key: "buildWith", val: withValues, text: "comments with values" }].forEach(item => {
      test(titles[name] + ", " + item.text, () => {
        const pin: IPin = (<any>pins[name])[item.key];
        const container = createContainer(name, inner, { data: wrapOf(name, item.val) });
        let events = 0;
        container.survey.onValueChanged.add(() => { events++; });
        const shown = shownOf(container);
        expect(shown, "what the questions show once built").toStrictEqual(pin.shown);
        expect(events, "onValueChanged of the build").toBe(pin.events);
        expect(plain(container.survey.data), "survey.data once built").toStrictEqual(container.wrap(pin.stored));
      });
    });
  });
});

// A new record. md: a matrixdynamic, fixed: a matrixdropdown with rows r1 and r2, pd: a paneldynamic. Each holds "a"
// (no default), "s" (a static default), "e" (defaultValueExpression) and "d" (a static default; a matrix's detail
// panel, a Dynamic Panel's template).
const detailElements = [{ type: "text", name: "d", defaultValue: "dd" }];
const columns = [{ name: "a", cellType: "text" }, { name: "s", cellType: "text", defaultValue: "sd" },
  { name: "e", cellType: "text", defaultValueExpression: "'ed'" }];
const templateElements = [{ type: "text", name: "a" }, { type: "text", name: "s", defaultValue: "sd" },
  { type: "text", name: "e", defaultValueExpression: "'ed'" }].concat(<any>detailElements);
type Kind = "md" | "fixed" | "pd";
interface IKit { survey: SurveyModel, q: any, kind: Kind, events: number }
function create(kind: Kind, json: any, data?: any): IKit {
  const base: any = kind === "pd" ? { type: "paneldynamic", name: "q", templateElements: templateElements } :
    kind === "md" ? { type: "matrixdynamic", name: "q", rowCount: 0, detailPanelMode: "underRow", columns: columns, detailElements: detailElements } :
      { type: "matrixdropdown", name: "q", rows: ["r1", "r2"], detailPanelMode: "underRow", columns: columns, detailElements: detailElements };
  const survey = new SurveyModel({ elements: [Object.assign(base, json)] });
  if (data !== undefined) survey.data = { q: data };
  const kit: IKit = { survey, q: survey.getQuestionByName("q"), kind, events: 0 };
  survey.onValueChanged.add((_, o) => { if (o.name === "q") kit.events++; });
  return kit;
}
const render = (kit: IKit): void => { kit.q.onFirstRendering(); };
const items = (kit: IKit): Array<any> => kit.kind === "pd" ? kit.q.panels : kit.q.visibleRows;
// What the built objects show; a matrix row's detail panel is opened to read it.
function shownValues(kit: IKit): Array<any> {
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
    ["a", "s", "e", "d"].forEach(n => { const val = get(n).value; if (val !== undefined) res[n] = val; });
    return res;
  });
}
const add = (kit: IKit): void => { kit.events = 0; if (kit.kind === "pd") kit.q.addPanel(); else kit.q.addRow(); };
const setCount = (kit: IKit, n: number): void => { kit.events = 0; if (kit.kind === "pd") kit.q.panelCount = n; else kit.q.rowCount = n; };
const dataOf = (kit: IKit): any => plain(kit.survey.data.q);

interface IRecordRow {
  name: string;
  kinds: Array<Kind>;
  run: (kind: Kind) => IKit;
  // survey.data.q and the onValueChanged count right after the creating call.
  data: (kind: Kind) => any;
  events: (kind: Kind) => number;
  // survey.data.q and the onValueChanged count once a matrix builds its rows (visibleRows); the same if omitted.
  built?: (kind: Kind) => any;
  buildEvents?: (kind: Kind) => number;
  // What the built objects show (the visible page under paging).
  shown: (kind: Kind) => Array<any>;
}
const dyn: Array<Kind> = ["md", "pd"];
const all: Array<Kind> = ["md", "fixed", "pd"];
const same = (val: any) => (): any => val;
const byKind = (md: any, pd: any, fixed?: any) => (kind: Kind): any => kind === "pd" ? pd : kind === "md" ? md : fixed;
// A new matrix row stores its cells' defaults; its detail panel's default is shown and never stored.
const mdNew = { s: "sd", e: "ed" };
const pdNew = { s: "sd", e: "ed", d: "dd" };
const shownNew = { s: "sd", e: "ed", d: "dd" };
const recordRows: Array<IRecordRow> = [
  { name: "addRow / addPanel, rendered", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); add(kit); return kit; },
    data: byKind([mdNew], [pdNew]), events: same(1), shown: same([shownNew]) },
  { name: "addRow / addPanel, nothing rendered", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); add(kit); return kit; },
    data: byKind([mdNew], [pdNew]), events: same(1), shown: same([shownNew]) },
  // The stored first record: the matrix row writes its cell's static default, the Dynamic Panel only its expression.
  { name: "addRow / addPanel, paged with pageSize 1", kinds: dyn,
    run: k => { const kit = create(k, { pageSize: 1 }, [{ a: "x" }]); render(kit); items(kit); add(kit); return kit; },
    data: byKind([{ a: "x", s: "sd", e: "ed" }, mdNew], [{ a: "x", e: "ed" }, pdNew]), events: same(2), shown: same([shownNew]) },
  { name: "count growth", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); setCount(kit, 2); return kit; },
    data: byKind([mdNew, mdNew], [pdNew, pdNew]), events: same(1), shown: same([shownNew, shownNew]) },
  // The padding of an empty value to the count: the matrix computes the expression when it builds its rows.
  { name: "padding to the count at the first render", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 2 } : { rowCount: 2 }); render(kit); return kit; },
    data: byKind([{ s: "sd" }, { s: "sd" }], [pdNew, pdNew]), events: same(0),
    built: byKind([mdNew, mdNew], [pdNew, pdNew]), buildEvents: byKind(1, 0), shown: same([shownNew, shownNew]) },
  { name: "a stored record shorter than the count", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 2 } : { rowCount: 2 }, [{ a: "x" }]); render(kit); return kit; },
    data: byKind([{ a: "x" }], [{ a: "x", e: "ed" }]), events: same(0),
    built: byKind([{ a: "x", s: "sd", e: "ed" }], [{ a: "x", e: "ed" }]), buildEvents: byKind(1, 0),
    shown: byKind([{ a: "x", s: "sd", e: "ed", d: "dd" }], [{ a: "x", e: "ed" }]) },
  { name: "minRowCount / minPanelCount raised", kinds: dyn,
    run: k => {
      const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); kit.events = 0;
      if (k === "pd") kit.q.minPanelCount = 2; else kit.q.minRowCount = 2;
      return kit;
    },
    data: byKind([mdNew, mdNew], [pdNew, pdNew]), events: same(1), shown: same([shownNew, shownNew]) },
  // The Dynamic Panel stores the built panel, then writes the default record over it.
  { name: "defaultRowValue / defaultPanelValue, add", kinds: dyn,
    run: k => {
      const kit = create(k, k === "pd" ? { panelCount: 0, defaultPanelValue: { a: "dr", s: "drs" } } : { defaultRowValue: { a: "dr", s: "drs" } });
      render(kit); items(kit); add(kit); return kit;
    },
    data: byKind([{ a: "dr", s: "drs", e: "ed" }], [{ a: "dr", s: "drs", e: "ed", d: "dd" }]), events: byKind(1, 2),
    shown: same([{ a: "dr", s: "drs", e: "ed", d: "dd" }]) },
  { name: "defaultRowValue / defaultPanelValue, the count", kinds: dyn,
    run: k => {
      const kit = create(k, k === "pd" ? { panelCount: 1, defaultPanelValue: { a: "dr" } } : { rowCount: 1, defaultRowValue: { a: "dr" } });
      render(kit); return kit;
    },
    data: byKind([{ a: "dr" }], [{ a: "dr", s: "sd", e: "ed", d: "dd" }]), events: same(0),
    built: byKind([{ a: "dr", s: "sd", e: "ed" }], [{ a: "dr", s: "sd", e: "ed", d: "dd" }]), buildEvents: byKind(1, 0),
    shown: same([{ a: "dr", s: "sd", e: "ed", d: "dd" }]) },
  { name: "copyDefaultValueFromLastEntry", kinds: dyn,
    run: k => { const kit = create(k, { copyDefaultValueFromLastEntry: true }, [{ a: "x", s: "other" }]); render(kit); items(kit); add(kit); return kit; },
    data: byKind([{ a: "x", s: "other", e: "ed" }, { a: "x", s: "other", e: "ed" }],
      [{ a: "x", s: "other", e: "ed" }, { a: "x", s: "other", e: "ed", d: "dd" }]),
    events: byKind(1, 2),
    shown: byKind([{ a: "x", s: "other", e: "ed", d: "dd" }, { a: "x", s: "other", e: "ed", d: "dd" }],
      [{ a: "x", s: "other", e: "ed" }, { a: "x", s: "other", e: "ed", d: "dd" }]) },
  { name: "the question's own defaultValue", kinds: all,
    run: k => { const kit = create(k, { defaultValue: k === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }, { s: "y" }] }); render(kit); return kit; },
    data: byKind([{ a: "x" }, { s: "y" }], [{ a: "x", s: "sd", e: "ed", d: "dd" }, { s: "y", e: "ed", d: "dd" }], { r1: { a: "x" } }),
    events: same(0),
    built: byKind([{ a: "x", s: "sd", e: "ed" }, { s: "y", e: "ed" }], [{ a: "x", s: "sd", e: "ed", d: "dd" }, { s: "y", e: "ed", d: "dd" }],
      { r1: { a: "x", s: "sd", e: "ed" }, r2: mdNew }),
    buildEvents: byKind(1, 0, 1),
    shown: byKind([{ a: "x", s: "sd", e: "ed", d: "dd" }, { s: "y", e: "ed", d: "dd" }], [{ a: "x", s: "sd", e: "ed", d: "dd" }, { s: "y", e: "ed", d: "dd" }],
      [{ a: "x", s: "sd", e: "ed", d: "dd" }, shownNew]) },
  // A stored record without the keys: a matrix row fills and writes its cells' static defaults, a Dynamic Panel does not.
  { name: "a stored record without the keys", kinds: all,
    run: k => { const kit = create(k, {}, k === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }]); render(kit); return kit; },
    data: byKind([{ a: "x" }], [{ a: "x", e: "ed" }], { r1: { a: "x" } }), events: same(0),
    built: byKind([{ a: "x", s: "sd", e: "ed" }], [{ a: "x", e: "ed" }], { r1: { a: "x", s: "sd", e: "ed" }, r2: mdNew }),
    buildEvents: byKind(1, 0, 1),
    shown: byKind([{ a: "x", s: "sd", e: "ed", d: "dd" }], [{ a: "x", e: "ed" }], [{ a: "x", s: "sd", e: "ed", d: "dd" }, shownNew]) },
  { name: "a matrixdropdown with nothing stored", kinds: ["fixed"],
    run: k => { const kit = create(k, {}); render(kit); return kit; },
    data: same(undefined), events: same(0), built: same({ r1: mdNew, r2: mdNew }), buildEvents: same(1), shown: same([shownNew, shownNew]) }
];

describe("container fill: a new record", () => {
  recordRows.forEach(row => {
    row.kinds.forEach(kind => {
      test(row.name + " [" + kind + "]", () => {
        const kit = row.run(kind);
        expect(dataOf(kit), "survey.data after the call").toStrictEqual(row.data(kind));
        expect(kit.events, "onValueChanged of the call").toBe(row.events(kind));
        kit.events = 0;
        items(kit);
        const built = row.built ? row.built(kind) : row.data(kind);
        expect(dataOf(kit), "survey.data once the rows are built").toStrictEqual(built);
        expect(kit.events, "onValueChanged of building the rows").toBe(row.buildEvents ? row.buildEvents(kind) : 0);
        kit.events = 0;
        expect(shownValues(kit), "what the built objects show").toStrictEqual(row.shown(kind));
        // A matrix row's detail default is shown, and opening the detail panel does not write it.
        expect(kit.events, "onValueChanged of opening the detail panels").toBe(0);
        expect(dataOf(kit), "survey.data after the detail panels open").toStrictEqual(built);
      });
    });
  });
});
