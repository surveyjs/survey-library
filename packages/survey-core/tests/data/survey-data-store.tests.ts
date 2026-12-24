import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionTextModel } from "../../src/question_text";
import { ProcessValue } from "../../src/conditions/conditionProcessValue";
import { Serializer } from "../../src/jsonobject";

// Where the survey keeps its values and by which rules it reads and writes them: its own hash, a store of the caller's
// behind the valueHash*DataCallback fields, and the properties of the edited object (editingObj).

function createSurvey(isKeepEmptyOn: boolean = false): SurveyModel {
  return new SurveyModel({ elements: [{ type: "text", name: "q1" }] }, { runtimeSettings: { keepEmptyValues: isKeepEmptyOn } });
}
// Callbacks that keep the values in a store of their own and list the calls they get.
function setOwnStore(survey: SurveyModel): { store: any, calls: Array<string> } {
  const res = { store: <any>{}, calls: <Array<string>>[] };
  survey.valueHashGetDataCallback = (_, key: string): any => { res.calls.push("get:" + key); return res.store[key]; };
  survey.valueHashSetDataCallback = (_, key: string, value: any): void => { res.calls.push("set:" + key); res.store[key] = value; };
  survey.valueHashDeleteDataCallback = (_, key: string): void => { res.calls.push("delete:" + key); delete res.store[key]; };
  return res;
}

describe("survey data: what is stored", () => {
  test("a comment has its own empty rule: it is trimmed and keepEmptyValues does not keep it", () => {
    const survey = createSurvey(true);
    survey.setValue("a", "text");
    survey.setValue("a", "");
    survey.setComment("a", "text");
    survey.setComment("a", "");
    expect(survey.data, "\"\"").toStrictEqual({ a: "" });
    survey.setValue("a", "   ");
    survey.setComment("a", "text");
    survey.setComment("a", "   ");
    expect(survey.data, "spaces").toStrictEqual({ a: "   " });
  });
  test("an assigned object is stored as given, getValue() returns a copy of it", () => {
    const survey = createSurvey();
    const src = { o: { x: 1 } };
    survey.data = src;
    expect(survey.data.o, "data").toBe(src.o);
    expect(survey.getValue("o"), "getValue, the value").toStrictEqual({ x: 1 });
    expect(survey.getValue("o"), "getValue, a copy").not.toBe(src.o);
  });
  test("an empty string, 0 or null assigned as the data stores nothing", () => {
    const survey = createSurvey();
    ["", 0, null, undefined].forEach(empty => {
      survey.data = { a: 1 };
      survey.setDataCore(empty);
      expect(Object.keys(survey.data), "setDataCore: " + empty).toStrictEqual(["a"]);
      survey.data = empty;
      expect(Object.keys(survey.data), "data: " + empty).toStrictEqual([]);
    });
  });
  test("setValue() stores a copy and reports the stored object", () => {
    const survey = createSurvey();
    const value = { x: 1 };
    let reported: any;
    survey.onValueChanged.add((_, options) => { reported = options.value; });
    survey.setValue("o", value);
    expect(survey.data.o).not.toBe(value);
    expect(reported).toBe(survey.data.o);
  });
  test("each reading of all values skips its own keys", () => {
    const survey = createSurvey();
    survey.data = { a: undefined, z: 0, " t ": 1, e: "", "x-Commenty": "m" };
    expect(Object.keys(survey.data), "data").toStrictEqual(["z", "t", "e", "x-Commenty"]);
    expect(Object.keys(survey.getFilteredValues()), "getFilteredValues()").toStrictEqual(["a", "z", "t", "e", "x-Commenty"]);
    expect(survey.getPlainData({ includeValues: true, includeEmpty: false }).map(item => item.name), "getPlainData()").toStrictEqual(["t", "x-Commenty"]);
    expect(survey.comments, "comments").toStrictEqual({ "x-Commenty": "m" });
  });
  test("a key that holds undefined replaces a variable of the same name in the filtered values", () => {
    const survey = createSurvey();
    survey.setVariable("a", 5);
    survey.data = { a: undefined };
    const values = survey.getFilteredValues();
    expect("a" in values).toBe(true);
    expect(values.a).toBeUndefined();
  });
  test("a value a Changing handler of a record sets is stored and reported", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "p", panelCount: 1, templateElements: [{ type: "text", name: "t" }] }] });
    survey.getAllQuestions()[0]["panels"][0].questions[0].value = "a";
    survey.onDynamicPanelValueChanging.add((_, options) => { options.value += "!"; });
    const reported: Array<any> = [];
    survey.onValueChanged.add((_, options) => { reported.push(JSON.parse(JSON.stringify(options.value))); });
    survey.setValue("p", [{ t: "b" }]);
    expect(survey.data).toStrictEqual({ p: [{ t: "b!" }] });
    expect(reported).toStrictEqual([[{ t: "b!" }]]);
  });
  test("an empty name reads no stored value for the comparison", () => {
    const survey = createSurvey();
    const { calls } = setOwnStore(survey);
    survey.setValue("", undefined);
    expect(calls).toStrictEqual([]);
  });
});

describe("survey data: the context of the stored data alone", () => {
  test("it reads the hash it was created with, in any letter case", () => {
    const survey = createSurvey();
    survey.data = { a: 1 };
    const context = new ProcessValue(survey.getDataValueGetterContext());
    survey.data = { b: 2 };
    expect(context.getValue("A"), "the old key").toBe(1);
    expect(context.hasValue("b"), "the new key").toBe(false);
  });
});

describe("survey data: a store behind the value hash callbacks", () => {
  test("the values are in the caller's store only: getValue() finds them, the expressions and data do not", () => {
    const survey = createSurvey();
    const { store } = setOwnStore(survey);
    survey.setValue("k", 1);
    expect(store, "the store").toStrictEqual({ k: 1 });
    expect(survey.getValue("k"), "getValue()").toBe(1);
    expect(survey.runExpression("{k}"), "{k}").toBeNull();
    expect(survey.data, "data").toStrictEqual({});
  });
  test("callbacks assigned after a write serve the next read and write", () => {
    const survey = createSurvey();
    survey.setValue("a", 1);
    const { store, calls } = setOwnStore(survey);
    expect(survey.getValue("a"), "the read").toBeUndefined();
    survey.setValue("a", 2);
    expect(store, "the write").toStrictEqual({ a: 2 });
    survey.clearValue("a");
    expect(store, "the delete").toStrictEqual({});
    expect(calls, "the calls").toEqual(expect.arrayContaining(["get:a", "set:a", "delete:a"]));
  });
  test("the callbacks receive the current hash and the survey as this", () => {
    const survey = createSurvey();
    const received: Array<any> = [];
    survey.valueHashSetDataCallback = function (this: any, valuesHash: any, key: string, value: any): void {
      received.push(this);
      valuesHash[key] = value;
    };
    survey.data = { a: 1 };
    survey.data = { b: 2 };
    expect(survey.data).toStrictEqual({ b: 2 });
    expect(received.every(item => item === survey)).toBe(true);
    expect(received).toHaveLength(2);
  });
  test("comments and getPlainData() ask for the keys they return only", () => {
    const survey = createSurvey();
    survey.data = { q1: 1, a: 2, "a-Comment": "c" };
    const keys: Array<string> = [];
    survey.valueHashGetDataCallback = (valuesHash: any, key: string): any => { keys.push(key); return valuesHash[key]; };
    expect(survey.comments).toStrictEqual({ "a-Comment": "c" });
    expect(keys, "comments").toStrictEqual(["a-Comment"]);
    keys.splice(0);
    survey.getPlainData({ includeValues: true });
    expect(keys, "getPlainData()").toStrictEqual(["a", "a-Comment"]);
  });
  test("expressions follow a key the delete callback removes when another one differs in letter case only", () => {
    const survey = createSurvey();
    survey.valueHashDeleteDataCallback = (valuesHash: any, key: string): void => { delete valuesHash[key]; };
    survey.data = { q: 1, Q: 2 };
    expect(survey.runExpression("{q}"), "both keys").toBe(1);
    survey.clearValue("q");
    expect(survey.runExpression("{q}"), "the key left").toBe(2);
  });
  test("a variable deletes the data key of its name from the hash without the delete callback", () => {
    const survey = createSurvey();
    survey.setValue("v", 1);
    let count = 0;
    survey.valueHashDeleteDataCallback = (): void => { count++; };
    survey.setVariable("v", 2);
    expect(survey.data, "the key is gone").toStrictEqual({});
    expect(count, "the callback").toBe(0);
  });
});

describe("survey data: the properties of the edited object", () => {
  let written: Array<any>;
  beforeEach(() => {
    written = [];
    const onSetValue = (obj: any, value: any): void => { written.push(value); obj.setPropertyValue("storeValue", value); };
    Serializer.addProperty("text", { name: "storeValue:value", onSetValue: onSetValue });
    Serializer.addProperty("text", { name: "storeDefault", default: "" });
  });
  afterEach(() => {
    Serializer.removeProperty("text", "storeValue");
    Serializer.removeProperty("text", "storeDefault");
  });
  function createEditingSurvey(question: QuestionTextModel): SurveyModel {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "title" }] });
    survey.setValue("kept", 1);
    survey.editingObj = question;
    return survey;
  }
  test("a write goes to the object, the hash keeps its values for the expressions", () => {
    const question = new QuestionTextModel("q");
    const survey = createEditingSurvey(question);
    survey.setValue("title", "new title");
    expect(question.title, "the object").toBe("new title");
    expect(survey.getValue("title"), "getValue()").toBe("new title");
    expect(survey.runExpression("{kept}"), "{kept}").toBe(1);
    expect("kept" in survey.data, "data lists the object's properties").toBe(false);
    survey.editingObj = <any>undefined;
    expect(survey.data, "the hash is back").toStrictEqual({ kept: 1 });
  });
  test("assigned data resets the hash and writes the object", () => {
    const question = new QuestionTextModel("q");
    const survey = createEditingSurvey(question);
    survey.data = { title: "loaded" };
    expect(question.title, "the object").toBe("loaded");
    expect(survey.runExpression("{kept}"), "{kept}").toBeNull();
  });
  test("a variable does not touch the object", () => {
    const question = new QuestionTextModel("q");
    question.title = "a title";
    const survey = createEditingSurvey(question);
    survey.setVariable("title", 3);
    expect(question.title).toBe("a title");
  });
  test("\"__proto__\" is never stored", () => {
    const question = new QuestionTextModel("q");
    const survey = createEditingSurvey(question);
    const prototype = Object.getPrototypeOf(question);
    survey.setValue("__proto__", { polluted: "yes" });
    survey.data = JSON.parse("{ \"__proto__\": { \"polluted\": \"yes\" }, \"title\": \"loaded\" }");
    expect(Object.getPrototypeOf(question)).toBe(prototype);
    expect((<any>question).polluted).toBeUndefined();
    expect(question.title).toBe("loaded");
  });
  test("an equal value is written again and an object value is not copied by the survey", () => {
    const question = new QuestionTextModel("q");
    const survey = createEditingSurvey(question);
    survey.setValue("storeValue", [1, 2]);
    survey.setValue("storeValue", [1, 2]);
    expect(written, "an equal value").toStrictEqual([[1, 2], [1, 2]]);
    let reported: any;
    survey.onValueChanged.add((_, options) => { reported = options.value; });
    const value = { x: 1 };
    survey.setValue("storeValue", value);
    expect(reported, "an object value").toBe(value);
    expect(survey.getValue("storeValue"), "getValue() makes no copy").toBe(survey.getValue("storeValue"));
  });
  test("an empty value is removed when it is the property's default, and stored otherwise", () => {
    const question = new QuestionTextModel("q");
    const survey = createEditingSurvey(question);
    survey.setValue("storeValue", "a");
    survey.setValue("storeValue", "");
    expect(question.getPropertyValue("storeValue"), "no default").toBe("");
    survey.setValue("storeValue", undefined);
    expect(question.getPropertyValue("storeValue"), "undefined").toBeNull();
    const values: Array<any> = [];
    question.onPropertyChanged.add((_, options) => { if (options.name === "storeDefault") values.push(options.newValue); });
    survey.setValue("storeDefault", "a");
    survey.setValue("storeDefault", "");
    expect(values, "the default").toStrictEqual(["a", null]);
  });
});
