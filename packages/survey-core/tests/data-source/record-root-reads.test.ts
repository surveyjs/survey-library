import { describe, test, expect, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { IValueGetterContext } from "../../src/conditions/conditionProcessValue";
import { ProcessValue } from "../../src/conditions/conditionProcessValue";

export * from "../../src/question_text";
export * from "../../src/question_expression";
export * from "../../src/question_matrixdropdown";

/* A survey name read inside a record ({outer} in a panel's or a row's expression) is not found in the
   record and goes up to the survey through the question's own context. The question's value is an array
   of records, where a plain name finds nothing: the context answers "not found" without checking whether
   the question is empty - a walk of the first record's keys for every such read. What the reads return
   stays as it was. */
type DynamicQuestion = QuestionMatrixDynamicModel | QuestionPanelDynamicModel;
interface IKind {
  name: string;
  json(): any;
  itemContext(q: DynamicQuestion, index: number): IValueGetterContext;
}
const kinds: Array<IKind> = [
  {
    name: "matrixdynamic",
    json: (): any => ({ type: "matrixdynamic", name: "q", rowCount: 0,
      columns: [{ name: "x", cellType: "text" }, { name: "e", cellType: "expression", expression: "{outer} + '-' + {row.x}" }] }),
    itemContext: (q: DynamicQuestion, index: number): IValueGetterContext => (<QuestionMatrixDynamicModel>q).visibleRows[index].getValueGetterContext()
  },
  {
    name: "paneldynamic",
    json: (): any => ({ type: "paneldynamic", name: "q",
      templateElements: [{ type: "text", name: "x" }, { type: "expression", name: "e", expression: "{outer} + '-' + {panel.x}" }] }),
    itemContext: (q: DynamicQuestion, index: number): IValueGetterContext => (<any>(<QuestionPanelDynamicModel>q).panels[index].data).getValueGetterContext()
  }
];
function createSurvey(kind: IKind, value: any): { survey: SurveyModel, q: DynamicQuestion } {
  const survey = new SurveyModel({ elements: [{ type: "text", name: "outer" }, kind.json()] });
  survey.data = { outer: "o", q: value };
  const q = <DynamicQuestion>survey.getQuestionByName("q");
  if (q instanceof QuestionMatrixDynamicModel) q.visibleRows;
  return { survey: survey, q: q };
}
const read = (context: IValueGetterContext, name: string): any => new ProcessValue(context).getValue(name);

describe("Records: a survey name read inside a record passes the question's context without an emptiness check", () => {
  kinds.forEach((kind: IKind) => {
    test(kind.name + ": the question's context answers a plain name with not found, isEmpty is not asked", () => {
      const { q } = createSurvey(kind, [{ x: "a" }, { x: "b" }]);
      const spy = vi.spyOn(q, "isEmpty");
      const context = q.getValueGetterContext();
      expect(context.getValue({ path: [{ name: "outer" }], index: -1, isRoot: true })?.isFound, "#1").toBeFalsy();
      expect(context.getValue({ path: [{ name: "outer" }, { name: "y" }], index: -1, isRoot: true })?.isFound, "#2").toBeFalsy();
      expect(read(kind.itemContext(q, 0), "outer"), "#3: the survey answers the read").toBe("o");
      expect(spy, "#4").not.toHaveBeenCalled();
      spy.mockRestore();
    });
    test(kind.name + ": an expression of the record reads the survey name as before", () => {
      const { survey } = createSurvey(kind, [{ x: "a" }, { x: "b" }]);
      expect(survey.getValue("q").map((r: any) => r.e), "#1").toEqual(["o-a", "o-b"]);
      survey.setValue("outer", "p");
      expect(survey.getValue("q").map((r: any) => r.e), "#2").toEqual(["p-a", "p-b"]);
    });
    test(kind.name + ": the names the records array answers keep their answers", () => {
      const { q } = createSurvey(kind, [{ x: "a" }, { x: "b" }]);
      const item = kind.itemContext(q, 1);
      expect(read(item, "length"), "#1: {length} is the record count").toBe(2);
      expect(read(item, "0.x"), "#2: an index").toBe("a");
      const context = q.getValueGetterContext();
      expect(context.getValue({ path: [{ name: "self" }], index: -1, isRoot: true }).value, "#3: {self}").toEqual(q.value);
    });
    test(kind.name + ": an empty value answers as before", () => {
      const { q } = createSurvey(kind, []);
      const context = q.getValueGetterContext();
      expect(context.getValue({ path: [{ name: "outer" }], index: -1, isRoot: true }), "#1").toEqual({ isFound: false, value: undefined });
      expect(context.getValue({ path: [{ name: "length" }], index: -1, isRoot: true }), "#2").toEqual({ isFound: false, value: undefined });
      expect(context.getValue({ path: [], index: -1, isRoot: true }), "#3").toEqual({ isFound: true, value: undefined });
    });
  });
});
