import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionTextModel } from "../../src/question_text";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionCompositeModel, ComponentCollection } from "../../src/question_custom";
import { afterEach, describe, expect, test } from "vitest";

// Today's rules of each container side by side, the same JSON shape in each: these tests record facts, not fixes.

interface IContainer {
  survey: SurveyModel;
  // A question of the container by its name.
  q(name: string): Question;
  // The container's whole value, set from code.
  setValue(val: any): void;
  // What an expression inside the container writes in front of a name of the container.
  prefix: string;
}
type ContainerName = "survey" | "nestingPanel" | "dynamicPanel" | "matrixCell" | "matrixDetail" | "composite";
const toColumn = (el: any): any => {
  const res = Object.assign({}, el);
  res.cellType = el.type;
  delete res.type;
  return res;
};
const createSurvey = (elements: Array<any>, options?: any): SurveyModel => new SurveyModel({ dataNesting: "auto", elements: elements }, options);
const containers: { [name in ContainerName]: (inner: Array<any>, options?: any) => IContainer } = {
  survey: (inner, options) => {
    const survey = createSurvey(inner, options);
    return { survey, prefix: "", q: name => survey.getQuestionByName(name), setValue: val => { survey.data = val; } };
  },
  nestingPanel: (inner, options) => {
    const survey = createSurvey([{ type: "panel", name: "p", valueName: "obj", elements: inner }], options);
    return { survey, prefix: "", q: name => survey.getQuestionByName("p." + name), setValue: val => { survey.setValue("obj", val); } };
  },
  dynamicPanel: (inner, options) => {
    const survey = createSurvey([{ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: inner }], options);
    const pd = (): QuestionPanelDynamicModel => <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    return { survey, prefix: "panel.", q: name => <Question>pd().panels[0].getQuestionByName(name), setValue: val => { survey.setValue("pd", [val]); } };
  },
  matrixCell: (inner, options) => {
    const survey = createSurvey([{ type: "matrixdynamic", name: "m", rowCount: 1, columns: inner.map(toColumn) }], options);
    const m = (): QuestionMatrixDynamicModel => <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    return { survey, prefix: "row.", q: name => m().visibleRows[0].getQuestionByColumnName(name), setValue: val => { survey.setValue("m", [val]); } };
  },
  matrixDetail: (inner, options) => {
    const survey = createSurvey([{ type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow",
      columns: [{ name: "col1", cellType: "text" }], detailElements: inner }], options);
    const m = (): QuestionMatrixDynamicModel => <QuestionMatrixDynamicModel>survey.getQuestionByName("m");
    return { survey, prefix: "row.", q: name => {
      const row = m().visibleRows[0];
      row.showDetailPanel();
      return <Question>row.detailPanel.getQuestionByName(name);
    }, setValue: val => { survey.setValue("m", [val]); } };
  },
  composite: (inner, options) => {
    ComponentCollection.Instance.add({ name: "rulescomposite", elementsJSON: inner });
    const survey = createSurvey([{ type: "rulescomposite", name: "cq" }], options);
    const cq = (): QuestionCompositeModel => <QuestionCompositeModel>survey.getQuestionByName("cq");
    return { survey, prefix: "composite.", q: name => <Question>cq().contentPanel.getQuestionByName(name), setValue: val => { survey.setValue("cq", val); } };
  }
};
const titles: { [name in ContainerName]: string } = {
  survey: "the survey",
  nestingPanel: "a nesting panel",
  dynamicPanel: "a dynamic panel record",
  matrixCell: "a matrix row's cell",
  matrixDetail: "a matrix row's detail panel",
  composite: "a composite's content"
};
// The survey's data with the container's value: the container's own value is what each test describes.
const wrap: { [name in ContainerName]: (val: any) => any } = {
  survey: val => val,
  nestingPanel: val => val === undefined ? {} : { obj: val },
  dynamicPanel: val => ({ pd: [val] }),
  matrixCell: val => ({ m: [val] }),
  matrixDetail: val => ({ m: [val] }),
  composite: val => val === undefined ? {} : { cq: val }
};
const blurText = (q: Question, text: string): void => (<QuestionTextModel>q).onBlur({ target: { value: text } });
const keepOn = { runtimeSettings: { keepEmptyValues: true } };

describe("nested data, container rules: a respondent clears a text to \"\"", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  // off: keepEmptyValues off; on: on. undefined: the container's value is gone.
  const cases: Array<{ name: ContainerName, off: any, offText: string, on: any, onText: string }> = [
    { name: "survey", off: {}, offText: "removes the key", on: { t: "" }, onText: "keeps the key with \"\"" },
    { name: "nestingPanel", off: undefined, offText: "removes the empty object", on: { t: "" }, onText: "keeps the key with \"\"" },
    { name: "dynamicPanel", off: {}, offText: "removes the key and keeps the empty record", on: {}, onText: "removes the key and keeps the empty record" },
    { name: "matrixCell", off: {}, offText: "removes the key and keeps the empty record", on: {}, onText: "removes the key and keeps the empty record" },
    { name: "matrixDetail", off: {}, offText: "removes the key and keeps the empty record", on: {}, onText: "removes the key and keeps the empty record" },
    { name: "composite", off: undefined, offText: "removes the empty object", on: { t: "" }, onText: "keeps the key with \"\"" }
  ];
  cases.forEach(item => {
    test(titles[item.name] + " " + item.offText + " with keepEmptyValues off", () => {
      const container = containers[item.name]([{ type: "text", name: "t" }]);
      blurText(container.q("t"), "x");
      expect(container.survey.data, "#1").toStrictEqual(wrap[item.name]({ t: "x" }));
      blurText(container.q("t"), "");
      expect(container.survey.data, "#2").toStrictEqual(wrap[item.name](item.off));
    });
    test(titles[item.name] + " " + item.onText + " with keepEmptyValues on", () => {
      const container = containers[item.name]([{ type: "text", name: "t" }], keepOn);
      blurText(container.q("t"), "x");
      blurText(container.q("t"), "");
      expect(container.survey.data).toStrictEqual(wrap[item.name](item.on));
    });
  });
});

describe("nested data, container rules: the container's value set from code", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  const inner = [
    { type: "text", name: "t" },
    { type: "text", name: "d", defaultValue: "def" },
    { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
    { type: "dropdown", name: "s", choices: ["a"], showOtherItem: true }
  ];
  const withoutValues = { t: "x", "c-Comment": "note", "s-Comment": "other text" };
  const withValues = { c: "a", "c-Comment": "note", s: "other", "s-Comment": "other text" };
  // keepsDefault: a question whose key is missing keeps its defaultValue. commentAlone: a comment key without a value
  // key reaches the question. commentWithValue: a comment key next to a value key reaches the question.
  interface IPushOutcome { keepsDefault: boolean, commentAlone: boolean, commentWithValue: boolean }
  const checkWithoutValues = (container: IContainer, outcome: IPushOutcome): void => {
    expect(container.q("d").value, "the default").toBe(outcome.keepsDefault ? "def" : undefined);
    expect(container.q("c").comment, "showCommentArea").toBe(outcome.commentAlone ? "note" : "");
    expect(container.q("s").comment, "showOtherItem").toBe(outcome.commentAlone ? "other text" : "");
    expect(container.q("s").isEmpty(), "no value").toBe(true);
  };
  const checkWithValues = (container: IContainer, outcome: IPushOutcome): void => {
    expect(container.q("c").value, "the value").toBe("a");
    expect(container.q("c").comment, "showCommentArea").toBe(outcome.commentWithValue ? "note" : "");
    expect(container.q("s").value, "the other value").toBe("other");
    expect(container.q("s").comment, "showOtherItem").toBe(outcome.commentWithValue ? "other text" : "");
  };
  const outcomeText = (outcome: IPushOutcome): string => "a missing key " + (outcome.keepsDefault ? "keeps" : "drops") +
    " the default, a comment without a value " + (outcome.commentAlone ? "reaches" : "does not reach") +
    " the question, with a value " + (outcome.commentWithValue ? "it reaches" : "it does not");
  // Pushed into questions that exist: every container follows one rule.
  const pushed: IPushOutcome = { keepsDefault: false, commentAlone: true, commentWithValue: true };
  (<Array<ContainerName>>["survey", "nestingPanel", "dynamicPanel", "matrixCell", "matrixDetail", "composite"]).forEach(name => {
    test(titles[name] + ", its questions built first: " + outcomeText(pushed), () => {
      const container = containers[name](inner);
      container.q("d");
      container.setValue(withoutValues);
      expect(container.survey.data, "the stored value").toStrictEqual(wrap[name](withoutValues));
      checkWithoutValues(container, pushed);
      container.setValue(withValues);
      checkWithValues(container, pushed);
    });
  });
  // A matrix row builds its cells, and later its detail panel, from the stored record by another rule.
  const builtCases: Array<{ name: ContainerName, outcome: IPushOutcome }> = [
    { name: "matrixCell", outcome: { keepsDefault: true, commentAlone: false, commentWithValue: true } },
    { name: "matrixDetail", outcome: { keepsDefault: true, commentAlone: false, commentWithValue: false } }
  ];
  builtCases.forEach(item => {
    test(titles[item.name] + ", built from the value: " + outcomeText(item.outcome), () => {
      const container = containers[item.name](inner);
      container.setValue(withoutValues);
      checkWithoutValues(container, item.outcome);
      const other = containers[item.name](inner);
      other.setValue(withValues);
      checkWithValues(other, item.outcome);
    });
  });
  test("a matrix row's detail panel built after a push into the built row: the cell drops its default, the detail question keeps it", () => {
    const survey = createSurvey([{ type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow",
      columns: [{ name: "cd", cellType: "text", defaultValue: "def" }], detailElements: inner }]);
    const row = (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows[0];
    expect(!!row.detailPanel, "#1").toBe(false);
    survey.setValue("m", [withoutValues]);
    expect(row.getQuestionByColumnName("cd").value, "#2: the cell").toBeUndefined();
    row.showDetailPanel();
    const detail = (name: string): Question => <Question>row.detailPanel.getQuestionByName(name);
    expect(detail("d").value, "#3: the detail question").toBe("def");
    expect(detail("c").comment, "#4").toBe("");
    expect(detail("s").comment, "#5").toBe("");
  });
});

describe("nested data, container rules: a name of the container in an expression inside it", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  // comment: {c-Comment} reads the comment. byValueName: {kv-Comment} reads the comment of k, whose value name is kv
  // ({k-Comment} reads nothing in any container). orphan: {x-Comment}, a stored key no question owns, is read as a
  // raw key. unwrapped: {t-unwrapped} reads t (the postfix is stripped). The names carry the container's prefix:
  // {panel.c-Comment}, {row.c-Comment}, {composite.c-Comment}.
  const cases: Array<{ name: ContainerName, comment: boolean, byValueName: boolean, orphan: boolean, unwrapped: boolean }> = [
    { name: "survey", comment: true, byValueName: true, orphan: true, unwrapped: true },
    { name: "nestingPanel", comment: true, byValueName: true, orphan: false, unwrapped: true },
    { name: "dynamicPanel", comment: true, byValueName: true, orphan: true, unwrapped: false },
    { name: "matrixCell", comment: true, byValueName: true, orphan: true, unwrapped: false },
    { name: "matrixDetail", comment: true, byValueName: true, orphan: true, unwrapped: false },
    { name: "composite", comment: false, byValueName: false, orphan: false, unwrapped: false }
  ];
  const readsText = (val: boolean): string => val ? "reads" : "does not read";
  cases.forEach(item => {
    test(titles[item.name] + ": a comment key " + readsText(item.comment) + " the comment, by value name " + readsText(item.byValueName) +
      " it, a key no question owns " + readsText(item.orphan) + " the stored key, the unwrap postfix " +
      (item.unwrapped ? "is" : "is not") + " stripped", () => {
      const prefix = containers[item.name]([]).prefix;
      ComponentCollection.Instance.clear();
      const container = containers[item.name]([
        { type: "text", name: "t" },
        { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
        { type: "dropdown", name: "k", valueName: "kv", choices: ["a"], showCommentArea: true },
        { type: "expression", name: "eComment", expression: "{" + prefix + "c-Comment}" },
        { type: "expression", name: "eByName", expression: "{" + prefix + "k-Comment}" },
        { type: "expression", name: "eByValueName", expression: "{" + prefix + "kv-Comment}" },
        { type: "expression", name: "eOrphan", expression: "{" + prefix + "x-Comment}" },
        { type: "expression", name: "eUnwrapped", expression: "{" + prefix + "t-unwrapped}" },
        { type: "expression", name: "ePlain", expression: "{" + prefix + "t}" }
      ]);
      container.setValue({ "x-Comment": "orphan" });
      container.q("t").value = "abc";
      container.q("c").value = "a";
      container.q("c").comment = "note";
      container.q("k").value = "a";
      container.q("k").comment = "knote";
      expect(container.q("ePlain").value, "#1: the plain name").toBe("abc");
      expect(container.q("eComment").value, "#2: {c-Comment}").toBe(item.comment ? "note" : undefined);
      expect(container.q("eByName").value, "#3: {k-Comment}").toBeUndefined();
      expect(container.q("eByValueName").value, "#4: {kv-Comment}").toBe(item.byValueName ? "knote" : undefined);
      expect(container.q("eOrphan").value, "#5: {x-Comment}").toBe(item.orphan ? "orphan" : undefined);
      expect(container.q("eUnwrapped").value, "#6: {t-unwrapped}").toBe(item.unwrapped ? "abc" : undefined);
    });
  });
});

describe("nested data, container rules: suffix keys after clearIncorrectValues(true)", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  // The question v stores its value under the value name vv.
  const value = { vv: "a", "v-Comment": "byName", "vv-Comment": "byValueName", "v-total": 1, "vv-total": 2, "k-total-x": 3, junk: 4 };
  const pick = (keys: Array<string>): any => {
    const res: any = {};
    keys.forEach(key => { res[key] = (<any>value)[key]; });
    return res;
  };
  const cases: Array<{ name: ContainerName, kept: Array<string>, text: string }> = [
    { name: "survey", kept: ["vv", "vv-Comment", "vv-total"], text: "keeps the suffix keys by value name" },
    { name: "nestingPanel", kept: ["vv", "vv-Comment", "vv-total"], text: "keeps the suffix keys by value name" },
    { name: "dynamicPanel", kept: ["vv", "v-Comment", "v-total"], text: "keeps the suffix keys by name" },
    { name: "matrixCell", kept: ["vv", "vv-Comment", "v-total", "vv-total", "k-total-x"],
      text: "keeps the comment key by value name and every key with the totals suffix" },
    { name: "matrixDetail", kept: ["vv", "vv-Comment", "v-total", "vv-total", "k-total-x"],
      text: "keeps the comment key by value name and every key with the totals suffix" },
    { name: "composite", kept: Object.keys(value), text: "keeps every key" }
  ];
  cases.forEach(item => {
    test(titles[item.name] + " " + item.text, () => {
      const container = containers[item.name]([
        { type: "dropdown", name: "v", valueName: "vv", choices: ["a"], showCommentArea: true }
      ]);
      container.setValue(Object.assign({}, value));
      expect(container.q("v").value, "#1").toBe("a");
      container.survey.clearIncorrectValues(true);
      expect(container.survey.data, "#2").toStrictEqual(wrap[item.name](pick(item.kept)));
    });
  });
});

describe("nested data, container rules: a comment the respondent typed stays in the data", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  const names: Array<ContainerName> = ["survey", "nestingPanel", "matrixCell", "matrixDetail", "composite"];
  names.forEach(name => {
    test(titles[name] + " keeps the comment of a question whose value name differs through clearIncorrectValues(true)", () => {
      const container = containers[name]([{ type: "dropdown", name: "v", valueName: "vv", choices: ["a"], showCommentArea: true }]);
      container.q("v").value = "a";
      container.q("v").comment = "typed";
      container.survey.clearIncorrectValues(true);
      expect(container.survey.data).toStrictEqual(wrap[name]({ vv: "a", "vv-Comment": "typed" }));
    });
  });
  // The expectation is the right behaviour, and it fails today (as on master): the record matches a comment key by
  // the question's name, so the comment stored under the value name goes while the question still shows it.
  test.fails("a dynamic panel record keeps the comment of a question whose value name differs through clearIncorrectValues(true)", () => {
    const container = containers.dynamicPanel([{ type: "dropdown", name: "v", valueName: "vv", choices: ["a"], showCommentArea: true }]);
    container.q("v").value = "a";
    container.q("v").comment = "typed";
    container.survey.clearIncorrectValues(true);
    expect(container.survey.data).toStrictEqual(wrap.dynamicPanel({ vv: "a", "vv-Comment": "typed" }));
  });
  const withoutValue: Array<ContainerName> = ["survey", "nestingPanel", "dynamicPanel", "matrixCell", "matrixDetail"];
  withoutValue.forEach(name => {
    test(titles[name] + " stores a comment typed without a value", () => {
      const container = containers[name]([{ type: "text", name: "t" }, { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true }]);
      container.q("t").value = "abc";
      container.q("c").comment = "note";
      expect(container.survey.data).toStrictEqual(wrap[name]({ t: "abc", "c-Comment": "note" }));
    });
  });
  // The expectation is the right behaviour, and it fails today (as on master): the composite's value keeps a comment
  // only next to a value, so a comment typed alone is shown by the question but is not in the data.
  test.fails("a composite's content stores a comment typed without a value", () => {
    const container = containers.composite([{ type: "text", name: "t" }, { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true }]);
    container.q("t").value = "abc";
    container.q("c").comment = "note";
    expect(container.q("c").comment, "#1").toBe("note");
    expect(container.survey.data, "#2").toStrictEqual(wrap.composite({ t: "abc", "c-Comment": "note" }));
  });
});
