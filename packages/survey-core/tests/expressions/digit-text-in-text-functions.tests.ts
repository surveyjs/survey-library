import { describe, test, expect } from "vitest";
import { ExpressionRunner } from "../../src/expressions/expressionRunner";
import { FunctionFactory } from "../../src/functionsfactory";
import { SurveyModel } from "../../src/survey";
import { QuestionExpressionModel } from "../../src/question_expression";
import { QuestionSliderModel } from "../../src/question_slider";

// https://github.com/surveyjs/survey-library/issues/12502
// A text of digits is read as a number. A function parameter declared as a text gets the text as typed,
// and a variable that is the result (the whole expression or an iif branch) keeps the text of a number.

function runExpression(expression: string, values: any): any {
  return new ExpressionRunner(expression).runValues(values);
}

describe("Bug#12502: a digit text stays a text where nothing needs a number", () => {
  test("Bug#12502: substring reads the text of a digit answer", () => {
    const runner = new ExpressionRunner("substring({ssn}, 0, 3)");
    expect(runner.runValues({ ssn: "123456789" }), "digits").toBe("123");
    expect(runner.runValues({ ssn: "1.50" }), "a decimal text").toBe("1.5");
    expect(runner.runValues({ ssn: "123-45-6789" }), "with dashes").toBe("123");
    expect(runner.runValues({ ssn: "023456789" }), "a leading zero").toBe("023");
    expect(runner.runValues({ ssn: 123456789 }), "a number answer").toBe("123");
    expect(runner.runValues({ ssn: 0 }), "zero").toBe("0");
    expect(runner.runValues({ ssn: true }), "a boolean").toBe("");
    expect(runner.runValues({ ssn: [1, 2] }), "an array").toBe("");
    expect(runner.runValues({}), "missing").toBe("");
    expect(runExpression("substring(12345, 0, 3)", {}), "a number literal").toBe("123");
    expect(runExpression("substring(iif({a} notempty, {a}, {b}), 0, 3)", { a: "123456789" }), "an iif result").toBe("123");
    expect(runner.getVariables(), "variables").toEqual(["ssn"]);
    expect(new ExpressionRunner("substring({ssn}, 0, 3)").expression, "expression text").toBe("substring({ssn}, 0, 3)");
  });
  test("Bug#12502: substring in a calculated value and in an expression question", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "ssn" }, { type: "expression", name: "exp", expression: "substring({ssn}, 0, 3)" }],
      calculatedValues: [{ name: "area", expression: "substring({ssn}, 0, 3)", includeIntoResult: true }]
    });
    survey.setValue("ssn", "123456789");
    expect(survey.data.area, "calculated value").toBe("123");
    expect(survey.getValue("exp"), "expression question").toBe("123");
  });
  test("Bug#12502: a custom function gets a text for a parameter declared as a text", () => {
    let received: any;
    const func = (params: any[]): any => { received = params[0]; return params[0]; };
    FunctionFactory.Instance.register({ name: "bug12502Text", func: func, parameters: [{ name: "s", type: "string" }] });
    try {
      const runner = new ExpressionRunner("bug12502Text({s}) + ''");
      runner.runValues({ s: "123" });
      expect(received, "digits").toBe("123");
      runner.runValues({ s: "0.50" });
      expect(received, "a decimal text").toBe("0.50");
      runner.runValues({ s: "1e3" });
      expect(received, "an exponent").toBe("1e3");
      runner.runValues({ s: "true" });
      expect(received, "a boolean text").toBe("true");
      runner.runValues({ s: "00123" });
      expect(received, "a leading zero").toBe("00123");
      runner.runValues({ s: 5 });
      expect(received, "a number").toBe(5);
      expect(runner.expression, "the expression prints without #").toBe("bug12502Text({s}) + ''");

      FunctionFactory.Instance.unregister("bug12502Text");
      FunctionFactory.Instance.register({ name: "bug12502Text", func: func });
      runner.runValues({ s: "123" });
      expect(received, "re-registered without parameters").toBe(123);
      runner.runValues({ s: "true" });
      expect(received, "re-registered without parameters, a boolean").toBe(true);
    } finally {
      FunctionFactory.Instance.unregister("bug12502Text");
    }
  });
  test("Bug#12502: a parameter declared with several types converts as before", () => {
    let received: any;
    FunctionFactory.Instance.register({ name: "bug12502Any", func: (params: any[]): any => { received = params[0]; return 0; },
      parameters: [{ name: "s", type: "string|number" }] });
    try {
      runExpression("bug12502Any({s})", { s: "123" });
      expect(received).toBe(123);
    } finally {
      FunctionFactory.Instance.unregister("bug12502Any");
    }
  });
  test("Bug#12502: operators and number positions still convert", () => {
    expect(runExpression("{zip} + 1", { zip: "10" }), "add").toBe(11);
    expect(runExpression("{zip} > 5", { zip: "10" }), "compare").toBe(true);
    expect(runExpression("iif({c}, {zip}, 0) + 1", { c: true, zip: "10" }), "iif inside an operator").toBe(11);
    expect(runExpression("{ssn} + 0", { ssn: "123456789" }), "plus zero").toBe(123456789);
    expect(runExpression("max({a}, {b})", { a: "10", b: "9" }), "a number function").toBe(10);
  });
  test("Bug#12502: a variable that is the result keeps the text of a number", () => {
    expect(runExpression("{ssn}", { ssn: "123456789" }), "the whole expression").toBe("123456789");
    expect(runExpression("{ssn}", { ssn: "1.50" }), "a decimal text").toBe("1.50");
    expect(runExpression("iif({ssn} notempty, {ssn}, '')", { ssn: "123456789" }), "an iif branch").toBe("123456789");
    expect(runExpression("iif({c}, 1, iif({d}, {ssn}, 0))", { c: false, d: true, ssn: "42" }), "a nested iif").toBe("42");
    expect(runExpression("{q}", { q: "true" }), "a boolean text converts as before").toBe(true);
    expect(runExpression("{#ssn}", { ssn: "123" }), "{#x}").toBe("123");
    expect(runExpression("{#q}", { q: "true" }), "{#x} for a boolean text").toBe("true");
  });
  test("Bug#12502: a calculated value and an iif copy store the text", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "ssn" }],
      calculatedValues: [
        { name: "copy1", expression: "{ssn}", includeIntoResult: true },
        { name: "copy2", expression: "iif({ssn} notempty, {ssn}, '')", includeIntoResult: true },
        { name: "sum", expression: "{ssn} + 0", includeIntoResult: true }
      ]
    });
    survey.setValue("ssn", "123456789");
    expect(survey.data.copy1, "the whole expression").toBe("123456789");
    expect(survey.data.copy2, "iif").toBe("123456789");
    expect(survey.data.sum, "an operator").toBe(123456789);
  });
  test("Bug#12502: a condition that is a bare variable with the text 'true' stays true", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "radiogroup", name: "q", choices: ["true", "false"] },
        { type: "text", name: "q2", visibleIf: "{q}" }
      ]
    });
    survey.setValue("q", "true");
    expect(survey.getQuestionByName("q2").isVisible, "true").toBe(true);
    survey.setValue("q", "false");
    expect(survey.getQuestionByName("q2").isVisible, "false").toBe(false);
  });
  test("Bug#12502: an expression question formats a number text", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q" },
        { type: "expression", name: "rounded", expression: "{q}", precision: 1 },
        { type: "expression", name: "currency", expression: "{q}", displayStyle: "currency" },
        { type: "expression", name: "decimal", expression: "{q}", displayStyle: "decimal", maximumFractionDigits: 1 }
      ]
    });
    survey.setValue("q", "1.50");
    expect(survey.getValue("rounded"), "precision").toBe(1.5);
    expect((<QuestionExpressionModel>survey.getQuestionByName("currency")).displayValue, "currency").toBe("$1.50");
    expect((<QuestionExpressionModel>survey.getQuestionByName("decimal")).displayValue, "decimal").toBe("1.5");
    survey.setValue("q", "0123");
    expect(survey.getValue("rounded"), "a leading zero with precision").toBe(123);
  });
  test("Bug#12502: a slider gets a number from min/maxValueExpression", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q" },
        { type: "slider", name: "s", minValueExpression: "{q}", maxValueExpression: "{q} * 10" }
      ]
    });
    survey.setValue("q", "10");
    const slider = <QuestionSliderModel>survey.getQuestionByName("s");
    expect(slider.min, "min").toBe(10);
    expect(slider.max, "max").toBe(100);
  });
  test("Bug#12502: a text question compares with a limit from maxValueExpression as a number", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q" },
        { type: "text", name: "x", maxValueExpression: "{q}" }
      ]
    });
    survey.setValue("q", "10");
    const x = survey.getQuestionByName("x");
    expect(x.renderedMax, "renderedMax").toBe(10);
    x.value = "9";
    expect(x.validate(true), "9 is less than 10").toBe(true);
  });
});
