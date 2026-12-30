import { describe, expect, test } from "vitest";
import "../../src/question_checkbox";
import "../../src/question_dropdown";
import "../../src/question_expression";
import "../../src/question_file";
import "../../src/question_matrixdynamic";
import "../../src/question_multipletext";
import "../../src/question_paneldynamic";
import "../../src/question_radiogroup";
import "../../src/question_ranking";
import "../../src/question_rating";
import "../../src/question_text";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel, PanelModelBase } from "../../src/panel";
import { Serializer } from "../../src/jsonobject";
import { ItemValue } from "../../src/itemvalue";
import { NumericValidator } from "../../src/validator";
import { ComponentCollection } from "../../src/question_custom";

// dataScopeEnabled: a panel or page that keeps its answers in one object, under its valueName or name

const text = (name: string, extra?: any): any => Object.assign({ type: "text", name }, extra);
// Has a comment, which a text question doesn't
const select = (name: string, extra?: any): any => Object.assign({ type: "dropdown", name, choices: ["Oslo", "Paris", "Rome"], showCommentArea: true }, extra);
const group = (name: string, elements: Array<any>, extra?: any): any => Object.assign({ type: "panel", name, dataScopeEnabled: true, elements }, extra);
// The first panel of the name, also inside a group: survey.getPanelByName doesn't find it there
const findPanel = (survey: SurveyModel, name: string): PanelModel => <PanelModel>survey.getAllPanels().filter(p => p.name === name)[0];
const byPanel = (survey: SurveyModel, panel: string, name: string): Question =>
  (<PanelModelBase>findPanel(survey, panel) || survey.getPageByName(panel)).getQuestionByName(name);
const address = (name: string, extra?: any): any => group(name, [select("city"), text("zip")], extra);
const twoAddresses = (extra?: any): SurveyModel => new SurveyModel(Object.assign({ elements: [address("delivery"), address("billing", { valueName: "bill" }), text("city")] }, extra));
// { g: { a: 1 } } as { "g.a": 1 }
const flatten = (data: any, prefix: string = ""): any => Object.keys(data).reduce((res: any, key) =>
  Object.assign(res, typeof data[key] === "object" ? flatten(data[key], prefix + key + ".") : { [prefix + key]: data[key] }), {});
// Every event as "event name: question name = value"
const logEvents = (survey: SurveyModel): Array<string> => {
  const res: Array<string> = [];
  const add = (event: string, o: any): void => { res.push(event + " " + o.name + ": " + (o.question?.name ?? null) + " = " + JSON.stringify(o.value)); };
  survey.onValueChanging.add((_, o) => add("changing", o));
  survey.onValueChanged.add((_, o) => add("changed", o));
  return res;
};

// The same group in each place that can hold one
const places = [
  { title: "a panel", json: { elements: [address("g"), text("city")] }, wrap: (v: any): any => ({ g: v }) },
  { title: "a panel with valueName", json: { elements: [address("g", { valueName: "k" }), text("city")] }, wrap: (v: any): any => ({ k: v }) },
  { title: "a page", json: { pages: [{ name: "g", dataScopeEnabled: true, elements: [select("city"), text("zip")] }, { name: "p2", elements: [text("city")] }] }, wrap: (v: any): any => ({ g: v }) },
  { title: "a group in a group", json: { elements: [group("o", [address("g"), text("city")]), text("city")] }, wrap: (v: any): any => ({ o: { g: v } }) },
  { title: "a group in a plain panel", json: { elements: [{ type: "panel", name: "p", elements: [address("g")] }, text("city")] }, wrap: (v: any): any => ({ g: v }) },
  { title: "a group on a page that is a group", json: { pages: [{ name: "pg", dataScopeEnabled: true, elements: [address("g")] }, { name: "p2", elements: [text("city")] }] }, wrap: (v: any): any => ({ pg: { g: v } }) },
  { title: "a panel whose JSON has dataScopeEnabled after the elements", json: { elements: [{ type: "panel", name: "g", elements: [select("city"), text("zip")], dataScopeEnabled: true }, text("city")] }, wrap: (v: any): any => ({ g: v }) },
];

places.forEach(({ title, json, wrap }) => describe("dataScopeEnabled on " + title, () => {
  const create = (data?: any): { survey: SurveyModel, city: Question, zip: Question } => {
    const survey = new SurveyModel(json);
    if (data) survey.data = data;
    return { survey, city: byPanel(survey, "g", "city"), zip: byPanel(survey, "g", "zip") };
  };
  const root = Object.keys(wrap(1))[0];

  test("answers are stored in the object, one by one", () => {
    const { survey, city, zip } = create();
    city.value = "Oslo";
    expect(survey.data).toEqual(wrap({ city: "Oslo" }));
    zip.value = "1";
    expect(survey.data).toEqual(wrap({ city: "Oslo", zip: "1" }));
    expect(survey.getQuestionByName("city")?.isEmpty() ?? true).toBe(true);
  });
  test("the stored object isn't changed in place", () => {
    const { survey, city, zip } = create();
    city.value = "Oslo";
    const before = survey.data;
    const copy = JSON.stringify(before);
    zip.value = "1";
    expect(JSON.stringify(before)).toBe(copy);
  });
  test("clearing the last answer removes the object", () => {
    const { survey, city, zip } = create(wrap({ city: "Oslo", zip: "1" }));
    city.clearValue();
    expect(survey.data).toEqual(wrap({ zip: "1" }));
    zip.value = "";
    expect(survey.data).toEqual({});
  });
  test("keepEmptyValues keeps an empty answer, a clear by code removes it", () => {
    const survey = new SurveyModel(json, { runtimeSettings: { keepEmptyValues: true } });
    const city = byPanel(survey, "g", "city");
    city.value = "Oslo";
    city.value = "";
    expect(survey.data).toEqual(wrap({ city: "" }));
    city.clearValue();
    expect(survey.data).toEqual({});
  });
  test("a comment is stored next to its value", () => {
    const { survey, city } = create();
    city.comment = "note";
    expect(survey.data).toEqual(wrap({ "city-Comment": "note" }));
    city.value = "Oslo";
    expect(survey.data).toEqual(wrap({ city: "Oslo", "city-Comment": "note" }));
    city.comment = "";
    expect(survey.data).toEqual(wrap({ city: "Oslo" }));
  });
  test("keepEmptyValues keeps no empty comment", () => {
    const survey = new SurveyModel(json, { runtimeSettings: { keepEmptyValues: true } });
    const city = byPanel(survey, "g", "city");
    city.comment = "note";
    city.comment = "";
    expect(survey.data).toEqual({});
  });
  test("the keys of the page's triggers and clearEmptyValues() use the outermost key", () => {
    const { survey, city } = create(wrap({ city: "", zip: "1" }));
    expect(survey["getTriggerKeys"]([city])).toEqual(wrap({ city: "", zip: "1" }));
    survey.clearEmptyValues();
    expect(survey.data).toEqual(wrap({ zip: "1" }));
    expect(city.value).toBeUndefined();
  });
  test("an expression of the group that follows the answer doesn't take over its event, validation and auto-advance", () => {
    const { survey, city, zip } = create();
    const panel = <PanelModelBase>zip.parent;
    const total: any = panel.addNewQuestion("expression", "total");
    total.expression = "{" + Object.keys(flatten(wrap({ zip: 1 })))[0] + "} + 1";
    survey.checkErrorsMode = "onValueChanged";
    zip.validators.push(new NumericValidator(0, 5));
    const advanced: Array<string> = [];
    survey.tryGoNextPageAutomatic = (_: string, writer?: Question): boolean => { advanced.push(writer?.name); return false; };
    city.value = "Oslo";
    const log = logEvents(survey);
    zip.value = 7;
    const val = JSON.stringify(wrap({ total: 8, city: "Oslo", zip: 7 })[root]);
    expect(total.value).toBe(8);
    expect(log.filter(s => s.startsWith("changed"))).toEqual(["changed " + root + ": total = " + val, "changed " + root + ": zip = " + val]);
    expect(zip.errors.length).toBe(1);
    expect(advanced).toContain("zip");
  });
  test("only the question that changed is told about it, and the writer isn't given its own value", () => {
    const { city, zip } = create(wrap({ city: "Oslo", zip: "1" }));
    const log: Array<string> = [];
    [city, zip].forEach(q => {
      const [changed, update] = [q.onSurveyValueChanged, q.updateFromSurvey];
      q.onSurveyValueChanged = (val: any): void => { log.push(q.name + " changed " + val); changed.call(q, val); };
      q.updateFromSurvey = (...args: Array<any>): void => { log.push(q.name + " updated"); update.apply(q, args); };
    });
    zip.value = "2";
    expect(log).toEqual(["zip changed 2"]);
  });
  test("survey.data, mergeData and setValue reach the questions", () => {
    const { survey, city, zip } = create(wrap({ city: "Oslo", "city-Comment": "note" }));
    expect([city.value, city.comment, zip.isEmpty()]).toEqual(["Oslo", "note", true]);
    survey.mergeData(wrap({ city: "Paris", zip: "2" }));
    expect([city.value, city.comment, zip.value]).toEqual(["Paris", "note", "2"]);
    survey.setValue(root, wrap({ zip: "3", "city-Comment": "c" })[root]);
    expect([city.isEmpty(), city.comment, zip.value]).toEqual([true, "c", "3"]);
    survey.clearValue(root);
    expect([city.comment, zip.isEmpty()]).toEqual(["", true]);
    expect(survey.data).toEqual({});
  });
  test("a value that isn't an object leaves the questions empty", () => {
    const { survey, city, zip } = create(wrap("text"));
    expect([city.isEmpty(), zip.isEmpty()]).toEqual([true, true]);
    zip.value = "1";
    expect(byPanel(survey, "g", "zip").value).toBe("1");
  });
  test("one Changing and one Changed per change, with the outermost key and the whole object", () => {
    const { survey, city, zip } = create();
    city.value = "Oslo";
    const log = logEvents(survey);
    zip.value = "1";
    const val = JSON.stringify(wrap({ city: "Oslo", zip: "1" })[root]);
    expect(log).toEqual(["changing " + root + ": zip = " + val, "changed " + root + ": zip = " + val]);
  });
  test("a comment fires the same events", () => {
    const { survey, city } = create();
    const log = logEvents(survey);
    city.comment = "c";
    const val = JSON.stringify(wrap({ "city-Comment": "c" })[root]);
    expect(log).toEqual(["changing " + root + ": city = " + val, "changed " + root + ": city = " + val]);
  });
  test("a Changing handler changes the object", () => {
    const { survey, city, zip } = create();
    survey.onValueChanging.add((_, o) => { o.value = wrap({ city: "Rome", zip: "9" })[root]; });
    city.value = "Oslo";
    expect([city.value, zip.value]).toEqual(["Rome", "9"]);
    expect(survey.data).toEqual(wrap({ city: "Rome", zip: "9" }));
  });
  test("checkErrorsMode onValueChanging: Other waits for its comment", () => {
    const states = [false, true].map(dataScopeEnabled => {
      const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: [group("g", [{ type: "radiogroup", name: "a", choices: [1], showOtherItem: true }], { dataScopeEnabled })] });
      const a = byPanel(survey, "g", "a");
      a.value = "other";
      const before = [a.value, a.errors.length];
      a.comment = "c";
      return [before, [a.value, a.comment, a.errors.length], dataScopeEnabled ? survey.data.g : survey.data];
    });
    expect(states[0][1][0]).toBe("other");
    expect(states[1]).toEqual(states[0]);
  });
  test("choosing Other leaves an untouched comment as it is outside a group", () => {
    const comments = [false, true].map(dataScopeEnabled => {
      const survey = new SurveyModel({ elements: [group("g", [{ type: "radiogroup", name: "a", choices: [1], showOtherItem: true }], { dataScopeEnabled })] });
      const a = byPanel(survey, "g", "a");
      return ["other", 1, "other"].map(value => { a.renderedValue = value; return a.comment; });
    });
    expect(comments[1]).toEqual(comments[0]);
  });
  test("a Changing handler puts the stored answer back", () => {
    const { survey, city } = create();
    city.value = "Oslo";
    survey.onValueChanging.add((_, o) => { o.value = o.oldValue; });
    city.value = "Paris";
    expect(city.value).toBe("Oslo");
    expect(survey.data).toEqual(wrap({ city: "Oslo" }));
  });
  test("a Changing handler changes a comment", () => {
    const { survey, city } = create();
    survey.onValueChanging.add((_, o) => { o.value = wrap({ "city-Comment": "own" })[root]; });
    city.comment = "c";
    expect(city.comment).toBe("own");
    expect(survey.data).toEqual(wrap({ "city-Comment": "own" }));
  });
  test("a bare name finds no question of the group", () => {
    const { survey, city } = create();
    expect(survey.getQuestionByName("zip")).toBeFalsy();
    expect(survey.getQuestionByValueName("zip")).toBeFalsy();
    expect(survey.getQuestionByName("city")).not.toBe(city);
    expect(survey.getAllQuestions()).toContain(city);
  });
  test("a removed question leaves the group, an added one joins it", () => {
    const { survey, city } = create();
    const panel = <PanelModelBase>city.parent;
    const added = panel.addNewQuestion("text", "street");
    added.value = "s";
    expect(survey.data).toEqual(wrap({ street: "s" }));
    expect(panel.getQuestionByName("street")).toBe(added);
    expect(survey.getQuestionByName("street")).toBeFalsy();
    panel.removeElement(added);
    survey.setValue(root, wrap({ street: "t" })[root]);
    expect(added.value).toBe("s");
  });
  test("a renamed question writes under its new name", () => {
    const { survey, city } = create();
    city.name = "town";
    city.value = "Oslo";
    expect(survey.data).toEqual(wrap({ town: "Oslo" }));
    expect(survey.getQuestionByName("town")).toBeFalsy();
    city.valueName = "v";
    city.value = "Rome";
    expect(survey.data).toEqual(wrap({ town: "Oslo", v: "Rome" }));
  });
}));

describe("names and keys of groups", () => {
  test("equal names in two groups and in the survey don't share an answer", () => {
    const survey = twoAddresses();
    byPanel(survey, "delivery", "city").value = "Oslo";
    byPanel(survey, "billing", "city").value = "Paris";
    survey.getQuestionByName("city").value = "Rome";
    expect(survey.data).toEqual({ delivery: { city: "Oslo" }, bill: { city: "Paris" }, city: "Rome" });
    expect(survey.getQuestionByName("city").parent).toBe(survey.pages[0]);
  });
  test("valueName is ignored while dataScopeEnabled is off", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", valueName: "v", elements: [text("a")] }] });
    survey.getQuestionByName("a").value = 1;
    expect(survey.data).toEqual({ a: 1 });
    expect((<PanelModel>survey.getPanelByName("p")).getValueName()).toBe("p");
  });
  test("a page and a panel around a group don't look inside it", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", elements: [address("g"), text("own")] }] });
    const panel = <PanelModel>survey.getPanelByName("p");
    [panel, survey.pages[0]].forEach(el => {
      expect(el.getQuestionByName("own")).toBeTruthy();
      expect(el.getQuestionByName("zip")).toBeNull();
      expect(el.getQuestionByValueName("zip")).toBeNull();
      expect(el.questions.map(q => q.name)).toEqual(["city", "zip", "own"]);
    });
  });
  test("panels with one name in two groups and in the survey", () => {
    const contact = (name: string): any => group(name, [group("address", [text("city")]), { type: "panel", name: "extra", elements: [text("note")] }]);
    const survey = new SurveyModel({ elements: [contact("contact"), contact("employee"), { type: "panel", name: "address", elements: [text("city")] }] });
    const [c, e] = ["contact", "employee"].map(name => <PanelModel>survey.getPanelByName(name));
    const find = (owner: any, name: string): any => owner.getElementByName(name);
    [c, e].forEach(owner => ["address", "extra"].forEach(name => expect(find(owner, name).parent).toBe(owner)));
    find(c, "address").getQuestionByName("city").value = "Oslo";
    find(e, "address").getQuestionByName("city").value = "Paris";
    survey.getQuestionByName("city").value = "Rome";
    expect(survey.data).toEqual({ contact: { address: { city: "Oslo" } }, employee: { address: { city: "Paris" } }, city: "Rome" });
    const root = survey.pages[0].elements[2];
    expect(survey.getPanelByName("address")).toBe(root);
    expect(survey.getPanelByName("ADDRESS", true)).toBe(root);
    expect(find(survey, "address")).toBe(root);
    expect(survey.getPanelByName("extra")).toBeNull();
    expect(find(survey, "extra")).toBeNull();
  });
  test("getElementByName of a page and a panel doesn't look inside a group", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", elements: [group("g", [text("a"), { type: "panel", name: "inner", elements: [text("b")] }])] }] });
    const g = <PanelModel>survey.getPanelByName("g");
    [survey.pages[0], <PanelModel>survey.getPanelByName("p")].forEach(owner => {
      expect(owner.getElementByName("g")).toBe(g);
      ["a", "inner", "b"].forEach(name => expect(owner.getElementByName(name), name).toBeNull());
    });
    ["a", "inner", "b"].forEach(name => expect(g.getElementByName(name)?.name).toBe(name));
  });
  test("a panel is found by the survey again when its group is turned off", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "g", elements: [{ type: "panel", name: "inner", elements: [text("a")] }] }] });
    const [g, inner] = ["g", "inner"].map(name => <PanelModel>survey.getPanelByName(name));
    g.dataScopeEnabled = true;
    expect(survey.getPanelByName("inner")).toBeNull();
    inner.name = "renamed";
    expect(survey.getPanelByName("renamed")).toBeNull();
    g.dataScopeEnabled = false;
    expect(survey.getPanelByName("renamed")).toBe(inner);
    g.dataScopeEnabled = true;
    survey.pages[0].addElement(inner);
    expect(survey.getPanelByName("renamed")).toBe(inner);
    g.addElement(inner);
    expect(survey.getPanelByName("renamed")).toBeNull();
  });
  test("a plain panel inside a group finds the group's question", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "panel", name: "inner", elements: [text("a")] }])] });
    const a = byPanel(survey, "inner", "a");
    expect(a).toBeTruthy();
    a.value = 1;
    expect(survey.data).toEqual({ g: { a: 1 } });
  });
  test("two groups with one key share the object and the equal names", () => {
    const survey = new SurveyModel({ pages: [
      { name: "p1", elements: [group("g1", [text("city"), text("a")], { valueName: "k" })] },
      { name: "p2", elements: [group("g2", [text("city"), text("b")], { valueName: "k" })] }] });
    byPanel(survey, "g1", "city").value = "Oslo";
    byPanel(survey, "g2", "b").value = 2;
    byPanel(survey, "g1", "a").value = 1;
    expect(byPanel(survey, "g2", "city").value).toBe("Oslo");
    expect(survey.data).toEqual({ k: { city: "Oslo", a: 1, b: 2 } });
    byPanel(survey, "g2", "city").value = "Rome";
    expect(byPanel(survey, "g1", "city").value).toBe("Rome");
  });
  test("a hidden question doesn't clear an answer another group on the key shows", () => {
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [
      group("g1", [text("city"), text("a")], { valueName: "k" }), group("g2", [text("city")], { valueName: "k" }), text("city", { visible: true })] });
    byPanel(survey, "g1", "city").value = "Oslo";
    byPanel(survey, "g1", "city").visible = false;
    expect(survey.data).toEqual({ k: { city: "Oslo" } });
    byPanel(survey, "g2", "city").visible = false;
    expect(survey.data).toEqual({});
  });
  test("questions with one valueName inside a group share the answer", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a", { valueName: "v" }), text("b", { valueName: "v" })]), text("c", { valueName: "v" })] });
    byPanel(survey, "g", "a").value = 1;
    expect(byPanel(survey, "g", "b").value).toBe(1);
    expect(survey.getQuestionByName("c").isEmpty()).toBe(true);
    expect(survey.data).toEqual({ g: { v: 1 } });
  });
  test("a name like an Object.prototype member is a plain name", () => {
    const survey = new SurveyModel({ elements: [group("constructor", [text("toString"), text("a")])] });
    survey.data = { constructor: { a: 1 } };
    expect(byPanel(survey, "constructor", "toString").isEmpty()).toBe(true);
    byPanel(survey, "constructor", "toString").value = "x";
    expect(survey.data.constructor).toEqual({ a: 1, toString: "x" });
  });
});

describe("changing a group at runtime doesn't move the answers", () => {
  test("dataScopeEnabled on and off", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", elements: [text("a")] }] });
    const panel = <PanelModel>survey.getPanelByName("p");
    const a = survey.getQuestionByName("a");
    a.value = 1;
    panel.dataScopeEnabled = true;
    expect(a.isEmpty()).toBe(true);
    expect(survey.getQuestionByName("a")).toBeFalsy();
    a.value = 2;
    expect(survey.data).toEqual({ a: 1, p: { a: 2 } });
    panel.dataScopeEnabled = false;
    expect(a.value).toBe(1);
    expect(survey.getQuestionByName("a")).toBe(a);
    expect(survey.data).toEqual({ a: 1, p: { a: 2 } });
  });
  test("dataScopeEnabled changes what the panel around finds by value name", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "o", elements: [{ type: "panel", name: "p", elements: [text("a")] }] }] });
    const [outer, panel] = ["o", "p"].map(name => <PanelModel>survey.getPanelByName(name));
    expect(outer.getQuestionsByValueName("a")).toHaveLength(1);
    panel.dataScopeEnabled = true;
    expect(outer.getQuestionsByValueName("a")).toHaveLength(0);
    panel.dataScopeEnabled = false;
    expect(outer.getQuestionsByValueName("a")).toHaveLength(1);
  });
  test("name and valueName", () => {
    const survey = new SurveyModel({ elements: [group("p", [text("a")])] });
    survey.data = { p: { a: 1 }, q: { a: 2 }, v: { a: 3 } };
    const panel = <PanelModel>survey.getPanelByName("p");
    const a = panel.getQuestionByName("a");
    panel.name = "q";
    expect(a.value).toBe(2);
    panel.valueName = "v";
    expect(a.value).toBe(3);
    panel.name = "z";
    expect(a.value).toBe(3);
    a.value = 4;
    expect(survey.data).toEqual({ p: { a: 1 }, q: { a: 2 }, v: { a: 4 } });
    survey.setValue("v", { a: 5 });
    expect(a.value).toBe(5);
    panel.valueName = "none";
    expect(a.isEmpty()).toBe(true);
    survey.setValue("none", { a: 6 });
    expect(a.value).toBe(6);
  });
  test("valueName is cleaned as a question's valueName is", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a")]), text("q")] });
    const panel = <PanelModel>survey.getPanelByName("g");
    const q = survey.getQuestionByName("q");
    [" v ", "{v}", "#v", ""].forEach(val => {
      panel.valueName = val;
      q.valueName = val;
      expect(panel.valueName, val).toBe(q.valueName);
    });
    panel.valueName = " {k} ";
    panel.getQuestionByName("a").value = 1;
    expect(survey.data).toEqual({ k: { a: 1 } });
  });
  test("the key of an outer group", () => {
    const survey = new SurveyModel({ elements: [group("o", [group("g", [text("a")])])] });
    survey.data = { o: { g: { a: 1 } }, u: { g: { a: 2 } } };
    survey.getPanelByName("o").name = "u";
    expect(byPanel(survey, "g", "a").value).toBe(2);
  });
  test("a panel inside a group starts to group", () => {
    const survey = new SurveyModel({ elements: [group("o", [{ type: "panel", name: "g", elements: [text("a")] }])] });
    survey.setValue("o", { a: 1 });
    const a = byPanel(survey, "g", "a");
    expect(a.value).toBe(1);
    findPanel(survey, "g").dataScopeEnabled = true;
    survey.setValue("o", { a: 2, g: { a: 3 } });
    expect(a.value).toBe(3);
    expect(byPanel(survey, "o", "a")).toBeNull();
  });
  test("an outer group of a group", () => {
    const survey = new SurveyModel({ elements: [group("o", [group("g", [text("a")])])] });
    survey.data = { o: { g: { a: 1 } }, g: { a: 2 } };
    const a = byPanel(survey, "g", "a");
    (<PanelModel>survey.getPanelByName("o")).dataScopeEnabled = false;
    expect(a.value).toBe(2);
    a.value = 3;
    expect(survey.data).toEqual({ o: { g: { a: 1 } }, g: { a: 3 } });
    survey.setValue("g", { a: 4 });
    expect(a.value).toBe(4);
  });
  test("a question moved to another page into a group and out of it", () => {
    const survey = new SurveyModel({ pages: [{ name: "p1", elements: [text("a")] }, { name: "p2", dataScopeEnabled: true, elements: [text("b")] }] });
    const a = survey.getQuestionByName("a");
    a.page = survey.pages[1];
    expect(survey.getQuestionByName("a")).toBeFalsy();
    a.value = 1;
    expect(survey.data).toEqual({ p2: { a: 1 } });
    a.page = survey.pages[0];
    expect(survey.getQuestionByName("a")).toBe(a);
    a.value = 2;
    expect(survey.data).toEqual({ p2: { a: 1 }, a: 2 });
  });
});

describe("default values in a group", () => {
  const elements = [group("g", [text("a", { defaultValue: 1 }), text("b", { defaultValueExpression: "1 + 1" }), text("c")])];
  test("are stored in the object", () => {
    expect(new SurveyModel({ elements }).data).toEqual({ g: { a: 1, b: 2 } });
  });
  test("a loaded answer stops the default value expression", () => {
    const survey = new SurveyModel({ elements: [text("n"), group("g", [text("a", { defaultValueExpression: "{n} + 1" })])] });
    survey.setValue("n", 1);
    expect(survey.data).toEqual({ n: 1, g: { a: 2 } });
    survey.data = { n: 1, g: { a: 10 } };
    survey.setValue("n", 5);
    expect(survey.data).toEqual({ n: 5, g: { a: 10 } });
  });
  test("a loaded answer isn't a default when an expression is set later", () => {
    const survey = new SurveyModel({ elements: [text("n"), group("g", [text("a")])] });
    survey.data = { n: 1, g: { a: 10 } };
    byPanel(survey, "g", "a").defaultValueExpression = "{n} + 1";
    survey.setValue("n", 5);
    expect(survey.data).toEqual({ n: 5, g: { a: 10 } });
  });
  test("an assigned group stops it too", () => {
    const survey = new SurveyModel({ elements: [text("n"), group("g", [text("a", { defaultValueExpression: "{n} + 1" })])] });
    survey.setValue("g", { a: 10 });
    survey.setValue("n", 5);
    expect(survey.data).toEqual({ n: 5, g: { a: 10 } });
  });
  test("a question added with a default stores it in the group", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a")]), text("d")] });
    const log = logEvents(survey);
    const q = Serializer.createClass("text");
    q.name = "d";
    q.defaultValue = 3;
    (<PanelModel>survey.getPanelByName("g")).addElement(q);
    expect(survey.data).toEqual({ g: { d: 3 } });
    expect(survey.getQuestionByName("d").isEmpty()).toBe(true);
    expect(log.filter(s => s.indexOf(": d =") > -1 || s.indexOf("null") > -1).length).toBe(log.length);
  });
});

describe("the survey's own steps know the key of a group", () => {
  test("clearEmptyValues() updates a matrix in a group", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "matrixdynamic", name: "m", columns: [{ name: "c", cellType: "text" }] }])] });
    survey.data = { g: { m: [{ c: "" }, { c: 1 }] } };
    survey.clearEmptyValues();
    expect(survey.data).toEqual({ g: { m: [{}, { c: 1 }] } });
    expect(byPanel(survey, "g", "m").value).toEqual([{}, { c: 1 }]);
  });
  test("clearEmptyValues()", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a"), { type: "checkbox", name: "c", choices: [1, 2] }]), text("a")] }, { runtimeSettings: { keepEmptyValues: true } });
    survey.data = { g: { a: "", c: [] }, a: 1 };
    survey.clearEmptyValues();
    expect(survey.data).toEqual({ a: 1 });
    survey.data = { g: { a: "", c: [1] }, a: "" };
    survey.clearEmptyValues();
    expect(survey.data).toEqual({ g: { c: [1] } });
    expect(byPanel(survey, "g", "c").value).toEqual([1]);
  });
  test("server validation gets the object", () => {
    const survey = new SurveyModel({ pages: [{ elements: [group("g", [text("a"), text("b", { visible: false })]), text("a")] }, { elements: [text("z")] }] });
    survey.data = { g: { a: 1 }, a: 2 };
    let data: any;
    survey.onServerValidateQuestions.add((_, options) => { data = options.data; options.complete(); });
    survey.nextPage();
    expect(data).toEqual({ g: { a: 1 }, a: 2 });
  });
  test("clearIncorrectValues(true) and data verification keep the object", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a")], { valueName: "k" })] });
    survey.data = { k: { a: 1 }, x: 1 };
    survey.clearIncorrectValues(true);
    expect(survey.data).toEqual({ k: { a: 1 } });
  });
  test("filtered values keep the object and add no key of an inner question", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a"), { type: "checkbox", name: "c", choices: [1, 2], valuePropertyName: "v" }])] });
    survey.data = { g: { a: 1, c: [{ v: 1 }] } };
    expect(survey.getFilteredValues()).toEqual({ g: { a: 1, c: [{ v: 1 }] } });
  });
  test("a trigger on the page change reads the object", () => {
    const survey = new SurveyModel({ pages: [{ elements: [group("g", [text("a")])] }, { elements: [text("b")] }],
      triggers: [{ type: "setvalue", expression: "{g.a} = 1", setToName: "b", setValue: "done" }] });
    byPanel(survey, "g", "a").value = 1;
    expect(survey.getValue("b")).toBe("done");
  });
  test("a binding names a question of its own group", () => {
    const survey = new SurveyModel({ elements: [text("count", { inputType: "number" }), group("g", [text("count", { inputType: "number" }),
      { type: "paneldynamic", name: "list", bindings: { panelCount: "count" }, templateElements: [text("x")] }])] });
    const list = byPanel(survey, "g", "list");
    byPanel(survey, "g", "count").value = 3;
    expect(list["panelCount"]).toBe(3);
    survey.setValue("count", 1);
    expect(list["panelCount"]).toBe(3);
    list["addPanel"]();
    expect(survey.data.g.count).toBe(4);
    expect(survey.data.count).toBe(1);
  });
});

describe("validation and navigation in a group", () => {
  test("checkErrorsMode onValueChanged validates the question that changed", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanged", elements: [group("g", [text("a", { validators: [{ type: "numeric", maxValue: 5 }] }), text("b", { validators: [{ type: "numeric", maxValue: 5 }] })])] });
    survey.data = { g: { b: 10 } };
    byPanel(survey, "g", "b").clearErrors();
    byPanel(survey, "g", "a").value = 10;
    expect([byPanel(survey, "g", "a").errors.length, byPanel(survey, "g", "b").errors.length]).toEqual([1, 0]);
  });
  test("checkErrorsMode onValueChanging doesn't store a wrong answer", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: [group("g", [text("a", { validators: [{ type: "numeric", maxValue: 5 }] }), text("b")])] });
    const log = logEvents(survey);
    byPanel(survey, "g", "a").value = 10;
    expect(survey.data).toEqual({});
    byPanel(survey, "g", "a").value = 3;
    expect(survey.data).toEqual({ g: { a: 3 } });
    expect(log.filter(s => s.startsWith("changed"))).toEqual(["changed g: a = {\"a\":3}"]);
  });
  test("checkErrorsMode onValueChanging: the stored answer typed again removes the error, also in a question that shares it", () => {
    const number = (name: string): any => text(name, { valueName: "v", validators: [{ type: "numeric", maxValue: 5 }] });
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: [group("g", [number("a"), number("b")])] });
    const [a, b] = survey.getAllQuestions();
    a.value = 3;
    a.value = 9;
    expect([a, b].map(q => [q.value, q.errors.length])).toEqual([[9, 1], [9, 1]]);
    a.value = 3;
    expect([a, b].map(q => [q.value, q.errors.length])).toEqual([[3, 0], [3, 0]]);
    expect(survey.data).toEqual({ g: { v: 3 } });
  });
  test("checkErrorsMode onValueChanging takes an assigned object", () => {
    const survey = new SurveyModel({ checkErrorsMode: "onValueChanging", elements: [group("g", [text("a"), text("b"), text("c")])] });
    survey.setValue("g", { a: 1, b: 2 });
    expect(survey.data).toEqual({ g: { a: 1, b: 2 } });
    expect(byPanel(survey, "g", "b").value).toBe(2);
  });
  test("a required question of a hidden or empty group", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a", { isRequired: true })])] });
    expect(survey.validate()).toBe(false);
    survey.getPanelByName("g").visible = false;
    expect(survey.validate()).toBe(true);
  });
  ["page", "singleElement"].forEach(mode => test("auto-advance: " + mode, () => {
    const json: any = { autoAdvanceEnabled: true, questionsOnPageMode: mode === "page" ? undefined : "questionPerPage",
      pages: [{ name: "p1", elements: [group("g", [{ type: "radiogroup", name: "a", choices: [1, 2] }])] }, { name: "p2", elements: [{ type: "radiogroup", name: "a", choices: [1, 2] }] }] };
    if (mode === "page") delete json.questionsOnPageMode;
    const survey = new SurveyModel(json);
    const q = byPanel(survey, "g", "a");
    expect(survey.tryGoNextPageAutomatic("g", q)).toBe(false);
    q.onMouseDown();
    q.value = 1;
    q.onMouseDown();
    expect(survey.tryGoNextPageAutomatic("g", q)).toBe(true);
  }));
  test("Enter advances from a question whose name another question outside the group has", () => {
    const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [{ elements: [text("a")] }, { elements: [group("g", [text("a")])] }, { elements: [text("z")] }] });
    survey.setValue("a", 1);
    survey.currentPageNo = 1;
    const q = byPanel(survey, "g", "a");
    expect(q.canAdvanceOnEnter()).toBe(true);
    const writers: Array<any> = [];
    survey.tryGoNextPageAutomatic = (_: string, writer?: Question): boolean => { writers.push(writer); return true; };
    q["requestAutoAdvance"]();
    expect(writers).toEqual([q]);
  });
});

describe("page modes with a page that is a group", () => {
  const pages = [{ name: "p1", dataScopeEnabled: true, elements: [text("a"), { type: "rating", name: "b", showCommentArea: true }] }, { name: "p2", dataScopeEnabled: true, valueName: "k", elements: [text("a", { isRequired: true })] }];
  const check = (survey: SurveyModel): void => {
    const [a1, b1, a2] = survey.getAllQuestions();
    a1.value = 1;
    a2.value = 2;
    b1.comment = "c";
    expect(survey.data).toEqual({ p1: { a: 1, "b-Comment": "c" }, k: { a: 2 } });
    survey.setValue("k", { a: 3 });
    expect(a2.value).toBe(3);
    survey.data = { p1: { b: 5 } };
    expect([a1.isEmpty(), b1.value, a2.isEmpty()]).toEqual([true, 5, true]);
  };
  test("single page", () => { check(new SurveyModel({ questionsOnPageMode: "singlePage", pages })); });
  test("single page and back at runtime", () => {
    const survey = new SurveyModel({ pages });
    survey.questionsOnPageMode = "singlePage";
    check(survey);
    survey.questionsOnPageMode = "standard";
    survey.clear();
    check(survey);
  });
  test("a question per page", () => { check(new SurveyModel({ questionsOnPageMode: "questionPerPage", pages })); });
  test("the start page", () => {
    const survey = new SurveyModel({ firstPageIsStartPage: true, pages });
    check(survey);
    survey.data = { p1: { a: 1 } };
    survey.start();
    expect(survey.state).toBe("running");
    expect(survey.data).toEqual({ p1: { a: 1 } });
  });
  test("the preview, and back to the survey", () => {
    const survey = new SurveyModel({ showPreviewBeforeComplete: true, pages });
    survey.data = { p1: { a: 1 }, k: { a: 2 } };
    survey.currentPageNo = 1;
    survey.showPreview();
    expect(survey.state).toBe("preview");
    expect(survey.getAllQuestions().map(q => q.value)).toEqual([1, undefined, 2]);
    survey.cancelPreview();
    check(survey);
    survey.setValue("k", { a: 2 });
    survey.showPreview();
    survey.completeLastPage();
    expect(survey.state).toBe("completed");
    expect(survey.data).toEqual({ p1: { b: 5 }, k: { a: 2 } });
  });
  test("a page that a callback removes while the data is assigned", () => {
    const survey = new SurveyModel({ pages: [{ elements: [text("x")] }, pages[0], pages[1]] });
    const page = survey.pages[1];
    const [x, a, b] = survey.getAllQuestions();
    x.valueChangedCallback = (): void => { if (survey.pages.indexOf(page) > -1) survey.removePage(page); };
    survey.data = { x: 1, p1: { a: 2, b: 3 }, a: "root", b: "root" };
    expect([a.data, a.value, b.value]).toEqual([null, 2, 3]);
  });
  test("a removed page that the single page still lists keeps its key", () => {
    const survey = new SurveyModel({ questionsOnPageMode: "singlePage", pages });
    survey.data = { p1: { a: 1 }, k: { a: 2 }, a: "root" };
    survey.removePage(survey.pages[1]);
    let data: any;
    survey.onServerValidateQuestions.add((_, options) => { data = options.data; options.complete(); });
    survey.tryComplete();
    expect(data).toEqual({ p1: { a: 1 }, k: { a: 2 } });
  });
  test("a removed group's answers stay in the data", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a")]), text("b")] });
    survey.data = { g: { a: 1 } };
    survey.getPanelByName("g").delete();
    survey.setValue("g", { a: 2 });
    expect(survey.data).toEqual({ g: { a: 2 } });
  });
});

describe("questions with a value of their own kind in a group", () => {
  test("a Dynamic Panel", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "paneldynamic", name: "list", templateElements: [text("x")] }]), text("x")] });
    const list: any = byPanel(survey, "g", "list");
    const log = logEvents(survey);
    list.addPanel();
    list.panels[0].getQuestionByName("x").value = 1;
    expect(survey.data).toEqual({ g: { list: [{ x: 1 }] } });
    expect(log[log.length - 1]).toBe("changed g: list = {\"list\":[{\"x\":1}]}");
    survey.setValue("g", { list: [{ x: 2 }, { x: 1 }] });
    expect(list.panels.map(p => p.getQuestionByName("x").value)).toEqual([2, 1]);
    list.removePanel(0);
    expect(survey.data).toEqual({ g: { list: [{ x: 1 }] } });
  });
  test("a Dynamic Panel's Changing event changes a record of an assigned group", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "paneldynamic", name: "list", templateElements: [text("x")] }])] });
    survey.data = { g: { list: [{ x: 1 }] } };
    const names: Array<string> = [];
    survey.onDynamicPanelValueChanging.add((_, o) => { names.push(o.name); o.value = o.value * 10; });
    survey.setValue("g", { list: [{ x: 2 }] });
    expect(survey.data).toEqual({ g: { list: [{ x: 20 }] } });
    expect(names).toEqual(["x"]);
  });
  test("a group in a Dynamic Panel is flat until records support it", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "list", panelCount: 1, templateElements: [group("g", [text("x")])] }] });
    (<any>survey.getQuestionByName("list")).panels[0].getQuestionByName("x").value = 1;
    expect(survey.data).toEqual({ list: [{ x: 1 }] });
  });
  test("a matrix with rows and totals", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "matrixdynamic", name: "m", rowCount: 2, columns: [{ name: "n", cellType: "text", inputType: "number", totalType: "sum" }] }])] });
    const matrix: any = byPanel(survey, "g", "m");
    const log = logEvents(survey);
    matrix.visibleRows[1].cells[0].value = 4;
    expect(log[log.length - 1]).toBe("changed g: m = {\"m\":[{},{\"n\":4}],\"m-total\":{\"n\":4}}");
    expect(survey.data.g.m).toEqual([{}, { n: 4 }]);
    survey.setValue("g", { m: [{ n: 1 }, { n: 2 }, { n: 3 }] });
    expect(matrix.visibleRows.length).toBe(3);
    expect(matrix.visibleTotalRow.cells[0].value).toBe(6);
  });
  test("a ranking completes a partial order", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "ranking", name: "r", choices: ["a", "b", "c"] }])] });
    survey.setValue("g", { r: ["c"] });
    expect(byPanel(survey, "g", "r").value).toEqual(["c", "a", "b"]);
    expect(survey.data).toEqual({ g: { r: ["c", "a", "b"] } });
  });
  test("a multiple text", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "multipletext", name: "t", items: [{ name: "i1" }, { name: "i2" }] }])] });
    const question: any = byPanel(survey, "g", "t");
    question.items[1].value = "v";
    expect(survey.data).toEqual({ g: { t: { i2: "v" } } });
    survey.setValue("g", { t: { i1: "w" } });
    expect([question.items[0].value, question.items[1].isEmpty()]).toEqual(["w", true]);
  });
  test("a file question", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "file", name: "f", storeDataAsText: false, allowMultiple: true }])] });
    const names: Array<string> = [];
    survey.onUploadFiles.add((_, o) => { names.push(o.name); o.callback(o.files.map((file: any) => ({ file, content: "c-" + file.name }))); });
    (<any>byPanel(survey, "g", "f")).loadFiles([<any>{ name: "1.txt", type: "text/plain" }]);
    expect(names).toEqual(["f"]);
    expect(survey.data).toEqual({ g: { f: [{ content: "c-1.txt", name: "1.txt", type: "text/plain" }] } });
  });
  test("a checkbox with an other text", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "checkbox", name: "c", choices: [1, 2], showOtherItem: true }]), { type: "checkbox", name: "c", choices: [1], showOtherItem: true }] });
    const question: any = byPanel(survey, "g", "c");
    question.value = [1, "other"];
    question.otherValue = "text";
    expect(survey.data).toEqual({ g: { c: [1, "other"], "c-Comment": "text" } });
    survey.data = { g: { c: [2, "own"] } };
    expect([question.value, question.otherValue]).toEqual([[2, "other"], "own"]);
  });
  test("a component keeps its value under its key", () => {
    ComponentCollection.Instance.add(<any>{ name: "groupedaddress", elementsJSON: [text("city"), text("zip")] });
    try {
      const survey = new SurveyModel({ elements: [group("g", [{ type: "groupedaddress", name: "ad" }]), { type: "groupedaddress", name: "ad" }] });
      const question: any = byPanel(survey, "g", "ad");
      question.contentPanel.getQuestionByName("city").value = "Oslo";
      expect(survey.data).toEqual({ g: { ad: { city: "Oslo" } } });
      survey.setValue("g", { ad: { zip: "1" } });
      expect(question.contentPanel.getQuestionByName("zip").value).toBe("1");
    } finally {
      ComponentCollection.Instance.remove("groupedaddress");
    }
  });
  test("a group in a component is flat until components support it", () => {
    ComponentCollection.Instance.add(<any>{ name: "groupincomponent", elementsJSON: [group("g", [text("a")])] });
    try {
      const survey = new SurveyModel({ elements: [{ type: "groupincomponent", name: "c" }] });
      (<any>survey.getQuestionByName("c")).contentPanel.getQuestionByName("a").value = 1;
      expect(survey.data).toEqual({ c: { a: 1 } });
    } finally {
      ComponentCollection.Instance.remove("groupincomponent");
    }
  });
  test("a repeated rating advances for its own question", () => {
    const rating = (): any => ({ type: "rating", name: "r" });
    const survey = new SurveyModel({ autoAdvanceEnabled: true, pages: [{ elements: [rating()] }, { elements: [group("g", [rating()])] }, { elements: [text("z")] }] });
    survey.data = { r: 1, g: { r: 2 } };
    survey.currentPageNo = 1;
    const writers: Array<any> = [];
    const next = survey.tryGoNextPageAutomatic;
    survey.tryGoNextPageAutomatic = (name: string, writer?: Question): boolean => { writers.push(writer); return next.call(survey, name, writer); };
    const question: any = byPanel(survey, "g", "r");
    question.commitRatingValue(2);
    expect(writers).toEqual([question]);
  });
  test("comments and display values of a group's panel are its own", () => {
    const survey = new SurveyModel({ elements: [address("g"), select("city")] });
    survey.data = { g: { city: "Oslo", "city-Comment": "own" }, city: "Rome", "city-Comment": "root" };
    const panel = <PanelModel>survey.getPanelByName("g");
    expect(panel.getComments()).toEqual({ city: "own" });
    expect(panel.getValue()).toEqual({ city: "Oslo", "city-Comment": "own" });
    expect(panel.getDisplayValue(false)).toEqual({ city: "Oslo" });
  });
  describe("questions inside a choice", () => {
    const parent = { type: "radiogroup", name: "s", choices: [{ value: 1, elements: [select("inner", { choices: ["x", "y", "z"] })] }, 2] };
    const inner = (survey: SurveyModel): Question => byPanel(survey, "g", "s")["choices"][0].panel.getQuestionByName("inner");
    test("belong to the group", () => {
      const survey = new SurveyModel({ elements: [group("g", [parent]), text("inner")] });
      byPanel(survey, "g", "s").value = 1;
      inner(survey).value = "x";
      expect(survey.data).toEqual({ g: { s: 1, inner: "x" } });
      expect(survey.getQuestionByName("inner").parent).toBe(survey.pages[0]);
      survey.setValue("g", { s: 1, inner: "y", "inner-Comment": "c" });
      expect([inner(survey).value, inner(survey).comment]).toEqual(["y", "c"]);
      survey.data = { g: { s: 1, inner: "z" } };
      expect(inner(survey).value).toBe("z");
    });
    test("follow their question when the panel starts and stops grouping", () => {
      const survey = new SurveyModel({ elements: [group("g", [parent], { dataScopeEnabled: false })] });
      expect(survey.getQuestionByName("inner")).toBeTruthy();
      const panel = <PanelModel>survey.getPanelByName("g");
      panel.dataScopeEnabled = true;
      inner(survey).value = "x";
      expect(survey.data).toEqual({ g: { inner: "x" } });
      expect(survey.getQuestionByName("inner")).toBeFalsy();
      panel.dataScopeEnabled = false;
      inner(survey).value = "y";
      expect(survey.data).toEqual({ g: { inner: "x" }, inner: "y" });
      expect(survey.getQuestionByName("inner")).toBeTruthy();
    });
    test("a choice that code adds as an ItemValue has no panel to link", () => {
      const question: any = Serializer.createClass("radiogroup");
      question.name = "s";
      question.choices.push(new ItemValue(1));
      const survey = new SurveyModel({ elements: [group("g", [text("a")])] });
      survey.pages[0].addElement(question);
      expect(survey.getQuestionByName("s")).toBe(question);
      (<PanelModel>survey.getPanelByName("g")).addElement(question);
      question.value = 1;
      expect(survey.data).toEqual({ g: { s: 1 } });
    });
    test("choices added later join the group", () => {
      const survey = new SurveyModel({ elements: [group("g", [{ type: "radiogroup", name: "s", choices: [2] }])] });
      byPanel(survey, "g", "s")["choices"][0].panel.addNewQuestion("text", "inner");
      inner(survey).value = "x";
      expect(survey.data).toEqual({ g: { inner: "x" } });
      survey.setValue("g", { inner: "y" });
      expect(inner(survey).value).toBe("y");
      expect(survey.getQuestionByName("inner")).toBeFalsy();
    });
  });
  describe("groups and components with choice panels", () => {
    const choicePanel = (q: Question): PanelModel => q["choices"][0].panel;
    test("a group inside a choice keeps its answers in its own object", () => {
      const json = (elements: Array<any>): any => ({ type: "radiogroup", name: "s", choices: [{ value: 1, elements }, 2] });
      const survey = new SurveyModel({ elements: [json([group("g", [text("a")]), text("b")]), text("a")] });
      const [s, rootA] = [survey.getQuestionByName("s"), survey.pages[0].elements[1]];
      const [inner, b] = [<Question>(<any>choicePanel(s).elements[0]).elements[0], survey.getQuestionByName("b")];
      s.value = 1;
      inner.value = "x";
      b.value = "y";
      expect(survey.data).toEqual({ s: 1, g: { a: "x" }, b: "y" });
      expect(survey.getQuestionByName("a")).toBe(rootA);
      survey.data = { s: 1, g: { a: "z" }, a: "root", b: "w" };
      expect([inner.value, (<any>rootA).value, b.value]).toEqual(["z", "root", "w"]);
      survey.setValue("g", { a: "v" });
      expect(inner.value).toBe("v");
      survey.setValue("s", 2);
      expect([inner.value, survey.data.g]).toEqual(["v", { a: "v" }]);
      survey.data = { s: 1, a: "root" };
      expect(inner.isEmpty()).toBe(true);
    });
    test("a group inside a choice of a question that is added to the survey", () => {
      const question = <Question>Serializer.createClass("radiogroup");
      question.fromJSON({ name: "s", choices: [{ value: 1, elements: [group("g", [text("a"), text("b")])] }] });
      const survey = new SurveyModel({ elements: [text("a")] });
      survey.data = { s: 1, a: "root", g: { b: "own" } };
      survey.pages[0].addElement(question);
      const [a, b] = (<any>choicePanel(question).elements[0]).elements;
      expect([a.value, b.value]).toEqual([undefined, "own"]);
      a.value = "x";
      expect(survey.data).toEqual({ s: 1, a: "root", g: { a: "x", b: "own" } });
    });
    test("a group inside a choice of a question in a group", () => {
      const survey = new SurveyModel({ elements: [group("o", [{ type: "radiogroup", name: "s", choices: [{ value: 1, elements: [group("g", [text("a")])] }] }, text("a")])] });
      const inner = <Question>(<any>choicePanel(byPanel(survey, "o", "s")).elements[0]).elements[0];
      const own = byPanel(survey, "o", "a");
      inner.value = "x";
      own.value = "y";
      expect(survey.data).toEqual({ o: { g: { a: "x" }, a: "y" } });
      survey.data = { o: { s: 1, g: { a: "z" }, a: "w" } };
      expect([inner.value, own.value]).toEqual(["z", "w"]);
      survey.setValue("o", { s: 1, g: { a: "u" }, a: "w" });
      expect([inner.value, own.value]).toEqual(["u", "w"]);
    });
    test("a question of a choice is found once by its value name", () => {
      const survey = new SurveyModel({ elements: [group("g", [{ type: "radiogroup", name: "s", choices: [{ value: 1, elements: [text("a")] }] }])] });
      const panel = <PanelModel>survey.getPanelByName("g");
      const a = choicePanel(byPanel(survey, "g", "s")).getQuestionByName("a");
      expect(panel.getQuestionsByValueName("a")).toEqual([a]);
      expect(panel.answerGroup.getQuestionsByValueName("a")).toEqual([a]);
      expect(survey.pages[0].getQuestionsByValueName("a")).toEqual([]);
    });
    test("a single-question component whose choices have questions stores them in the group", () => {
      ComponentCollection.Instance.add(<any>{ name: "groupedchoice", questionJSON: { type: "radiogroup", choices: [{ value: 1, elements: [text("inner")] }, 2] } });
      try {
        const survey = new SurveyModel({ elements: [group("g", [{ type: "groupedchoice", name: "c" }], { dataScopeEnabled: false })] });
        const wrapper: any = survey.getQuestionByName("c");
        const inner = choicePanel(wrapper.contentQuestion).getQuestionByName("inner");
        const panel = <PanelModel>survey.getPanelByName("g");
        wrapper.value = 1;
        inner.value = "x";
        expect(survey.data).toEqual({ c: 1, inner: "x" });
        panel.dataScopeEnabled = true;
        survey.data = {};
        wrapper.value = 1;
        inner.value = "y";
        expect(survey.data).toEqual({ g: { c: 1, inner: "y" } });
        panel.dataScopeEnabled = false;
        inner.value = "v";
        expect(survey.data).toEqual({ g: { c: 1, inner: "y" }, inner: "v" });
      } finally {
        ComponentCollection.Instance.remove("groupedchoice");
      }
    });
  });
  test("choices carried forward: the group's own source goes before the survey's one", () => {
    const src = (choices: Array<any>): any => ({ type: "checkbox", name: "src", choices });
    const survey = new SurveyModel({ elements: [src(["a"]), text("n"), group("g", [src(["b"]), { type: "checkbox", name: "t", choicesFromQuestion: "src" }]), group("h", [{ type: "checkbox", name: "t", choicesFromQuestion: "src" }])] });
    expect((<any>byPanel(survey, "g", "t")).visibleChoices.map(c => c.value)).toEqual(["b"]);
    expect((<any>byPanel(survey, "h", "t")).visibleChoices.map(c => c.value)).toEqual(["a"]);
  });
  test("assigning a group again keeps the answers of a carry-forward question", () => {
    const survey = new SurveyModel({ elements: [group("g", [{ type: "checkbox", name: "src", choices: ["a", "b"] },
      { type: "ranking", name: "r", choicesFromQuestion: "src", choicesFromQuestionMode: "selected" }])] });
    survey.setValue("g", { src: ["a"], r: ["a"] });
    survey.setValue("g", { src: ["a", "b"], r: ["b", "a"] });
    expect(survey.data).toEqual({ g: { src: ["a", "b"], r: ["b", "a"] } });
  });
});

describe("a handler writes another question of the group", () => {
  // The same steps in a flat survey and in a group: the answers have to agree
  const compare = (elements: Array<any>, act: (survey: SurveyModel, q: (name: string) => Question) => void, json?: any): void => {
    const [flat, grouped] = [false, true].map(dataScopeEnabled => {
      const survey = new SurveyModel(Object.assign({ elements: [text("outer"), group("g", elements, { dataScopeEnabled })] }, json));
      const q = (name: string): Question => survey.getAllQuestions().filter(q => q.name === name)[0];
      act(survey, q);
      const { outer, ...data } = survey.data;
      return { outer, data: dataScopeEnabled ? data.g : data, shown: elements.map(el => [q(el.name).value, q(el.name).comment]) };
    });
    expect(grouped).toEqual(flat);
  };
  const once = (event: "onValueChanging" | "onValueChanged", survey: SurveyModel, name: string, func: (options: any) => void): void => {
    let isDone = false;
    survey[event].add((_: any, o: any) => { if (!isDone && o.question?.name === name) { isDone = true; func(o); } });
  };
  (<Array<"onValueChanging" | "onValueChanged">>["onValueChanging", "onValueChanged"]).forEach(event => {
    test(event + ": a sibling gets an answer", () => {
      compare([text("a"), text("b")], (survey, q) => { once(event, survey, "a", () => { q("b").value = "h"; }); q("a").value = 1; });
    });
    test(event + ": a sibling is cleared", () => {
      compare([text("a"), text("b")], (survey, q) => { q("b").value = "old"; once(event, survey, "a", () => { q("b").clearValue(); }); q("a").value = 1; });
    });
    test(event + ": a sibling gets a comment", () => {
      compare([text("a"), select("city")], (survey, q) => { once(event, survey, "a", () => { q("city").comment = "h"; }); q("a").value = 1; });
    });
    test(event + ": a comment is written, a sibling gets an answer", () => {
      compare([select("city"), text("b")], (survey, q) => { once(event, survey, "city", () => { q("b").value = "h"; }); q("city").comment = "c"; });
    });
    test(event + ": a question outside the group feeds an expression inside it", () => {
      compare([text("a"), text("b", { setValueExpression: "{outer} + 1" })], (survey, q) => { once(event, survey, "a", () => { survey.setValue("outer", 5); }); q("a").value = 1; });
    });
    test(event + ": checkErrorsMode onValueChanging", () => {
      compare([text("a"), text("b")], (survey, q) => { once(event, survey, "a", () => { q("b").value = "h"; }); q("a").value = 1; }, { checkErrorsMode: "onValueChanging" });
    });
  });
  test("onValidateQuestion: a sibling gets an answer before the value is stored", () => {
    compare([text("a"), text("b")], (survey, q) => {
      survey.onValidateQuestion.add((_, o) => { if (o.name === "a" && q("b").isEmpty()) q("b").value = "h"; });
      q("a").value = 1;
    }, { checkErrorsMode: "onValueChanging" });
  });
  test("a hidden question gets its default when the handler shows it by a question outside the group", () => {
    compare([text("a"), text("b", { visibleIf: "{outer} = 5", defaultValueExpression: "{outer} + 1" })], (survey, q) => {
      once("onValueChanging", survey, "a", () => { survey.setValue("outer", 5); }); q("a").value = 1;
    });
  });
  test("the handler replaces the value too", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a"), text("b"), text("c")])] });
    const [a, b, c] = survey.getAllQuestions();
    once("onValueChanging", survey, "a", o => { b.value = "B"; o.value = { a: "A", c: "C" }; });
    a.value = 1;
    expect(survey.data).toEqual({ g: { a: "A", b: "B", c: "C" } });
    expect([a.value, b.value, c.value]).toEqual(["A", "B", "C"]);
  });
  test("the handler clears the whole group, and the write clears the last answer", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a"), text("b")])] });
    survey.data = { g: { a: 1, b: 2 } };
    const [a, b] = survey.getAllQuestions();
    once("onValueChanging", survey, "a", () => { b.clearValue(); });
    a.clearValue();
    expect(survey.data).toEqual({});
  });
  ["onNextPage", "onValueChanging"].forEach(checkErrorsMode => [true, false].forEach(nested => {
    test("the last answer is cleared, a sibling with an empty value gets an answer: " + checkErrorsMode + (nested ? ", in a group in a group" : ""), () => {
      const inner = group("g", [text("a"), text("b")]);
      const wrap = (g: any): any => nested ? { o: { g } } : { g };
      const survey = new SurveyModel({ checkErrorsMode, elements: nested ? [group("o", [inner])] : [inner] });
      survey.data = wrap({ a: 1, b: [] });
      const [a, b] = survey.getAllQuestions();
      once("onValueChanging", survey, "a", () => { b.value = "B"; });
      a.clearValue();
      expect(survey.data).toStrictEqual(wrap({ b: "B" }));
      expect([a.isEmpty(), b.value]).toEqual([true, "B"]);
    });
  }));
  [false, true].forEach(keepEmptyValues => test("a cleared answer leaves no key and no empty object" + (keepEmptyValues ? ", keepEmptyValues" : ""), () => {
    const survey = new SurveyModel({ elements: [group("o", [text("z"), group("g", [text("a"), text("b")])])] }, { runtimeSettings: { keepEmptyValues } } as any);
    const [z, a, b] = survey.getAllQuestions();
    const clearWith = (data: any, handler: () => void): any => {
      survey.data = data;
      once("onValueChanging", survey, "a", handler);
      a.clearValue();
      return survey.data;
    };
    expect(clearWith({ o: { g: { a: 1 } } }, () => { b.value = "B"; })).toStrictEqual({ o: { g: { b: "B" } } });
    expect(clearWith({ o: { z: 3, g: { a: 1, b: 2 } } }, () => { b.clearValue(); })).toStrictEqual({ o: { z: 3 } });
    expect(clearWith({ o: { z: 3, g: { a: 1, b: [] } } }, () => { z.value = 4; })).toStrictEqual({ o: { z: 4 } });
    expect(clearWith({ o: { z: 3, g: { a: 1, b: 2 } } }, () => { b.clearValue(); z.clearValue(); })).toStrictEqual({});
  }));
  test("the handler removes the page of the question that writes", () => {
    const survey = new SurveyModel({ pages: [{ name: "p1", elements: [text("z")] }, { name: "g", dataScopeEnabled: true, elements: [text("a"), text("b")] }] });
    const [, a, b] = survey.getAllQuestions();
    once("onValueChanging", survey, "a", () => { b.value = "B"; survey.removePage(survey.pages[1]); });
    a.value = 1;
    expect(survey.data).toEqual({ g: { a: 1, b: "B" } });
  });
  test("a write of the whole object by code replaces what the handler wrote", () => {
    const survey = new SurveyModel({ elements: [group("g", [text("a"), text("b")])] });
    const b = survey.getAllQuestions()[1];
    let isDone = false;
    survey.onValueChanging.add(() => { if (!isDone) { isDone = true; b.value = "B"; } });
    survey.setValue("g", { a: 1 });
    expect(survey.data).toEqual({ g: { a: 1 } });
    expect(b.isEmpty()).toBe(true);
  });
  test("groups in a group", () => {
    const survey = new SurveyModel({ elements: [group("o", [text("a"), group("g", [text("b"), text("c")])])] });
    const [a, b, c] = survey.getAllQuestions();
    once("onValueChanging", survey, "b", () => { a.value = "A"; c.value = "C"; });
    b.value = "B";
    expect(survey.data).toEqual({ o: { a: "A", g: { b: "B", c: "C" } } });
    expect([a.value, b.value, c.value]).toEqual(["A", "B", "C"]);
  });
});

describe("odd states of a group", () => {
  test("a page of a removed page's questions gives its value and comments", () => {
    [false, true].forEach(dataScopeEnabled => {
      const survey = new SurveyModel({ questionsOnPageMode: "singlePage", pages: [{ name: "p1", dataScopeEnabled, elements: [text("a")] }, { name: "p2", elements: [text("b")] }] });
      survey.getAllQuestions()[0].value = 1;
      survey.removePage(survey.pages[0]);
      expect(survey.currentPage.getValue()).toEqual({ a: 1 });
      expect(survey.currentPage.getComments()).toEqual({});
    });
  });
  test("a hidden question doesn't clear an answer shown in an inner group on the same path", () => {
    const outer = (n: number, extra: any): any => group("o" + n, [group("a" + n, [text("x", extra)], { valueName: "a" })], { valueName: "o" });
    const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [text("t"), outer(1, { visibleIf: "{t} != 1" }), outer(2, {})] });
    survey.data = { o: { a: { x: 5 } } };
    survey.setValue("t", 1);
    expect(survey.data).toEqual({ o: { a: { x: 5 } }, t: 1 });
    const xs = survey.getAllQuestions().slice(1);
    expect(xs.map(q => q["isAutoAdvanceOwner"])).toEqual([true, false]);
    xs[1].value = 6;
    expect(xs[0].value).toBe(6);
  });
  test("the event of a question that is being added doesn't name a question outside the group", () => {
    const survey = new SurveyModel({ elements: [text("city")] });
    const log: Array<any> = [];
    [survey.onValueChanging, survey.onValueChanged].forEach((event: any) => event.add((_: any, o: any) => { log.push(o.question); }));
    const panel = <PanelModel>Serializer.createClass("panel");
    panel.fromJSON({ name: "g", dataScopeEnabled: true, elements: [text("city", { defaultValue: "Oslo" })] });
    survey.pages[0].addElement(panel);
    expect(survey.data).toEqual({ g: { city: "Oslo" } });
    expect(log.length).toBeGreaterThan(0);
    expect(log).not.toContain(survey.getQuestionByName("city"));
  });
  test("a stored value that isn't an object is replaced by the first answer", () => {
    ["abc", ["x", "y"], 5].forEach(g => {
      const survey = new SurveyModel({ elements: [group("g", [text("b")])] });
      survey.data = { g };
      byPanel(survey, "g", "b").value = 1;
      expect(survey.data).toEqual({ g: { b: 1 } });
    });
  });
});

describe("hidden groups", () => {
  const json = (mode: string): any => ({ clearInvisibleValues: mode, elements: [text("t"), group("g", [text("a"), text("b", { visibleIf: "{t} != 2" })], { visibleIf: "{t} != 1" }), text("a")] });
  const run = (mode: string, value: number, complete: boolean): any => {
    const survey = new SurveyModel(json(mode));
    survey.data = { t: 0, g: { a: 1, b: 2 }, a: 3 };
    survey.setValue("t", value);
    if (complete) survey.completeLastPage();
    return survey.data;
  };
  test("none", () => {
    expect(run("none", 1, true)).toEqual({ t: 1, g: { a: 1, b: 2 }, a: 3 });
  });
  test("onComplete", () => {
    expect(run("onComplete", 1, false)).toEqual({ t: 1, g: { a: 1, b: 2 }, a: 3 });
    expect(run("onComplete", 1, true)).toEqual({ t: 1, a: 3 });
    expect(run("onComplete", 2, true)).toEqual({ t: 2, g: { a: 1 }, a: 3 });
  });
  test("onHidden", () => {
    expect(run("onHidden", 2, false)).toEqual({ t: 2, g: { a: 1 }, a: 3 });
  });
  test("onHiddenContainer", () => {
    expect(run("onHiddenContainer", 1, false)).toEqual({ t: 1, a: 3 });
  });
});

// The survey keeps a Date it is given. The object of a group must not go through JSON on a write.
describe("a Date in a group", () => {
  const create = (): SurveyModel => new SurveyModel({ elements: [text("a"), group("g", [text("a"), text("b")])] });
  const date = new Date(2020, 1, 2);
  test("stays a Date when its question writes it, as outside of a group", () => {
    const survey = create();
    survey.getQuestionByName("a").value = date;
    byPanel(survey, "g", "a").value = date;
    expect(survey.data).toEqual({ a: date, g: { a: date } });
    expect(byPanel(survey, "g", "a").value).toEqual(date);
  });
  test("stays a Date when another question of the group changes", () => {
    const survey = create();
    survey.data = { g: { a: date } };
    byPanel(survey, "g", "b").value = 1;
    expect(survey.data).toEqual({ g: { a: date, b: 1 } });
    expect(byPanel(survey, "g", "a").value).toEqual(date);
  });
  test("stays a Date in a group inside a group", () => {
    const survey = new SurveyModel({ elements: [group("o", [group("g", [text("a"), text("b")]), text("c")])] });
    byPanel(survey, "g", "a").value = date;
    byPanel(survey, "g", "b").value = 1;
    byPanel(survey, "o", "c").value = 2;
    expect(survey.data).toEqual({ o: { g: { a: date, b: 1 }, c: 2 } });
  });
  test("stays a Date in the events and in getValue, and its question isn't notified of another's change", () => {
    const survey = create();
    survey.data = { g: { a: date } };
    const values: Array<any> = [];
    survey.onValueChanging.add((_, o) => { values.push(o.oldValue, o.value); });
    survey.onValueChanged.add((_, o) => { values.push(o.value); });
    let notified = 0;
    const question = byPanel(survey, "g", "a");
    question.onSurveyValueChanged = () => { notified++; };
    byPanel(survey, "g", "b").value = 1;
    expect(values).toEqual([{ a: date }, { a: date, b: 1 }, { a: date, b: 1 }]);
    expect(survey.getValue("g")).toEqual({ a: date, b: 1 });
    expect(notified).toBe(0);
  });
  test("getValue gives a copy", () => {
    const survey = create();
    survey.data = { g: { a: { x: [1] } } };
    survey.getValue("g").a.x.push(2);
    expect(survey.data).toEqual({ g: { a: { x: [1] } } });
  });
});

describe("the properties", () => {
  test("are written to JSON and hidden in the property grid", () => {
    const json = { pages: [{ name: "p", dataScopeEnabled: true, elements: [group("g", [text("a")], { valueName: "k" })] }] };
    expect(new SurveyModel(json).toJSON()).toEqual(json);
    ["panel", "page"].forEach(type => ["dataScopeEnabled", "valueName"].forEach(name => {
      expect(Serializer.findProperty(type, name).visible, type + "." + name).toBe(false);
    }));
  });
  test("a valueName an application registered on panels keeps its data flat", () => {
    Serializer.addProperty("panel", { name: "valueName", default: "d" });
    try {
      const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", valueName: "v", elements: [text("a")] }] });
      survey.getQuestionByName("a").value = 1;
      expect(survey.data).toEqual({ a: 1 });
      expect(survey.getPanelByName("p")["valueName"]).toBe("v");
    } finally {
      Serializer.removeProperty("panel", "valueName");
    }
    expect(Serializer.findProperty("panel", "valueName").visible).toBe(false);
  });
});
