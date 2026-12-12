import { describe, test, expect, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";
import "../../src/question_text";
import "../../src/question_multipletext";

// How a scope over one object reads an object key: a record item and a composite give the stored object itself,
// a nesting container gives a copy.

const mt = { type: "multipletext", name: "mt", items: [{ name: "a" }] };

describe("nested data: a scope's read of an object key", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  test("a dynamic panel's item gives its record's object itself, and the caller's change is in the record", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "paneldynamic", name: "pd", templateElements: [mt] }] });
    survey.data = { pd: [{ mt: { a: "1" } }] };
    const item: any = (<QuestionPanelDynamicModel>survey.getQuestionByName("pd")).panels[0].data;
    const val = item.getValue("mt");
    expect(val).toEqual({ a: "1" });
    expect(val, "the record's object").toBe(item.getAllValues().mt);
    val.a = "2";
    expect(item.getValue("mt"), "the same object on the next read").toBe(val);
    expect(item.getAllValues().mt.a, "the record holds the change").toBe("2");
  });
  test("a composite's content scope gives the composite's object itself", () => {
    ComponentCollection.Instance.add({ name: "boxed", elementsJSON: [mt] });
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "boxed", name: "c" }] });
    survey.data = { c: { mt: { a: "1" } } };
    const composite = <QuestionCompositeModel>survey.getQuestionByName("c");
    const scope: any = composite["dataScope"];
    const val = scope.getValue("mt");
    expect(val).toEqual({ a: "1" });
    expect(val, "the composite's object").toBe(composite.value.mt);
    val.a = "2";
    expect(scope.getValue("mt"), "the same object on the next read").toBe(val);
    expect(composite.value.mt.a, "the composite's value holds the change").toBe("2");
  });
  test("a nesting container's scope gives a copy, and the caller's change stays out of the data", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [{ type: "panel", name: "box", valueName: "box", elements: [mt] }] });
    survey.data = { box: { mt: { a: "1" } } };
    const scope: any = (<PanelModel>survey.getPanelByName("box")).getNestingScope();
    const val = scope.getValue("mt");
    expect(val).toEqual({ a: "1" });
    val.a = "2";
    expect(scope.getValue("mt"), "a new copy on the next read").not.toBe(val);
    expect(survey.data.box.mt.a, "the data is unchanged").toBe("1");
  });
});
