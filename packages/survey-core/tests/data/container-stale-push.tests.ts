import { describe, expect, test, afterEach } from "vitest";
import "../../src/question_checkbox";
import "../../src/question_radiogroup";
import "../../src/question_tagbox";
import "../../src/question_ranking";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { ComponentCollection } from "../../src/question_custom";
import { FakeServerSource, flush } from "../data-source/remote-source-integration-helpers";
import { ContainerName, IContainer, containerNames, fixedNames, titles, prefixes, createContainer, clearContainers, keepEmptyOn, plain } from "./container-kit";

// New data goes into the questions one by one. A question with choicesFromQuestion still holds its previous answer when
// its source takes the new one: it must not clean the old answer, which would write over the new one. The reference:
// assigning B over A gives what a new survey gives for B.

const source = { type: "checkbox", name: "c", choices: ["a", "b", "d", "e"] };
const selected = { choicesFromQuestion: "c", choicesFromQuestionMode: "selected" };
const dependent = (type: string, extra?: any): any => Object.assign({ type, name: "r" }, selected, extra);
const answers = (type: string): Array<any> => type === "dropdown" || type === "radiogroup" ? ["a", "d"] : [["b", "a"], ["e", "d"]];

// Every change the assignment of the last data raises, and what the survey and its questions hold after it
const assign = (json: any, steps: Array<any>, options?: any): any => {
  const survey = new SurveyModel(plain(json), options);
  const changes: Array<string> = [];
  steps.forEach((data, index) => {
    if (index === steps.length - 1) survey.onValueChanged.add((_, o) => { changes.push(o.name); });
    survey.data = plain(data);
  });
  // A question holds undefined or the empty value it was given
  const getValue = (q: Question): any => q.isEmpty() ? undefined : q.value;
  return { data: survey.data, changes, questions: survey.getAllQuestions().map(q => [q.name, getValue(q), q.comment, q.isVisible]) };
};

afterEach(() => { clearContainers(); });

describe("Assigning data again keeps the answer of a question with choicesFromQuestion", () => {
  const panelSource = { type: "paneldynamic", name: "c", templateElements: [{ type: "text", name: "t" }] };
  const matrixSource = { type: "matrixdynamic", name: "c", columns: [{ name: "t", cellType: "text" }] };
  const byField = { choicesFromQuestion: "c", choiceValuesFromQuestion: "t" };
  const records = [[{ t: "a" }, { t: "b" }], [{ t: "d" }, { t: "e" }]];
  const sources = [
    { title: "a checkbox", question: source, values: [["a", "b"], ["d", "e"]], link: selected },
    { title: "a Dynamic Panel", question: panelSource, values: records, link: byField },
    { title: "a dynamic matrix", question: matrixSource, values: records, link: byField }
  ];
  const types = [
    { title: "dropdown", json: { type: "dropdown" } },
    { title: "radiogroup", json: { type: "radiogroup" } },
    { title: "checkbox", json: { type: "checkbox" } },
    { title: "tagbox", json: { type: "tagbox" } },
    { title: "ranking", json: { type: "ranking" } },
    { title: "ranking with selectToRankEnabled", json: { type: "ranking", selectToRankEnabled: true } }
  ];
  const ways: Array<{ title: string, run: (survey: SurveyModel, data: any) => void }> = [
    { title: "survey.data", run: (survey, data) => { survey.data = data; } },
    { title: "mergeData()", run: (survey, data) => { survey.mergeData(data); } },
    { title: "setData()", run: (survey, data) => { survey.setData(data); } }
  ];
  sources.forEach(src => types.forEach(type => ways.forEach(way => [true, false].forEach(isSourceFirst => {
    test(`${type.title} from ${src.title}, ${isSourceFirst ? "after" : "before"} it, by ${way.title}`, () => {
      const question = Object.assign({ name: "r" }, type.json, src.link);
      const [oldAnswer, newAnswer] = answers(type.json.type);
      const survey = new SurveyModel(plain({ elements: isSourceFirst ? [src.question, question] : [question, src.question] }));
      survey.data = plain({ c: src.values[0], r: oldAnswer });
      const changes: Array<string> = [];
      survey.onValueChanged.add((_, options) => { changes.push(options.name); });
      way.run(survey, plain({ c: src.values[1], r: newAnswer }));
      expect(survey.data, "the data").toStrictEqual({ c: src.values[1], r: newAnswer });
      expect(survey.getQuestionByName("r").value, "the question").toStrictEqual(newAnswer);
      expect(changes, "no change is announced").toStrictEqual([]);
    });
  }))));
});

describe("Assigning data again keeps the answer inside a container", () => {
  const isCell = (name: ContainerName): boolean => name === "matrixCell" || name === "fixedCell";
  const isDetail = (name: ContainerName): boolean => name === "matrixDetail" || name === "fixedDetail";
  const inner = containerNames.concat(fixedNames).filter(name => name !== "survey");
  const types = ["dropdown", "checkbox", "ranking"];
  // The question is created before the second assignment
  const reassign = (c: IContainer, data: any): void => {
    c.q("r");
    c.survey.data = plain(data);
  };
  // A cell can't be a ranking, and a ranking in a composite loses its answer on the first load already
  const hasRanking = (name: ContainerName): boolean => !isCell(name) && name !== "composite";
  inner.forEach(name => types.filter(type => type !== "ranking" || hasRanking(name)).forEach(type => {
    const [oldAnswer, newAnswer] = answers(type);
    test(`${titles[name]}, ${type}, the source is outside`, () => {
      const c = createContainer(name, [dependent(type)], { outer: [source] });
      c.survey.data = plain(Object.assign({ c: ["a", "b"] }, c.wrap({ r: oldAnswer })));
      const data = Object.assign({ c: ["d", "e"] }, c.wrap({ r: newAnswer }));
      reassign(c, data);
      expect(c.survey.data, "the data").toStrictEqual(data);
      expect(c.q("r").value, "the question").toStrictEqual(newAnswer);
    });
    // A question of a detail panel doesn't find a source of the same detail panel: there are no choices to follow
    if (isDetail(name)) return;
    test(`${titles[name]}, ${type}, the source is in the same record`, () => {
      const link = { choicesFromQuestion: name === "composite" ? "c" : prefixes[name] + "c" };
      const c = createContainer(name, [source, dependent(type, link)]);
      c.survey.data = plain(c.wrap({ c: ["a", "b"], r: oldAnswer }));
      c.q("r");
      expect(c.q("r")["visibleChoices"].map((item: any) => item.value), "the source is found").toStrictEqual(["a", "b"]);
      reassign(c, c.wrap({ c: ["d", "e"], r: newAnswer }));
      expect(c.stored(), "the data").toStrictEqual({ c: ["d", "e"], r: newAnswer });
      expect(c.q("r").value, "the question").toStrictEqual(newAnswer);
      c.setValue({ c: ["a", "b"], r: oldAnswer });
      expect(c.stored(), "the container's value is set").toStrictEqual({ c: ["a", "b"], r: oldAnswer });
    });
  }));
  types.forEach(type => test(`a custom question over a ${type}`, () => {
    const questionJSON = dependent(type);
    delete questionJSON.name;
    ComponentCollection.Instance.add({ name: "pincustom", questionJSON });
    const [oldAnswer, newAnswer] = answers(type);
    const survey = new SurveyModel(plain({ elements: [source, { type: "pincustom", name: "p" }] }));
    survey.data = plain({ c: ["a", "b"], p: oldAnswer });
    survey.data = plain({ c: ["d", "e"], p: newAnswer });
    expect(survey.data).toStrictEqual({ c: ["d", "e"], p: newAnswer });
    expect(survey.getQuestionByName("p").value).toStrictEqual(newAnswer);
    expect(survey.getQuestionByName("p").contentQuestion.value).toStrictEqual(newAnswer);
  }));
  test("a custom question: \"Other\" with its text over a choice stored with a comment", () => {
    const questionJSON = dependent("dropdown", { showOtherItem: true });
    delete questionJSON.name;
    ComponentCollection.Instance.add({ name: "pincustom", questionJSON });
    const survey = new SurveyModel(plain({ elements: [source, { type: "pincustom", name: "p" }] }));
    survey.data = { c: ["a", "b"], p: "a", "p-Comment": "old" };
    const data = { c: ["d", "e"], p: "other", "p-Comment": "new" };
    survey.data = plain(data);
    expect(survey.data).toStrictEqual(data);
    expect(survey.getQuestionByName("p").contentQuestion.comment).toBe("new");
  });
  inner.forEach(name => {
    test(`${titles[name]}: null leaves nothing behind`, () => {
      const c = createContainer(name, [dependent("dropdown")], { outer: [source], owner: { panelCount: 0, rowCount: 0 } });
      c.survey.data = plain(Object.assign({ c: ["a", "b"] }, c.wrap({ r: "a" })));
      c.q("r");
      c.survey.data = null;
      expect(c.survey.data).toStrictEqual({});
    });
    test(`${titles[name]}: the new data has no answer for the question`, () => {
      const c = createContainer(name, [dependent("dropdown"), { type: "text", name: "t" }], { outer: [source] });
      c.survey.data = plain(Object.assign({ c: ["a", "b"] }, c.wrap({ r: "a", t: "1" })));
      reassign(c, Object.assign({ c: ["d", "e"] }, c.wrap({ t: "2" })));
      expect(c.stored()).toStrictEqual({ t: "2" });
      expect(c.q("r").isEmpty()).toBe(true);
    });
  });
});

describe("Assigning data again gives what a new survey gives", () => {
  const A = { c: ["a", "b"] };
  const B = { c: ["d", "e"] };
  const cases: Array<{ title: string, elements: Array<any>, old: any, data: any, expected?: any, survey?: any, options?: any }> = [
    { title: "\"Other\" with its text", elements: [source, dependent("dropdown", { showOtherItem: true })],
      old: { ...A, r: "a" }, data: { ...B, r: "other", "r-Comment": "text" } },
    { title: "\"Other\" with another text", elements: [source, dependent("dropdown", { showOtherItem: true })],
      old: { ...A, r: "other", "r-Comment": "old" }, data: { ...B, r: "other", "r-Comment": "new" } },
    { title: "\"Other\" is replaced by a choice", elements: [source, dependent("checkbox", { showOtherItem: true })],
      old: { ...A, r: ["a", "other"], "r-Comment": "old" }, data: { ...B, r: ["d"] } },
    { title: "\"Other\" with its text over a choice stored with a comment", elements: [source, dependent("dropdown", { showOtherItem: true })],
      old: { ...A, r: "a", "r-Comment": "old" }, data: { ...B, r: "other", "r-Comment": "new" } },
    { title: "a comment area", elements: [source, dependent("dropdown", { showCommentArea: true })],
      old: { ...A, r: "a", "r-Comment": "old" }, data: { ...B, r: "d", "r-Comment": "new" } },
    { title: "a chain of three questions", elements: [source, dependent("checkbox"), { type: "dropdown", name: "z", choicesFromQuestion: "r", choicesFromQuestionMode: "selected" }],
      old: { ...A, r: ["a", "b"], z: "b" }, data: { ...B, r: ["d", "e"], z: "e" } },
    { title: "hideIfChoicesEmpty with onHidden", elements: [source, dependent("dropdown", { hideIfChoicesEmpty: true })],
      old: { ...A, r: "a" }, data: { ...B, r: "d" }, survey: { clearInvisibleValues: "onHidden" } },
    { title: "hideIfChoicesEmpty with onHidden, hidden before", elements: [source, dependent("dropdown", { hideIfChoicesEmpty: true })],
      old: {}, data: { ...B, r: "d" }, survey: { clearInvisibleValues: "onHidden" } },
    { title: "two rankings on one valueName", elements: [source, dependent("ranking", { name: "r1", valueName: "r" }), dependent("ranking", { name: "r2", valueName: "r" })],
      old: { ...A, r: ["b", "a"] }, data: { ...B, r: ["e", "d"] } },
    { title: "an empty answer under keepEmptyValues", elements: [source, dependent("dropdown")],
      old: { ...A, r: "a" }, data: { ...B, r: "" }, options: keepEmptyOn },
    { title: "no answer", elements: [source, dependent("dropdown")], old: { ...A, r: "a" }, data: B },
    { title: "an answer that is not among the new choices", elements: [source, dependent("checkbox")],
      old: { ...A, r: ["a"] }, data: { ...B, r: ["a", "d"] } }
  ];
  cases.forEach(item => test(item.title, () => {
    const json = Object.assign({ elements: item.elements }, item.survey);
    const res = assign(json, [item.old, item.data], item.options);
    expect(res).toStrictEqual(assign(json, [item.data], item.options));
    if (!item.title.startsWith("an answer that")) expect(res.data).toStrictEqual(item.data);
  }));
});

describe("What a question with choicesFromQuestion still clears", () => {
  test("clearIncorrectValues() after an assignment clears an answer that is not among the new choices", () => {
    const survey = new SurveyModel({ elements: [source, dependent("dropdown")] });
    survey.data = { c: ["a", "b"], r: "a" };
    survey.data = { c: ["d", "e"], r: "a" };
    survey.clearIncorrectValues();
    expect(survey.data).toStrictEqual({ c: ["d", "e"] });
  });
  test("a Dynamic Panel record: an answer that is not among the choices of the source, which takes its value later", () => {
    const c = createContainer("dynamicPanel", [dependent("dropdown", { choicesFromQuestion: "panel.c" }), source]);
    c.survey.data = c.wrap({ c: ["a", "b"], r: "a" });
    c.q("r");
    c.setValue({ c: ["d", "e"], r: "b" });
    expect(c.stored()).toStrictEqual({ c: ["d", "e"] });
    expect(c.q("r").isEmpty()).toBe(true);
  });
  test("the respondent changes the source after an assignment", () => {
    const survey = new SurveyModel({ elements: [source, dependent("dropdown")] });
    survey.data = { c: ["a", "b"], r: "a" };
    survey.data = { c: ["d", "e"], r: "d" };
    survey.getQuestionByName("c").value = ["e"];
    expect(survey.data).toStrictEqual({ c: ["e"] });
  });
  test("the source changes in a Dynamic Panel record after an assignment", () => {
    const c = createContainer("dynamicPanel", [source, dependent("dropdown", { choicesFromQuestion: "panel.c" })]);
    c.survey.data = c.wrap({ c: ["a", "b"], r: "a" });
    c.q("r");
    c.survey.data = c.wrap({ c: ["d", "e"], r: "d" });
    c.q("c").value = ["e"];
    expect(c.stored()).toStrictEqual({ c: ["e"] });
  });
});

describe("A handler that throws while new data is assigned", () => {
  // The answer of r is not among its choices: it is cleared, and the handler throws, while t still waits for its value
  const elements = (prefix: string): Array<any> => [dependent("dropdown", { choicesFromQuestion: prefix + "c" }), source, { type: "text", name: "t" }];
  test("the questions of the survey write their answers afterwards", () => {
    const survey = new SurveyModel({ elements: elements("") });
    survey.data = { c: ["a", "b"], r: "a", t: "1" };
    let isThrowing = true;
    survey.onValueChanging.add(() => { if (isThrowing) throw new Error("handler"); });
    expect(() => { survey.data = { c: ["d", "e"], r: "a", t: "2" }; }).toThrow("handler");
    expect(survey.getAllQuestions().filter(q => q.isValueStale), "no question waits").toHaveLength(0);
    isThrowing = false;
    survey.getQuestionByName("t").value = "3";
    survey.getQuestionByName("c").value = ["e"];
    survey.getQuestionByName("r").value = "e";
    expect(survey.data).toStrictEqual({ c: ["e"], r: "e", t: "3" });
  });
  test("the questions of a Dynamic Panel record write their answers afterwards", () => {
    const c = createContainer("dynamicPanel", elements("panel."));
    c.survey.data = c.wrap({ c: ["a", "b"], r: "a", t: "1" });
    c.q("t");
    let isThrowing = true;
    // Not on the changes announced before the record goes into the questions
    c.survey.onDynamicPanelValueChanging.add((_, options) => { if (isThrowing && options.name === "r") throw new Error("handler"); });
    expect(() => { c.setValue({ c: ["d", "e"], r: "a", t: "2" }); }).toThrow("handler");
    expect(["r", "c", "t"].filter(name => c.q(name).isValueStale), "no question waits").toHaveLength(0);
    isThrowing = false;
    c.q("t").value = "3";
    c.q("c").value = ["e"];
    c.q("r").value = "e";
    expect(c.stored()).toStrictEqual({ c: ["e"], r: "e", t: "3" });
  });
});

describe("What a handler writes while new data is assigned stays", () => {
  const text = (name: string): any => ({ type: "text", name });
  const panel = (...templateElements: Array<any>): any => ({ type: "paneldynamic", name: "p", templateElements });
  const create = (...elements: Array<any>): any => new SurveyModel(plain({ elements }));
  test("a value, a comment and a panel, on the first assignment too", () => {
    const survey = create(text("a"), text("t"), { type: "text", name: "k", showCommentArea: true }, panel(text("y")));
    const q = (name: string): any => survey.getQuestionByName(name);
    q("a").valueChangedCallback = () => { q("t").value = "H"; q("k").comment = "K"; q("p").addPanel(); };
    survey.data = { a: 1 };
    expect(survey.data).toStrictEqual({ a: 1, t: "H", "k-Comment": "K", p: [{}] });
  });
  test("the next question of the same record", () => {
    const survey = create(panel(text("x"), text("y")));
    survey.data = { p: [{ x: 0 }] };
    const record = survey.getQuestionByName("p").panels[0];
    record.getQuestionByName("x").valueChangedCallback = () => { record.getQuestionByName("y").value = "H"; };
    survey.data = { p: [{ x: 1 }] };
    expect(survey.data).toStrictEqual({ p: [{ x: 1, y: "H" }] });
  });
  test("from onValueChanging of a question that follows its source", () => {
    const survey = create(dependent("dropdown"), source, text("t"));
    survey.data = { c: ["a", "b"], r: "a" };
    survey.onValueChanging.add((_: any, options: any) => { if (options.name === "r") survey.getQuestionByName("t").value = "H"; });
    survey.data = { c: ["d", "e"], r: "a", t: "B" };
    expect(survey.data).toStrictEqual({ c: ["d", "e"], t: "H" });
  });
});

describe("A question that waits for its new answer", () => {
  test("isn't cleared in between", () => {
    const survey = new SurveyModel(plain({ elements: [source, dependent("dropdown")] }));
    survey.data = { c: ["a", "b"], r: "a" };
    const values: Array<any> = [];
    survey.getQuestionByName("r").registerFunctionOnPropertyValueChanged("value", (val: any) => { values.push(val); });
    survey.data = { c: ["d", "e"], r: "d" };
    expect(values).toStrictEqual(["d"]);
  });
  test("a Dynamic Panel and a matrix announce no change", () => {
    const survey: any = new SurveyModel(plain({ elements: [source, { type: "paneldynamic", name: "p", templateElements: [dependent("dropdown")] },
      { type: "matrixdynamic", name: "m", rowCount: 0, columns: [Object.assign({ name: "r", cellType: "dropdown" }, selected)] }] }));
    survey.data = { c: ["a", "b"], p: [{ r: "a" }], m: [{ r: "a" }] };
    expect(survey.getQuestionByName("p").panels).toHaveLength(1);
    expect(survey.getQuestionByName("m").visibleRows).toHaveLength(1);
    const log: Array<string> = [];
    ["onDynamicPanelValueChanging", "onDynamicPanelValueChanged", "onMatrixCellValueChanging", "onMatrixCellValueChanged"].forEach(name => {
      survey[name].add(() => { log.push(name); });
    });
    const data = { c: ["d", "e"], p: [{ r: "d" }], m: [{ r: "d" }] };
    survey.data = plain(data);
    expect(log).toStrictEqual([]);
    expect(survey.data).toStrictEqual(data);
  });
  [true, false].forEach(isOutside => test(`a question inside a choice, its source is ${isOutside ? "outside" : "in the same choice"}`, () => {
    const choice = (...elements: Array<any>): any => ({ type: "radiogroup", name: "q", choices: [{ value: 1, elements }] });
    const survey = new SurveyModel(plain({ elements: isOutside ? [source, choice(dependent("dropdown"))] : [choice(source, dependent("dropdown"))] }));
    survey.data = { c: ["a", "b"], r: "a", q: 1 };
    survey.data = { c: ["d", "e"], r: "d", q: 1 };
    expect(survey.data).toStrictEqual({ c: ["d", "e"], r: "d", q: 1 });
  }));
  test("a custom question over a ranking completes a partial order", () => {
    ComponentCollection.Instance.add({ name: "pincustom", questionJSON: Object.assign({ type: "ranking" }, selected) });
    const survey = new SurveyModel(plain({ elements: [source, { type: "pincustom", name: "p" }] }));
    survey.data = { c: ["d", "e"], p: ["d", "e"] };
    survey.data = { c: ["e", "b", "a"], p: ["e"] };
    expect(survey.data.p).toStrictEqual(["e", "a", "b"]);
  });
});

// The source stores the text as its comment while it takes its value
describe("Assigning data again keeps the answer when the source takes a text for Other", () => {
  const withOther = Object.assign({}, source, { showOtherItem: true });
  ["dropdown", "radiogroup", "checkbox", "tagbox", "ranking"].forEach(type => [true, false].forEach(isSourceFirst => {
    test(`${type}, ${isSourceFirst ? "after" : "before"} its source`, () => {
      const elements = isSourceFirst ? [withOther, dependent(type)] : [dependent(type), withOther];
      const isArray = Array.isArray(answers(type)[0]);
      const toData = (c: Array<string>, r: Array<string>): any => ({ c, r: isArray ? r : r[0] });
      const last = toData(["d", "zz"], ["d", "other"]);
      const again = assign({ elements }, [toData(["a", "b"], ["b", "a"]), last]);
      expect(again.data).toStrictEqual(Object.assign({ "c-Comment": "zz" }, last));
      expect(again.questions).toStrictEqual(assign({ elements }, [last]).questions);
    });
  }));
});

describe("Only the source of a question with choicesFromQuestion changes", () => {
  const list = { type: "paneldynamic", name: "c", templateElements: [{ type: "text", name: "t" }] };
  const link = { name: "r", choicesFromQuestion: "c", choiceValuesFromQuestion: "t" };
  const old = { c: [{ t: "a" }, { t: "b" }], r: "a" };
  const createWithList = (type: string): SurveyModel => new SurveyModel(plain({ elements: [list, Object.assign({ type }, link)] }));
  test("a checkbox is the source: mergeData() clears an answer that is gone from the choices", () => {
    const survey = new SurveyModel(plain({ elements: [source, dependent("dropdown")] }));
    survey.data = { c: ["a", "b"], r: "a" };
    survey.mergeData({ c: ["d"] });
    expect(survey.data).toStrictEqual({ c: ["d"] });
  });
  test("a Dynamic Panel is the source: mergeData() keeps the answer, as a new survey does, until it is cleaned", () => {
    const fresh = createWithList("dropdown");
    fresh.data = { c: [{ t: "d" }], r: "a" };
    const survey = createWithList("dropdown");
    survey.data = plain(old);
    survey.mergeData({ c: [{ t: "d" }] });
    expect(survey.data).toStrictEqual({ c: [{ t: "d" }], r: "a" });
    expect(survey.data).toStrictEqual(fresh.data);
    survey.doComplete();
    expect(survey.data).toStrictEqual({ c: [{ t: "d" }] });
  });
  test("a Dynamic Panel is the source and stands after the question: an answer that is not among its choices is cleared", () => {
    const survey = new SurveyModel(plain({ elements: [Object.assign({ type: "dropdown" }, link), list] }));
    survey.data = plain(old);
    survey.data = { c: [{ t: "d" }], r: "b" };
    expect(survey.data).toStrictEqual({ c: [{ t: "d" }] });
  });
  test("a Dynamic Panel is the source: an edit of it clears the answer", () => {
    const survey = createWithList("dropdown");
    survey.data = plain(old);
    survey.getQuestionByName("c").value = [{ t: "d" }];
    expect(survey.data).toStrictEqual({ c: [{ t: "d" }] });
  });
  test("a ranking takes the new items", () => {
    const survey = createWithList("ranking");
    survey.data = { c: old.c, r: ["b", "a"] };
    survey.mergeData({ c: [{ t: "d" }, { t: "e" }] });
    expect(survey.data).toStrictEqual({ c: [{ t: "d" }, { t: "e" }], r: ["d", "e"] });
  });
  test("a matrix with a data source: the clear reaches the source", async () => {
    const column = Object.assign({ name: "r", cellType: "dropdown" }, selected);
    const survey: any = new SurveyModel(plain({ elements: [source, { type: "matrixdynamic", name: "m", rowCount: 0, columns: [column] }] }));
    survey.data = { c: ["a", "b"] };
    const server = new FakeServerSource([{ id: 1, r: "a" }]);
    const matrix = survey.getQuestionByName("m");
    matrix.dataSource = server;
    await flush();
    expect(matrix.visibleRows[0].cells[0].question.value).toBe("a");
    survey.data = { c: ["d", "e"] };
    await flush();
    expect(matrix.visibleRows[0].cells[0].question.isEmpty(), "the cell").toBe(true);
    expect(server.records, "the source").toStrictEqual([{ id: 1 }]);
  });
});
