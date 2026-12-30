import { describe, expect, test } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import "../../src/question_text";
import "../../src/question_dropdown";

// The survey reads an answer from what holds the question's data, not from its own data under the question's value name.

const text = (name: string): any => ({ type: "text", name });
// "city" of the survey's page keeps its answers in survey.data.group
function createSurvey(options?: any): { survey: SurveyModel, city: Question } {
  const survey = new SurveyModel({ pages: [{ elements: [{ type: "dropdown", name: "city", choices: ["root", "own"], showCommentArea: true }, text("other")] }, { elements: [text("last")] }] }, options);
  const city = survey.getQuestionByName("city");
  const holder: any = {
    getValue: (name: string): any => survey.getValue("group")?.[name],
    getComment: (name: string): string => survey.getValue("group")?.[name + "-Comment"] || "",
    setValue: (name: string, value: any): void => survey.setValue("group", { ...survey.getValue("group"), [name]: value }),
    setComment: (): void => { },
    getFilteredProperties: (): any => survey.getFilteredProperties(),
    getValueGetterContext: (): any => survey.getValueGetterContext(),
    findQuestionByName: (name: string): any => survey.getQuestionByName(name)
  };
  city.setSurveyImpl(<any>{ getSurvey: () => survey, getSurveyData: () => holder, getTextProcessor: () => survey });
  return { survey, city };
}

describe("The survey reads a question's answer from what holds it", () => {
  test("survey.data = ...: the value and the comment", () => {
    const { survey, city } = createSurvey();
    survey.data = { city: "root", "city-Comment": "root", group: { city: "own", "city-Comment": "c" } };
    expect([city.value, city.comment]).toEqual(["own", "c"]);
    survey.data = { city: "root" };
    expect([city.isEmpty(), city.comment]).toEqual([true, ""]);
  });
  test("survey.data = ...: the question already holds its own value when it is told about it", () => {
    const { survey, city } = createSurvey();
    const told: Array<any> = [];
    city.onSurveyValueChanged = (value: any): void => { told.push([value, city.value]); };
    survey.data = { city: "root", group: { city: "own" } };
    expect(told).toEqual([["own", "own"]]);
  });
  test("clearEmptyValues()", () => {
    const { survey, city } = createSurvey({ runtimeSettings: { keepEmptyValues: true } });
    survey.data = { city: "", group: { city: "own" } };
    survey.clearEmptyValues();
    expect(city.value).toBe("own");
    expect(survey.data).toEqual({ group: { city: "own" } });
  });
  test("the keys of the page's triggers", () => {
    const { survey } = createSurvey();
    survey.data = { city: "root", other: 1, group: { city: "own" } };
    expect(survey["getTriggerKeys"](survey.getAllQuestions())).toEqual({ city: "own", other: 1, last: undefined });
  });
  test("onServerValidateQuestions", () => {
    const { survey } = createSurvey();
    survey.data = { city: "root", other: 1, group: { city: "own" } };
    let data: any;
    survey.onServerValidateQuestions.add((_, options) => { data = options.data; options.complete(); });
    survey.nextPage();
    expect(data).toEqual({ city: "own", other: 1 });
  });
  test("a page that a callback removes while the data is assigned", () => {
    const survey = new SurveyModel({ pages: [{ elements: [text("a")] }, { elements: [text("b")] }, { elements: [text("c")] }] });
    const [a, b, c] = survey.getAllQuestions();
    const page = survey.pages[1];
    a.valueChangedCallback = (): void => { if (survey.pages.indexOf(page) > -1) survey.removePage(page); };
    survey.data = { a: 1, b: 1, c: 1 };
    expect([b.data, b.value, c.value]).toEqual([null, 1, 1]);
    expect(survey.data).toEqual({ a: 1, b: 1, c: 1 });
  });
  test("a removed page that the single page still lists", () => {
    const survey = new SurveyModel({ questionsOnPageMode: "singlePage", pages: [{ elements: [text("a")] }, { elements: [text("b")] }] });
    survey.data = { a: 1, b: 2 };
    survey.removePage(survey.pages[1]);
    expect(survey.currentPage.questions.map((q: Question) => q.data === survey)).toEqual([true, false]);
    expect(survey["getTriggerKeys"](survey.currentPage.questions)).toEqual({ a: 1, b: 2 });
    let data: any;
    survey.onServerValidateQuestions.add((_, options) => { data = options.data; options.complete(); });
    survey.tryComplete();
    expect(data).toEqual({ a: 1, b: 2 });
  });
});
