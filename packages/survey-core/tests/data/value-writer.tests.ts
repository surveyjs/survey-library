import { describe, expect, test, afterEach, beforeEach } from "vitest";
import "../../src/question_radiogroup";
import "../../src/question_dropdown";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionTextModel } from "../../src/question_text";
import "../../src/question_matrixdropdown";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionRadiogroupModel } from "../../src/question_radiogroup";
import { ComponentCollection, QuestionCompositeModel, QuestionCustomModel } from "../../src/question_custom";
import { settings } from "../../src/settings";

// Which question the survey reports, and advances for, when a question writes its answer. A value name doesn't identify
// the question: several questions may share it, and a JSON may repeat a question name.

const text = (name: string, title: string, extra?: any): any => Object.assign({ type: "text", name, title, showCommentArea: true }, extra);
const sharedElements = (): Array<any> => [text("a", "A", { valueName: "v" }), text("b", "B", { valueName: "v" })];
const repeatedElements = (): Array<any> => [text("q", "first"), text("q", "second")];
const second = (survey: SurveyModel): Question => survey.getAllQuestions()[1];

// "changing v: B" - the event, its name and the title of its question
const logQuestions = (survey: SurveyModel): Array<string> => {
  const res: Array<string> = [];
  const add = (event: string, options: any): void => { res.push(event + " " + options.name + ": " + (options.question?.title ?? null)); };
  survey.onValueChanging.add((_, options) => add("changing", options));
  survey.onValueChanged.add((_, options) => add("changed", options));
  return res;
};
const eventsOf = (elements: Array<any>, act: (survey: SurveyModel) => void): Array<string> => {
  const survey = new SurveyModel({ elements });
  const res = logQuestions(survey);
  act(survey);
  return res;
};

describe("onValueChanging and onValueChanged report the question that changed", () => {
  [
    { title: "a shared valueName", elements: sharedElements, name: "v", question: "B" },
    { title: "a repeated question name", elements: repeatedElements, name: "q", question: "second" }
  ].forEach(item => {
    const both = (name: string): Array<string> => ["changing " + name + ": " + item.question, "changed " + name + ": " + item.question];
    test(item.title + ": a value", () => {
      expect(eventsOf(item.elements(), survey => { second(survey).value = 1; })).toEqual(both(item.name));
    });
    test(item.title + ": a comment", () => {
      expect(eventsOf(item.elements(), survey => { second(survey).comment = "c"; })).toEqual(both(item.name + "-Comment"));
    });
    test(item.title + ": clearValue()", () => {
      const survey = new SurveyModel({ elements: item.elements() });
      second(survey).value = 1;
      const log = logQuestions(survey);
      second(survey).clearValue();
      expect(log).toEqual(both(item.name));
      expect(survey.data).toEqual({});
    });
    test(item.title + ": the first question still reports itself", () => {
      const first = item.question === "B" ? "A" : "first";
      expect(eventsOf(item.elements(), survey => { survey.getAllQuestions()[0].value = 1; }))
        .toEqual(["changing " + item.name + ": " + first, "changed " + item.name + ": " + first]);
    });
  });
  ["A", "B"].forEach((title, index) => {
    test("a shared valueName, checkErrorsMode is onValueChanging: " + title + " writes", () => {
      const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: sharedElements() });
      const log = logQuestions(survey);
      survey.getAllQuestions()[index].value = 1;
      expect(survey.data).toEqual({ v: 1 });
      expect(log.filter(item => item.indexOf(title) < 0)).toEqual([]);
      expect(log.filter(item => item.indexOf("changed") === 0)).toEqual(["changed v: " + title]);
    });
  });
  test("a shared valueName: a kept empty value is removed by clearValue()", () => {
    const survey = new SurveyModel({ elements: sharedElements() }, { runtimeSettings: { keepEmptyValues: true } });
    survey.data = { v: null };
    const log = logQuestions(survey);
    second(survey).clearValue();
    expect([survey.data, log]).toEqual([{}, ["changing v: B"]]);
  });
  test("a shared valueName: a value of a wrong type is removed by clearIncorrectValues()", () => {
    const matrix = (name: string, title: string): any => ({ type: "matrixdropdown", name, title, valueName: "v", rows: ["r1"], columns: [{ name: "c", cellType: "text" }] });
    const survey = new SurveyModel({ elements: [matrix("a", "A"), matrix("b", "B")] });
    survey.data = { v: "abc" };
    const log = logQuestions(survey);
    second(survey).clearIncorrectValues();
    expect([survey.data, log]).toEqual([{}, ["changing v: B", "changed v: B"]]);
  });
  test("a value set during survey.data = ... is announced at the end, with its own question", () => {
    const survey = new SurveyModel({ elements: [text("s", "S")].concat(repeatedElements()) });
    const writer = survey.getAllQuestions()[2];
    survey.getQuestionByName("s").valueChangedCallback = () => { writer.value = "w"; };
    const log = logQuestions(survey);
    survey.data = { s: 1 };
    expect(survey.data).toEqual({ s: 1, q: "w" });
    expect(log).toEqual(["changing q: second", "changed q: second"]);
  });
  test("checkErrorsMode is onValueChanging: a handler that writes the other question is its own write", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: sharedElements() });
    const [a, b] = survey.getAllQuestions();
    const changed: Array<any> = [];
    survey.onValueChanged.add((_, options) => {
      changed.push([options.question.title, options.value]);
      if (changed.length === 1) b.value = 2;
    });
    a.value = 1;
    expect(changed.slice(0, 2)).toEqual([["A", 1], ["B", 2]]);
  });
});

describe("a question that is not in the survey yet", () => {
  test("its default value isn't reported as the answer of the question that has its valueName as a name", () => {
    const survey = new SurveyModel({ elements: [text("a", "A")] });
    const log = logQuestions(survey);
    const question = new QuestionTextModel("b");
    question.valueName = "a";
    question.defaultValue = 1;
    survey.pages[0].addElement(question);
    expect(survey.data).toEqual({ a: 1 });
    expect(log.filter(item => item.indexOf("changed") === 0)).toEqual(["changed a: null"]);
  });
});

describe("a question that onValueChanging replaces or removes during its own write", () => {
  test("onValueChanged gets the question that has the name now", () => {
    const survey = new SurveyModel({ elements: [text("q", "Q")] });
    const old = survey.getQuestionByName("q");
    let changed: any;
    survey.onValueChanging.add(() => { survey.fromJSON({ elements: [text("q", "new")] }); });
    survey.onValueChanged.add((_, options) => { changed = options.question; });
    old.value = 1;
    expect(changed.title).toBe("new");
    expect(changed.value).toBe(1);
  });
  test("onValueChanged gets no question after a removal", () => {
    const survey = new SurveyModel({ elements: [text("q", "Q"), text("x", "X")] });
    survey.onValueChanging.add((_, options) => { options.question?.delete(); });
    const log: Array<any> = [];
    survey.onValueChanged.add((_, options) => { log.push(options.question); });
    survey.getQuestionByName("q").value = 1;
    expect(log).toEqual([null]);
  });
});

describe("the events of a component with a valueName report the component", () => {
  beforeEach(() => {
    ComponentCollection.Instance.add({ name: "writercomposite", elementsJSON: [{ type: "text", name: "inner" }] });
    ComponentCollection.Instance.add({ name: "writersingle", questionJSON: { type: "dropdown", choices: [1, 2], showOtherItem: true } });
  });
  afterEach(() => { ComponentCollection.Instance.clear(); });
  const component = (type: string): Array<any> => [{ type, name: "c", title: "C", valueName: "k", showCommentArea: true }];

  test("composite: a value", () => {
    expect(eventsOf(component("writercomposite"), survey => {
      (<QuestionCompositeModel>survey.getQuestionByName("c")).contentPanel.getQuestionByName("inner").value = 1;
    })).toEqual(["changing k: C", "changed k: C"]);
  });
  test("composite: the comment of an inner question", () => {
    expect(eventsOf(component("writercomposite"), survey => {
      (<QuestionCompositeModel>survey.getQuestionByName("c")).contentPanel.getQuestionByName("inner").comment = "z";
      expect(survey.data).toEqual({ k: { "inner-Comment": "z" } });
    })).toEqual(["changing k: C", "changed k: C"]);
  });
  test("single question: a value", () => {
    expect(eventsOf(component("writersingle"), survey => {
      (<QuestionCustomModel>survey.getQuestionByName("c")).contentQuestion.value = 1;
    })).toEqual(["changing k: C", "changed k: C"]);
  });
  test("single question: a comment, the second component on the valueName", () => {
    const elements = component("writersingle").concat({ type: "writersingle", name: "d", title: "D", valueName: "k" });
    const survey = new SurveyModel({ elements });
    const content = (<QuestionCustomModel>survey.getQuestionByName("d")).contentQuestion;
    content.value = "other";
    const log = logQuestions(survey);
    content.comment = "z";
    expect(survey.data).toEqual({ k: "other", "k-Comment": "z" });
    expect(log).toEqual(["changing k-Comment: D", "changed k-Comment: D"]);
  });
});

describe("the questions around the one that writes", () => {
  test("a repeated name: the first matrix follows the empty value of the second one", () => {
    const matrix = (rowCount: number): any => ({ type: "matrixdynamic", name: "m", rowCount, minRowCount: 0, columns: [{ name: "c", cellType: "text" }] });
    const survey = new SurveyModel({ elements: [matrix(3), matrix(2)] });
    const matrices = <Array<QuestionMatrixDynamicModel>>survey.getAllQuestions();
    survey.setValue("m", undefined);
    matrices[1].value = [];
    expect(matrices.map(matrix => matrix.rowCount)).toEqual([0, 0]);
  });
  test("checkErrorsMode is onValueChanging: the matrices of a shared valueName follow an empty value", () => {
    const matrix = (name: string): any => ({ type: "matrixdynamic", name, valueName: "v", rowCount: 3, minRowCount: 0, columns: [{ name: "c", cellType: "text" }] });
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: [matrix("a"), matrix("b")] });
    survey.onValueChanging.add((_, options) => { options.value = []; });
    const matrices = <Array<QuestionMatrixDynamicModel>>survey.getAllQuestions();
    matrices[1].value = [{ c: 5 }];
    expect(survey.data).toEqual({});
    expect(matrices.map(matrix => matrix.rowCount)).toEqual([0, 0]);
  });
  test("they hear the name of a component that changed, not its valueName", () => {
    ComponentCollection.Instance.add({ name: "writersingle", questionJSON: { type: "text" } });
    const survey = new SurveyModel({ elements: [{ type: "writersingle", name: "c", valueName: "k" }, { type: "text", name: "q" }] });
    ComponentCollection.Instance.clear();
    const question = survey.getQuestionByName("q");
    const names: Array<Array<string>> = [];
    question.onAnyValueChanged = (name: string, questionName: string): void => { names.push([name, questionName]); };
    (<QuestionCustomModel>survey.getQuestionByName("c")).contentQuestion.value = 1;
    expect(names).toEqual([["k", "c"]]);
  });
});

describe("survey.setValue() and survey.setComment() from code", () => {
  test("a shared valueName: no question writes, onValueChanging gets the first one", () => {
    expect(eventsOf(sharedElements(), survey => { survey.setValue("v", 1); })).toEqual(["changing v: A", "changed v: null"]);
  });
  test("a shared valueName, checkErrorsMode is onValueChanging: onValueChanged gets the first question", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: sharedElements() });
    const log = logQuestions(survey);
    survey.setValue("v", 1);
    expect(survey.data).toEqual({ v: 1 });
    expect(log.filter(item => item.indexOf("changed") === 0)).toEqual(["changed v: A"]);
  });
  test("checkErrorsMode is onValueChanging: setValue() with null for the question in a handler", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: sharedElements().concat(text("c", "C")) });
    const log = logQuestions(survey);
    survey.onValueChanged.add((_, options) => { if (options.name === "v") survey.setValue("c", 1, false, true, <any>null); });
    second(survey).value = 1;
    expect(log.filter(item => item.indexOf("changed c") === 0)).toEqual(["changed c: C"]);
  });
  test("a shared valueName: a comment gets the first question", () => {
    expect(eventsOf(sharedElements(), survey => { survey.setComment("v", "c"); })).toEqual(["changing v-Comment: A", "changed v-Comment: A"]);
  });
  test("a name without a valueName gets its question", () => {
    expect(eventsOf([text("q", "Q")], survey => { survey.setValue("q", 1); })).toEqual(["changing q: Q", "changed q: Q"]);
  });
  test("setValue() takes the name of the question that writes", () => {
    expect(eventsOf(sharedElements(), survey => { survey.setValue("v", 1, false, true, "b"); })).toEqual(["changing v: B", "changed v: B"]);
  });
  test("setValue() with an unknown question name works as without it", () => {
    expect(eventsOf(sharedElements(), survey => {
      survey.setValue("v", 1, false, true, "unknown");
      expect(survey.data).toEqual({ v: 1 });
    })).toEqual(["changing v: A", "changed v: null"]);
  });
});

describe("a trigger that completes the survey validates the first question of a shared answer", () => {
  [{ value: "abc", state: "running" }, { value: "5", state: "completed" }].forEach(item => {
    test("the second question writes " + item.value + ": " + item.state, () => {
      const survey = new SurveyModel({
        pages: [
          { elements: [{ type: "text", name: "a", valueName: "v", validators: [{ type: "numeric" }] }, { type: "text", name: "b", valueName: "v" }] },
          { elements: [{ type: "text", name: "z" }] }
        ],
        triggers: [{ type: "complete", expression: "{v} notempty" }]
      });
      second(survey).value = item.value;
      survey.nextPage();
      expect(survey.state).toBe(item.state);
    });
  });
});

describe("autoAdvanceEnabled: the question that changed turns the page", () => {
  const delay = settings.autoAdvanceDelay;
  beforeEach(() => { settings.autoAdvanceDelay = 0; });
  afterEach(() => { settings.autoAdvanceDelay = delay; });
  const radio = (name: string, valueName?: string): any => ({ type: "radiogroup", name, valueName, choices: [1, 2] });
  const last = { elements: [{ type: "text", name: "z" }] };
  const click = (question: Question, value: any): void => { (<QuestionRadiogroupModel>question).onMouseDown(); question.value = value; };

  [{ title: "a shared valueName", first: radio("a", "v"), second: radio("b", "v") }, { title: "a repeated question name", first: radio("q"), second: radio("q") }].forEach(item => {
    test(item.title + ", two pages: the second question", () => {
      const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [{ elements: [item.first] }, { elements: [item.second] }, last] });
      survey.currentPageNo = 1;
      click(second(survey), 1);
      expect(survey.currentPageNo).toBe(2);
    });
    test(item.title + ", two pages: the first question", () => {
      const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [{ elements: [item.first] }, { elements: [item.second] }, last] });
      click(survey.getAllQuestions()[0], 1);
      expect(survey.currentPageNo).toBe(1);
    });
    test(item.title + ", one page: the second question", () => {
      const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [{ elements: [item.first, item.second] }, last] });
      click(second(survey), 1);
      expect(survey.currentPageNo).toBe(1);
    });
    test(item.title + ", questionPerPage: the second question", () => {
      const survey = new SurveyModel({ autoAdvanceEnabled: true, questionsOnPageMode: "questionPerPage", pages: [{ elements: [item.first, item.second] }, last] });
      survey.performNext();
      expect(survey.currentSingleQuestion).toBe(second(survey));
      click(second(survey), 1);
      expect(survey.currentSingleQuestion.name).toBe("z");
    });
  });
  [0, 1].forEach(index => {
    test("a shared valueName, two pages, checkErrorsMode is onValueChanging: the question of page " + (index + 1), () => {
      const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", autoAdvanceEnabled: true, pages: [{ elements: [radio("a", "v")] }, { elements: [radio("b", "v")] }, last] });
      survey.currentPageNo = index;
      click(survey.getAllQuestions()[index], 1);
      expect(survey.currentPageNo).toBe(index + 1);
    });
  });
  test("a shared valueName, checkErrorsMode is onValueChanging: a choice instead of \"Other\" turns one page", () => {
    const page = (name: string): any => ({ elements: [{ type: "dropdown", name, valueName: "v", showOtherItem: true, choices: [1, 2] }] });
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", autoAdvanceEnabled: true, pages: [page("a"), page("b"), last] });
    survey.data = { v: "other", "v-Comment": "text" };
    survey.getQuestionByName("a").value = 1;
    expect(survey.data).toEqual({ v: 1 });
    expect(survey.currentPageNo).toBe(1);
  });
  test("a shared valueName, two pages: a comment of the second question", () => {
    const page = (name: string): any => ({ elements: [text(name, name, { valueName: "v" })] });
    const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [page("a"), page("b"), last] });
    survey.data = { v: 1 };
    survey.currentPageNo = 1;
    second(survey).comment = "c";
    expect(survey.currentPageNo).toBe(2);
  });
  test("a question with an empty name doesn't turn the page, questionPerPage", () => {
    const survey = new SurveyModel({ autoAdvanceEnabled: true, questionsOnPageMode: "questionPerPage", pages: [{ elements: [{ type: "text", name: "x" }] }, last] });
    const question = survey.getQuestionByName("x");
    question.name = "";
    question.value = 1;
    expect(survey.currentSingleQuestion).toBe(question);
  });
  test("a question that isn't on the current page doesn't turn it", () => {
    const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [{ elements: [radio("a", "v")] }, { elements: [radio("b", "v")] }, last] });
    survey.currentPageNo = 2;
    click(second(survey), 1);
    expect(survey.currentPageNo).toBe(2);
  });
  test("a shared valueName: the second question turns the page while the first one is hidden", () => {
    const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [{ elements: [Object.assign(radio("a", "v"), { visible: false }), radio("b", "v")] }, last] });
    click(second(survey), 1);
    expect(survey.currentPageNo).toBe(1);
  });
  ["onValueChanging", "onValueChanged"].forEach(event => {
    test("the survey is loaded again in " + event + ": the page is turned", () => {
      const json = { autoAdvanceEnabled: true, pages: [{ elements: [{ type: "text", name: "q" }] }, last] };
      const survey = new SurveyModel(json);
      let isLoaded = false;
      (<any>survey)[event].add(() => {
        if (isLoaded) return;
        isLoaded = true;
        survey.fromJSON(json);
      });
      survey.getQuestionByName("q").value = 1;
      expect(survey.data).toEqual({ q: 1 });
      expect(survey.currentPageNo).toBe(1);
    });
  });
  ["standard", "questionPerPage"].forEach(mode => {
    test("a question added in code with a default value doesn't turn the page, " + mode, () => {
      const survey = new SurveyModel({ autoAdvanceEnabled: true, questionsOnPageMode: mode, pages: [{ name: "p1", elements: [{ type: "html", name: "h" }] }, last] });
      const question = new QuestionRadiogroupModel("r");
      question.choices = [1, 2];
      question.defaultValue = 1;
      question.onMouseDown();
      survey.getPageByName("p1").addElement(question);
      expect(survey.data).toEqual({ r: 1 });
      expect(survey.currentPageNo).toBe(0);
    });
  });
});
