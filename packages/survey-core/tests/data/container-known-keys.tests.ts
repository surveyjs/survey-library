import { afterEach, describe, expect, test, vi } from "vitest";
import { ContainerName, IContainer, clearContainers, containerNames, createContainer, fixedNames, keepEmptyOn, logEvents, plain, blurText, prefixes, titles, toColumn } from "./container-kit";
import { ComponentCollection } from "../../src/question_custom";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { Question } from "../../src/question";

// What master does today: these tests record facts, not fixes.

const allNames = containerNames.concat(fixedNames);
const matrixNames: Array<ContainerName> = ["matrixCell", "matrixDetail", "fixedCell", "fixedDetail"];

describe("container known keys: clearIncorrectValues(true) and the suffix keys", () => {
  afterEach(() => { clearContainers(); });
  // The question v stores its value under the value name vv.
  const inner = [{ type: "dropdown", name: "v", valueName: "vv", choices: ["a"], showCommentArea: true }];
  const value = { vv: "a", "v-Comment": "byName", "vv-Comment": "byValueName", "v-total": 1, "vv-total": 2, "k-total-x": 3, junk: 4 };
  const pick = (keys: Array<string>): any => {
    const res: any = {};
    keys.forEach(key => { res[key] = (<any>value)[key]; });
    return res;
  };
  // Every container: by value name, the suffix at the end.
  const surveyKept = ["vv", "vv-Comment", "vv-total"];
  const kept: { [name in ContainerName]: Array<string> } = {
    survey: surveyKept,
    dynamicPanel: surveyKept,
    matrixCell: surveyKept,
    matrixDetail: surveyKept,
    fixedCell: surveyKept,
    fixedDetail: surveyKept,
    composite: surveyKept
  };
  allNames.forEach(name => {
    test(titles[name] + ": the comment and totals keys left by clearIncorrectValues(true)", () => {
      const container = createContainer(name, inner);
      container.setValue(Object.assign({}, value));
      expect(container.q("v").value, "#1").toBe("a");
      container.survey.clearIncorrectValues(true);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap(pick(kept[name])));
    });
  });

  // stored: the comment the respondent typed is in the data; kept: it is still there after the clean-up.
  const typed: { [name in ContainerName]: { stored: boolean, kept: boolean } } = {
    survey: { stored: true, kept: true },
    dynamicPanel: { stored: true, kept: true },
    matrixCell: { stored: true, kept: true },
    matrixDetail: { stored: true, kept: true },
    fixedCell: { stored: true, kept: true },
    fixedDetail: { stored: true, kept: true },
    composite: { stored: true, kept: true }
  };
  allNames.forEach(name => {
    test(titles[name] + ": the typed comment of a question whose value name differs, through clearIncorrectValues(true)", () => {
      const container = createContainer(name, inner);
      const q = container.q("v");
      q.value = "a";
      q.comment = "typed";
      const withComment = { vv: "a", "vv-Comment": "typed" };
      expect(container.stored(), "#1").toEqual(typed[name].stored ? withComment : { vv: "a" });
      container.survey.clearIncorrectValues(true);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap(typed[name].kept ? withComment : { vv: "a" }));
      expect(q.comment, "#3: the question").toBe("typed");
    });
  });

  // The calls of survey.setValue and the onValueChanged events while two unknown keys of one record go.
  const removal: { [name in ContainerName]: { writes: number, changed: number, kept: boolean } } = {
    // The survey reloads its data: no write, no event.
    survey: { writes: 0, changed: 0, kept: false },
    // One write per record.
    dynamicPanel: { writes: 1, changed: 1, kept: false },
    matrixCell: { writes: 1, changed: 1, kept: false },
    matrixDetail: { writes: 1, changed: 1, kept: false },
    fixedCell: { writes: 1, changed: 1, kept: false },
    fixedDetail: { writes: 1, changed: 1, kept: false },
    composite: { writes: 1, changed: 1, kept: false }
  };
  allNames.forEach(name => {
    test(titles[name] + ": the writes and events of clearIncorrectValues(true) removing two unknown keys", () => {
      const container = createContainer(name, [{ type: "text", name: "t" }]);
      const stored = { t: "x", junk1: 1, junk2: 2 };
      container.setValue(Object.assign({}, stored));
      expect(container.q("t").value, "#1").toBe("x");
      let changed = 0;
      container.survey.onValueChanged.add(() => { changed++; });
      const writes = vi.spyOn(container.survey, "setValue");
      container.survey.clearIncorrectValues(true);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap(removal[name].kept ? stored : { t: "x" }));
      expect(writes.mock.calls.length, "#3: survey.setValue calls").toBe(removal[name].writes);
      expect(changed, "#4: onValueChanged").toBe(removal[name].changed);
    });
  });
});

describe("container known keys: one rule by value name, one walk, one write per record", () => {
  afterEach(() => { clearContainers(); });
  const inner = [{ type: "dropdown", name: "v", valueName: "vv", choices: ["a"], showCommentArea: true }, { type: "text", name: "t" }];
  // The path setData gives a key of the container's value.
  const paths: { [name in ContainerName]: string } = {
    survey: "", dynamicPanel: "pd[0].", matrixCell: "m[0].", matrixDetail: "m[0].", fixedCell: "m.r1.", fixedDetail: "m.r1.", composite: "cq."
  };
  const reportedKeys = (container: IContainer, val: any): Array<string> => container.survey.setData(container.wrap(val))
    .filter(issue => issue.type === "unknownProperty").map(issue => issue.path.substring(paths[container.name].length)).sort();
  const removedKeys = (before: any, after: any): Array<string> => Object.keys(before).filter(key => !after || !(key in after)).sort();

  allNames.forEach(name => {
    test(titles[name] + ": setData reports exactly the keys clearIncorrectValues(true) removes", () => {
      const container = createContainer(name, inner);
      const value = { vv: "a", t: "x", "v-Comment": "c", "vv-Comment": "d", "t-total": 1, "t-total-x": 2, junk: 3 };
      const reported = reportedKeys(container, Object.assign({}, value));
      container.survey.clearIncorrectValues(true);
      expect(reported, "#1: reported").toStrictEqual(["junk", "t-total-x", "v-Comment"]);
      expect(removedKeys(value, container.stored()), "#2: removed").toStrictEqual(reported);
    });
    test(titles[name] + ": clearIncorrectValues() without true", () => {
      const container = createContainer(name, inner);
      container.setValue({ t: "x", junk: 1 });
      container.survey.clearIncorrectValues();
      expect(plain(container.survey.data)).toStrictEqual(container.wrap(name === "survey" ? { t: "x", junk: 1 } : { t: "x" }));
    });
    test(titles[name] + ": a key by case is unknown", () => {
      const container = createContainer(name, inner);
      const value = { vv: "a", VV: "b", "VV-Comment": "c", T: "d" };
      expect(reportedKeys(container, Object.assign({}, value)), "#1: reported").toStrictEqual(["T", "VV", "VV-Comment"]);
      container.survey.clearIncorrectValues(true);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap({ vv: "a" }));
    });
    test(titles[name] + ": keepEmptyValues: a kept empty value of a known key stays, the unknown keys go", () => {
      const container = createContainer(name, inner, { surveyOptions: keepEmptyOn });
      container.setValue({ t: "", vv: "a", junk: 1, "vv-junk": "" });
      container.survey.clearIncorrectValues(true);
      expect(plain(container.survey.data)).toStrictEqual(container.wrap({ t: "", vv: "a" }));
    });
    test(titles[name] + ": a value that holds only unknown keys", () => {
      const container = createContainer(name, inner);
      container.setValue({ junk: 1 });
      container.survey.clearIncorrectValues(true);
      const remains: { [name in ContainerName]: any } = {
        survey: {}, dynamicPanel: { pd: [{}] }, matrixCell: { m: [{}] }, matrixDetail: { m: [{}] }, fixedCell: {}, fixedDetail: {}, composite: {}
      };
      expect(plain(container.survey.data)).toStrictEqual(remains[name]);
    });
  });
  // A matrix k with totals stores its total row under k-total.
  (<Array<ContainerName>>["survey", "dynamicPanel", "matrixDetail", "fixedDetail", "composite"]).forEach(name => {
    test(titles[name] + ": the totals key of a matrix inside it", () => {
      const container = createContainer(name, [{ type: "matrixdynamic", name: "k", rowCount: 1, columns: [{ name: "c", cellType: "text", totalType: "sum" }] }]);
      container.setValue({ k: [{ c: 1 }], "k-total": { c: 1 }, "k-total-x": 2 });
      container.survey.clearIncorrectValues(true);
      expect(Object.keys(container.stored()).sort()).toStrictEqual(["k", "k-total"]);
    });
  });
  (<Array<ContainerName>>["matrixDetail", "fixedDetail"]).forEach(name => {
    test(titles[name] + ": the keys of a detail panel never shown are known, without building it", () => {
      const record = { col1: "x", t: "y", junk: 1 };
      const container = createContainer(name, [{ type: "text", name: "t" }], { data: name === "fixedDetail" ? { m: { r1: record } } : { m: [record] } });
      const m = <QuestionMatrixDynamicModel>container.owner;
      const row = <MatrixDropdownRowModelBase>m.visibleRows[0];
      expect(m.isValueCorrect(), "#1").toBe(false);
      expect(row.detailPanel, "#2: not built").toBeFalsy();
      container.survey.clearIncorrectValues();
      expect(plain(container.stored()), "#3").toStrictEqual({ col1: "x", t: "y" });
    });
  });
  const pagedValue = { vv: "a", "v-Comment": "byName", "vv-Comment": "byValueName", "v-total": 1, "vv-total": 2, "k-total-x": 3, junk: 4 };
  const pagedKept = { vv: "a", "vv-Comment": "byValueName", "vv-total": 2 };
  [{ type: "paneldynamic", templateElements: inner }, { type: "matrixdynamic", columns: inner.map(toColumn) }].forEach(json => {
    test(json.type + ", paged: a record off the page loses the keys a record on the page loses", () => {
      const survey = new SurveyModel({ elements: [Object.assign({ name: "q", pageSize: 1 }, json)] });
      survey.data = { q: [Object.assign({}, pagedValue), Object.assign({}, pagedValue)] };
      (<any>survey.getQuestionByName("q")).visibleRows;
      survey.clearIncorrectValues(true);
      expect(plain(survey.data)).toStrictEqual({ q: [pagedKept, pagedKept] });
    });
  });
  // The additions: each one is another question that stores the value name.
  [{ type: "paneldynamic", a: { templateElements: [{ type: "text", name: "a" }] }, b: { templateElements: [{ type: "text", name: "b" }] } },
    { type: "matrixdynamic", a: { columns: [{ name: "a", cellType: "text" }] }, b: { columns: [{ name: "b", cellType: "text" }] } }].forEach(item => {
    test(item.type + ": two records questions on one value name keep each other's keys, suffix keys included", () => {
      const survey = new SurveyModel({ elements: [Object.assign({ type: item.type, name: "q1", valueName: "shared" }, item.a),
        Object.assign({ type: item.type, name: "q2", valueName: "shared" }, item.b)] });
      const record = { a: "1", b: "2", "a-Comment": "c", "b-Comment": "d", "b-total": 3 };
      const paths = survey.setData({ shared: [Object.assign({ junk: 1 }, record)] }).map(issue => issue.path);
      expect(Array.from(new Set(paths)), "#1").toStrictEqual(["shared[0].junk"]);
      survey.clearIncorrectValues(true);
      expect(plain(survey.data), "#2").toStrictEqual({ shared: [record] });
    });
    test(item.type + ": a checkbox choice comment of a shared value stays", () => {
      const survey = new SurveyModel({ elements: [{ type: "checkbox", name: "cars", valuePropertyName: "car", choices: [{ value: "Ford", showCommentArea: true }] },
        Object.assign({ type: item.type, name: "info", valueName: "cars" }, item.a)] });
      survey.data = { cars: [{ car: "Ford", comment: "note", a: "1", junk: 1 }] };
      survey.clearIncorrectValues(true);
      expect(plain(survey.data)).toStrictEqual({ cars: [{ car: "Ford", comment: "note", a: "1" }] });
    });
  });
  // A built record knows its template's questions and its own: a question added to a built panel or detail panel.
  test("paneldynamic: the answer of a question added to a built panel is known", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", templateElements: [{ type: "text", name: "a" }] }] });
    survey.onDynamicPanelAdded.add((_, options) => { options.panel.addNewQuestion("text", "dyn"); });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    pd.addPanel();
    pd.panels[0].getQuestionByName("dyn").value = "v";
    pd.panels[0].addNewQuestion("text", "extra").value = "x";
    expect(pd.isValueCorrect(), "#1").toBe(true);
    survey.clearIncorrectValues(true);
    expect(plain(survey.data), "#2").toStrictEqual({ pd: [{ dyn: "v", extra: "x" }] });
  });
  test("matrixdynamic: the answer of a detail question onCreateDetailPanelCallback adds is known, the panel shown or not", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, detailPanelMode: "underRow",
      columns: [{ name: "a", cellType: "text" }], detailElements: [{ type: "text", name: "d" }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.onCreateDetailPanelCallback = (_: any, panel: any): void => { panel.addNewQuestion("text", "q1"); };
    const data = { m: [{ a: "x", q1: "shown" }, { a: "y", q1: "never" }] };
    expect(survey.setData(data).map(issue => issue.path), "#1").toStrictEqual([]);
    m.visibleRows[0].showDetailPanel();
    survey.clearIncorrectValues(true);
    expect(plain(survey.data), "#2").toStrictEqual(data);
  });
  test("a composite with keepEmptyValues: the kept empty answer stays when the unknown keys go", () => {
    const container = createContainer("composite", inner, { surveyOptions: keepEmptyOn });
    container.setValue({ t: "", junk: 1 });
    container.survey.clearIncorrectValues();
    expect(plain(container.survey.data)).toStrictEqual({ cq: { t: "" } });
  });
  test("the survey: a calculated value with includeIntoResult stays at the root", () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "t" }], calculatedValues: [{ name: "cv", expression: "1", includeIntoResult: true }] });
    survey.data = { t: "x", junk: 1 };
    expect(plain(survey.data), "#1").toStrictEqual({ t: "x", junk: 1, cv: 1 });
    survey.clearIncorrectValues(true);
    expect(plain(survey.data), "#2").toStrictEqual({ t: "x", cv: 1 });
  });
  // The stored shape is the content panel's, every key with x_ in front.
  const rename = (val: any, from: string, to: string): any => {
    const res: any = {};
    Object.keys(val || {}).forEach(key => { res[to + key.substring(from.length)] = val[key]; });
    return res;
  };
  test("a composite with a converter that renames keys: its unknown key by the stored name", () => {
    ComponentCollection.Instance.add({ name: "pinrenamed",
      elementsJSON: [{ type: "dropdown", name: "street", choices: ["a"], showCommentArea: true }, { type: "text", name: "zip" }],
      valueToQuestion: (val: any): any => rename(val, "", "x_"), valueFromQuestion: (val: any): any => rename(val, "x_", "") });
    const survey = new SurveyModel({ elements: [{ type: "pinrenamed", name: "cq" }] });
    const stored = { x_street: "a", "x_street-Comment": "c", x_zip: "1" };
    expect(survey.setData({ cq: Object.assign({ x_junk: 1 }, stored) }).map(issue => issue.path), "#1").toStrictEqual(["cq.x_junk"]);
    survey.clearIncorrectValues();
    expect(plain(survey.data), "#2").toStrictEqual({ cq: stored });
  });
  test("a composite whose stored value is a string: nothing to report or remove", () => {
    ComponentCollection.Instance.add({ name: "pinstring",
      elementsJSON: [{ type: "text", name: "color" }, { type: "text", inputType: "number", name: "opacity" }],
      valueToQuestion: (val: any): any => !!val && !!val.color ? val.color + "/" + val.opacity : undefined,
      valueFromQuestion: (val: any): any => typeof val === "string" ? { color: val.split("/")[0], opacity: +val.split("/")[1] } : {} });
    const survey = new SurveyModel({ elements: [{ type: "pinstring", name: "cq" }] });
    expect(survey.setData({ cq: "#f00/50" }), "#1").toStrictEqual([]);
    survey.clearIncorrectValues(true);
    expect(survey.data, "#2").toStrictEqual({ cq: "#f00/50" });
  });
});

const events = ["onValueChanging", "onValueChanged", "onDynamicPanelValueChanging", "onDynamicPanelValueChanged",
  "onMatrixCellValueChanging", "onMatrixCellValueChanged"];
// The events one inner value change raises, in order, as "event:name" (a matrix event logs its column name).
const dpPair = (name: string): Array<string> =>
  ["onDynamicPanelValueChanging:" + name, "onValueChanging:pd", "onValueChanged:pd", "onDynamicPanelValueChanged:" + name];
const matrixPair = (name: string): Array<string> =>
  ["onMatrixCellValueChanging:" + name, "onValueChanging:m", "onValueChanged:m", "onMatrixCellValueChanged:" + name];
const forMatrices = (val: any): { [name in ContainerName]?: any } => {
  const res: any = {};
  matrixNames.forEach(name => { res[name] = val; });
  return res;
};

describe("container events: the survey events of one inner value change", () => {
  afterEach(() => { clearContainers(); });
  const respondent: { [name in ContainerName]?: Array<string> } = Object.assign({
    survey: ["onValueChanging:t", "onValueChanged:t"],
    dynamicPanel: dpPair("t"),
    // The composite writes once per change, as the survey does.
    composite: ["onValueChanging:cq", "onValueChanged:cq"]
  }, forMatrices(matrixPair("t")));
  allNames.forEach(name => {
    test(titles[name] + ": the events of a value the respondent types", () => {
      const container = createContainer(name, [{ type: "text", name: "t" }]);
      const q = container.q("t");
      const log = logEvents(container.survey, events);
      blurText(q, "x");
      expect(log.log, "#1").toEqual(respondent[name]);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap({ t: "x" }));
    });
  });

  /* The question's data callback (ISurveyData.setValue, what a question calls to write its value or comment), called
     with a value the question does not hold. data: survey.data afterwards; shown: what the question holds. */
  const matrixCallback = (data: any) => ({ log: matrixPair("t"), data: data, shown: undefined });
  const callback: { [name in ContainerName]: { log: Array<string>, data: any, shown: any } } = {
    survey: { log: ["onValueChanging:t", "onValueChanged:t"], data: { t: "x" }, shown: "x" },
    // The record stores it with no Dynamic Panel event, and its question is not told.
    dynamicPanel: { log: ["onValueChanging:pd", "onValueChanged:pd"], data: { pd: [{ t: "x" }] }, shown: undefined },
    // A row stores it as a Dynamic Panel record does, with its cell events, and its question is not told.
    matrixCell: matrixCallback({ m: [{ t: "x" }] }),
    matrixDetail: matrixCallback({ m: [{ t: "x" }] }),
    fixedCell: matrixCallback({ m: { r1: { t: "x" } } }),
    fixedDetail: matrixCallback({ m: { r1: { t: "x" } } }),
    composite: { log: ["onValueChanging:cq", "onValueChanged:cq"], data: { cq: { t: "x" } }, shown: "x" }
  };
  allNames.forEach(name => {
    test(titles[name] + ": the events of the question's data callback writing a value", () => {
      const container = createContainer(name, [{ type: "text", name: "t" }]);
      const q = container.q("t");
      const log = logEvents(container.survey, events);
      (<any>q.data).setValue("t", "x", false);
      expect(log.log, "#1").toEqual(callback[name].log);
      expect(plain(container.survey.data), "#2").toStrictEqual(callback[name].data);
      expect(q.value, "#3: the question").toBe(callback[name].shown);
    });
  });

  // Code assigns the owner's whole value (survey.data for the survey): only the owner's pair fires, no record event.
  const ownerValue: { [name in ContainerName]: { log: Array<string>, value: any } } = {
    // survey.data raises no event.
    survey: { log: [], value: { t: "x" } },
    dynamicPanel: { log: ["onValueChanging:pd", "onValueChanged:pd"], value: [{ t: "x" }] },
    matrixCell: { log: ["onValueChanging:m", "onValueChanged:m"], value: [{ t: "x" }] },
    matrixDetail: { log: ["onValueChanging:m", "onValueChanged:m"], value: [{ t: "x" }] },
    fixedCell: { log: ["onValueChanging:m", "onValueChanged:m"], value: { r1: { t: "x" } } },
    fixedDetail: { log: ["onValueChanging:m", "onValueChanged:m"], value: { r1: { t: "x" } } },
    composite: { log: ["onValueChanging:cq", "onValueChanged:cq"], value: { t: "x" } }
  };
  allNames.forEach(name => {
    test(titles[name] + ": the events of code assigning the owner's whole value", () => {
      const container = createContainer(name, [{ type: "text", name: "t" }]);
      const q = container.q("t");
      const log = logEvents(container.survey, events);
      if (container.owner) container.owner.value = ownerValue[name].value;
      else container.survey.data = ownerValue[name].value;
      expect(log.log, "#1").toEqual(ownerValue[name].log);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap({ t: "x" }));
      expect(q.value, "#3: the question").toBe("x");
    });
  });
  (<Array<ContainerName>>["matrixCell", "matrixDetail"]).forEach(name => {
    test(titles[name] + ": the events of code writing the row by setRowValue", () => {
      const container = createContainer(name, [{ type: "text", name: "t" }]);
      const q = container.q("t");
      const log = logEvents(container.survey, events);
      (<QuestionMatrixDynamicModel>container.owner).setRowValue(0, { t: "x" });
      expect(log.log, "#1").toEqual(["onValueChanging:m", "onValueChanged:m"]);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap({ t: "x" }));
      expect(q.value, "#3: the question").toBe("x");
    });
  });

  /* A survey setvalue trigger writes into the container when the respondent changes go: setToName is the key's path
     (t, pd[0].t, m[0].t, m.r1.t, cq.t). The trigger finds the question by the path and sets its value. */
  const paths: { [name in ContainerName]: string } = {
    survey: "", dynamicPanel: "pd[0].", matrixCell: "m[0].", matrixDetail: "m[0].", fixedCell: "m.r1.", fixedDetail: "m.r1.", composite: "cq."
  };
  const createTriggered = (name: ContainerName, key: string) => createContainer(name, [{ type: "text", name: "t" }], {
    outer: [{ type: "text", name: "go" }],
    survey: { triggers: [{ type: "setvalue", expression: "{go} = 1", setToName: paths[name] + key, setValue: "x" }] }
  });
  const withGo = (log: Array<string>): Array<string> => ["onValueChanging:go"].concat(log, ["onValueChanged:go"]);
  const triggerOwned: { [name in ContainerName]?: Array<string> } = Object.assign({
    survey: withGo(["onValueChanging:t", "onValueChanged:t"]),
    dynamicPanel: withGo(dpPair("t")),
    composite: withGo(["onValueChanging:cq", "onValueChanged:cq"])
  }, forMatrices(withGo(matrixPair("t"))));
  allNames.forEach(name => {
    test(titles[name] + ": the events of a setvalue trigger writing a key a question owns", () => {
      const container = createTriggered(name, "t");
      const q = container.q("t");
      const log = logEvents(container.survey, events);
      container.survey.setValue("go", 1);
      expect(log.log, "#1").toEqual(triggerOwned[name]);
      const data = plain(container.survey.data);
      delete data.go;
      expect(data, "#2").toStrictEqual(container.wrap({ t: "x" }));
      expect(q.value, "#3: the question").toBe("x");
    });
  });
  /* Only the survey stores a key no question owns; a record or the composite stores nothing and raises no event.
     data: survey.data afterwards, without go. */
  const triggerUnowned: { [name in ContainerName]: { log: Array<string>, data: any } } = {
    survey: { log: withGo(["onValueChanging:raw", "onValueChanged:raw"]), data: { raw: "x" } },
    dynamicPanel: { log: withGo([]), data: { pd: [{}] } },
    matrixCell: { log: withGo([]), data: { m: [{}] } },
    matrixDetail: { log: withGo([]), data: { m: [{}] } },
    fixedCell: { log: withGo([]), data: {} },
    fixedDetail: { log: withGo([]), data: {} },
    composite: { log: withGo([]), data: {} }
  };
  allNames.forEach(name => {
    test(titles[name] + ": the events of a setvalue trigger writing a key no question owns", () => {
      const container = createTriggered(name, "raw");
      container.q("t");
      const log = logEvents(container.survey, events);
      container.survey.setValue("go", 1);
      expect(log.log, "#1").toEqual(triggerUnowned[name].log);
      const data = plain(container.survey.data);
      delete data.go;
      expect(data, "#2").toStrictEqual(triggerUnowned[name].data);
    });
  });

  /* An inner question's setValueIf / setValueExpression writes t when the respondent types src: the write of t
     runs inside the write of src. */
  const triggered: { [name in ContainerName]?: Array<string> } = Object.assign({
    // t's events come between src's onValueChanging and onValueChanged.
    survey: ["onValueChanging:src", "onValueChanging:t", "onValueChanged:t", "onValueChanged:src"],
    // t's events come before src's onDynamicPanelValueChanged.
    dynamicPanel: ["onDynamicPanelValueChanging:src", "onValueChanging:pd", "onValueChanged:pd",
      "onDynamicPanelValueChanging:t", "onValueChanging:pd", "onValueChanged:pd", "onDynamicPanelValueChanged:t", "onDynamicPanelValueChanged:src"],
    // t's events come after all of src's, as in a matrix.
    composite: ["onValueChanging:cq", "onValueChanged:cq", "onValueChanging:cq", "onValueChanged:cq"]
  }, forMatrices(matrixPair("src").concat(matrixPair("t")))); // t's events come after all of src's.
  allNames.forEach(name => {
    test(titles[name] + ": the events of an inner setValueIf writing a value when the respondent types another", () => {
      const container = createContainer(name, [{ type: "text", name: "src" },
        { type: "text", name: "t", setValueIf: "{" + prefixes[name] + "src} = 'go'", setValueExpression: "'x'" }]);
      const q = container.q("t");
      const src = container.q("src");
      const log = logEvents(container.survey, events);
      blurText(src, "go");
      expect(log.log, "#1").toEqual(triggered[name]);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap({ src: "go", t: "x" }));
      expect(q.value, "#3").toBe("x");
    });
  });

  /* A composite's inner question changes inside a Dynamic Panel record and inside a matrix cell. The record's events
     name the composite; the Dynamic Panel raises no onDynamicPanelValueChanging. */
  const nested: Array<{ where: string, json: any, composite: (survey: SurveyModel) => Question, log: Array<string>, data: any }> = [
    { where: "a Dynamic Panel record",
      json: { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "pinevents", name: "c" }] },
      composite: survey => <Question>(<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels[0].getQuestionByName("c"),
      log: ["onValueChanging:pd", "onValueChanged:pd", "onDynamicPanelValueChanged:c"], data: { pd: [{ c: { t: "x" } }] } },
    { where: "a matrix cell",
      json: { type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "c", cellType: "pinevents" }] },
      composite: survey => (<MatrixDropdownRowModelBase>(<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0]).getQuestionByColumnName("c"),
      log: matrixPair("c"), data: { m: [{ c: { t: "x" } }] } }
  ];
  nested.forEach(item => {
    test("the events of a composite's inner question the respondent changes inside " + item.where, () => {
      ComponentCollection.Instance.add({ name: "pinevents", elementsJSON: [{ type: "text", name: "t" }] });
      const survey = new SurveyModel({ elements: [item.json] });
      const inner = <Question>(<any>item.composite(survey)).contentPanel.getQuestionByName("t");
      const log = logEvents(survey, events);
      blurText(inner, "x");
      expect(log.log, "#1").toEqual(item.log);
      expect(plain(survey.data), "#2").toStrictEqual(item.data);
    });
  });
});
