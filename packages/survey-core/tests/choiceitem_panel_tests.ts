import { test, expect } from "vitest";
import { SurveyModel } from "../src/survey";
import { QuestionRadiogroupModel } from "../src/question_radiogroup";

test("ChoiceItem panel re-links to the survey when the owner is attached after the panel was created", () => {
  // Reproduces the state after a question type conversion: the question (and its choice
  // panels) is built via fromJSON while still detached, then attached to the survey.
  const q = new QuestionRadiogroupModel("q1");
  q.fromJSON({
    type: "radiogroup", name: "q1",
    choices: ["item1", { value: "item2", elements: [{ type: "text", name: "nested1" }] }]
  });
  const item: any = q.choices[1];
  expect(item.isPanelCreated).toBeTruthy();
  expect(item.panel.survey).toBeFalsy();

  const survey = new SurveyModel();
  survey.addNewPage("p1").addQuestion(q);

  // Accessing the panel after the owner has a survey must re-link it so it can render.
  expect(item.panel.survey).toBeTruthy();
  expect(item.panel.elements).toHaveLength(1);
  expect(item.panel.elements[0].name).toEqual("nested1");
});

test("ChoiceItem panel gets the owner's parent when the owner built from JSON is added to a page", () => {
  // The survey is set on the added question before its parent, and walking the question's nested
  // elements at that moment must not link the choice panel with no parent.
  const q = new QuestionRadiogroupModel("q1");
  q.fromJSON({
    type: "radiogroup", name: "q1",
    choices: ["item1", { value: "item2", elements: [{ type: "text", name: "nested1" }] }]
  });
  const survey = new SurveyModel();
  const page = survey.addNewPage("p1");
  page.addElement(q);

  const item: any = q.choices[1];
  expect(item.panel.survey === survey, "the panel is linked to the survey").toBe(true);
  expect(item.panel.parent === page, "the panel has the question's parent").toBe(true);
});

test("The questions of a choice panel that is not showing hold their values, and lose them on complete as typed ones do", () => {
  const json = { elements: [{ type: "checkbox", name: "q", choices: [{ value: "a", elements: [{ type: "text", name: "inner" }] }, "b"] }] };
  const loaded = new SurveyModel(json);
  loaded.data = { q: ["b"], inner: "z" };
  const inner = (<any>loaded.getQuestionByName("q")).choices[0].panel.getQuestionByName("inner");
  expect(inner.value, "loaded from the data").toBe("z");
  loaded.doComplete();
  expect(loaded.data, "cleared on complete").toEqual({ q: ["b"] });

  const typed = new SurveyModel(json);
  typed.setValue("q", ["a"]);
  (<any>typed.getQuestionByName("q")).choices[0].panel.getQuestionByName("inner").value = "z";
  typed.setValue("q", ["b"]);
  typed.doComplete();
  expect(typed.data, "a typed value is cleared on complete").toEqual({ q: ["b"] });

  const kept = new SurveyModel(json);
  kept.clearInvisibleValues = "none";
  kept.data = { q: ["b"], inner: "z" };
  kept.doComplete();
  expect(kept.data, "clearInvisibleValues: none keeps it").toEqual({ q: ["b"], inner: "z" });
});

test("survey.data and mergeData set the comment of a question in a choice panel", () => {
  const check = (type: string, q1Value: any) => {
    const json = { elements: [
      { type: type, name: "q1", choices: [{ value: "a", elements: [{ type: "rating", name: "nested", showCommentArea: true }] }, "b"] },
      { type: "text", name: "q2" }
    ] };
    const survey = new SurveyModel(json);
    const nested = (<any>survey.getQuestionByName("q1")).choices[0].panel.getQuestionByName("nested");
    survey.data = { q1: q1Value, nested: 3, "nested-Comment": "c" };
    expect(nested.value, type + ", survey.data sets the value").toBe(3);
    expect(nested.comment, type + ", survey.data sets the comment").toBe("c");
    survey.data = { q1: q1Value, nested: 3 };
    expect(nested.comment, type + ", survey.data clears the comment").toBe("");

    const merged = new SurveyModel(json);
    const mergedNested = (<any>merged.getQuestionByName("q1")).choices[0].panel.getQuestionByName("nested");
    merged.mergeData({ q1: q1Value, nested: 3, "nested-Comment": "c" });
    expect(mergedNested.value, type + ", mergeData sets the value").toBe(3);
    expect(mergedNested.comment, type + ", mergeData sets the comment").toBe("c");
  };
  check("checkbox", ["a"]);
  check("radiogroup", "a");
});

test("a choice with elements lists its panel's elements as children: the expression walk does not throw", () => {
  const survey = new SurveyModel({ elements: [
    { type: "checkbox", name: "q", choices: [{ value: "a", elements: [{ type: "text", name: "inner", visibleIf: "{q} contains 'a'" }] }, "b"] }
  ] });
  const q = <any>survey.getQuestionByName("q");
  q.choices[0].panel;
  expect(() => survey.validateExpressions(), "#1: the survey's expression validation").not.toThrow();
  expect(q.hasExpressionCallingElementReader(), "#2: no element reader is called").toBe(false);
});
