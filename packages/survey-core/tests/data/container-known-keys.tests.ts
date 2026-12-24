import { afterEach, describe, expect, test, vi } from "vitest";
import { ContainerName, IContainer, clearContainers, containerNames, createContainer, fixedNames, keepEmptyOn, logEvents, plain, blurText, prefixes, recordNames, titles, toColumn } from "./container-kit";
import { ComponentCollection } from "../../src/question_custom";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { Question } from "../../src/question";
import { ItemValue } from "../../src/itemvalue";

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

describe("a records question's clean-up writes its value once", () => {
  const cleanupTypes = ["matrixdynamic", "matrixdropdown", "paneldynamic"];
  const recordQuestions = [{ type: "text", name: "a" }, { type: "dropdown", name: "d", choices: ["a", "b"] }];
  // Three records, each with an unknown key; the second also with a dropdown answer that is not a choice.
  const dirtyRecords = [{ a: "1", junk: 1 }, { a: "2", d: "zz", junk: 2 }, { a: "3", d: "a", junk: 3 }];
  const cleanRecords = [{ a: "1" }, { a: "2" }, { a: "3", d: "a" }];
  const toValue = (type: string, records: Array<any>): any => {
    if (type !== "matrixdropdown") return records.map(record => Object.assign({}, record));
    const res: any = {};
    records.forEach((record, i) => { res["r" + (i + 1)] = Object.assign({}, record); });
    return res;
  };
  const createQuestion = (type: string, records: Array<any>, props: any = {}): { survey: SurveyModel, q: any } => {
    const json: any = Object.assign({ type: type, name: "q" }, props);
    if (type === "paneldynamic") {
      json.templateElements = recordQuestions;
    } else {
      json.columns = recordQuestions.map(toColumn);
      if (type === "matrixdropdown") json.rows = records.map((_, i) => "r" + (i + 1));
    }
    const survey = new SurveyModel({ elements: [json] });
    survey.data = { q: toValue(type, records) };
    const q = <any>survey.getQuestionByName("q");
    if (type === "paneldynamic") q.panels; else q.visibleRows;
    return { survey: survey, q: q };
  };
  const countOwnerEvents = (survey: SurveyModel): { changing: number, changed: number } => {
    const res = { changing: 0, changed: 0 };
    survey.onValueChanging.add((_, options) => { if (options.name === "q") res.changing++; });
    survey.onValueChanged.add((_, options) => { if (options.name === "q") res.changed++; });
    return res;
  };
  const cleanups: Array<{ title: string, run: (survey: SurveyModel, q: any) => void }> = [
    { title: "survey.clearIncorrectValues(true)", run: survey => survey.clearIncorrectValues(true) },
    { title: "survey.clearIncorrectValues()", run: survey => survey.clearIncorrectValues() },
    { title: "the question's clearIncorrectValues()", run: (_, q) => q.clearIncorrectValues() }
  ];
  cleanupTypes.forEach(type => {
    cleanups.forEach(cleanup => {
      test(type + ": " + cleanup.title + " cleans every record in one write of the question's value", () => {
        const { survey, q } = createQuestion(type, dirtyRecords);
        const owner = countOwnerEvents(survey);
        const writes = vi.spyOn(survey, "setValue");
        cleanup.run(survey, q);
        expect(plain(survey.data), "#1").toStrictEqual({ q: toValue(type, cleanRecords) });
        expect(writes.mock.calls.filter(call => call[0] === "q").length, "#2: survey.setValue calls").toBe(1);
        expect(owner, "#3: the owner's events").toStrictEqual({ changing: 1, changed: 1 });
      });
    });
    test(type + ": a clean-up with nothing to remove raises no owner event and creates no record list", () => {
      const { survey, q } = createQuestion(type, cleanRecords);
      const owner = countOwnerEvents(survey);
      survey.clearIncorrectValues(true);
      q.clearIncorrectValues();
      expect(plain(survey.data), "#1").toStrictEqual({ q: toValue(type, cleanRecords) });
      expect(owner, "#2").toStrictEqual({ changing: 0, changed: 0 });
      expect(q["dataListValue"], "#3: no record list").toBeUndefined();
    });
    test(type + ", paged (pageSize: 1): the records off the page are cleaned in the same write", () => {
      const { survey } = createQuestion(type, dirtyRecords, { pageSize: 1 });
      const owner = countOwnerEvents(survey);
      survey.clearIncorrectValues(true);
      expect(plain(survey.data), "#1").toStrictEqual({ q: toValue(type, cleanRecords) });
      expect(owner, "#2").toStrictEqual({ changing: 1, changed: 1 });
    });
  });
  test("matrixdynamic: a record event handler that assigns a shorter value during the clean-up keeps its count", () => {
    const { survey, q } = createQuestion("matrixdynamic", dirtyRecords);
    survey.onMatrixCellValueChanged.add(() => survey.setValue("q", [{ a: "S" }]));
    survey.clearIncorrectValues(true);
    expect(plain(survey.data), "#1").toStrictEqual({ q: [{ a: "S" }] });
    expect(q.rowCount, "#2").toBe(1);
  });
  // The rows are built by the clean-up and store what they compute; the records source pads the value it reads to minRowCount.
  const computedColumn = { type: "expression", name: "c", expression: "{row.a} + 1" };
  test("matrixdynamic, minRowCount: a clean-up that builds the rows keeps what they compute", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "q", minRowCount: 3,
      columns: recordQuestions.concat(<any>[computedColumn]).map(toColumn) }] });
    survey.data = { q: [{ a: 1, d: "zz" }, { a: 2 }] };
    survey.clearIncorrectValues();
    expect(plain(survey.data)).toStrictEqual({ q: [{ a: 1, c: 2 }, { a: 2, c: 3 }, { c: 1 }] });
  });
  test("matrixdynamic, minRowCount: the clean-up at completion that builds the rows keeps what they compute", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onComplete", elements: [{ type: "matrixdynamic", name: "q", minRowCount: 3,
      columns: [{ type: "text", name: "a" }, { type: "text", name: "b", visibleIf: "{row.a} > 5" }, computedColumn].map(toColumn) }] });
    survey.data = { q: [{ a: 1, b: "x" }, { a: 2 }] };
    survey.doComplete();
    expect(plain(survey.data)).toStrictEqual({ q: [{ a: 1, c: 2 }, { a: 2, c: 3 }, { c: 1 }] });
  });
  // The survey stores a value that differs from the stored one only in case: the clean-up goes on from it.
  test("matrixdynamic: an assignment during the clean-up that differs from the stored value only in case is kept", () => {
    const { survey, q } = createQuestion("matrixdynamic", [{ a: "x", d: "zz" }, { a: "y" }]);
    let isAssigned = false;
    survey.onMatrixCellValueChanged.add(() => {
      if (isAssigned) return;
      isAssigned = true;
      survey.setValue("q", [{ a: "x", d: "zz" }, { a: "Y" }]);
    });
    survey.clearIncorrectValues(true);
    expect(plain(survey.data), "#1").toStrictEqual({ q: [{ a: "x", d: "zz" }, { a: "Y" }] });
    expect(q.visibleRows[1].getQuestionByName("a").value, "#2").toBe("Y");
  });
  // The writes made before the assignment are gone with it: the value is stored as an assignment stores it, padded up to minRowCount.
  test("matrixdynamic, minRowCount: an assignment during the clean-up with no write after it is stored as an assignment is", () => {
    const { survey, q } = createQuestion("matrixdynamic", [{ a: "1", d: "zz" }, { a: "2" }], { minRowCount: 2 });
    let isAssigned = false;
    survey.onMatrixCellValueChanged.add(() => {
      if (isAssigned) return;
      isAssigned = true;
      survey.setValue("q", [{ a: "S" }]);
    });
    survey.clearIncorrectValues(true);
    expect(plain(survey.data), "#1").toStrictEqual({ q: [{ a: "S" }, {}] });
    expect(plain(q.value), "#2").toStrictEqual([{ a: "S" }, {}]);
  });
  test("a matrix inside a Dynamic Panel: the panel's record events for the matrix fire once, with the cleaned value, after the cell's", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "q", templateElements: [{ type: "text", name: "t" },
      { type: "matrixdynamic", name: "m", rowCount: 0, columns: recordQuestions.map(toColumn) }] }] });
    survey.data = { q: [{ t: "x", m: [{ a: "1", junk: 1 }, { a: "2", d: "zz" }] }] };
    (<QuestionPanelDynamicModel>survey.getQuestionByName("q")).panels[0].getQuestionByName("m").visibleRows;
    const log: Array<string> = [];
    ["onDynamicPanelValueChanging", "onDynamicPanelValueChanged", "onMatrixCellValueChanging", "onMatrixCellValueChanged"].forEach(name => {
      (<any>survey)[name].add((_: any, options: any) => log.push(name + ":" + (options.name || options.columnName) + ":" + JSON.stringify(options.value)));
    });
    survey.clearIncorrectValues(true);
    expect(plain(survey.data), "#1").toStrictEqual({ q: [{ t: "x", m: [{ a: "1" }, { a: "2" }] }] });
    const cleaned = JSON.stringify([{ a: "1" }, { a: "2" }]);
    expect(log, "#2").toStrictEqual(["onMatrixCellValueChanging:d:undefined", "onMatrixCellValueChanged:d:undefined",
      "onDynamicPanelValueChanging:m:" + cleaned, "onDynamicPanelValueChanged:m:" + cleaned]);
  });
  test("paneldynamic, checkErrorsMode onValueChanged: a required answer the clean-up removes shows no error", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanged",
      elements: [{ type: "paneldynamic", name: "q", templateElements: [{ type: "dropdown", name: "d", choices: ["a"], isRequired: true }] }] });
    survey.data = { q: [{ d: "zz" }] };
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    q.clearIncorrectValues();
    expect(plain(survey.data), "#1").toStrictEqual({ q: [{}] });
    expect(q.panels[0].getQuestionByName("d").errors.length, "#2").toBe(0);
  });
  // "event:record:key:value:oldValue" (an undefined value is empty); the record is the panel index or the row's position.
  const logRecordEvents = (survey: SurveyModel, q: any): Array<string> => {
    const log: Array<string> = [];
    ["onDynamicPanelValueChanging", "onDynamicPanelValueChanged", "onMatrixCellValueChanging", "onMatrixCellValueChanged"].forEach(name => {
      (<any>survey)[name].add((_: any, options: any) => {
        const record = options.panelIndex !== undefined ? options.panelIndex : q.visibleRows.indexOf(options.row);
        log.push([name, record, options.name || options.columnName, JSON.stringify(options.value), JSON.stringify(options.oldValue)].join(":"));
      });
    });
    return log;
  };
  const recordEvents: { [type: string]: Array<string> } = {
    matrixdynamic: ["onMatrixCellValueChanging:1:d::\"zz\"", "onMatrixCellValueChanged:1:d::\"zz\""],
    matrixdropdown: ["onMatrixCellValueChanging:1:d::\"zz\"", "onMatrixCellValueChanged:1:d::\"zz\""],
    paneldynamic: ["onDynamicPanelValueChanging:1:d::\"zz\"", "onDynamicPanelValueChanged:1:d::\"zz\""]
  };
  cleanupTypes.forEach(type => {
    test(type + ": the record's events of the clean-up, their keys and values", () => {
      const { survey, q } = createQuestion(type, dirtyRecords);
      const log = logRecordEvents(survey, q);
      survey.clearIncorrectValues(true);
      expect(log).toStrictEqual(recordEvents[type]);
    });
    test(type + ": a record event handler that writes during the clean-up has its write stored", () => {
      const { survey, q } = createQuestion(type, dirtyRecords);
      const written = (options: any): void => {
        if ((options.name || options.columnName) !== "d") return;
        const record = options.panel || options.row;
        record.getQuestionByName("a").value = "set";
        const last = type === "paneldynamic" ? q.panels[2] : q.visibleRows[2];
        last.getQuestionByName("a").value = "last";
      };
      survey.onDynamicPanelValueChanged.add((_, options) => written(options));
      survey.onMatrixCellValueChanged.add((_, options) => written(options));
      survey.clearIncorrectValues(true);
      expect(plain(survey.data), "#1").toStrictEqual({ q: toValue(type, [{ a: "1" }, { a: "set" }, { a: "last", d: "a" }]) });
    });
    test(type + ": a record event handler that assigns the whole value during the clean-up wins; the records after it are still cleaned", () => {
      const { survey, q } = createQuestion(type, dirtyRecords);
      const assigned = [{ a: "H1", junk: 9 }, { a: "H2" }, { a: "H3", junk: 8 }];
      const assign = (options: any): void => {
        if ((options.name || options.columnName) === "d") survey.setValue("q", toValue(type, assigned));
      };
      survey.onDynamicPanelValueChanged.add((_, options) => assign(options));
      survey.onMatrixCellValueChanged.add((_, options) => assign(options));
      survey.clearIncorrectValues(true);
      expect(plain(survey.data), "#1").toStrictEqual({ q: toValue(type, [{ a: "H1", junk: 9 }, { a: "H2" }, { a: "H3" }]) });
      const shown = type === "paneldynamic" ? q.panels : q.visibleRows;
      expect(shown.map((item: any) => item.getQuestionByName("a").value), "#2").toStrictEqual(["H1", "H2", "H3"]);
    });
    test(type + ": a record event handler that calls mergeData during the clean-up keeps every record cleaned", () => {
      const { survey } = createQuestion(type, dirtyRecords);
      survey.onDynamicPanelValueChanged.add(() => survey.mergeData({ other: "o" }));
      survey.onMatrixCellValueChanged.add(() => survey.mergeData({ other: "o" }));
      survey.clearIncorrectValues(true);
      expect(plain(survey.data).q).toStrictEqual(toValue(type, cleanRecords));
    });
    test(type + ": a record event handler that throws keeps the writes the clean-up made before it", () => {
      const { survey } = createQuestion(type, dirtyRecords);
      const fail = (): void => { throw new Error("handler"); };
      survey.onDynamicPanelValueChanged.add(fail);
      survey.onMatrixCellValueChanged.add(fail);
      expect(() => survey.clearIncorrectValues(true), "#1").toThrow("handler");
      expect(plain(survey.data).q, "#2: the first records are cleaned").toStrictEqual(toValue(type, [{ a: "1" }, { a: "2", junk: 2 }, { a: "3", d: "a", junk: 3 }]));
    });
    test(type + ": the answers a record's own condition hides are cleared at completion in one write", () => {
      const condition = (type === "paneldynamic" ? "{panel.a}" : "{row.a}") + " <> 'hide'";
      const hidden = [{ type: "text", name: "a" }, { type: "text", name: "b", visibleIf: condition }];
      const json: any = { type: type, name: "q" };
      if (type === "paneldynamic") json.templateElements = hidden; else json.columns = hidden.map(toColumn);
      if (type === "matrixdropdown") json.rows = ["r1", "r2", "r3"];
      const survey = new SurveyModel({ clearInvisibleValues: "onComplete", elements: [json] });
      survey.data = { q: toValue(type, [{ a: "hide", b: "1" }, { a: "hide", b: "2" }, { a: "hide", b: "3" }]) };
      const q = <any>survey.getQuestionByName("q");
      if (type === "paneldynamic") q.panels; else q.visibleRows;
      const owner = countOwnerEvents(survey);
      survey.tryComplete();
      expect(plain(survey.data), "#1").toStrictEqual({ q: toValue(type, [{ a: "hide" }, { a: "hide" }, { a: "hide" }]) });
      expect(owner, "#2").toStrictEqual({ changing: 1, changed: 1 });
    });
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
    // The record stores it with its events, and its question is not told (the push rule).
    dynamicPanel: { log: dpPair("t"), data: { pd: [{ t: "x" }] }, shown: undefined },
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

  /* Code assigns the owner's whole value (survey.data for the survey): a record at the same index before and after,
     with a built object, fires its pair for each changed key where the owner stores the value, before the owner's write
     reaches the survey. A matrixdropdown row that has no record yet gets one: an added record fires none. */
  const wholePair = (record: Array<string>, owner: string): Array<string> => record.concat(["onValueChanging:" + owner, "onValueChanged:" + owner]);
  const ownerValue: { [name in ContainerName]: { log: Array<string>, value: any } } = {
    // survey.data raises no event.
    survey: { log: [], value: { t: "x" } },
    dynamicPanel: { log: wholePair(["onDynamicPanelValueChanging:t", "onDynamicPanelValueChanged:t"], "pd"), value: [{ t: "x" }] },
    matrixCell: { log: wholePair(["onMatrixCellValueChanging:t", "onMatrixCellValueChanged:t"], "m"), value: [{ t: "x" }] },
    matrixDetail: { log: wholePair(["onMatrixCellValueChanging:t", "onMatrixCellValueChanged:t"], "m"), value: [{ t: "x" }] },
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
      expect(log.log, "#1").toEqual(matrixPair("t"));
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
    // t's events come after all of src's, as in a matrix.
    dynamicPanel: dpPair("src").concat(dpPair("t")),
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
     name the composite, the full pair in both. */
  const nested: Array<{ where: string, json: any, composite: (survey: SurveyModel) => Question, log: Array<string>, data: any }> = [
    { where: "a Dynamic Panel record",
      json: { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "pinevents", name: "c" }] },
      composite: survey => <Question>(<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels[0].getQuestionByName("c"),
      log: dpPair("c"), data: { pd: [{ c: { t: "x" } }] } },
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

// The record events with their values, as "Changing:name:old>new" / "Changed:name:old>new".
const recordEvents = ["onDynamicPanelValueChanging", "onDynamicPanelValueChanged", "onMatrixCellValueChanging", "onMatrixCellValueChanged"];
const logRecordValues = (survey: SurveyModel): Array<string> => {
  const res: Array<string> = [];
  recordEvents.forEach(event => (<any>survey)[event].add((_: any, options: any) => {
    res.push(event.replace(/^on(DynamicPanel|MatrixCell)Value/, "") + ":" + (options.name ?? options.columnName) + ":" + options.oldValue + ">" + options.value);
  }));
  return res;
};
const recordPair = (key: string, oldValue: any, newValue: any): Array<string> =>
  ["Changing:" + key + ":" + oldValue + ">" + newValue, "Changed:" + key + ":" + oldValue + ">" + newValue];
const recordsAndFixed = recordNames.concat(fixedNames);
// The owner's whole value from code, val as the container's record.
const setOwnerValue = (container: IContainer, val: any): void => { container.owner.value = container.wrap(val)[container.owner.name]; };

describe("container events: every write into a record fires the record's events", () => {
  afterEach(() => { clearContainers(); });
  const tuw = [{ type: "text", name: "t" }, { type: "text", name: "u" }, { type: "text", name: "w" }];
  recordNames.forEach(name => {
    test(titles[name] + ": a whole value from code fires a pair per changed key of a matched record, none for an added or a removed one", () => {
      const container = createContainer(name, tuw);
      container.q("t");
      container.setValue({ t: "a", u: "b", w: "c" });
      const log = logRecordValues(container.survey);
      container.owner.value = [{ t: "x", u: "y", w: "c" }, { t: "n" }];
      expect(log, "#1").toEqual(["Changing:t:a>x", "Changing:u:b>y", "Changed:t:a>x", "Changed:u:b>y"]);
      expect(plain(container.survey.data), "#2").toStrictEqual({ [container.owner.name]: [{ t: "x", u: "y", w: "c" }, { t: "n" }] });
      log.splice(0);
      container.owner.value = [{ t: "x", u: "y", w: "c" }];
      expect(log, "#3: a removed record").toEqual([]);
    });
  });
  // The paths that raise the owner's onValueChanged fire the record's events; survey.data = and mergeData raise none.
  recordsAndFixed.forEach(name => {
    test(titles[name] + ": survey.setValue of the owner fires the record's pair, survey.data = and mergeData none", () => {
      const container = createContainer(name, tuw);
      container.q("t");
      container.setValue({ t: "a" });
      const ownerName = container.owner.name;
      const log = logEvents(container.survey, events);
      container.survey.setValue(ownerName, container.wrap({ t: "x" })[ownerName]);
      const prefix = name === "dynamicPanel" ? "onDynamicPanelValue" : "onMatrixCellValue";
      expect(log.log, "#1: survey.setValue").toEqual(["onValueChanging:" + ownerName, prefix + "Changing:t", prefix + "Changed:t", "onValueChanged:" + ownerName]);
      log.clear();
      container.survey.mergeData(container.wrap({ t: "y" }));
      expect(log.log, "#2: mergeData").toEqual([]);
      expect(container.q("t").value, "#3").toBe("y");
      container.survey.data = container.wrap({ t: "z" });
      expect(log.log, "#4: survey.data =").toEqual([]);
      expect(container.q("t").value, "#5").toBe("z");
    });
  });
  // A Changing handler's value is stored and shown, whatever the source.
  const toUpper = (survey: SurveyModel): void => {
    ["onDynamicPanelValueChanging", "onMatrixCellValueChanging"].forEach(event => (<any>survey)[event].add((_: any, options: any) => {
      if (options.value === "x") options.value = "X";
    }));
  };
  const sets: { [source: string]: (container: IContainer) => void } = {
    "the owner's value": container => setOwnerValue(container, { t: "x" }),
    "survey.setValue": container => container.survey.setValue(container.owner.name, container.wrap({ t: "x" })[container.owner.name]),
    "setRowValue": container => (<QuestionMatrixDynamicModel>container.owner).setRowValue(0, { t: "x" }),
    "the respondent": container => blurText(container.q("t"), "x")
  };
  recordsAndFixed.forEach(name => {
    Object.keys(sets).forEach(source => {
      if (source === "setRowValue" && name !== "matrixCell" && name !== "matrixDetail") return;
      test(titles[name] + ": a Changing handler's value is stored and shown: " + source, () => {
        const container = createContainer(name, tuw);
        const q = container.q("t");
        container.setValue({ t: "a" });
        toUpper(container.survey);
        sets[source](container);
        expect(plain(container.survey.data), "#1").toStrictEqual(container.wrap({ t: "X" }));
        expect(q.value, "#2: the question").toBe("X");
      });
    });
  });
  recordsAndFixed.forEach(name => {
    test(titles[name] + ": a set that changes nothing fires nothing; a Changed handler writing the value back does not loop", () => {
      const container = createContainer(name, tuw);
      const q = container.q("t");
      container.setValue({ t: "a" });
      const log = logRecordValues(container.survey);
      setOwnerValue(container, { t: "a" });
      q.value = "a";
      expect(log, "#1").toEqual([]);
      ["onDynamicPanelValueChanged", "onMatrixCellValueChanged"].forEach(event => (<any>container.survey)[event].add((_: any, options: any) => {
        q.value = options.value;
        container.survey.setValue(container.owner.name, container.survey.getValue(container.owner.name));
      }));
      blurText(q, "x");
      expect(log, "#2").toEqual(recordPair("t", "a", "x"));
      log.splice(0);
      setOwnerValue(container, { t: "y" });
      expect(log, "#3").toEqual(recordPair("t", "x", "y"));
    });
  });
  recordsAndFixed.forEach(name => {
    test(titles[name] + ": a type-only change fires Changing without Changed", () => {
      const container = createContainer(name, tuw);
      const q = container.q("t");
      q.value = 5;
      const log = logEvents(container.survey, events);
      q.value = "5";
      const owner = container.owner.name;
      const prefix = name === "dynamicPanel" ? "onDynamicPanelValue" : "onMatrixCellValue";
      expect(log.log, "#1").toEqual([prefix + "Changing:t", "onValueChanging:" + owner]);
      expect(plain(container.survey.data), "#2").toStrictEqual(container.wrap({ t: "5" }));
    });
  });
  // The value and the comment of t, from each source: the old and the new value of each event.
  const commented = [{ type: "dropdown", name: "t", choices: ["a", "x"], showCommentArea: true }];
  const writes: { [source: string]: (container: IContainer, isComment: boolean, val: string) => void } = {
    "the respondent": (container, isComment, val) => {
      const q = container.q("t");
      if (isComment) q.comment = val; else q.value = val;
    },
    "the data callback": (container, isComment, val) => {
      const data = <any>container.q("t").data;
      if (isComment) data.setComment("t", val, false); else data.setValue("t", val, false);
    },
    "the owner's value": (container, isComment, val) => {
      const record = Object.assign({}, container.stored());
      record[isComment ? "t-Comment" : "t"] = val;
      setOwnerValue(container, record);
    }
  };
  recordsAndFixed.forEach(name => {
    Object.keys(writes).forEach(source => {
      [false, true].forEach(isComment => {
        test(titles[name] + ": the old and new " + (isComment ? "comment" : "value") + " in the record's pair: " + source, () => {
          const container = createContainer(name, commented);
          container.q("t");
          container.setValue({ t: "a", "t-Comment": "o" });
          const log = logRecordValues(container.survey);
          writes[source](container, isComment, isComment ? "c" : "x");
          expect(log, "#1").toEqual(isComment ? recordPair("t-Comment", "o", "c") : recordPair("t", "a", "x"));
          expect(plain(container.stored()), "#2").toStrictEqual(isComment ? { t: "a", "t-Comment": "c" } : { t: "x", "t-Comment": "o" });
        });
      });
    });
  });
  recordsAndFixed.forEach(name => {
    test(titles[name] + ": no options are built for an event without handlers", () => {
      const container = createContainer(name, tuw);
      const q = container.q("t");
      const build = vi.spyOn(<any>container.owner, "createRecordEventOptions");
      q.value = "x";
      setOwnerValue(container, { t: "y" });
      expect(build, "#1: no handlers").not.toHaveBeenCalled();
      (<any>container.survey)[name === "dynamicPanel" ? "onDynamicPanelValueChanged" : "onMatrixCellValueChanged"].add(() => { });
      q.value = "z";
      expect(build, "#2: a Changed handler").toHaveBeenCalledTimes(1);
    });
  });
  [{ type: "paneldynamic", templateElements: [{ type: "text", name: "t" }] },
    { type: "matrixdynamic", columns: [{ name: "t", cellType: "text" }] }].forEach(json => {
    test(json.type + ", paged: a whole value from code fires nothing for a record off the page", () => {
      const survey = new SurveyModel({ elements: [Object.assign({ name: "q", pageSize: 1 }, json)] });
      survey.data = { q: [{ t: "a" }, { t: "b" }] };
      const q = <any>survey.getQuestionByName("q");
      if (json.type === "paneldynamic") q.panels; else q.visibleRows;
      const log = logRecordValues(survey);
      q.value = [{ t: "x" }, { t: "y" }];
      expect(log, "#1").toEqual(recordPair("t", "a", "x"));
      expect(plain(survey.data), "#2").toStrictEqual({ q: [{ t: "x" }, { t: "y" }] });
    });
  });
  test("a record that is not an object: setRowValue(null) and a null record from code are stored and announce nothing", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", columns: [{ name: "t", cellType: "text" }] },
      { type: "matrixdropdown", name: "d", rows: ["r1"], columns: [{ name: "t", cellType: "text" }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    const d = <any>survey.getQuestionByName("d");
    m.value = [{ t: "a" }, { t: "b" }];
    d.value = { r1: { t: "a" } };
    m.visibleRows; d.visibleRows;
    m.setRowValue(0, null);
    expect(plain(survey.data), "#1: no handlers").toStrictEqual({ m: [{}, { t: "b" }], d: { r1: { t: "a" } } });
    const log = logRecordValues(survey);
    m.value = [null];
    d.value = { r1: null };
    expect(plain(survey.data), "#2: with handlers").toStrictEqual({ m: [null] });
    expect(log, "#3").toEqual([]);
  });
  test("matrixdynamic: a whole value of class objects announces no fields of theirs", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m",
      columns: [{ name: "value", cellType: "text" }, { name: "text", cellType: "text" }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    const items = [new ItemValue("a"), new ItemValue("b")];
    m.value = items;
    m.visibleRows;
    const log = logRecordValues(survey);
    const calls: Array<string> = [];
    m.cellValueChangingCallback = (row: any, columnName: string, value: any): any => { calls.push(columnName); return value; };
    m.value = [new ItemValue("x"), items[1]];
    m.value = [].concat(m.value, [new ItemValue("c")]);
    expect(log, "#1").toEqual([]);
    expect(calls, "#2").toEqual([]);
  });
  test("a Changing handler edits the record stored, not the object the caller passed", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", templateElements: [{ type: "text", name: "t" }] },
      { type: "matrixdynamic", name: "m", columns: [{ name: "t", cellType: "text" }] }] });
    survey.data = { pd: [{ t: "a" }], m: [{ t: "a" }] };
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    pd.panels; m.visibleRows;
    survey.onDynamicPanelValueChanging.add((_, options) => { options.value = options.value.toUpperCase(); });
    survey.onMatrixCellValueChanging.add((_, options) => { options.value = options.value.toUpperCase(); });
    const value = [{ t: "b" }];
    const row = { t: "c" };
    pd.value = value;
    m.setRowValue(0, row);
    expect(value, "#1: the owner's value").toStrictEqual([{ t: "b" }]);
    expect(row, "#2: setRowValue").toStrictEqual({ t: "c" });
    expect(plain(survey.data), "#3").toStrictEqual({ pd: [{ t: "B" }], m: [{ t: "C" }] });
  });
  // survey.setValue: the records' Changing runs before the survey stores the value, inside the owner's pair.
  const logOwnerAndRecords = (survey: SurveyModel): Array<string> => {
    const res: Array<string> = [];
    survey.onValueChanging.add((_, o) => { res.push("Changing:" + o.name + "=" + JSON.stringify(o.value)); });
    survey.onValueChanged.add((_, o) => { res.push("Changed:" + o.name + "=" + JSON.stringify(o.value)); });
    ["onDynamicPanelValueChanging", "onDynamicPanelValueChanged", "onMatrixCellValueChanging", "onMatrixCellValueChanged"].forEach(event =>
      (<any>survey)[event].add((_: any, o: any) => {
        res.push(event.replace(/^on(DynamicPanel|MatrixCell)Value/, "") + ":" + o.question.name + ":" + o.oldValue + ">" + o.value);
      }));
    return res;
  };
  const upperCase = (_: any, options: any): void => { options.value = options.value.toUpperCase(); };
  [{ type: "paneldynamic", templateElements: [{ type: "text", name: "t" }] },
    { type: "matrixdynamic", columns: [{ name: "t", cellType: "text" }] }].forEach(json => {
    test(json.type + ": survey.setValue with a Changing handler that edits: one owner pair, the edited value stored", () => {
      const survey = new SurveyModel({ elements: [Object.assign({ name: "q" }, json)] });
      survey.setValue("q", [{ t: "a" }]);
      const q = <any>survey.getQuestionByName("q");
      if (json.type === "paneldynamic") q.panels; else q.visibleRows;
      const log = logOwnerAndRecords(survey);
      survey.onDynamicPanelValueChanging.add(upperCase);
      survey.onMatrixCellValueChanging.add(upperCase);
      const value = [{ t: "b" }];
      survey.setValue("q", value);
      expect(log, "#1").toEqual(["Changing:q=[{\"t\":\"b\"}]", "Changing:q:a>b", "Changed:q:a>B", "Changed:q=[{\"t\":\"B\"}]"]);
      expect(plain(survey.data), "#2").toStrictEqual({ q: [{ t: "B" }] });
      expect(value, "#3: the caller's value").toStrictEqual([{ t: "b" }]);
    });
    const shared = { elements: [Object.assign({ name: "q1", valueName: "shared" }, json), Object.assign({ name: "q2", valueName: "shared" }, json)] };
    const buildShared = (): SurveyModel => {
      const survey = new SurveyModel(shared);
      survey.setValue("shared", [{ t: "a" }]);
      survey.getAllQuestions().forEach((q: any) => { if (json.type === "paneldynamic") q.panels; else q.visibleRows; });
      return survey;
    };
    const cellOf = (survey: SurveyModel, name: string): Question => {
      const q = <any>survey.getQuestionByName(name);
      return json.type === "paneldynamic" ? q.panels[0].getQuestionByName("t") : q.visibleRows[0].getQuestionByColumnName("t");
    };
    test(json.type + ", a shared value name: the question written fires, the other takes the value without events", () => {
      const survey = buildShared();
      const log = logOwnerAndRecords(survey);
      const append = (_: any, options: any): void => { options.value = options.value + "!"; };
      survey.onDynamicPanelValueChanging.add(append);
      survey.onMatrixCellValueChanging.add(append);
      cellOf(survey, "q1").value = "x";
      expect(log, "#1").toEqual(["Changing:q1:a>x", "Changing:shared=[{\"t\":\"x!\"}]", "Changed:shared=[{\"t\":\"x!\"}]", "Changed:q1:a>x!"]);
      expect(plain(survey.data), "#2").toStrictEqual({ shared: [{ t: "x!" }] });
      expect(cellOf(survey, "q2").value, "#3").toBe("x!");
    });
    test(json.type + ", a shared value name: survey.setValue fires the records' events of each question", () => {
      const survey = buildShared();
      const log = logOwnerAndRecords(survey);
      survey.onDynamicPanelValueChanging.add(upperCase);
      survey.onMatrixCellValueChanging.add(upperCase);
      survey.setValue("shared", [{ t: "b" }]);
      expect(log, "#1").toEqual(["Changing:shared=[{\"t\":\"b\"}]", "Changing:q1:a>b", "Changing:q2:a>B",
        "Changed:q1:a>B", "Changed:q2:a>B", "Changed:shared=[{\"t\":\"B\"}]"]);
      expect(plain(survey.data), "#2").toStrictEqual({ shared: [{ t: "B" }] });
      expect([cellOf(survey, "q1").value, cellOf(survey, "q2").value], "#3").toEqual(["B", "B"]);
    });
  });
  test("paneldynamic: options.name is the name of the question, not its value name", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", panelCount: 1,
      templateElements: [{ type: "dropdown", name: "q1", valueName: "v1", choices: ["a"], showCommentArea: true }] }] });
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    const names: Array<string> = [];
    survey.onDynamicPanelValueChanging.add((_, options) => { names.push("Changing:" + options.name); });
    survey.onDynamicPanelValueChanged.add((_, options) => { names.push("Changed:" + options.name); });
    const q1 = pd.panels[0].getQuestionByName("q1");
    q1.value = "a";
    q1.comment = "c";
    pd.value = [{ v1: "a", "v1-Comment": "d" }];
    expect(names).toEqual(["Changing:q1", "Changed:q1", "Changing:q1-Comment", "Changed:q1-Comment",
      "Changing:q1-Comment", "Changed:q1-Comment"]);
  });
  test("matrixdynamic: the Creator's cellValueChangingCallback without a survey handler is called and its value stored", () => {
    const container = createContainer("matrixCell", tuw);
    const q = container.q("t");
    const calls: Array<string> = [];
    (<QuestionMatrixDynamicModel>container.owner).cellValueChangingCallback = (row: any, columnName: string, value: any, oldValue: any): any => {
      calls.push(columnName + ":" + oldValue + ">" + value);
      return value + "!";
    };
    blurText(q, "x");
    expect(calls, "#1").toEqual(["t:undefined>x"]);
    expect(plain(container.survey.data), "#2").toStrictEqual({ m: [{ t: "x!" }] });
    expect(q.value, "#3").toBe("x!");
  });
  // The Creator's property grid: a cell refused as a duplicate takes the stored value back, which no longer has an error.
  test("matrixdynamic, validated on changing: a cell that takes back its stored value is validated again", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: [{ type: "matrixdynamic", name: "m", rowCount: 2,
      columns: [{ name: "t", cellType: "text", isUnique: true }] }] });
    const m = <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    m.value = [{ t: "a" }, { t: "b" }];
    const cell = m.visibleRows[1].getQuestionByColumnName("t");
    const log = logRecordValues(survey);
    cell.value = "a";
    expect(cell.errors.length, "#1: a duplicate").toBe(1);
    expect(plain(survey.data), "#2: refused").toStrictEqual({ m: [{ t: "a" }, { t: "b" }] });
    cell.value = "b";
    expect(cell.errors.length, "#3: the stored value").toBe(0);
    expect(log, "#4: Changing for the duplicate only").toEqual(["Changing:t:b>a"]);
  });
  // report-03b, finding 4: a survey onValueChanged handler sets the composite's value during its write.
  test("a composite: a value set from a survey onValueChanged handler during the composite's write", () => {
    const container = createContainer("composite", tuw);
    const u = container.q("u");
    container.survey.onValueChanged.add((sender, options) => {
      if (options.name === "cq" && options.value?.t === "x" && !options.value.u) sender.setValue("cq", { t: "x", u: "set" });
    });
    blurText(container.q("t"), "x");
    expect(plain(container.survey.data), "#1: stored").toStrictEqual({ cq: { t: "x", u: "set" } });
    expect(u.value, "#2: the inner question is not told").toBeUndefined();
  });
});
// A write nested in another write of the same key of the same record (a clear the outer write's conditions run, a
// handler of the survey's onValueChanged) leaves the Changed to the outer write: one event, the stored value, the old
// value before the outer write. The survey's own rule (pendingValueNotifications) is the reference.
describe("container events: a nested write of the same key fires one Changed with the stored value", () => {
  afterEach(() => { clearContainers(); });
  const addCmp = (): void => {
    ComponentCollection.Instance.add({ name: "pinnested", elementsJSON: [{ type: "text", name: "a" }, { type: "text", name: "b", visibleIf: "{composite.a} = 1" }] });
  };
  const answer = (cq: any): void => {
    cq.contentPanel.getQuestionByName("a").value = 1;
    cq.contentPanel.getQuestionByName("b").value = "x";
  };
  test("a composite in a Dynamic Panel: the clear of a hidden inner question", () => {
    addCmp();
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "pinnested", name: "cq" }] }] });
    const cq = (<any>survey.getQuestionByName("pd")).panels[0].getQuestionByName("cq");
    answer(cq);
    const log: Array<any> = [];
    survey.onDynamicPanelValueChanged.add((_, options) => { log.push([options.name, plain(options.value), plain(options.oldValue)]); });
    cq.contentPanel.getQuestionByName("a").value = 3;
    expect(log, "#1").toStrictEqual([["cq", { a: 3 }, { a: 1, b: "x" }]]);
    expect(plain(survey.data), "#2").toStrictEqual({ pd: [{ cq: { a: 3 } }] });
  });
  (<Array<"cell" | "detail">>["cell", "detail"]).forEach(place => {
    test("a composite in a matrix " + place + ": the clear of a hidden inner question", () => {
      addCmp();
      const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [place === "cell" ?
        { type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "cq", cellType: "pinnested" }] } :
        { type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "c", cellType: "text" }], detailPanelMode: "underRow",
          detailElements: [{ type: "pinnested", name: "cq" }] }] });
      const row = (<any>survey.getQuestionByName("m")).visibleRows[0];
      if (place === "detail") row.showDetailPanel();
      const cq = place === "cell" ? row.cells[0].question : row.detailPanel.getQuestionByName("cq");
      answer(cq);
      const log: Array<any> = [];
      survey.onMatrixCellValueChanged.add((_, options) => { log.push([options.columnName, plain(options.value), plain(options.oldValue)]); });
      cq.contentPanel.getQuestionByName("a").value = 3;
      expect(log, "#1").toStrictEqual([["cq", { a: 3 }, { a: 1, b: "x" }]]);
      expect(plain(survey.data), "#2").toStrictEqual({ m: [{ cq: { a: 3 } }] });
    });
  });
  test("the reference: a composite at the top level fires onValueChanged once with the stored value", () => {
    addCmp();
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "pinnested", name: "cq" }] });
    const cq = survey.getQuestionByName("cq");
    answer(cq);
    const log: Array<any> = [];
    survey.onValueChanged.add((_, options) => { log.push([options.name, plain(options.value)]); });
    cq.contentPanel.getQuestionByName("a").value = 3;
    expect(log, "#1").toStrictEqual([["cq", { a: 3 }]]);
  });
  (<Array<"pd" | "matrix">>["pd", "matrix"]).forEach(kind => {
    test("without a composite: a survey onValueChanged handler writes the same question of the record again [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [kind === "pd" ?
        { type: "paneldynamic", name: "q", panelCount: 1, templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b" }] } :
        { type: "matrixdynamic", name: "q", rowCount: 1, columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] }] });
      const q = <any>survey.getQuestionByName("q");
      const input = (name: string): any => kind === "pd" ? q.panels[0].getQuestionByName(name) : q.visibleRows[0].getQuestionByName(name);
      survey.onValueChanged.add(() => { if (input("a").value === "1") input("a").value = "2"; if (!input("b").value) input("b").value = "B"; });
      const log: Array<any> = [];
      (kind === "pd" ? survey.onDynamicPanelValueChanged : survey.onMatrixCellValueChanged)
        .add((_, options: any) => { log.push([options.name || options.columnName, options.value, options.oldValue]); });
      input("a").value = "1";
      // b is another key: it fires its own event.
      expect(log, "#1").toStrictEqual([["b", "B", undefined], ["a", "2", undefined]]);
      expect(plain(survey.data), "#2").toStrictEqual({ q: [{ a: "2", b: "B" }] });
    });
    test("without a composite: a handler that restores the old value fires one Changed with it [" + kind + "]", () => {
      const survey = new SurveyModel({ elements: [kind === "pd" ?
        { type: "paneldynamic", name: "q", panelCount: 1, templateElements: [{ type: "text", name: "a", defaultValue: "0" }] } :
        { type: "matrixdynamic", name: "q", rowCount: 1, columns: [{ name: "a", cellType: "text", defaultValue: "0" }] }] });
      const q = <any>survey.getQuestionByName("q");
      const input = (): any => kind === "pd" ? q.panels[0].getQuestionByName("a") : q.visibleRows[0].getQuestionByName("a");
      survey.onValueChanged.add(() => { if (input().value === "bad") input().value = "0"; });
      const log: Array<any> = [];
      (kind === "pd" ? survey.onDynamicPanelValueChanged : survey.onMatrixCellValueChanged)
        .add((_, options: any) => { log.push([options.name || options.columnName, options.value]); });
      input().value = "bad";
      expect(log, "#1").toStrictEqual([["a", "0"]]);
      expect(plain(survey.data), "#2").toStrictEqual({ q: [{ a: "0" }] });
    });
  });
  test("a whole row write (setRowValue) whose conditions clear a key it holds fires each key once", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [{ type: "matrixdynamic", name: "m", rowCount: 1,
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", visibleIf: "{row.a} = 1" }] }] });
    const m = <any>survey.getQuestionByName("m");
    survey.data = { m: [{ a: 1, b: "y" }] };
    m.visibleRows;
    const log: Array<any> = [];
    survey.onMatrixCellValueChanged.add((_, options: any) => { log.push([options.columnName, plain(options.value)]); });
    m.setRowValue(0, { a: 3, b: "x" });
    expect(log, "#1").toStrictEqual([["a", 3], ["b", undefined]]);
    expect(plain(survey.data), "#2").toStrictEqual({ m: [{ a: 3 }] });
  });
});
