import { describe, expect, test } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionTextModel } from "../../src/question_text";
import { PanelModel } from "../../src/panel";

// The steps of one write, SurveyModel.setValue, in their order. Each line ends with what the survey stores at that step.

const text = (name: string, extra?: any): any => Object.assign({ type: "text", name }, extra);
const group = (name: string, elements: Array<any>): any => ({ type: "panel", name, dataScopeEnabled: true, elements });
const find = (survey: SurveyModel, panel: string, name: string): Question =>
  (<PanelModel>survey.getAllPanels().filter(p => p.name === panel)[0]).getQuestionByName(name);
const str = (value: any): string => value === undefined ? "-" : JSON.stringify(value).replace(/"/g, "'");
// changing, changed: the events. ask, take, told: a question may change the value, takes it, is told about it
const logSteps = (survey: SurveyModel, questions: { [index: string]: Question }): Array<string> => {
  const res: Array<string> = [];
  const add = (step: string, value: any): void => { res.push(step + " " + str(value) + " | " + str(survey.data)); };
  survey.onValueChanging.add((_, o) => add("changing " + o.name + " from " + str(o.oldValue) + " to", o.value));
  survey.onValueChanged.add((_, o) => add("changed " + o.name, o.value));
  Object.keys(questions).forEach(key => {
    const q: any = questions[key];
    [["ask", "onSurveyValueChanging"], ["take", "updateValueFromSurvey"], ["told", "onSurveyValueChanged"]].forEach(([step, method]) => {
      const func = q[method];
      q[method] = function (value: any): any { add(step + " " + key, value); return func.apply(q, arguments); };
    });
  });
  return res;
};

describe("the steps of a write", () => {
  const createFlat = (extra?: any): any => {
    const survey = new SurveyModel(Object.assign({ elements: [text("a"), text("b", { valueName: "v" }), text("c", { valueName: "v" })] }, extra));
    const [a, b, c] = ["a", "b", "c"].map(name => survey.getQuestionByName(name));
    return { survey, a, b, c };
  };
  const createGroups = (extra?: any): any => {
    const survey = new SurveyModel(Object.assign({ elements: [group("o", [group("g", [text("a"), text("b")]), text("c")])] }, extra));
    return { survey, a: find(survey, "g", "a"), b: find(survey, "g", "b"), c: find(survey, "o", "c") };
  };
  test("a question", () => {
    const { survey, a } = createFlat();
    const log = logSteps(survey, { a });
    a.value = 1;
    expect(log).toEqual([
      "changing a from - to 1 | {}",
      "ask a 1 | {}",
      "told a 1 | {'a':1}",
      "changed a 1 | {'a':1}"
    ]);
  });
  test("a shared valueName", () => {
    const { survey, b, c } = createFlat();
    const log = logSteps(survey, { b, c });
    c.value = 1;
    expect(log).toEqual([
      "changing v from - to 1 | {}",
      "ask b 1 | {}",
      "ask c 1 | {}",
      "take b 1 | {'v':1}",
      "told b 1 | {'v':1}",
      "told c 1 | {'v':1}",
      "changed v 1 | {'v':1}"
    ]);
  });
  test("from code, then the same value again", () => {
    const { survey, b, c } = createFlat();
    const log = logSteps(survey, { b, c });
    survey.setValue("v", 1);
    expect(log).toEqual([
      "changing v from - to 1 | {}",
      "ask b 1 | {}",
      "ask c 1 | {}",
      "take b 1 | {'v':1}",
      "take c 1 | {'v':1}",
      "told b 1 | {'v':1}",
      "told c 1 | {'v':1}",
      "changed v 1 | {'v':1}"
    ]);
    log.length = 0;
    survey.setValue("v", 1);
    expect(log).toEqual([
      "changing v from 1 to 1 | {'v':1}"
    ]);
  });
  test("a group in a group", () => {
    const { survey, a, b, c } = createGroups();
    survey.data = { o: { g: { b: 2 }, c: 3 } };
    const log = logSteps(survey, { a, b, c });
    a.value = 1;
    expect(log).toEqual([
      "changing o from {'g':{'b':2},'c':3} to {'g':{'b':2,'a':1},'c':3} | {'o':{'g':{'b':2},'c':3}}",
      "ask a 1 | {'o':{'g':{'b':2},'c':3}}",
      "told a 1 | {'o':{'g':{'b':2,'a':1},'c':3}}",
      "changed o {'g':{'b':2,'a':1},'c':3} | {'o':{'g':{'b':2,'a':1},'c':3}}"
    ]);
  });
  test("the object of a group from code", () => {
    const { survey, a, b, c } = createGroups();
    survey.data = { o: { g: { a: 1, b: 2 }, c: 3 } };
    const log = logSteps(survey, { a, b, c });
    survey.setValue("o", { g: { a: 5, b: 2 }, c: 6 });
    expect(log).toEqual([
      "changing o from {'g':{'a':1,'b':2},'c':3} to {'g':{'a':5,'b':2},'c':6} | {'o':{'g':{'a':1,'b':2},'c':3}}",
      "ask a 5 | {'o':{'g':{'a':1,'b':2},'c':3}}",
      "ask c 6 | {'o':{'g':{'a':1,'b':2},'c':3}}",
      "take a 5 | {'o':{'g':{'a':5,'b':2},'c':6}}",
      "take c 6 | {'o':{'g':{'a':5,'b':2},'c':6}}",
      "told a 5 | {'o':{'g':{'a':5,'b':2},'c':6}}",
      "told c 6 | {'o':{'g':{'a':5,'b':2},'c':6}}",
      "changed o {'g':{'a':5,'b':2},'c':6} | {'o':{'g':{'a':5,'b':2},'c':6}}"
    ]);
  });
  test("a handler replaces the value", () => {
    const { survey, a } = createFlat();
    survey.onValueChanging.add((_: any, o: any) => { o.value = o.value + 1; });
    const log = logSteps(survey, { a });
    a.value = 1;
    expect(log).toEqual([
      "changing a from - to 2 | {}",
      "ask a 2 | {}",
      "take a 2 | {'a':2}",
      "told a 2 | {'a':2}",
      "changed a 2 | {'a':2}"
    ]);
  });
  test("a handler replaces the value of the question that writes, in a group", () => {
    const { survey, a, b, c } = createGroups();
    survey.onValueChanging.add((_: any, o: any) => { o.value.g.a = 7; });
    const log = logSteps(survey, { a, b, c });
    a.value = 1;
    expect(log).toEqual([
      "changing o from - to {'g':{'a':7}} | {}",
      "ask a 7 | {}",
      "take a 7 | {'o':{'g':{'a':7}}}",
      "told a 7 | {'o':{'g':{'a':7}}}",
      "changed o {'g':{'a':7}} | {'o':{'g':{'a':7}}}"
    ]);
    expect(a.value).toBe(7);
  });
  test("a handler writes the same name: the old value is read after it", () => {
    const { survey, a } = createFlat();
    survey.data = { a: 1 };
    let isRunning = false;
    survey.onValueChanging.add(() => {
      if (isRunning) return;
      isRunning = true;
      survey.setValue("a", 5);
    });
    const log = logSteps(survey, { a });
    // "5" over 5 is stored without a notification; over 1 it would have one
    a.value = "5";
    expect(log).toEqual([
      "changing a from 1 to 5 | {'a':1}",
      "ask a 5 | {'a':1}",
      "take a 5 | {'a':5}",
      "told a 5 | {'a':5}",
      "changed a 5 | {'a':5}",
      "changing a from 1 to '5' | {'a':5}",
      "ask a '5' | {'a':5}",
      "take a '5' | {'a':'5'}"
    ]);
  });
  test("a handler writes another question of the group: both answers stay", () => {
    const { survey, a, b, c } = createGroups();
    let isRunning = false;
    survey.onValueChanging.add(() => {
      if (isRunning) return;
      isRunning = true;
      b.value = 2;
    });
    const log = logSteps(survey, { a, b, c });
    a.value = 1;
    expect(log).toEqual([
      "changing o from - to {'g':{'b':2}} | {}",
      "ask b 2 | {}",
      "told b 2 | {'o':{'g':{'b':2}}}",
      "changed o {'g':{'b':2}} | {'o':{'g':{'b':2}}}",
      "changing o from - to {'g':{'a':1}} | {'o':{'g':{'b':2}}}",
      "ask b 2 | {'o':{'g':{'b':2}}}",
      "ask a 1 | {'o':{'g':{'b':2}}}",
      "told a 1 | {'o':{'g':{'b':2,'a':1}}}",
      "changed o {'g':{'b':2,'a':1}} | {'o':{'g':{'b':2,'a':1}}}"
    ]);
    expect(survey.data).toEqual({ o: { g: { a: 1, b: 2 } } });
  });
  test("a question of the group writes another one before the value is stored: both answers stay", () => {
    const { survey, a, b } = createGroups();
    a.onSurveyValueChanging = (value: any): any => { if (b.isEmpty()) b.value = 2; return value; };
    a.value = 1;
    expect(survey.data).toEqual({ o: { g: { a: 1, b: 2 } } });
  });
  test("a question changes the value before it is stored, and the given object stays as it is", () => {
    const { survey, a } = createGroups();
    a.onSurveyValueChanging = (value: any): any => value + 1;
    const data = { g: { a: 1 } };
    survey.setValue("o", data);
    expect(survey.data).toEqual({ o: { g: { a: 2 } } });
    expect(data).toEqual({ g: { a: 1 } });
  });
  [{ title: "alone", create: createFlat, wrap: (a: any): any => ({ a }) },
    { title: "in a group", create: createGroups, wrap: (a: any): any => ({ o: { g: { a } } }) }].forEach(({ title, create, wrap }) => {
    test("checkErrorsMode is onValueChanging, a question " + title + ": a wrong answer isn't stored", () => {
      const { survey, a } = create({ checkErrorsMode: "onValueChanging" });
      a.isRequired = true;
      a.value = 1;
      expect(survey.data).toEqual(wrap(1));
      const log = logSteps(survey, { a });
      a.clearValue();
      expect(survey.data).toEqual(wrap(1));
      expect(log.filter(step => step.indexOf("changed") === 0)).toEqual([]);
      a.value = 2;
      expect(survey.data).toEqual(wrap(2));
      expect(log.filter(step => step.indexOf("changed") === 0)).toHaveLength(1);
    });
  });
});

describe("the steps of a write into an edited object", () => {
  const create = (): any => {
    const obj = new QuestionTextModel("q");
    const survey = new SurveyModel({ elements: [text("title"), text("maxLength")] });
    survey.editingObj = obj;
    return { obj, survey, title: survey.getQuestionByName("title"), maxLength: survey.getQuestionByName("maxLength") };
  };
  test("a value, then an empty one", () => {
    const { obj, survey, title } = create();
    const log: Array<string> = [];
    survey.onValueChanging.add((_: any, o: any) => { log.push("changing " + str(o.value) + " | " + str(obj.toJSON())); });
    survey.onValueChanged.add((_: any, o: any) => { log.push("changed " + str(o.value) + " | " + str(obj.toJSON())); });
    title.value = "T";
    title.clearValue();
    expect(log).toEqual([
      "changing 'T' | {'name':'q'}",
      "changed 'T' | {'name':'q','title':'T'}",
      "changed 'T' | {'name':'q','title':'T'}",
      "changing - | {'name':'q','title':'T'}",
      "changed 'q' | {'name':'q'}",
      "changed - | {'name':'q'}"
    ]);
  });
  test("the default value of the property removes it", () => {
    const { obj, maxLength } = create();
    maxLength.value = 10;
    expect(obj.toJSON()).toEqual({ name: "q", maxLength: 10 });
    maxLength.value = -1;
    expect(obj.toJSON()).toEqual({ name: "q" });
  });
  test("an object isn't copied", () => {
    const { survey } = create();
    const items = [{ text: "x" }];
    let given: any;
    survey.onValueChanging.add((_: any, o: any) => { given = o.value; });
    survey.setValue("validators", items);
    expect(given).toBe(items);
  });
});
