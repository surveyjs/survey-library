import { describe, expect, test, afterEach } from "vitest";
import "../../src/question_checkbox";
import "../../src/question_radiogroup";
import "../../src/question_ranking";
import { SurveyModel } from "../../src/survey";
import { QuestionTextModel } from "../../src/question_text";
import { Question } from "../../src/question";
import { ComponentCollection } from "../../src/question_custom";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { ContainerName, IContainer, containerNames, recordNames, fixedNames, titles, prefixes, createContainer, clearContainers, logEvents, plain, toColumn } from "./container-kit";

// The survey, a record and a composite push a stored value and its comment into a question by one function. The reference
// is the survey: the same questions given the same data hold the same values and comments in every container.

const all = containerNames.concat(fixedNames);
const choice = (type: string, extra?: any): any => Object.assign({ type, name: "q", choices: ["a", "b"], showOtherItem: true }, extra);
const text = (name: string, extra?: any): any => Object.assign({ type: "text", name }, extra);
// Name, value, comment, "Other" is selected
const stateOf = (c: IContainer, names: Array<string>): Array<any> => names.map(name => {
  const q = c.q(name);
  return [name, q.isEmpty() ? undefined : plain(q.value), q.comment || "", !!q.isOtherSelected];
});
const ways: Array<{ title: string, push: (c: IContainer, val: any) => void }> = [
  { title: "the container's value", push: (c, val) => { c.setValue(plain(val)); } },
  { title: "survey.data", push: (c, val) => { c.survey.data = plain(c.wrap(val)); } }
];
type Way = typeof ways[0];
const pushAll = (name: ContainerName, inner: Array<any>, steps: Array<any>, way: Way, options?: any): IContainer => {
  const c = createContainer(name, plain(inner), options);
  inner.forEach(el => c.q(el.name));
  steps.forEach(val => way.push(c, val));
  return c;
};
// choicesFromQuestion names a question of the same container
const linked = (name: ContainerName, inner: Array<any>): Array<any> => inner.map(el => !el.choicesFromQuestion ? el :
  Object.assign({}, el, { choicesFromQuestion: (name === "composite" ? "" : prefixes[name]) + el.choicesFromQuestion }));

afterEach(() => { clearContainers(); });

describe("A pushed value and its comment reach a question as in the survey", () => {
  const other = { q: "other", "q-Comment": "x" };
  const checked = { q: ["other"], "q-Comment": "x" };
  // derived: the comment the question makes from the value
  const cases: Array<{ title: string, inner: Array<any>, steps: Array<any>, expected: any, derived?: string }> = [
    { title: "a dropdown keeps the text of a value that is not a choice when another field changes", inner: [choice("dropdown"), text("t")],
      steps: [{ q: "zz", t: 1 }, { q: "zz", t: 2 }], expected: [["q", "other", "zz", true], ["t", 2, "", false]], derived: "zz" },
    { title: "a dropdown takes another text", inner: [choice("dropdown")], steps: [{ q: "zz" }, { q: "yy" }], expected: [["q", "other", "yy", true]], derived: "yy" },
    { title: "a dropdown's text wins over a stored comment", inner: [choice("dropdown")], steps: [{ q: "a" }, { q: "zz", "q-Comment": "x" }], expected: [["q", "other", "zz", true]], derived: "zz" },
    { title: "a dropdown, Other to a choice", inner: [choice("dropdown")], steps: [other, { q: "a" }], expected: [["q", "a", "", false]] },
    { title: "a dropdown, Other to a choice with a stored comment", inner: [choice("dropdown")], steps: [other, { q: "a", "q-Comment": "y" }], expected: [["q", "a", "y", false]] },
    { title: "a dropdown, a choice to another one with a stored comment", inner: [choice("dropdown")], steps: [{ q: "b" }, { q: "a", "q-Comment": "y" }], expected: [["q", "a", "y", false]] },
    { title: "a dropdown, a choice to Other", inner: [choice("dropdown")], steps: [{ q: "a" }, other], expected: [["q", "other", "x", true]] },
    { title: "a dropdown, a choice to Other without a comment", inner: [choice("dropdown")], steps: [{ q: "a" }, { q: "other" }], expected: [["q", "other", "", true]] },
    { title: "a dropdown, another comment of Other", inner: [choice("dropdown")], steps: [other, { q: "other", "q-Comment": "y" }], expected: [["q", "other", "y", true]] },
    { title: "a checkbox, a choice to a value that is not a choice", inner: [choice("checkbox")], steps: [{ q: ["a"] }, { q: ["a", "zz"] }], expected: [["q", ["a", "other"], "zz", true]], derived: "zz" },
    { title: "a checkbox, Other to a choice", inner: [choice("checkbox")], steps: [checked, { q: ["a"] }], expected: [["q", ["a"], "", false]] },
    { title: "a checkbox, a choice to Other", inner: [choice("checkbox")], steps: [{ q: ["a"] }, checked], expected: [["q", ["other"], "x", true]] },
    { title: "a checkbox, a choice with a stored comment", inner: [choice("checkbox")], steps: [{ q: ["b"] }, { q: ["a"], "q-Comment": "y" }], expected: [["q", ["a"], "y", false]] },
    { title: "a comment area", inner: [choice("dropdown", { showOtherItem: false, showCommentArea: true })], steps: [{ q: "a", "q-Comment": "x" }, { q: "b" }], expected: [["q", "b", "", false]] },
    { title: "a comment that is not shown stays in the data", inner: [text("q")], steps: [{ q: 1 }, { q: 2, "q-Comment": "x" }], expected: [["q", 2, "", false]] }
  ];
  all.forEach(name => cases.forEach(item => ways.forEach(way => {
    test(`${titles[name]}: ${item.title}, by ${way.title}`, () => {
      const c = pushAll(name, item.inner, item.steps, way);
      expect(stateOf(c, item.inner.map(el => el.name)), "the questions").toStrictEqual(item.expected);
      // A composite doesn't store the comment its question makes from the value
      const derived = !!item.derived && name !== "composite" ? { "q-Comment": item.derived } : {};
      expect(c.stored(), "the data").toStrictEqual(Object.assign({}, item.steps[item.steps.length - 1], derived));
    });
  })));
  all.forEach(name => {
    test(`${titles[name]}: a value that is not a choice passes the validation after another field changes`, () => {
      const c = pushAll(name, [choice("dropdown"), text("t")], [{ q: "zz", t: 1 }, { q: "zz", t: 2 }], ways[0]);
      expect(c.survey.validate()).toBe(true);
    });
    test(`${titles[name]}: a text typed for Other over the one made from the value stays`, () => {
      const c = pushAll(name, [choice("dropdown")], [{ q: "zz" }], ways[0]);
      c.q("q").comment = "typed";
      expect(stateOf(c, ["q"])).toStrictEqual([["q", "other", "typed", true]]);
      expect(c.stored()).toStrictEqual({ q: "zz", "q-Comment": "typed" });
    });
    test(`${titles[name]}: a comment typed next to a checkbox leaves its value as it is`, () => {
      const c = pushAll(name, [choice("checkbox", { showCommentArea: true })], [{ q: ["a"] }], ways[0]);
      c.q("q").value = ["a", "zz"];
      c.q("q").comment = "typed";
      expect(c.q("q").value).toStrictEqual(["a", "zz"]);
      expect(c.q("q").comment).toBe("typed");
    });
  });
  test("a composite's value set from code keeps the text a checkbox shows as Other", () => {
    const c = createContainer("composite", [choice("checkbox")]);
    c.owner.value = { q: ["a", "zz"] };
    expect(stateOf(c, ["q"])).toStrictEqual([["q", ["a", "other"], "zz", true]]);
    expect(c.stored()).toStrictEqual({ q: ["a", "zz"] });
  });
  test("a comment typed in a composite reaches the other questions on the value name", () => {
    const c = createContainer("composite", [choice("dropdown", { name: "q1", valueName: "q" }), choice("dropdown", { name: "q2", valueName: "q" })]);
    c.q("q1").value = "other";
    c.q("q1").comment = "typed";
    expect(stateOf(c, ["q1", "q2"])).toStrictEqual([["q1", "other", "typed", true], ["q2", "other", "typed", true]]);
  });
  test("the survey: a single write of the value keeps the comment the data holds", () => {
    const survey = new SurveyModel({ elements: [choice("dropdown")] });
    survey.data = { q: "other", "q-Comment": "x" };
    survey.setValue("q", "a");
    expect(survey.getQuestionByName("q").comment).toBe("x");
    expect(survey.data).toStrictEqual({ q: "a", "q-Comment": "x" });
  });
  // The survey stores the value its question changed, and the text as the comment
  all.filter(name => name !== "survey").forEach(name => {
    test(`${titles[name]}: the other questions on the value name take a copy of the value`, () => {
      const c = createContainer(name, [choice("checkbox", { name: "q1", valueName: "q", showOtherItem: false }), choice("checkbox", { name: "q2", valueName: "q" })]);
      c.q("q2");
      c.q("q1").value = ["a", "zz"];
      expect(c.q("q2").value, "Other is selected").toStrictEqual(["a", "other"]);
      expect(c.q("q1").value, "the question that wrote").toStrictEqual(["a", "zz"]);
      expect(c.stored().q, "the text is not lost").toStrictEqual(["a", "zz"]);
    });
  });
});

describe("A pushed answer of a question with choicesFromQuestion", () => {
  const source = { type: "checkbox", name: "c", choices: ["a", "b", "d", "e"] };
  const dependent = (type: string): any => ({ type, name: "r", choicesFromQuestion: "c", choicesFromQuestionMode: "selected" });
  // A ranking in a detail panel finds no choices when its source is in the same panel
  const names = containerNames.filter(name => name !== "matrixDetail");
  const orders = [{ title: "after its source", get: (r: any) => [source, r] }, { title: "before its source", get: (r: any) => [r, source] }];
  names.forEach(name => orders.forEach(order => ways.forEach(way => {
    test(`${titles[name]}: a ranking ${order.title} keeps its order, by ${way.title}`, () => {
      const inner = linked(name, order.get(dependent("ranking")));
      const c = pushAll(name, inner, [{ c: ["a", "b"], r: ["b", "a"] }], way);
      expect(c.q("r").value, "loaded").toStrictEqual(["b", "a"]);
      expect(c.stored(), "the loaded data").toStrictEqual({ c: ["a", "b"], r: ["b", "a"] });
      way.push(c, { c: ["d", "e"], r: ["e", "d"] });
      expect(c.q("r").value, "assigned again").toStrictEqual(["e", "d"]);
      expect(c.stored(), "the data assigned again").toStrictEqual({ c: ["d", "e"], r: ["e", "d"] });
    });
    test(`${titles[name]}: a checkbox ${order.title} loses an answer that is not a choice any more, by ${way.title}`, () => {
      const c = pushAll(name, linked(name, order.get(dependent("checkbox"))), [{ c: ["a", "b"], r: ["a"] }, { c: ["b"], r: ["a"] }], way);
      expect(c.q("r").isEmpty()).toBe(true);
      expect(c.stored()).toStrictEqual({ c: ["b"] });
    });
  })));
  containerNames.forEach(name => {
    test(`${titles[name]}: a partial ranking is completed in the data`, () => {
      const c = pushAll(name, [{ type: "ranking", name: "r", choices: [1, 2, 3] }], [{ r: [3, 2, 1] }, { r: [2] }], ways[0]);
      expect(c.q("r").value).toStrictEqual([2, 1, 3]);
      expect(c.stored()).toStrictEqual({ r: [2, 1, 3] });
    });
  });
});

describe("The questions inside a choice take the pushed values of their container", () => {
  const inner = [{ type: "radiogroup", name: "q", choices: [{ value: "a", elements: [choice("dropdown", { name: "i" }), text("n")] }, "b"] }];
  const nestedOf = (c: IContainer): Array<any> => (<any>c.q("q")).choices[0].panel.questions.map((q: Question) => [q.name, q.isEmpty() ? undefined : q.value, q.comment || ""]);
  // A composite doesn't give them its values: they read and write the survey's data
  containerNames.filter(name => name !== "composite").forEach(name => ways.forEach(way => {
    test(`${titles[name]}, by ${way.title}`, () => {
      const c = pushAll(name, inner, [{ q: "a", i: "a", "i-Comment": "x", n: 1 }], way);
      way.push(c, { q: "a", i: "other", "i-Comment": "y", n: 2, "n-Comment": "z" });
      expect(nestedOf(c)).toStrictEqual([["i", "other", "y"], ["n", 2, ""]]);
      way.push(c, { q: "a" });
      expect(nestedOf(c), "the answers are gone").toStrictEqual([["i", undefined, ""], ["n", undefined, ""]]);
      expect(c.stored()).toStrictEqual({ q: "a" });
    });
  }));
  test("a composite: the answers typed into them are shown again when the saved data is assigned", () => {
    const c = createContainer("composite", inner);
    c.q("q").value = "a";
    const [i, n] = (<any>c.q("q")).choices[0].panel.questions;
    i.value = "other";
    i.comment = "typed";
    n.value = "text";
    const data = plain(c.survey.data);
    const expected = [["i", "other", "typed"], ["n", "text", ""]];
    c.survey.data = plain(data);
    expect(nestedOf(c), "the same survey").toStrictEqual(expected);
    clearContainers();
    const loaded = createContainer("composite", inner);
    loaded.survey.data = plain(data);
    expect(nestedOf(loaded), "a new survey").toStrictEqual(expected);
    expect(loaded.survey.data, "the data").toStrictEqual(data);
  });
  test("a composite: a value under the name of such a question doesn't replace the comment of a survey question", () => {
    const c = createContainer("composite", inner, { outer: [choice("dropdown", { name: "i" })] });
    const data = { cq: { q: "a", i: "zz" }, i: "other", "i-Comment": "mine" };
    c.survey.data = plain(data);
    expect(c.survey.data).toStrictEqual(data);
  });
});

describe("A choice of the question's own with the value other and a comment area", () => {
  const own = (type: string, extra?: any): any => Object.assign({ type, name: "q", choices: ["a", { value: "other", showCommentArea: true, isCommentRequired: true }] }, extra);
  const commentOf = (q: any): string => q.getCommentValue(q.choices[1]);
  all.forEach(name => ["radiogroup", "checkbox"].forEach(type => ways.forEach(way => {
    test(`${titles[name]}: a ${type} shows the stored comment, by ${way.title}`, () => {
      const val = { q: type === "checkbox" ? ["other"] : "other", "q-Comment": "typed" };
      const c = pushAll(name, [own(type)], [val], way);
      expect(commentOf(c.q("q"))).toBe("typed");
      expect(c.survey.validate()).toBe(true);
      way.push(c, { q: type === "checkbox" ? ["a"] : "a" });
      expect(c.q("q").comment || "", "the comment is gone").toBe("");
      expect(c.stored()).toStrictEqual(val.q === "other" ? { q: "a" } : { q: ["a"] });
    });
  })));
  all.forEach(name => ["radiogroup", "checkbox"].forEach(type => ways.forEach(way => {
    test(`${titles[name]}: a ${type} without a comment area leaves the question named q-Comment alone, by ${way.title}`, () => {
      const toValue = (val: string): any => type === "checkbox" ? [val] : val;
      const c = pushAll(name, [{ type, name: "q", choices: ["a", "other"] }, text("q-Comment")], [{ q: toValue("other"), "q-Comment": "mine" }], way);
      c.q("q").value = toValue("a");
      expect(c.stored()).toStrictEqual({ q: toValue("a"), "q-Comment": "mine" });
      expect(c.q("q-Comment").value).toBe("mine");
    });
  })));
  all.forEach(name => ways.forEach(way => {
    test(`${titles[name]}: the choice comes from another question, by ${way.title}`, () => {
      const val = { src: ["other"], q: "other", "q-Comment": "typed" };
      const c = pushAll(name, linked(name, [own("checkbox", { name: "src" }), { type: "radiogroup", name: "q", choicesFromQuestion: "src" }]), [val], way);
      expect((<any>c.q("q")).getCommentValue(c.q("q")["visibleChoices"][1])).toBe("typed");
      expect(c.stored()).toStrictEqual(val);
    });
  }));
  [{ title: "opened records", open: true }, { title: "unopened records", open: false }].forEach(kind => {
    test("the comment goes with the answer of a hidden question, " + kind.title, () => {
      const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", templateElements: [text("t"), own("radiogroup", { visibleIf: "{panel.t} = 1" })] }] });
      survey.data = { pd: [{ t: 2, q: "other", "q-Comment": "x" }] };
      if (kind.open)(<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels;
      survey.completeLastPage();
      expect(survey.data).toStrictEqual({ pd: [{ t: 2 }] });
    });
  });
});

describe("The comment of a hidden question goes with its answer, the choice other comes from another question", () => {
  const src = { type: "checkbox", name: "src", choices: ["a", { value: "other", showCommentArea: true }] };
  const inner = (prefix: string): Array<any> => [text("t"), { type: "dropdown", name: "q", choicesFromQuestion: "src", visibleIf: "{" + prefix + ".t} = 1" }];
  const owners = [
    { title: "a Dynamic Panel", json: { type: "paneldynamic", templateElements: inner("panel") } },
    { title: "a dynamic matrix", json: { type: "matrixdynamic", rowCount: 0, columns: inner("row").map(toColumn) } }
  ];
  const records = (t: number): any => ({ o: [1, 2, 3].map(() => ({ t, q: "other", "q-Comment": "x" })) });
  owners.forEach(owner => ["onHidden", "onComplete"].forEach(clearInvisibleValues => [{}, { pageSize: 1 }].forEach(paging => {
    test(`${owner.title}, ${clearInvisibleValues}, ${"pageSize" in paging ? "paged" : "not paged"}`, () => {
      const survey = new SurveyModel(plain({ clearInvisibleValues, elements: [src, Object.assign({ name: "o" }, owner.json, paging)] }));
      survey.data = records(1);
      survey.data = records(2);
      survey.completeLastPage();
      expect(survey.data).toStrictEqual({ o: [{ t: 2 }, { t: 2 }, { t: 2 }] });
    });
  })));
});

describe("What a survey handler writes while a comment of a composite's question is stored", () => {
  const inner = [choice("dropdown", { showOtherItem: false, showCommentArea: true }), text("t")];
  test("the comment onValueChanging changes goes back into the question", () => {
    const c = createContainer("composite", inner);
    c.survey.onValueChanging.add((_, options) => { options.value = { ...options.value, "q-Comment": options.value["q-Comment"].trim() }; });
    c.q("q").comment = " x ";
    expect(c.stored()).toStrictEqual({ "q-Comment": "x" });
    expect(c.q("q").comment).toBe("x");
  });
  test("the answer onValueChanged removes goes from the question", () => {
    const c = createContainer("composite", inner);
    c.q("t").value = "old";
    c.survey.onValueChanged.add((sender, options) => { if (!!options.value.t) sender.setValue("cq", { "q-Comment": options.value["q-Comment"] }); });
    c.q("q").comment = "x";
    expect(c.stored()).toStrictEqual({ "q-Comment": "x" });
    expect(c.q("t").isEmpty()).toBe(true);
  });
});

describe("A composite that edits an object", () => {
  test("a property changed from code runs the conditions and the callbacks of the component", () => {
    const changed: Array<string> = [];
    ComponentCollection.Instance.add({ name: "compmask", elementsJSON: [{ type: "boolean", name: "allowNegativeValues" }, text("min", { visibleIf: "{composite.allowNegativeValues} = false" })],
      onValueChanged: (_: Question, name: string, newValue: any) => { changed.push(name + ":" + newValue); } });
    const edited = new QuestionTextModel("q");
    edited.maskType = "numeric";
    const survey = new SurveyModel({ elements: [{ type: "compmask", name: "maskSettings" }] });
    survey.editingObj = edited;
    const min = (<any>survey.getQuestionByName("maskSettings")).contentPanel.getQuestionByName("min");
    expect(min.isVisible, "#1").toBe(false);
    (<any>edited.maskSettings).allowNegativeValues = false;
    expect(min.isVisible, "#2").toBe(true);
    expect(changed, "#3").toStrictEqual(["allowNegativeValues:false"]);
  });
});

describe("A stored comment of a question that doesn't show one", () => {
  const inner = [text("t"), text("h", { visibleIf: "{panel.t} = 'show'" }), choice("dropdown", { name: "o", showOtherItem: false, showCommentArea: true, visibleIf: "{panel.t} = 'show'" })];
  const record = { t: "hide", h: "1", "h-Comment": "x", o: "a", "o-Comment": "y" };
  const kinds = [
    { title: "opened records", extra: {}, open: true }, { title: "unopened records", extra: {}, open: false }, { title: "paged records", extra: { pageSize: 1 }, open: true }
  ];
  ["onHidden", "onComplete"].forEach(clearInvisibleValues => kinds.forEach(kind => {
    test(`stays when the question is cleared, ${clearInvisibleValues}, ${kind.title}`, () => {
      const survey = new SurveyModel({ clearInvisibleValues, elements: [Object.assign({ type: "paneldynamic", name: "pd", templateElements: inner }, kind.extra)] });
      survey.data = { pd: [plain({ ...record, t: "show" }), plain({ ...record, t: "show" })] };
      const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
      if (kind.open) pd.panels;
      survey.data = { pd: [plain(record), plain(record)] };
      survey.completeLastPage();
      const left = { t: "hide", "h-Comment": "x" };
      expect(survey.data).toStrictEqual({ pd: [left, left] });
    });
  }));
  // Opening a detail panel stores what its questions hold and the record lacks
  test("a matrix row's detail panel: a comment set from code is not written into the next data", () => {
    const c = createContainer("matrixDetail", [text("q")]);
    const open = (): void => { (<any>c.owner).visibleRows[0].showDetailPanel(); };
    c.setValue({ q: 1 });
    c.q("q").comment = "old";
    expect(c.stored()).toStrictEqual({ q: 1, "q-Comment": "old" });
    c.setValue({ q: 2 });
    open();
    expect(c.stored()).toStrictEqual({ q: 2 });
  });
});

describe("Data without the key of a question with a default value", () => {
  const inner = [text("d", { defaultValue: "dv" }), text("e", { defaultValueExpression: "'ed'" }), text("t")];
  containerNames.forEach(name => {
    test(`${titles[name]}: a static default is dropped, and an expression runs again in a record only`, () => {
      const c = pushAll(name, inner, [{ t: 2 }], ways[0]);
      const isRecord = recordNames.indexOf(name) > -1;
      expect(stateOf(c, ["d", "e", "t"]).map(item => item[1])).toStrictEqual([undefined, isRecord ? "ed" : undefined, 2]);
      expect(c.stored()).toStrictEqual(isRecord ? { t: 2, e: "ed" } : { t: 2 });
    });
  });
});

describe("survey.clearEmptyValues() pushes the changed keys", () => {
  const create = (data: any): SurveyModel => {
    const survey = new SurveyModel({ elements: [choice("checkbox", { showCommentArea: true }), text("t")] });
    survey.data = data;
    return survey;
  };
  [{ title: "the value", data: { q: ["a"], "q-Comment": "x", t: "" }, left: { q: ["a"], "q-Comment": "x" }, value: ["a"], comment: "x" },
    { title: "the comment", data: { q: ["a"], "q-Comment": "", t: 1 }, left: { q: ["a"], t: 1 }, value: ["a"], t: 1 },
    { title: "both", data: { q: [], "q-Comment": "", t: 1 }, left: { t: 1 }, value: [], t: 1 }].forEach(item => {
    test(`${item.title} emptied`, () => {
      const survey = create(item.data);
      const events = logEvents(survey, ["onValueChanged"]);
      survey.clearEmptyValues();
      expect(survey.data).toStrictEqual(item.left);
      const q = survey.getQuestionByName("q");
      expect([plain(q.value), q.comment || "", survey.getQuestionByName("t").value]).toStrictEqual([item.value, item.comment || "", item.t]);
      expect(events.log).toStrictEqual([]);
    });
  });
});

describe("A custom question over a dropdown with Other", () => {
  const inner = [{ type: "pincustom", name: "q" }, text("t")];
  const cases = [
    { title: "a choice with a stored comment", steps: [{ q: "a" }, { q: "b", "q-Comment": "y" }], value: "b", comment: "y" },
    { title: "Other", steps: [{ q: "a" }, { q: "other", "q-Comment": "y" }], value: "other", comment: "y" },
    { title: "another field changes", steps: [{ q: "other", "q-Comment": "y", t: 1 }, { q: "other", "q-Comment": "y", t: 2 }], value: "other", comment: "y" }
  ];
  containerNames.forEach(name => cases.forEach(item => ways.forEach(way => {
    test(`${titles[name]}: ${item.title}, by ${way.title}`, () => {
      ComponentCollection.Instance.add({ name: "pincustom", questionJSON: { type: "dropdown", choices: ["a", "b"], showOtherItem: true } });
      const c = pushAll(name, inner, item.steps, way);
      const content = (<any>c.q("q")).contentQuestion;
      expect([c.q("q").value, c.q("q").comment, content.value, content.comment]).toStrictEqual([item.value, item.comment, item.value, item.comment]);
      expect(c.stored()).toStrictEqual(item.steps[1]);
    });
  })));
});

describe("The events of a push", () => {
  const events = ["onValueChanging", "onValueChanged", "onDynamicPanelValueChanging", "onDynamicPanelValueChanged", "onMatrixCellValueChanging", "onMatrixCellValueChanged"];
  const inner = [choice("dropdown"), text("t"), text("n")];
  const steps = [{ q: "other", "q-Comment": "x", t: 1 }, { q: "a", t: 2, n: 3 }];
  // The container's own change, and a record's event for each changed key
  const recordEvents = (event: string): Array<string> => [].concat(...["Changed", "Changing"].map(kind => ["n", "q", "q-Comment", "t"].map(key => event + kind + ":" + key)));
  const expected: { [name in ContainerName]?: Array<string> } = {
    survey: [],
    dynamicPanel: recordEvents("onDynamicPanelValue").concat("onValueChanged:pd", "onValueChanging:pd"),
    matrixCell: recordEvents("onMatrixCellValue").concat("onValueChanged:m", "onValueChanging:m"),
    matrixDetail: recordEvents("onMatrixCellValue").concat("onValueChanged:m", "onValueChanging:m"),
    composite: ["onValueChanged:cq", "onValueChanging:cq"]
  };
  containerNames.forEach(name => {
    test(`${titles[name]}: one for each change`, () => {
      const c = pushAll(name, inner, [steps[0]], ways[0]);
      const log = logEvents(c.survey, events);
      ways[0].push(c, steps[1]);
      expect(log.log.sort()).toStrictEqual(expected[name]);
    });
  });
});
