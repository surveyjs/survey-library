import { describe, test, expect, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import "../../src/question_text";
import "../../src/question_dropdown";
import "../../src/question_matrixdynamic";
import "../../src/question_expression";

function composite(survey: SurveyModel): QuestionCompositeModel {
  return <QuestionCompositeModel>survey.getQuestionByName("c");
}
// The question of the name directly in the content panel, not inside the nesting panel.
function rootQuestion(survey: SurveyModel, name: string): Question {
  return <Question>composite(survey).contentPanel.elements.filter(el => el.name === name)[0];
}
function nestedQuestion(survey: SurveyModel, name: string): Question {
  return (<PanelModel>composite(survey).contentPanel.getElementByName("inner")).getQuestionByName(name);
}
function addComponent(innerElements: Array<any>, rootElements: Array<any>, nestedFirst: boolean): void {
  const inner = { type: "panel", name: "inner", valueName: "box", elements: innerElements };
  ComponentCollection.Instance.add({
    name: "boxed",
    elementsJSON: nestedFirst ? [inner, ...rootElements] : [...rootElements, inner]
  });
}
const ordersJSON = { type: "matrixdynamic", name: "orders", columns: [{ name: "qty", cellType: "text" }] };
const rootOrdersWithTotal = { type: "matrixdynamic", name: "orders", rowCount: 0,
  columns: [{ name: "qty", cellType: "text" }, { name: "total", cellType: "expression", expression: "{row.price}" }] };
const surveyOrders = { type: "matrixdynamic", name: "orders", rowCount: 0,
  columns: [{ name: "qty", cellType: "text" }, { name: "price", cellType: "text" }] };

describe("a composite's content question and a nesting panel's question of the same name", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  [undefined, "auto"].forEach(mode => {
    test("a write of the content question keeps the nested question's answer, dataNesting: " + mode, () => {
      addComponent([{ type: "text", name: "t" }], [{ type: "text", name: "t" }], true);
      const survey = new SurveyModel({ dataNesting: mode, elements: [{ type: "boxed", name: "c" }] });
      survey.data = { c: { box: { t: "nested" }, t: "root" } };
      expect(rootQuestion(survey, "t").value).toBe("root");
      expect(nestedQuestion(survey, "t").value).toBe("nested");
      rootQuestion(survey, "t").value = "rootEdited";
      expect(survey.data).toEqual({ c: { box: { t: "nested" }, t: "rootEdited" } });
      expect(nestedQuestion(survey, "t").value).toBe("nested");
      nestedQuestion(survey, "t").value = "innerEdited";
      expect(survey.data).toEqual({ c: { box: { t: "innerEdited" }, t: "rootEdited" } });
      expect(rootQuestion(survey, "t").value).toBe("rootEdited");
    });
  });
  test("a cell write of a matrix of the same name stays in its own list", () => {
    addComponent([ordersJSON], [ordersJSON], true);
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    survey.data = { c: { box: { orders: [{ qty: 1 }, { qty: 3 }] }, orders: [{ qty: 5 }, { qty: 6 }] } };
    const rootMatrix = <QuestionMatrixDynamicModel>rootQuestion(survey, "orders");
    const nestedMatrix = <QuestionMatrixDynamicModel>nestedQuestion(survey, "orders");
    rootMatrix.visibleRows[0].getQuestionByColumnName("qty").value = "7";
    expect(survey.data).toEqual({ c: { box: { orders: [{ qty: 1 }, { qty: 3 }] }, orders: [{ qty: "7" }, { qty: 6 }] } });
    nestedMatrix.visibleRows[0].getQuestionByColumnName("qty").value = "2";
    expect(survey.data).toEqual({ c: { box: { orders: [{ qty: "2" }, { qty: 3 }] }, orders: [{ qty: "7" }, { qty: 6 }] } });
    rootMatrix.value = [{ qty: 8 }];
    expect(survey.data).toEqual({ c: { box: { orders: [{ qty: "2" }, { qty: 3 }] }, orders: [{ qty: 8 }] } });
    expect(nestedMatrix.value).toEqual([{ qty: "2" }, { qty: 3 }]);
  });
  test("a row of the content matrix does not read the cells of the nested matrix's row", () => {
    const nestedOrders = { type: "matrixdynamic", name: "orders", rowCount: 0,
      columns: [{ name: "qty", cellType: "text" }, { name: "price", cellType: "text" }] };
    const rootOrders = { type: "matrixdynamic", name: "orders", rowCount: 0,
      columns: [{ name: "qty", cellType: "text" }, { name: "total", cellType: "expression", expression: "{row.price}" }] };
    addComponent([nestedOrders], [rootOrders], true);
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    survey.data = { c: { box: { orders: [{ qty: 1, price: 10 }] }, orders: [{ qty: 5 }] } };
    const rootMatrix = <QuestionMatrixDynamicModel>rootQuestion(survey, "orders");
    expect(rootMatrix.visibleRows[0].getQuestionByColumnName("total").isEmpty()).toBe(true);
    expect(survey.data).toEqual({ c: { box: { orders: [{ qty: 1, price: 10 }] }, orders: [{ qty: 5 }] } });
  });
  [true, false].forEach(nestedFirst => {
    test("a row of the content matrix does not read a survey matrix of the same name, nesting panel first: " + nestedFirst, () => {
      const nestedOrders = { type: "matrixdynamic", name: "orders", rowCount: 0, columns: [{ name: "qty", cellType: "text" }] };
      addComponent([nestedOrders], [rootOrdersWithTotal], nestedFirst);
      const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }, surveyOrders] });
      survey.data = { c: { box: { orders: [{ qty: 1 }] }, orders: [{ qty: 5 }] }, orders: [{ qty: 2, price: 99 }] };
      const rootMatrix = <QuestionMatrixDynamicModel>rootQuestion(survey, "orders");
      expect(rootMatrix.visibleRows[0].getQuestionByColumnName("total").isEmpty()).toBe(true);
      expect(survey.data.c).toEqual({ box: { orders: [{ qty: 1 }] }, orders: [{ qty: 5 }] });
    });
  });
  test("a row of a dynamic panel's matrix does not read a survey matrix of the same name, dataNesting: auto", () => {
    const nestedOrders = { type: "matrixdynamic", name: "orders", rowCount: 0,
      columns: [{ name: "qty", cellType: "text" }, { name: "price", cellType: "text" }] };
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "paneldynamic", name: "items", templateElements: [rootOrdersWithTotal,
        { type: "panel", name: "inner", valueName: "box", elements: [nestedOrders] }] },
      surveyOrders] });
    survey.data = { items: [{ orders: [{ qty: 5 }], box: { orders: [{ qty: 1, price: 10 }] } }], orders: [{ qty: 2, price: 99 }] };
    const panel = (<any>survey.getQuestionByName("items")).panels[0];
    const matrix = <QuestionMatrixDynamicModel>panel.elements.filter((el: any) => el.name === "orders")[0];
    expect(matrix.visibleRows[0].getQuestionByColumnName("total").isEmpty()).toBe(true);
    expect(survey.data.items).toEqual([{ orders: [{ qty: 5 }], box: { orders: [{ qty: 1, price: 10 }] } }]);
  });
  test("the content question's comment goes to its own key only", () => {
    const dropdown = { type: "dropdown", name: "d", choices: ["a", "b"], showCommentArea: true };
    addComponent([dropdown], [dropdown], true);
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    survey.data = { c: { box: { d: "a", "d-Comment": "nested note" }, d: "b" } };
    expect(rootQuestion(survey, "d").comment).toBe("");
    expect(nestedQuestion(survey, "d").comment).toBe("nested note");
    rootQuestion(survey, "d").comment = "root note";
    expect(survey.data).toEqual({ c: { box: { d: "a", "d-Comment": "nested note" }, d: "b", "d-Comment": "root note" } });
    expect(nestedQuestion(survey, "d").comment).toBe("nested note");
    expect(composite(survey).getComment("d")).toBe("root note");
    nestedQuestion(survey, "d").comment = "nested edited";
    expect(survey.data).toEqual({ c: { box: { d: "a", "d-Comment": "nested edited" }, d: "b", "d-Comment": "root note" } });
    expect(rootQuestion(survey, "d").comment).toBe("root note");
  });
  test("the content question first: the same writes give the same data", () => {
    addComponent([{ type: "text", name: "t" }], [{ type: "text", name: "t" }], false);
    const survey = new SurveyModel({ elements: [{ type: "boxed", name: "c" }] });
    survey.data = { c: { box: { t: "nested" }, t: "root" } };
    rootQuestion(survey, "t").value = "rootEdited";
    expect(survey.data).toEqual({ c: { t: "rootEdited", box: { t: "nested" } } });
    nestedQuestion(survey, "t").value = "innerEdited";
    expect(survey.data).toEqual({ c: { t: "rootEdited", box: { t: "innerEdited" } } });
  });
});

// Without nesting: the composite finds a content question by its key (valueName), not by a name that may be
// another question's key.
describe("a composite's content question with valueName", () => {
  afterEach(() => {
    ComponentCollection.Instance.clear();
  });
  function createSurvey(elementsJSON: Array<any>): SurveyModel {
    ComponentCollection.Instance.add({ name: "vn", elementsJSON: elementsJSON });
    return new SurveyModel({ elements: [{ type: "vn", name: "c" }] });
  }
  function content(survey: SurveyModel, name: string): Question {
    return composite(survey).contentPanel.getQuestionByName(name);
  }
  test("swapped value names: a write does not reach the question named as its key", () => {
    const survey = createSurvey([{ type: "text", name: "a", valueName: "b" }, { type: "text", name: "b", valueName: "a" }]);
    content(survey, "a").value = "1";
    expect(survey.data).toEqual({ c: { b: "1" } });
    expect(content(survey, "b").isEmpty()).toBe(true);
    content(survey, "b").value = "2";
    expect(survey.data).toEqual({ c: { b: "1", a: "2" } });
    expect(content(survey, "a").value).toBe("1");
  });
  test("chained value names: a write does not reach the question named as its key", () => {
    const survey = createSurvey([{ type: "text", name: "a", valueName: "x" }, { type: "text", name: "x", valueName: "y" }]);
    content(survey, "a").value = "1";
    expect(survey.data).toEqual({ c: { x: "1" } });
    expect(content(survey, "x").isEmpty()).toBe(true);
  });
  test("two questions on one key: a write of the second reaches the first", () => {
    const survey = createSurvey([{ type: "text", name: "q1", valueName: "k" }, { type: "text", name: "q2", valueName: "k" }]);
    content(survey, "q2").value = "v2";
    expect(survey.data).toEqual({ c: { k: "v2" } });
    expect(content(survey, "q1").value).toBe("v2");
  });
  test("getComment by the key", () => {
    const survey = createSurvey([{ type: "dropdown", name: "d", valueName: "dv", choices: ["a", "b"], showCommentArea: true }]);
    content(survey, "d").value = "a";
    content(survey, "d").comment = "note";
    expect(survey.data).toEqual({ c: { dv: "a", "dv-Comment": "note" } });
    expect(composite(survey).getComment("dv")).toBe("note");
    expect(composite(survey).getComment("d")).toBe("");
  });
});
