import { describe, test, expect } from "vitest";
import { SurveyModel } from "../../src/survey";
import type { IExpressionVariableInfo } from "../../src/nested-data/data-scope-variables";
import "../../src/question_text";
import { questionNamed } from "../test-helpers";

// The survey's root name step, in the metadata mode (survey.getQuestionByVariable) and at runtime: a question by
// value name, then a root container by key, and a comment key only after the whole walk has failed.

function show(res: IExpressionVariableInfo): string {
  if (!res) return "null";
  return res.question.name + "|" + res.rest + (res.isComment ? "|comment" : "") + (res.isUnwrapped ? "|unwrapped" : "");
}
function createSurvey(mode: string): SurveyModel {
  const survey = new SurveyModel({ dataNesting: mode, elements: [
    { type: "text", name: "kindTop", showCommentArea: true },
    { type: "text", name: "zip", valueName: "address.zip", showCommentArea: true },
    { type: "panel", name: "panel1", valueName: "address", elements: [
      { type: "text", name: "street", showCommentArea: true }] }
  ] });
  questionNamed(survey, "kindTop").value = "K";
  questionNamed(survey, "kindTop").comment = "KC";
  questionNamed(survey, "zip").value = "Z";
  questionNamed(survey, "zip").comment = "ZC";
  questionNamed(survey, "street").value = "S";
  questionNamed(survey, "street").comment = "SC";
  return survey;
}
function check(mode: string, cases: Array<[string, string, any]>): void {
  const survey = createSurvey(mode);
  for (const [name, info, value] of cases) {
    expect(show(survey.getQuestionByVariable(name)), mode + ": " + name).toBe(info);
    expect(survey.runExpression("{" + name + "}"), mode + ": the runtime of " + name).toBe(value);
  }
}

describe("the survey's root name step", () => {
  test("a root comment key names its question in the metadata mode, letter case ignored", () => {
    for (const mode of ["auto", "none"]) {
      check(mode, [
        ["kindTop-Comment", "kindTop||comment", "KC"],
        ["KINDTOP-comment", "kindTop||comment", "KC"],
        ["kindTop-Comment.x", "kindTop|.x|comment", null],
        ["kindTop-unwrapped", "kindTop||unwrapped", "K"]
      ]);
    }
  });
  test("an unwrapped root comment key names nothing: the runtime reads a root comment by its full key", () => {
    for (const mode of ["auto", "none"]) {
      check(mode, [
        ["kindTop-Comment-unwrapped", "null", null],
        ["address.zip-Comment-unwrapped", "null", null],
        ["kindTop-unwrapped-Comment", "null", null]
      ]);
    }
    // A scope reads a comment through its question, so there the unwrapped comment key is found.
    check("auto", [["address.street-Comment-unwrapped", "street||comment|unwrapped", "SC"]]);
  });
  test("a root question wins over a root container on one key, in both spellings", () => {
    for (const [qName, pName] of [["address", "Address"], ["Address", "address"]]) {
      for (const mode of ["auto", "none"]) {
        const survey = new SurveyModel({ dataNesting: mode, elements: [
          { type: "text", name: qName, showCommentArea: true },
          { type: "panel", name: "panel1", valueName: pName, elements: [{ type: "text", name: "street" }] }
        ] });
        questionNamed(survey, qName).value = "Q";
        questionNamed(survey, qName).comment = "QC";
        const at = mode + ", question " + qName + ", container " + pName + ": ";
        for (const name of ["address", "Address", "ADDRESS"]) {
          expect(show(survey.getQuestionByVariable(name)), at + name).toBe(qName + "|");
          expect(survey.runExpression("{" + name + "}"), at + "the runtime of " + name).toBe("Q");
          expect(show(survey.getQuestionByVariable(name + ".street")), at + name + ".street").toBe(qName + "|.street");
          expect(show(survey.getQuestionByVariable(name + "-Comment")), at + name + "-Comment").toBe(qName + "||comment");
          expect(survey.runExpression("{" + name + "-Comment}"), at + "the runtime of " + name + "-Comment").toBe("QC");
        }
      }
    }
  });
  test("a dotted root name whose first part is a container key: a question's dotted value name comes first", () => {
    check("auto", [
      ["address.zip", "zip|", "Z"],
      ["address.street", "street|", "S"],
      ["address.street-Comment", "street||comment", "SC"]
    ]);
    check("none", [
      ["address.zip", "zip|", "Z"],
      ["address.street", "null", null]
    ]);
  });
  test("a container's inner comment wins over a root dotted value name's comment, as the runtime reads it", () => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "text", name: "rzip", valueName: "address.zip", showCommentArea: true },
      { type: "panel", name: "panel1", valueName: "address", elements: [
        { type: "text", name: "izip", valueName: "zip", showCommentArea: true }] }
    ] });
    questionNamed(survey, "rzip").comment = "RZC";
    questionNamed(survey, "izip").comment = "IZC";
    expect(show(survey.getQuestionByVariable("address.zip-Comment"))).toBe("izip||comment");
    expect(survey.runExpression("{address.zip-Comment}")).toBe("IZC");
    expect(show(survey.getQuestionByVariable("address.zip-Comment.x"))).toBe("izip|.x|comment");
  });
});
