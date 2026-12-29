import { describe, expect, test, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { ArrayDataSource } from "../../src/data-source/data-sources";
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
// Every records type: the survey's push and fill, and the question computes e and writes it.
const recordPins = {
  pushWithout: { stored: { ...W, ...computed }, shown: { ...W, ...computed }, events: 1 },
  pushWith: { stored: { ...V, "o-Comment": "zz", ...computed }, shown: { ...V, ...derived, ...computed }, events: 2 },
  buildWithout: { stored: { ...W, ...computed }, shown: { ...W, ...computed }, events: 0 },
  buildWith: { stored: { ...V, "o-Comment": "zz", ...computed }, shown: { ...V, ...derived, ...computed }, events: 0 }
};
// A matrix builds its rows when they are read, and a detail panel when it opens: that build writes e.
const matrixPins = {
  ...recordPins,
  buildWithout: { ...recordPins.buildWithout, events: 1 },
  buildWith: { ...recordPins.buildWith, events: 1 }
};
const pins: { [name in ContainerName]: IPushPins } = {
  survey: {
    pushWithout: { stored: W, shown: W, events: 0 },
    pushWith: { stored: { ...V, "o-Comment": "zz" }, shown: { ...V, ...derived }, events: 1 },
    buildWithout: { stored: W, shown: W, events: 0 },
    buildWith: { stored: { ...V, "o-Comment": "zz" }, shown: { ...V, ...derived }, events: 0 }
  },
  dynamicPanel: recordPins,
  matrixCell: matrixPins,
  matrixDetail: matrixPins,
  composite: {
    // o shows Other with the text "zz"; the composite doesn't store the comment made from it.
    pushWithout: { stored: W, shown: W, events: 1 },
    pushWith: { stored: V, shown: { ...V, ...derived }, events: 1 },
    buildWithout: { stored: W, shown: W, events: 0 },
    buildWith: { stored: V, shown: { ...V, ...derived }, events: 0 }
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
// A created record holds every static default of its template, the matrix's detail panel included. e is computed by
// the built question: a matrix computes it when it builds its rows, a Dynamic Panel when it builds its panels.
const full = { s: "sd", e: "ed", d: "dd" };
const statics = { s: "sd", d: "dd" };
const shownNew = full;
const recordRows: Array<IRecordRow> = [
  { name: "addRow / addPanel, rendered", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); add(kit); return kit; },
    data: same([full]), events: same(1), shown: same([shownNew]) },
  { name: "addRow / addPanel, nothing rendered", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); add(kit); return kit; },
    data: same([full]), events: same(1), shown: same([shownNew]) },
  // The stored first record takes no static default; its built object writes e.
  { name: "addRow / addPanel, paged with pageSize 1", kinds: dyn,
    run: k => { const kit = create(k, { pageSize: 1 }, [{ a: "x" }]); render(kit); items(kit); add(kit); return kit; },
    data: same([{ a: "x", e: "ed" }, full]), events: same(2), shown: same([shownNew]) },
  { name: "count growth", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); setCount(kit, 2); return kit; },
    data: same([full, full]), events: same(1), shown: same([shownNew, shownNew]) },
  { name: "padding to the count at the first render", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 2 } : { rowCount: 2 }); render(kit); return kit; },
    data: byKind([statics, statics], [full, full]), events: same(0),
    built: same([full, full]), buildEvents: byKind(1, 0), shown: same([shownNew, shownNew]) },
  { name: "a stored record shorter than the count", kinds: dyn,
    run: k => { const kit = create(k, k === "pd" ? { panelCount: 2 } : { rowCount: 2 }, [{ a: "x" }]); render(kit); return kit; },
    data: byKind([{ a: "x" }], [{ a: "x", e: "ed" }]), events: same(0),
    built: same([{ a: "x", e: "ed" }]), buildEvents: byKind(1, 0), shown: same([{ a: "x", e: "ed" }]) },
  { name: "minRowCount / minPanelCount raised", kinds: dyn,
    run: k => {
      const kit = create(k, k === "pd" ? { panelCount: 0 } : {}); render(kit); items(kit); kit.events = 0;
      if (k === "pd") kit.q.minPanelCount = 2; else kit.q.minRowCount = 2;
      return kit;
    },
    data: same([full, full]), events: same(1), shown: same([shownNew, shownNew]) },
  // Both types store the new record with its default record and what the built object computed in one write.
  { name: "defaultRowValue / defaultPanelValue, add", kinds: dyn,
    run: k => {
      const kit = create(k, k === "pd" ? { panelCount: 0, defaultPanelValue: { a: "dr", s: "drs" } } : { defaultRowValue: { a: "dr", s: "drs" } });
      render(kit); items(kit); add(kit); return kit;
    },
    data: same([{ a: "dr", s: "drs", e: "ed", d: "dd" }]), events: same(1),
    shown: same([{ a: "dr", s: "drs", e: "ed", d: "dd" }]) },
  { name: "defaultRowValue / defaultPanelValue, the count", kinds: dyn,
    run: k => {
      const kit = create(k, k === "pd" ? { panelCount: 1, defaultPanelValue: { a: "dr" } } : { rowCount: 1, defaultRowValue: { a: "dr" } });
      render(kit); return kit;
    },
    data: byKind([{ a: "dr", ...statics }], [{ a: "dr", ...full }]), events: same(0),
    built: same([{ a: "dr", ...full }]), buildEvents: byKind(1, 0), shown: same([{ a: "dr", ...full }]) },
  { name: "copyDefaultValueFromLastEntry", kinds: dyn,
    run: k => { const kit = create(k, { copyDefaultValueFromLastEntry: true }, [{ a: "x", s: "other" }]); render(kit); items(kit); add(kit); return kit; },
    data: same([{ a: "x", s: "other", e: "ed" }, { a: "x", s: "other", e: "ed", d: "dd" }]), events: same(1),
    shown: same([{ a: "x", s: "other", e: "ed" }, { a: "x", s: "other", e: "ed", d: "dd" }]) },
  { name: "the question's own defaultValue", kinds: all,
    run: k => { const kit = create(k, { defaultValue: k === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }, { s: "y" }] }); render(kit); return kit; },
    data: byKind([{ a: "x", ...statics }, { s: "y", d: "dd" }], [{ a: "x", ...full }, { s: "y", e: "ed", d: "dd" }], { r1: { a: "x", ...statics } }),
    events: same(0),
    built: byKind([{ a: "x", ...full }, { s: "y", e: "ed", d: "dd" }], [{ a: "x", ...full }, { s: "y", e: "ed", d: "dd" }],
      { r1: { a: "x", ...full }, r2: full }),
    buildEvents: byKind(1, 0, 1),
    shown: byKind([{ a: "x", ...full }, { s: "y", e: "ed", d: "dd" }], [{ a: "x", ...full }, { s: "y", e: "ed", d: "dd" }],
      [{ a: "x", ...full }, shownNew]) },
  // A stored record without the keys: no static default reaches it; the built object writes e.
  { name: "a stored record without the keys", kinds: all,
    run: k => { const kit = create(k, {}, k === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }]); render(kit); return kit; },
    data: byKind([{ a: "x" }], [{ a: "x", e: "ed" }], { r1: { a: "x" } }), events: same(0),
    built: byKind([{ a: "x", e: "ed" }], [{ a: "x", e: "ed" }], { r1: { a: "x", e: "ed" }, r2: full }),
    buildEvents: byKind(1, 0, 1),
    shown: byKind([{ a: "x", e: "ed" }], [{ a: "x", e: "ed" }], [{ a: "x", e: "ed" }, shownNew]) },
  { name: "a matrixdropdown with nothing stored", kinds: ["fixed"],
    run: k => { const kit = create(k, {}); render(kit); return kit; },
    data: same(undefined), events: same(0), built: same({ r1: full, r2: full }), buildEvents: same(1), shown: same([shownNew, shownNew]) }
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

describe("container fill: a created record and its build, every records type", () => {
  // h: a template question with a static default, shown only when a is "x" (a detail question of a matrix).
  const hiddenDetail = [{ type: "text", name: "d", defaultValue: "dd" }, { type: "text", name: "h", defaultValue: "hd", visibleIf: "{row.a} = 'x'" }];
  const hiddenTemplate = [{ type: "text", name: "a" }, { type: "text", name: "s", defaultValue: "sd" },
    { type: "text", name: "h", defaultValue: "hd", visibleIf: "{panel.a} = 'x'" }];
  const hiddenJson = (kind: Kind): any => kind === "pd" ? { templateElements: hiddenTemplate, panelCount: 0 } :
    { detailElements: hiddenDetail, columns: [{ name: "a", cellType: "text" }, { name: "s", cellType: "text", defaultValue: "sd" },
      { name: "hc", cellType: "text", defaultValue: "hcd", visibleIf: "{row.a} = 'x'" }] };
  all.forEach(kind => {
    test("clearInvisibleValues onHidden: a created record holds no default of a template question its condition hides [" + kind + "]", () => {
      const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [Object.assign(
        kind === "pd" ? { type: "paneldynamic", name: "q" } :
          kind === "md" ? { type: "matrixdynamic", name: "q", rowCount: 0, detailPanelMode: "underRow" } :
            { type: "matrixdropdown", name: "q", rows: ["r1"], detailPanelMode: "underRow" }, hiddenJson(kind))] });
      const q = <any>survey.getQuestionByName("q");
      q.onFirstRendering();
      if (kind === "pd") q.addPanel(); else if (kind === "md") q.addRow(); else q.visibleRows;
      const record = kind === "fixed" ? survey.data.q.r1 : survey.data.q[0];
      expect(record.h, "the hidden question's default is not stored").toBeUndefined();
      expect(record.s, "a shown question's default is").toBe("sd");
      if (kind !== "pd") {
        expect(record.d, "the detail default is stored").toBe("dd");
        // A cell in a column hidden by its condition keeps its default, as before.
        expect(record.hc, "a column hidden by its condition keeps its default").toBe("hcd");
      }
    });
  });
  // A matrix in a new row's detail panel (a new panel) stores its padded records when it is first shown (Bug#12147).
  all.forEach(kind => {
    test("a nested matrix in a new record stores its padded records at its first show [" + kind + "]", () => {
      const inner = { type: "matrixdynamic", name: "inner", rowCount: 2, columns: [{ name: "c1", cellType: "text" }] };
      const survey = new SurveyModel({ elements: [kind === "pd" ? { type: "paneldynamic", name: "q", panelCount: 0, templateElements: [inner] } :
        kind === "md" ? { type: "matrixdynamic", name: "q", rowCount: 0, detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], detailElements: [inner] } :
          { type: "matrixdropdown", name: "q", rows: ["r1"], detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], detailElements: [inner] }] });
      const q = <any>survey.getQuestionByName("q");
      q.onFirstRendering();
      if (kind === "pd") {
        q.addPanel();
        q.panels[0].getQuestionByName("inner").onFirstRendering();
      } else {
        if (kind === "md") q.addRow();
        q.visibleRows[0].showDetailPanel();
        q.visibleRows[0].detailPanel.getQuestionByName("inner").onFirstRendering();
      }
      const record = kind === "fixed" ? survey.data.q.r1 : survey.data.q[0];
      expect(record.inner, "the padded records are stored").toStrictEqual([{}, {}]);
    });
  });
  // A value code sets while the object is created is stored, as the survey stores a value set from code.
  all.forEach(kind => {
    test("a value set from code while the object is created is stored [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [kind === "pd" ? { type: "paneldynamic", name: "q", templateElements: [{ type: "text", name: "a" }] } :
        kind === "md" ? { type: "matrixdynamic", name: "q", rowCount: 1, detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }] } :
          { type: "matrixdropdown", name: "q", rows: ["r1"], detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }] }] });
      const q = <any>survey.getQuestionByName("q");
      if (kind === "pd") {
        survey.onDynamicPanelAdded.add((_, options) => { options.panel.getQuestionByName("a").value = "code"; });
        survey.data = { q: [{ a: "x" }] };
        q.addPanel();
        expect(plain(survey.data.q), "stored").toStrictEqual([{ a: "x" }, { a: "code" }]);
        return;
      }
      q.onHasDetailPanelCallback = (): boolean => true;
      q.onCreateDetailPanelCallback = (row: MatrixDropdownRowModelBase, panel: any): void => {
        panel.addNewQuestion("text", "q1");
        panel.getQuestionByName("q1").value = row.getValue("a");
      };
      q.value = kind === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }];
      let events = 0;
      survey.onValueChanged.add(() => { events++; });
      q.visibleRows[0].showDetailPanel();
      expect(q.visibleRows[0].detailPanel.getQuestionByName("q1").value, "shown").toBe("x");
      expect(plain(q.value), "stored when the panel binds").toStrictEqual(kind === "fixed" ? { r1: { a: "x", q1: "x" } } : [{ a: "x", q1: "x" }]);
      expect(events, "one write").toBe(1);
    });
  });
  // Two questions on one value name compute different values: the record holds the last one's.
  all.forEach(kind => {
    const shared = [{ type: "text", name: "s1", valueName: "v", defaultValueExpression: "1+1" },
      { type: "text", name: "s2", valueName: "v", defaultValueExpression: "2+2" }];
    const createShared = (count: number, data?: any): { survey: SurveyModel, q: any } => {
      const matrix = { name: "q", detailPanelMode: "underRow", columns: [{ name: "a", cellType: "text" }], detailElements: shared };
      const survey = new SurveyModel({ elements: [kind === "pd" ? { type: "paneldynamic", name: "q", panelCount: count, templateElements: shared } :
        Object.assign(kind === "md" ? { type: "matrixdynamic", rowCount: count } : { type: "matrixdropdown", rows: ["r1"] }, matrix)] });
      if (data) survey.data = data;
      return { survey: survey, q: survey.getQuestionByName("q") };
    };
    const buildShared = (q: any): void => {
      q.onFirstRendering();
      if (kind === "pd") q.panels; else q.visibleRows.forEach((row: any) => row.showDetailPanel());
    };
    const recordOf = (survey: SurveyModel): any => kind === "fixed" ? survey.data.q.r1 : survey.data.q[0];
    test("two questions on one valueName with different computed values: the record holds the last one's [" + kind + "]", () => {
      const created = createShared(1);
      buildShared(created.q);
      expect(recordOf(created.survey).v, "a new record").toBe(4);
      const loaded = createShared(1, { q: kind === "fixed" ? { r1: { a: "x" } } : [{ a: "x" }] });
      buildShared(loaded.q);
      expect(recordOf(loaded.survey), "a loaded record").toStrictEqual({ a: "x", v: 4 });
      if (kind === "fixed") return;
      const added = createShared(0);
      buildShared(added.q);
      if (kind === "pd") added.q.addPanel(); else added.q.addRow();
      buildShared(added.q);
      expect(recordOf(added.survey).v, "an added record").toBe(4);
    });
  });
  // A page move shows each stored record as it is stored: a missing key shows no default.
  dyn.forEach(kind => {
    test("a page move fills by the stored record: a missing key shows no default [" + kind + "]", () => {
      const kit = create(kind, { pageSize: 1 }, [{ a: "x" }, { a: "y" }]);
      render(kit);
      items(kit);
      kit.q.nextPage();
      const shown = shownValues(kit);
      expect(shown, "the second record").toStrictEqual([{ a: "y", e: "ed" }]);
      kit.q.prevPage();
      expect(shownValues(kit), "the first record").toStrictEqual([{ a: "x", e: "ed" }]);
      expect(dataOf(kit), "stored").toStrictEqual([{ a: "x", e: "ed" }, { a: "y", e: "ed" }]);
    });
  });
});
describe("container fill: what a records question computes and what it is given", () => {
  test("an added row keeps an expression cell that reads a survey value", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "x", defaultValue: 3 },
      { type: "matrixdynamic", name: "q", rowCount: 0, columns: [{ name: "a", cellType: "text" }, { name: "ex", cellType: "expression", expression: "{x} + 1" }] }] });
    const q = <any>survey.getQuestionByName("q");
    q.addRow();
    expect(survey.data.q, "#1: the first add").toEqual([{ ex: 4 }]);
    q.addRow();
    expect(survey.data.q, "#2: an add after the rows are built").toEqual([{ ex: 4 }, { ex: 4 }]);
    expect(q.visibleRows.map((row: any) => row.getQuestionByColumnName("ex").value), "#3: the cells").toEqual([4, 4]);
  });
  ["matrixdynamic", "paneldynamic"].forEach(type => {
    test("a checkbox's other value pushed into the records is stored as given, and the caller's object is kept [" + type + "]", () => {
      const checkbox = { type: "checkbox", name: "c", choices: ["a", "b"], showOtherItem: true };
      const survey = new SurveyModel({ elements: [type === "paneldynamic" ? { type: type, name: "q", templateElements: [checkbox] } :
        { type: type, name: "q", rowCount: 0, columns: [Object.assign({ cellType: "checkbox" }, checkbox)] }] });
      const q = <any>survey.getQuestionByName("q");
      q.value = [{ c: ["a"] }];
      if (type === "paneldynamic") q.panels; else q.visibleRows;
      const v = [{ c: ["b", "yy"] }];
      q.value = v;
      expect(v, "#1: the caller's object").toEqual([{ c: ["b", "yy"] }]);
      expect(survey.data.q, "#2: stored as the survey stores it").toEqual([{ c: ["b", "yy"], "c-Comment": "yy" }]);
    });
  });
  test("an add under paging shows the page of the new record when a row condition reads a copied value", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "q", rowCount: 0, pageSize: 2, copyDefaultValueFromLastEntry: true,
      rowsVisibleIf: "{row.a} = 'x'", columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] }] });
    survey.data = { q: [{ a: "x" }, { a: "x" }] };
    const q = <any>survey.getQuestionByName("q");
    q.visibleRows;
    let added = 0;
    survey.onMatrixRowAdded.add(() => { added++; });
    q.addRow();
    expect(survey.data.q, "#1").toEqual([{ a: "x" }, { a: "x" }, { a: "x" }]);
    expect(q.pageIndex, "#2: the page of the new record").toBe(1);
    expect(added, "#3: onMatrixRowAdded").toBe(1);
  });
});
// A record the matrix pads to reach minRowCount is a created record (composeNewRecord): it shows its column and detail
// defaults and reaches survey.data when the rows are built, on every path that pads. A loaded row shows no default for a
// key it lacks (04).
describe("container fill: a record padded to minRowCount is a created record", () => {
  const json = (options: any = {}): any => ({ elements: [Object.assign({ type: "matrixdynamic", name: "m", minRowCount: 2, detailPanelMode: "underRow",
    detailElements: [{ type: "text", name: "dq", defaultValue: "dd" }],
    columns: [{ name: "a", cellType: "text", defaultValue: "ad" }, { name: "b", cellType: "dropdown", choices: [1, 2], defaultValue: 2 }] }, options)] });
  const cells = (m: any): Array<Array<any>> => m.visibleRows.map((row: any) => row.cells.map((cell: any) => cell.question.value));
  const padded = { a: "ad", b: 2, dq: "dd" };
  const assign: { [name: string]: (survey: SurveyModel) => void } = {
    "survey.data =": survey => { survey.data = { m: [{ a: "x" }] }; },
    "survey.setValue": survey => { survey.setValue("m", [{ a: "x" }]); },
    "survey.mergeData": survey => { survey.mergeData({ m: [{ a: "x" }] }); }
  };
  Object.keys(assign).forEach(path => {
    test(path + ": the padded row shows its defaults and is stored when the rows are built", () => {
      const survey = new SurveyModel(json());
      const m = <any>survey.getQuestionByName("m");
      assign[path](survey);
      expect(cells(m), "#1").toEqual([["x", undefined], ["ad", 2]]);
      expect(plain(survey.data), "#2").toStrictEqual({ m: [{ a: "x" }, padded] });
      m.visibleRows[1].showDetailPanel();
      expect(m.visibleRows[1].detailPanel.getQuestionByName("dq").value, "#3: the detail default").toBe("dd");
    });
  });
  Object.keys(assign).forEach(path => {
    test(path + " after the rows are built: the padded row shows its defaults and is stored", () => {
      const survey = new SurveyModel(json());
      const m = <any>survey.getQuestionByName("m");
      m.visibleRows;
      assign[path](survey);
      expect(cells(m), "#1").toEqual([["x", undefined], ["ad", 2]]);
      expect(plain(survey.data), "#2").toStrictEqual({ m: [{ a: "x" }, padded] });
    });
  });
  [[2, 2], [3, 1]].forEach(counts => {
    test("survey.clear() after the rows are built: the authored count's rows show their defaults and are stored, rowCount " + counts[0] + ", minRowCount " + counts[1], () => {
      const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: counts[0], minRowCount: counts[1], columns: [{ name: "a", cellType: "text", defaultValue: "ad" }] }] });
      const m = <any>survey.getQuestionByName("m");
      m.visibleRows;
      survey.clear();
      const padded = Array.from({ length: Math.max(counts[0], counts[1]) }, () => ({ a: "ad" }));
      expect(cells(m), "#1").toEqual(padded.map(() => ["ad"]));
      expect(plain(survey.data), "#2").toStrictEqual({ m: padded });
    });
  });
  test("survey.data = an empty array: every row is padded", () => {
    const survey = new SurveyModel(json());
    const m = <any>survey.getQuestionByName("m");
    survey.data = { m: [] };
    expect(cells(m), "#1").toEqual([["ad", 2], ["ad", 2]]);
    expect(plain(survey.data), "#2").toStrictEqual({ m: [padded, padded] });
  });
  test("survey.clear() gives the rows of the authored count their defaults", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 2, minRowCount: 1, columns: [{ name: "a", cellType: "text", defaultValue: "ad" }] }] });
    const m = <any>survey.getQuestionByName("m");
    m.onFirstRendering();
    m.visibleRows[0].cells[0].question.value = "z";
    survey.clear();
    expect(cells(m), "#1").toEqual([["ad"], ["ad"]]);
    expect(plain(survey.data), "#2").toStrictEqual({ m: [{ a: "ad" }, { a: "ad" }] });
  });
  test("a write that pads gives the padded record its defaults", () => {
    const survey = new SurveyModel(json());
    const m = <any>survey.getQuestionByName("m");
    m.visibleRows;
    m.value = [{ a: "x" }];
    m.visibleRows[0].cells[0].question.value = "y";
    expect(plain(survey.data), "#1").toStrictEqual({ m: [{ a: "y" }, padded] });
  });
  test("clearInvisibleValues onHidden: a padded record holds no default of a detail question its condition hides", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "matrixdynamic", name: "m", minRowCount: 2, detailPanelMode: "underRow",
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", defaultValue: "bd" }],
      detailElements: [{ type: "text", name: "h", defaultValue: "hd", visibleIf: "{row.a} = 'x'" }] }] });
    const m = <any>survey.getQuestionByName("m");
    survey.data = { m: [{ a: "y" }] };
    expect(cells(m), "#1").toEqual([["y", undefined], [undefined, "bd"]]);
    expect(plain(survey.data), "#2").toStrictEqual({ m: [{ a: "y" }, { b: "bd" }] });
  });
  test("remote data is not padded", () => {
    const survey = new SurveyModel(json());
    const m = <any>survey.getQuestionByName("m");
    const source = ArrayDataSource.fromArray([{ a: "x" }]);
    m.dataSource = source;
    m.visibleRows;
    expect(source.array.length, "#1: one record, as given (remote data counts as new: it gets its defaults)").toBe(1);
    expect(m.visibleRows.length, "#2").toBe(1);
  });
});
