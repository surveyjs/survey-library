import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { ComponentCollection } from "../../src/question_custom";
import { lintSurvey } from "../../src/linter";

// gotoName, choicesFromQuestion and the errors of onServerValidateQuestions take the path an expression reads a question by.
const addressElements = [
  { type: "text", name: "city" },
  { type: "panel", name: "details", elements: [{ type: "text", name: "zip", valueName: "code" }] },
  { type: "checkbox", name: "langs", choices: ["a", "b", "c"] },
  { type: "matrixdynamic", name: "phones", rowCount: 0, columns: [{ name: "phone", cellType: "text" }] },
];
const people = { type: "paneldynamic", name: "people", panelCount: 2, templateElements: [
  { type: "text", name: "nick" }, { type: "checkbox", name: "hobbies", choices: ["x", "y"] }, { type: "address", name: "home" },
] };
const matrix = { type: "matrixdropdown", name: "matrix", rows: ["row1"], columns: [{ name: "col1", cellType: "text" }] };
const texts = { type: "multipletext", name: "texts", items: [{ name: "item1" }, { name: "item2" }] };
const phone = { type: "text", name: "phone", valueName: "tel" };
const billing = { type: "address", name: "billing", valueName: "bill" };

const getInner = (survey: SurveyModel, component: string, name: string): any => (<any>survey.getQuestionByName(component)).contentPanel.getQuestionByName(name);
const getValues = (question: any): Array<any> => question.visibleChoices.map((item: any) => item.value);
// The question the respondent sees in the one-question and one-input modes: the outer one, then the inputs in it
const getShown = (survey: SurveyModel): string => {
  let q: any = survey.currentSingleElement;
  const res = [q.name];
  while(!!q.singleInputQuestion && q.singleInputQuestion !== q) {
    q = q.singleInputQuestion;
    res.push(q.name);
  }
  return res.join(">");
};
function trackFocus(survey: SurveyModel): Array<string> {
  const res: Array<string> = [];
  const focusCore = survey.focusQuestionByInstance;
  survey.focusQuestionByInstance = (question: Question, onError?: boolean): boolean => {
    const isFocused = focusCore.call(survey, question, onError);
    if (isFocused) res.push(question.name);
    return isFocused;
  };
  return res;
}

const paths: Array<[string, string]> = [
  ["address.city", "city"], ["Address.City", "city"], ["address.code", "zip"], ["bill.city", "city"], ["people[1].nick", "nick"],
  ["people[1].home.city", "city"], ["matrix.row1.col1", "col1"], ["texts.item2", "item2"],
];
const wrongPaths = ["address.unknown", "address.zip", "billing.city", "unknown.city", "people[5].nick", "bill", "tel"];

describe("A question is found by its data path", () => {
  beforeEach(() => { ComponentCollection.Instance.add(<any>{ name: "address", elementsJSON: addressElements }); });
  afterEach(() => { ComponentCollection.Instance.clear(); });

  describe("gotoName of a skip trigger", () => {
    const createSurvey = (gotoName: string, props: any = {}): SurveyModel => new SurveyModel({ ...props, pages: [
      { name: "page1", elements: [{ type: "text", name: "q1" }] },
      { name: "page2", elements: [{ type: "text", name: "q2" }] },
      { name: "page3", elements: [{ type: "text", name: "q3" }, { type: "panel", name: "panel1", elements: [{ type: "address", name: "address" }] }, billing, people, matrix, texts, phone] },
    ], triggers: [{ type: "skip", expression: "{q1} = 1", gotoName: gotoName }] });

    test.each(paths)("%s", (path, name) => {
      const survey = createSurvey(path);
      const focused = trackFocus(survey);
      survey.setValue("q1", 1);
      expect(focused).toEqual([name]);
      expect(survey.currentPageNo).toBe(2);
      survey.prevPage();
      expect(survey.currentPageNo, "Previous returns to the page with the trigger").toBe(0);
    });
    test.each(wrongPaths)("%s leads nowhere", (path) => {
      const survey = createSurvey(path);
      survey.setValue("q1", 1);
      expect(survey.currentPageNo).toBe(0);
    });
    test.each([["address.city", "panel1"], ["people[1].home.city", "people"], ["matrix.row1.col1", "matrix"]])("questionPerPage shows the outer element of %s", (path, outer) => {
      const survey = createSurvey(path, { questionsOnPageMode: "questionPerPage" });
      survey.setValue("q1", 1);
      expect((<any>survey.currentSingleElement).name).toBe(outer);
    });
    test("Previous returns to the question with the trigger from a component outside a panel", () => {
      const survey = createSurvey("bill.city", { questionsOnPageMode: "questionPerPage" });
      survey.setValue("q1", 1);
      expect((<any>survey.currentSingleElement).name).toBe("billing");
      survey.performPrevious();
      expect((<any>survey.currentSingleElement).name).toBe("q1");
    });
    test.each([["address.langs", "address>langs"], ["people[1].home.langs", "people>home>langs"]])("inputPerPage shows the input of %s", (path, shown) => {
      const survey = new SurveyModel({ questionsOnPageMode: "inputPerPage", elements: [{ type: "text", name: "q1" }, { type: "address", name: "address" }, people] });
      expect(survey.focusQuestion(path)).toBe(true);
      expect(getShown(survey)).toBe(shown);
    });
    test("questionPerPage shows the outer question of a question in a choice", () => {
      const survey = new SurveyModel({ questionsOnPageMode: "questionPerPage", elements: [{ type: "text", name: "q1" }, { type: "text", name: "q2" },
        { type: "checkbox", name: "q3", defaultValue: ["a"], choices: [{ value: "a", elements: [{ type: "text", name: "nested" }] }] }] });
      survey.focusQuestion("nested");
      expect((<any>survey.currentSingleElement).name).toBe("q3");
      survey.performPrevious();
      expect((<any>survey.currentSingleElement).name).toBe("q1");
    });
    test("A question with this name goes before the path", () => {
      const survey = new SurveyModel({ elements: [{ type: "address", name: "address" }, { type: "text", name: "address.city" }] });
      const focused = trackFocus(survey);
      survey.focusQuestion("address.city");
      expect(focused).toEqual(["address.city"]);
    });
    test.each([["a component", { type: "address", name: "address" }, "address.langs"],
      ["a choice", { type: "checkbox", name: "q2", defaultValue: ["a"], choices: [{ value: "a", elements: [1, 2, 3].map(no => ({ type: "text", name: "nested" + no })) }] }, "nested3"]])("Previous leaves the input after a jump inside the same question: %s", (_, element, to) => {
      const survey = new SurveyModel({ questionsOnPageMode: "inputPerPage", elements: [{ type: "text", name: "q1" }, element] });
      survey.performNext();
      if (survey.currentSingleQuestion.getType() === "checkbox") survey.performNext();
      survey.focusQuestion(to);
      const shown = getShown(survey);
      expect(shown.endsWith(">" + to.split(".").pop())).toBe(true);
      survey.performPrevious();
      expect(getShown(survey)).not.toBe(shown);
    });
    test("inputPerPage: Previous goes through the inputs answered after the jump", () => {
      const survey = new SurveyModel({ questionsOnPageMode: "inputPerPage", elements: [{ type: "text", name: "q1" }, { type: "text", name: "q2" },
        { type: "checkbox", name: "q3", defaultValue: ["a"], choices: [{ value: "a", elements: [1, 2, 3].map(no => ({ type: "text", name: "nested" + no })) }] }] });
      survey.focusQuestion("nested2");
      survey.performNext();
      expect(getShown(survey)).toBe("q3>nested3");
      survey.performPrevious();
      expect(getShown(survey)).toBe("q3>nested2");
    });
    test("questionPerPage: Previous leaves the question after a jump inside it", () => {
      const survey = new SurveyModel({ questionsOnPageMode: "questionPerPage", elements: [{ type: "text", name: "q1" }, { type: "address", name: "address" }] });
      survey.performNext();
      survey.focusQuestion("address.langs");
      survey.performPrevious();
      expect(survey.currentSingleQuestion.name).toBe("q1");
    });
    test.each([undefined, null, ""])("focusQuestion(%s) finds nothing", (name) => {
      expect(createSurvey("q3").focusQuestion(<any>name)).toBe(false);
    });
  });

  describe("errors of onServerValidateQuestions", () => {
    const createSurvey = (path: string, props: any = {}): SurveyModel => {
      const survey = new SurveyModel({ ...props, elements: [{ type: "address", name: "address" }, billing, people, matrix, texts, phone, { type: "text", name: "last" }] });
      let isServerRejecting = true;
      survey.onServerValidateQuestions.add((_, options) => {
        if (isServerRejecting) options.errors[path] = "Rejected";
        isServerRejecting = false;
        options.complete();
      });
      return survey;
    };
    const getErrors = (survey: SurveyModel): Array<string> => survey.getAllQuestions(false, false, true)
      .filter(q => q.errors.length > 0).map(q => q.name + ": " + q.errors[0].text);

    test.each(paths)("%s", (path, name) => {
      const survey = createSurvey(path);
      survey.completeLastPage();
      expect(survey.state).toBe("running");
      expect(getErrors(survey)).toEqual([name + ": Rejected"]);
      survey.completeLastPage();
      expect(survey.state, "The next answer of the server has no error").toBe("completed");
    });
    test.each(wrongPaths)("%s is ignored", (path) => {
      const survey = createSurvey(path);
      survey.completeLastPage();
      expect(survey.state).toBe("completed");
    });
    test("inputPerPage shows the input with the error", () => {
      const survey = createSurvey("address.langs", { questionsOnPageMode: "inputPerPage" });
      survey.currentSingleElement = survey.getQuestionByName("last");
      survey.completeLastPage();
      expect(survey.state).toBe("running");
      expect(getShown(survey)).toBe("address>langs");
    });
  });

  describe("choicesFromQuestion", () => {
    const target = (path: string, mode: string = "all"): any => ({ type: "checkbox", name: "target", choicesFromQuestion: path, choicesFromQuestionMode: mode });

    test.each([["the component is first", false], ["the component is last", true]])("Selected items: %s", (_, isReversed) => {
      const elements = [billing, target("bill.langs", "selected")];
      const survey = new SurveyModel({ elements: isReversed ? elements.reverse() : elements });
      const question = <Question>survey.getQuestionByName("target");
      const langs = getInner(survey, "billing", "langs");
      expect(getValues(question)).toEqual([]);
      langs.value = ["a", "b"];
      expect(getValues(question)).toEqual(["a", "b"]);
      question.value = ["a", "b"];
      langs.value = ["b", "c"];
      expect(getValues(question)).toEqual(["b", "c"]);
      expect(question.value).toEqual(["b"]);
      survey.setValue("bill", { langs: ["a"] });
      expect(getValues(question)).toEqual(["a"]);
      survey.data = { bill: { langs: ["c"] }, target: ["c"] };
      expect(getValues(question)).toEqual(["c"]);
      expect(survey.data).toEqual({ bill: { langs: ["c"] }, target: ["c"] });
      survey.clear();
      expect(getValues(question)).toEqual([]);
    });
    test("The rows of a matrix in a component", () => {
      const survey = new SurveyModel({ elements: [{ type: "address", name: "address" }, { ...target("address.phones"), choiceValuesFromQuestion: "phone" }] });
      const question = <Question>survey.getQuestionByName("target");
      survey.data = { address: { phones: [{ phone: "1" }, { phone: "2" }] }, target: ["2"] };
      expect(getValues(question)).toEqual(["1", "2"]);
      const phones = getInner(survey, "address", "phones");
      phones.addRow();
      phones.visibleRows[2].cells[0].value = "3";
      expect(getValues(question)).toEqual(["1", "2", "3"]);
      phones.removeRow(1);
      expect(getValues(question)).toEqual(["1", "3"]);
      expect(question.isEmpty()).toBe(true);
    });
    test("A component in the same record", () => {
      const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "people", panelCount: 2, templateElements: [{ type: "address", name: "home" }, target("panel.home.langs", "selected")] },
        { type: "matrixdynamic", name: "matrix", rowCount: 1, columns: [{ name: "home", cellType: "address" }, { ...target("row.home.langs"), cellType: "checkbox", type: undefined }] }] });
      const panels = (<any>survey.getQuestionByName("people")).panels;
      panels[1].getQuestionByName("home").contentPanel.getQuestionByName("langs").value = ["c"];
      expect(panels.map((p: any) => getValues(p.getQuestionByName("target")))).toEqual([[], ["c"]]);
      expect(getValues((<any>survey.getQuestionByName("matrix")).visibleRows[0].cells[1].question)).toEqual(["a", "b", "c"]);
    });
    test("The clean-up of the records without a panel keeps their answers", () => {
      const data = [1, 2, 3].map(() => ({ home: { langs: ["a", "b"] }, target: ["b"], order: ["b", "a"] }));
      const getData = (pageSize: number): any => {
        const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "people", pageSize: pageSize, templateElements: [{ type: "address", name: "home" }, target("panel.home.langs", "selected"),
          { type: "ranking", name: "order", choicesFromQuestion: "panel.home.langs", choicesFromQuestionMode: "selected" }] }] });
        survey.data = { people: JSON.parse(JSON.stringify(data)) };
        expect((<any>survey.getQuestionByName("people")).panels.length).toBe(pageSize || 3);
        survey.clearIncorrectValues();
        return survey.data;
      };
      expect(getData(0)).toEqual({ people: data });
      expect(getData(1)).toEqual({ people: data });
    });
    test("The panel prefix without a record is not a path", () => {
      const survey = new SurveyModel({ elements: [{ type: "panel", name: "panel1", elements: [{ type: "checkbox", name: "source", choices: ["a"] }, target("panel.source")] }] });
      expect(getValues(survey.getQuestionByName("target"))).toEqual([]);
    });
    test("A component next to the question inside another component", () => {
      ComponentCollection.Instance.add(<any>{ name: "order", elementsJSON: [{ type: "address", name: "address" }, target("address.langs")] });
      const survey = new SurveyModel({ elements: [{ type: "order", name: "order1" }] });
      expect(getValues(getInner(survey, "order1", "target"))).toEqual(["a", "b", "c"]);
    });
    test("A question with this name goes before the path", () => {
      const survey = new SurveyModel({ elements: [{ type: "address", name: "address" }, { type: "checkbox", name: "address.langs", choices: ["own"] }, target("address.langs")] });
      expect(getValues(survey.getQuestionByName("target"))).toEqual(["own"]);
    });
    test.each(["people[0].hobbies", "address.phones[0].phone", "address.unknown", "billing.langs", "bill"])("%s gives no choices", (path) => {
      const survey = new SurveyModel({ elements: [{ type: "address", name: "address" }, billing, people, target(path)] });
      expect(getValues(survey.getQuestionByName("target"))).toEqual([]);
    });
    test("Not a question of a record or a row outside the question: it can be removed or replaced", () => {
      const survey = new SurveyModel({ elements: [matrix, { ...matrix, name: "m", columns: [{ name: "col1", cellType: "checkbox", choices: ["z"] }] }, target("m.row1.col1"),
        { type: "paneldynamic", name: "people", panelCount: 2, templateElements: [{ type: "checkbox", name: "source", choices: ["a"] }, target("prevPanel.source"), { ...target("nextPanel.source"), name: "target2" }] }] });
      const m = <any>survey.getQuestionByName("m");
      expect(getValues(survey.getQuestionByName("target"))).toEqual([]);
      m.rows = ["row1", "row2"];
      expect(m.visibleRows.length).toBe(2);
      const panels = (<any>survey.getQuestionByName("people")).panels;
      expect(getValues(panels[1].getQuestionByName("target"))).toEqual([]);
      expect(getValues(panels[0].getQuestionByName("target2"))).toEqual([]);
    });
    test("Not a question of another Dynamic Panel with the same valueName: a record is removed from both", () => {
      const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p1", valueName: "v", templateElements: [{ type: "checkbox", name: "source", choices: ["a", "b"] }] },
        { type: "paneldynamic", name: "p2", valueName: "v", templateElements: [target("panel.source")] }] });
      survey.data = { v: [{ source: ["a"], target: ["a"] }, { source: ["b"], target: ["b"] }] };
      const [p1, p2] = ["p1", "p2"].map(name => <any>survey.getQuestionByName(name));
      expect([p1.panels.length, p2.panels.length]).toEqual([2, 2]);
      p1.removePanel(0);
      expect(survey.data).toEqual({ v: [{ source: ["b"], target: ["b"] }] });
    });
    test("A component outside the record, and one inside a component of the record", () => {
      ComponentCollection.Instance.add(<any>{ name: "order", elementsJSON: [{ type: "address", name: "address" }] });
      const survey = new SurveyModel({ elements: [{ type: "address", name: "address" }, { type: "paneldynamic", name: "people", panelCount: 1,
        templateElements: [{ type: "order", name: "order1" }, target("address.langs"), { ...target("panel.order1.address.langs"), name: "target2" }] }] });
      const panel = (<any>survey.getQuestionByName("people")).panels[0];
      expect(getValues(panel.getQuestionByName("target"))).toEqual(["a", "b", "c"]);
      expect(getValues(panel.getQuestionByName("target2"))).toEqual(["a", "b", "c"]);
    });
    test("From a component in a record: a component next to it", () => {
      ComponentCollection.Instance.add(<any>{ name: "order", elementsJSON: [target("panel.home.langs")] });
      const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "people", panelCount: 2, templateElements: [{ type: "address", name: "home" }, { type: "order", name: "order1" }] }] });
      const panel = (<any>survey.getQuestionByName("people")).panels[1];
      expect(getValues(panel.getQuestionByName("order1").contentPanel.getQuestionByName("target"))).toEqual(["a", "b", "c"]);
    });
    test("A name that is not found doesn't read all the answers", () => {
      const survey = new SurveyModel({ elements: [target("unknown"), { ...target("unknown.langs"), name: "target2" }] });
      const getData = vi.spyOn(survey, "data", "get");
      expect(getValues(survey.getQuestionByName("target"))).toEqual([]);
      ["target", "target2"].forEach(name => (<any>survey.getQuestionByName(name)).getCarryForwardQuestion());
      expect(getData).not.toHaveBeenCalled();
    });
    test("A number that names no question", () => {
      const survey = new SurveyModel({ elements: [target(<any>7)] });
      expect(getValues(survey.getQuestionByName("target"))).toEqual([]);
    });
  });

  describe("The linter agrees with the runtime", () => {
    const passedComponents = { components: { address: { elementsJSON: addressElements } } };
    const getReports = (props: any, element: any = { type: "text", name: "target" }, options: any = passedComponents): Array<string> =>
      lintSurvey({ elements: [{ type: "text", name: "q1" }, { type: "address", name: "address" }, billing, people, element], ...props }, options).findings.map((f: any) => f.ruleId)
        .filter((id: string) => id === "choices/dead-source" || id === "trigger/unknown-target");

    test.each([["address.city", 0], ["bill.city", 0], ["people[1].nick", 0], ["billing.city", 1], ["address.unknown", 1], ["unknown.city", 1], ["bill", 1]])("gotoName: %s", (path, count) => {
      expect(getReports({ triggers: [{ type: "skip", expression: "{q1} = 1", gotoName: path }] }).length).toBe(count);
    });
    test.each([["address.langs", 0], ["bill.langs", 0], ["people[0].hobbies", 1], ["address.unknown", 1], ["unknown.langs", 1], ["people.hobbies", 1], ["people.length", 1], ["address.phones[0].phone", 1]])("choicesFromQuestion: %s", (path, count) => {
      expect(getReports({}, { type: "checkbox", name: "target", choicesFromQuestion: path }).length).toBe(count);
    });
    test("choicesFromQuestion: the panel prefix without a record", () => {
      expect(getReports({}, { type: "panel", name: "target", elements: [{ type: "checkbox", name: "source", choices: ["a"] }, { type: "checkbox", name: "t", choicesFromQuestion: "panel.source" }] })).toEqual(["choices/dead-source"]);
    });
    test.each([["panel.home.langs", 0], ["prevPanel.home.langs", 1], ["panel.nick.langs", 1]])("choicesFromQuestion: a component in the same record: %s", (path, count) => {
      expect(getReports({}, { type: "paneldynamic", name: "target", templateElements: [{ type: "address", name: "home" }, { type: "text", name: "nick" }, { type: "checkbox", name: "t", choicesFromQuestion: path }] }).length).toBe(count);
    });
    test("choicesFromQuestion: a component that is only registered, only passed, or unknown", () => {
      const target = { type: "checkbox", name: "target", choicesFromQuestion: "bill.langs" };
      expect(getReports({}, target, {})).toEqual([]);
      ComponentCollection.Instance.clear();
      expect(getReports({}, target)).toEqual([]);
      expect(getReports({}, target, {})).toEqual([]);
    });
  });
});
