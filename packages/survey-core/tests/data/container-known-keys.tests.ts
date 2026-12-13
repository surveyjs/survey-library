import { afterEach, describe, expect, test, vi } from "vitest";
import { ContainerName, clearContainers, containerNames, createContainer, fixedNames, logEvents, plain, blurText, prefixes, titles } from "./container-kit";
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
  /* The survey: by value name, the suffix at the end. A Dynamic Panel record: by name, the suffix at the end. A matrix
     row: the comment by value name, the totals suffix anywhere in a key. The composite: every key. */
  const matrixKept = ["vv", "vv-Comment", "v-total", "vv-total", "k-total-x"];
  const kept: { [name in ContainerName]: Array<string> } = {
    survey: ["vv", "vv-Comment", "vv-total"],
    dynamicPanel: ["vv", "v-Comment", "v-total"],
    matrixCell: matrixKept,
    matrixDetail: matrixKept,
    fixedCell: matrixKept,
    fixedDetail: matrixKept,
    composite: Object.keys(value)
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
    // data loss: a Dynamic Panel record matches a comment key by the question's name, so the comment the
    // respondent typed goes while the question still shows it.
    dynamicPanel: { stored: true, kept: false },
    matrixCell: { stored: true, kept: true },
    matrixDetail: { stored: true, kept: true },
    fixedCell: { stored: true, kept: true },
    fixedDetail: { stored: true, kept: true },
    // data loss: the composite's value has no comment of a question whose value name differs, typed next to a value.
    composite: { stored: false, kept: false }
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
    dynamicPanel: { writes: 1, changed: 1, kept: false },
    // One write and one event per key.
    matrixCell: { writes: 2, changed: 2, kept: false },
    matrixDetail: { writes: 2, changed: 2, kept: false },
    fixedCell: { writes: 2, changed: 2, kept: false },
    fixedDetail: { writes: 2, changed: 2, kept: false },
    // The keys stay.
    composite: { writes: 0, changed: 0, kept: true }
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
    // The composite raises onValueChanging once more after onValueChanged, with the new value as the old one.
    composite: ["onValueChanging:cq", "onValueChanged:cq", "onValueChanging:cq"]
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
  const matrixCallback = (data: any) => ({ log: ["onMatrixCellValueChanging:t"], data: data, shown: undefined });
  const callback: { [name in ContainerName]: { log: Array<string>, data: any, shown: any } } = {
    survey: { log: ["onValueChanging:t", "onValueChanged:t"], data: { t: "x" }, shown: "x" },
    // The record stores it with no Dynamic Panel event, and its question is not told.
    dynamicPanel: { log: ["onValueChanging:pd", "onValueChanged:pd"], data: { pd: [{ t: "x" }] }, shown: undefined },
    // The row composes its write from its questions: the cell is empty, so the value goes nowhere.
    matrixCell: matrixCallback({ m: [{}] }),
    matrixDetail: matrixCallback({ m: [{}] }),
    fixedCell: matrixCallback({}),
    fixedDetail: matrixCallback({}),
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
    composite: withGo(["onValueChanging:cq", "onValueChanged:cq", "onValueChanging:cq"])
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
    composite: ["onValueChanging:cq", "onValueChanged:cq", "onValueChanging:cq", "onValueChanging:cq", "onValueChanged:cq", "onValueChanging:cq"]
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
     name the composite; the Dynamic Panel raises no onDynamicPanelValueChanging, the matrix raises
     onMatrixCellValueChanging once more after onMatrixCellValueChanged. */
  const nested: Array<{ where: string, json: any, composite: (survey: SurveyModel) => Question, log: Array<string>, data: any }> = [
    { where: "a Dynamic Panel record",
      json: { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [{ type: "pinevents", name: "c" }] },
      composite: survey => <Question>(<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels[0].getQuestionByName("c"),
      log: ["onValueChanging:pd", "onValueChanged:pd", "onDynamicPanelValueChanged:c"], data: { pd: [{ c: { t: "x" } }] } },
    { where: "a matrix cell",
      json: { type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "c", cellType: "pinevents" }] },
      composite: survey => (<MatrixDropdownRowModelBase>(<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0]).getQuestionByColumnName("c"),
      log: matrixPair("c").concat(["onMatrixCellValueChanging:c"]), data: { m: [{ c: { t: "x" } }] } }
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
