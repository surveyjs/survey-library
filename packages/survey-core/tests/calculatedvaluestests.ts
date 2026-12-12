import { SurveyModel } from "../src/survey";
import { CalculatedValue } from "../src/calculatedValue";
import { FunctionFactory } from "../src/functionsfactory";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { settings } from "../src/settings";
import { Base } from "../src/base";
import { ValueGetter } from "../src/conditions/conditionProcessValue";
import { ExpressionRunner } from "../src/expressions/expressionRunner";
import { Serializer } from "../src/jsonobject";

import { describe, test, expect, vi } from "vitest";
describe("CalculatedValues", () => {
  test("Use calculated value in expression", () => {
    var survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1", defaultValue: 1 },
        { type: "text", name: "q2", defaultValue: 2 },
        { type: "text", name: "q3", visibleIf: "{var1} > 2" },
      ],
    });
    expect(survey.getQuestionByName("q3").isVisible, "It is invisible by default var1 is undefined").toBe(false);
    survey.calculatedValues.push(new CalculatedValue("var1", "{q1} + {q2}"));
    expect(survey.getVariable("var1"), "var1 is calculated").toBe(3);
    expect(survey.getQuestionByName("q3").isVisible, "It is visible now var1 equals 3").toBe(true);
    survey.setValue("q2", 1);
    expect(survey.getVariable("var1"), "var1 is re-calculated").toBe(2);
    expect(survey.getQuestionByName("q3").isVisible, "It is invisible again, var1 equals 2").toBe(false);
  });
  test("Deserialize/serialize calculated values", () => {
    var json = {
      pages: [
        {
          name: "page1",
          elements: [
            { type: "text", name: "q1", defaultValue: 1 },
            { type: "text", name: "q2", defaultValue: 2 },
            { type: "text", name: "q3", visibleIf: "{var1} > 2" },
          ],
        },
      ],
      calculatedValues: [{ name: "var1", expression: "{q1} + {q2}" }],
    };
    var survey = new SurveyModel(json);
    expect(survey.getVariable("var1"), "var1 is calculated").toBe(3);
    expect(survey.getQuestionByName("q3").isVisible, "It is visible, var1 equals 3").toBe(true);
    expect(survey.toJSON(), "Serialized correctly").toEqual(json);
  });
  test("Include into result", () => {
    var survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1", defaultValue: 1 },
        { type: "text", name: "q2", defaultValue: 2 },
      ],
    });
    survey.calculatedValues.push(new CalculatedValue("var1", "{q1} + {q2}"));
    expect(survey.getVariable("var1"), "var1 is calculated").toBe(3);
    expect(survey.data).toEqual({ q1: 1, q2: 2 });
    survey.calculatedValues[0].includeIntoResult = true;
    expect(survey.data).toEqual({ q1: 1, q2: 2, var1: 3 });
  });

  test("Use complex values in variables, Bug#T2705", () => {
    var survey = new SurveyModel({});
    survey.setVariable("obj", { state: "CA" });
    survey.setVariable("arr", [{ state: "CA" }, { state: "TX" }]);
    expect(survey.getVariable("obj.state"), "var1 is calculated").toBe("CA");
    expect(survey.getVariable("arr[0].state"), "get value from array").toBe("CA");
    expect(survey.getVariable("arr.length"), "get array length").toBe(2);
  });

  test("Error with calculated values on setting survey.data, Bug #1973", () => {
    var json = {
      pages: [
        {
          name: "page1",
          elements: [
            { type: "text", name: "question1", inputType: "number" },
            {
              type: "expression",
              name: "question2",
              expression: "{var1}",
            },
            {
              type: "expression",
              name: "question5",
              expression: "{totale}",
            },
          ],
        },
        {
          name: "page2",
          elements: [
            { type: "text", name: "question3", inputType: "number" },
            {
              type: "expression",
              name: "question4",
              expression: "{var2}",
            },
          ],
        },
      ],
      calculatedValues: [
        {
          name: "totale",
          expression: "{var1}+{var2}",
          includeIntoResult: true,
        },
        { name: "var1", expression: "{question1}", includeIntoResult: true },
        { name: "var2", expression: "{question3}", includeIntoResult: true },
      ],
    };

    var survey = new SurveyModel(json);
    survey.data = {
      question1: 7,
      question2: 7,
      question5: 12,
      question3: 5,
      question4: 5,
    };
    expect(survey.getValue("question5"), "expression with calculated values returns correct value: {totale} = {var1} + {var2} = {question1} + {question3} = 7 + 5").toBe(12);
  });

  test("Survey.data doesn't contain the calculatedValue change, if it exists before, Bug #2133", () => {
    var json = {
      pages: [
        {
          name: "page1",
          elements: [
            {
              type: "text",
              name: "fruit",
              title: "Enter a fruit",
            },
          ],
        },
      ],
      calculatedValues: [
        {
          name: "finalAnswer",
          expression: "{fruit}",
          includeIntoResult: true,
        },
      ],
    };

    var survey = new SurveyModel(json);
    survey.data = { fruit: "apple", finalAnswer: "apple" };
    survey.setValue("fruit", "orange");
    expect(survey.data, "finalAnswer is 'orange' too.").toEqual({ fruit: "orange", finalAnswer: "orange" });
  });
  test("defaultValue and survey.clearInvisibleValues='onHidden', Bug#2428", () => {
    var survey = new SurveyModel({
      clearInvisibleValues: "onHidden",
      elements: [
        {
          name: "q1",
          type: "text",
          defaultValue: 1,
          visible: false,
        },
        {
          name: "q2",
          type: "text",
          defaultValue: 2,
          visible: false,
        },
      ],
      calculatedValues: [{ name: "var1", expression: "{q1} + {q2}" }],
    });
    var q1 = survey.getQuestionByName("q1");
    var q2 = survey.getQuestionByName("q2");

    var calcValue = survey.calculatedValues[0];
    expect(calcValue.value, "0 + 0").toBe(0);
    q1.visible = true;
    expect(calcValue.value, "1 + 0").toBe(1);
    q2.visible = true;
    expect(calcValue.value, "1 + 2").toBe(3);
    q1.visible = false;
    expect(calcValue.value, "0 + 2").toBe(2);
  });

  test("survey.clearIncorrectValues with parameter removeNonExistingRootKeys", () => {
    var json = {
      elements: [
        {
          type: "text",
          name: "q1",
        },
        {
          type: "text",
          name: "q2",
        },
      ],
      calculatedValues: [
        { name: "val1", expression: "{q1} + {q2}", includeIntoResult: true },
      ],
    };
    var survey = new SurveyModel(json);
    var calcValue = survey.getCalculatedValueByName("val1");
    expect(calcValue, "Calc value is here").toBeTruthy();
    survey.setValue("q1", "v1");
    survey.setValue("q2", "v2");
    survey.setValue("q3", "v3");
    survey.setValue("val3", "v4");
    expect(survey.data, "values set correctly").toEqual({ q1: "v1", q2: "v2", q3: "v3", val1: "v1v2", val3: "v4" });
    survey.clearIncorrectValues(true);
    expect(survey.data, "Remove q3 and val3 keys").toEqual({ q1: "v1", q2: "v2", val1: "v1v2" });
  });

  test("Compete trigger and calculatedValues, Bug#2595", () => {
    var json = {
      pages: [
        {
          elements: [
            {
              type: "text",
              name: "q1",
            },
            {
              type: "text",
              name: "q2",
            },
          ],
        },
        {
          elements: [
            {
              type: "text",
              name: "q3",
            },
          ],
        },
      ],
      calculatedValues: [
        {
          name: "result",
          expression: "iif({q1} = 'val1', 'screenout', 'complete')",
          includeIntoResult: true,
        },
      ],
      triggers: [
        {
          type: "complete",
          expression: "{result} = 'screenout'",
        },
      ],
    };
    var survey = new SurveyModel(json);
    expect(survey.calculatedValues.length, "There is one calcualted values").toBe(1);
    var calcValue: CalculatedValue = survey.calculatedValues[0];
    expect(calcValue.name, "calcValue is here").toBe("result");
    var isCompleteOnTrigger = false;
    survey.onComplete.add(function(sender, options) {
      isCompleteOnTrigger = options.isCompleteOnTrigger;
    });
    survey.setValue("q1", "val1");
    survey.nextPage();
    expect(survey.state, "survey is completed").toBe("completed");
    expect(isCompleteOnTrigger, "complete on trigger").toBe(true);
  });

  test("Survey.onPropertyValueChangedCallback for calculatedValues, Bug#2604", () => {
    var json = {
      elements: [
        {
          type: "text",
          name: "q1",
        },
      ],
      calculatedValues: [
        {
          name: "var1",
          expression: "1+2",
        },
      ],
    };
    var survey = new SurveyModel(json);
    var counter = 0;
    var propName = null;
    var testOldValue = null;
    var testNewValue = null;
    var senderType = null;

    survey.onPropertyValueChangedCallback = (
      name: string,
      oldValue: any,
      newValue: any,
      sender: any,
      arrayChanges: any
    ) => {
      if (name != "name" && name != "expression") return;
      counter++;
      propName = name;
      testOldValue = oldValue;
      testNewValue = newValue;
      senderType = sender.getType();
    };

    expect(counter, "initial").toBe(0);
    survey.calculatedValues[0].name = "var2";
    expect(counter, "calculdatedValue: callback called").toBe(1);
    expect(propName, "calculdatedValue: property name is correct").toBe("name");
    expect(testOldValue, "calculdatedValue: oldValue is correct").toBe("var1");
    expect(testNewValue, "calculdatedValue: newValue is correct").toBe("var2");
    survey.calculatedValues[0].expression = "1+2+3";
    expect(counter, "calculdatedValue: callback called #2").toBe(2);
    expect(propName, "calculdatedValue: property name is correct #2").toBe("expression");
    expect(testOldValue, "calculdatedValue: oldValue is correct #2").toBe("1+2");
    expect(testNewValue, "calculdatedValue: newValue is correct #2").toBe("1+2+3");
  });
  test("Use calculated value in text processing", () => {
    var json = {
      elements: [
        {
          type: "text",
          title: "title: {var1}",
          name: "q1",
        },
      ],
      calculatedValues: [
        {
          name: "var1",
          expression: "1+2",
        },
      ],
    };
    var survey = new SurveyModel(json);
    var question = survey.getQuestionByName("q1");
    expect(question.locTitle.renderedHtml).toBe("title: 3");
  });
  test("Fire onVariableChanged on changing calculated value", () => {
    const json = {
      elements: [
        {
          type: "text",
          name: "q1",
          defaultValue: 1
        },
      ],
      calculatedValues: [
        {
          name: "var1",
          expression: "{q1} + 1",
        },
      ],
    };
    const survey = new SurveyModel(json);
    let counter = 0;
    let name, value;
    survey.onVariableChanged.add((sender, options) => {
      counter++;
      name = options.name;
      value = options.value;
    });
    expect(survey.calculatedValues[0].value, "The value set correctly").toBe(2);
    survey.setValue("q1", 2);
    expect(survey.calculatedValues[0].value, "The value updated correctly").toBe(3);
    expect(counter, "onVariableChanged is fired one time").toBe(1);
    expect(name, "options.name is correct").toBe("var1");
    expect(value, "options.value is correct").toBe(3);
  });
  test("Calculated value with containsErrors and regex validators, Bug#11152", () => {
    const survey = new SurveyModel({
      pages: [
        {
          name: "page1",
          elements: [
            {
              type: "text",
              name: "q1",
              validators: [
                {
                  type: "regex",
                  regex: "^https?:\\/\\/(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\\.)+(com|net)(?:[\\/?#][-a-zA-Z0-9@:%_+.~#?&\\/=]*)?$",
                  caseInsensitive: true
                }
              ]
            },
            {
              type: "text",
              name: "q2",
              validators: [
                {
                  type: "regex",
                  regex: "^https?:\\/\\/(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\\.)+(com|net)(?:[\\/?#][-a-zA-Z0-9@:%_+.~#?&\\/=]*)?$",
                  caseInsensitive: true
                }
              ]
            },
            {
              type: "boolean",
              name: "q3",
              visibleIf: "{q1} notempty and !{$q1.containsErrors} and {q2} notempty and !{$q2.containsErrors}"
            }
          ]
        }
      ],
      calculatedValues: [
        {
          name: "allUrlsAreEntered",
          expression: "{q1} notempty and !{$q1.containsErrors} and {q2} notempty and !{$q2.containsErrors}"
        }
      ],
      checkErrorsMode: "onValueChanged",
    });
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    const q3 = survey.getQuestionByName("q3");
    const calcValue = survey.calculatedValues[0];

    expect(calcValue.value, "Initially calculated value is false").toBe(false);
    expect(q3.isVisible, "q3 is invisible initially").toBe(false);

    q1.value = "http://www.one.com";
    expect(calcValue.value, "Calculated value is false, q2 is still empty").toBe(false);
    expect(q3.isVisible, "q3 is invisible, q2 is still empty").toBe(false);

    q2.value = "//www.second.com";
    expect(calcValue.value, "Calculated value is false, q2 has invalid URL").toBe(false);
    expect(q3.isVisible, "q3 is invisible, q2 contains errors").toBe(false);

    q2.value = "http://www.second.com";
    expect(calcValue.value, "Calculated value is true, both URLs are valid").toBe(true);
    expect(q3.isVisible, "q3 is visible, both URLs are valid").toBe(true);

    q1.value = "//www.one.com";
    expect(calcValue.value, "Calculated value is false, q1 has invalid URL").toBe(false);
    expect(q3.isVisible, "q3 is invisible, q1 contains errors").toBe(false);
  });
});
// A calculated value skips its run in the survey's conditions pass when no value or variable its
// expression uses changed, the same rule as a visibleIf with strict dependencies
describe("CalculatedValues: recalculate when a value they use changes", () => {
  const registerCounter = (name: string, counter: { count: number }) => {
    FunctionFactory.Instance.register(name, (params: any[]) => {
      counter.count++;
      return params.length > 0 ? params[0] : counter.count;
    });
  };
  test("a calculated value with {correctanswers} and {incorrectanswers} follows the quiz answers", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1", correctAnswer: "a" },
        { type: "text", name: "q2", correctAnswer: "b" }
      ],
      calculatedValues: [
        { name: "correct", expression: "{correctanswers}" },
        { name: "incorrect", expression: "{incorrectanswers}" }
      ]
    });
    expect(survey.getVariable("correct"), "nothing answered: correct").toBe(0);
    expect(survey.getVariable("incorrect"), "nothing answered: incorrect").toBe(2);
    survey.setValue("q1", "a");
    expect(survey.getVariable("correct"), "q1 is correct: correct").toBe(1);
    expect(survey.getVariable("incorrect"), "q1 is correct: incorrect").toBe(1);
    survey.setValue("q2", "b");
    expect(survey.getVariable("correct"), "both are correct: correct").toBe(2);
    expect(survey.getVariable("incorrect"), "both are correct: incorrect").toBe(0);
    survey.setValue("q1", "x");
    expect(survey.getVariable("correct"), "q1 is wrong: correct").toBe(1);
    expect(survey.getVariable("incorrect"), "q1 is wrong: incorrect").toBe(1);
  });
  test("a calculated value does not run when an answer it does not use changes", () => {
    const counter = { count: 0 };
    registerCounter("countCalls", counter);
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }],
        calculatedValues: [{ name: "cv", expression: "countCalls({a})" }]
      });
      counter.count = 0;
      survey.setValue("b", 1);
      expect(counter.count, "b is not used").toBe(0);
      survey.setValue("a", 2);
      expect(survey.getVariable("cv"), "cv follows a").toBe(2);
      // the first pass changes cv; the rerun it starts is keyed by cv, which cv does not read
      expect(counter.count, "a is used: one run").toBe(1);
      counter.count = 0;
      survey.setValue("b", 3);
      expect(counter.count, "b is not used, again").toBe(0);
      expect(survey.getVariable("cv"), "cv keeps its value").toBe(2);
    } finally {
      FunctionFactory.Instance.unregister("countCalls");
    }
  });
  test("a chain of calculated values updates in one setValue, in both declaration orders", () => {
    const check = (calculatedValues: Array<any>, order: string) => {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "q" }, { type: "text", name: "other" }],
        calculatedValues: calculatedValues
      });
      survey.setValue("q", 1);
      expect(survey.getVariable("cv1"), order + ": cv1 after q = 1").toBe(2);
      expect(survey.getVariable("cv2"), order + ": cv2 after q = 1").toBe(4);
      survey.setValue("other", 1);
      expect(survey.getVariable("cv2"), order + ": cv2 after an unrelated answer").toBe(4);
      survey.setValue("q", 5);
      expect(survey.getVariable("cv1"), order + ": cv1 after q = 5").toBe(6);
      expect(survey.getVariable("cv2"), order + ": cv2 after q = 5").toBe(12);
    };
    const cv1 = { name: "cv1", expression: "{q} + 1" };
    const cv2 = { name: "cv2", expression: "{cv1} * 2" };
    check([cv1, cv2], "cv1 first");
    check([cv2, cv1], "cv2 first");
  });
  test("a cycle of calculated values no longer runs again on an answer it does not use (it grew on every answer before)", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "x" }, { type: "text", name: "y" }],
      calculatedValues: [
        { name: "a", expression: "{b} + {x}" },
        { name: "b", expression: "{a} + 1" }
      ]
    });
    expect(survey.getVariable("a"), "a after load").toBe(11);
    expect(survey.getVariable("b"), "b after load").toBe(11);
    survey.setValue("y", 1);
    expect(survey.getVariable("a"), "a after an unrelated answer").toBe(11);
    expect(survey.getVariable("b"), "b after an unrelated answer").toBe(11);
    survey.setValue("x", 1);
    expect(survey.getVariable("a"), "a after x = 1: the cycle ran").toBe(32);
    expect(survey.getVariable("b"), "b after x = 1: the cycle ran").toBe(31);
  });
  test("a parameterless function runs on every value change", () => {
    const counter = { count: 0 };
    registerCounter("countCallsNoParams", counter);
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }],
        calculatedValues: [{ name: "cv", expression: "countCallsNoParams() + {a}" }]
      });
      counter.count = 0;
      survey.setValue("b", 1);
      expect(counter.count > 0, "runs although only b changed").toBe(true);
    } finally {
      FunctionFactory.Instance.unregister("countCallsNoParams");
    }
  });
  test("a property reference {$q1.isVisible} runs on every value change", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q1" }, { type: "text", name: "other" }],
      calculatedValues: [{ name: "cv", expression: "{$q1.isVisible}" }]
    });
    expect(survey.getVariable("cv"), "q1 is visible").toBe(true);
    survey.getQuestionByName("q1").visible = false;
    survey.setValue("other", 1);
    expect(survey.getVariable("cv"), "q1 is hidden, read on the next answer").toBe(false);
  });
  test("a calculated value runs on every value change while onExpressionRunning has a handler", () => {
    const counter = { count: 0 };
    registerCounter("countCalls", counter);
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }],
        calculatedValues: [{ name: "cv", expression: "countCalls({a})" }]
      });
      survey.onExpressionRunning.add(() => { });
      counter.count = 0;
      survey.setValue("b", 1);
      expect(counter.count > 0, "runs although only b changed").toBe(true);
    } finally {
      FunctionFactory.Instance.unregister("countCalls");
    }
  });
  test("survey.runExpressions(), survey.data and setVariable run a calculated value", () => {
    const counter = { count: 0 };
    registerCounter("countCalls", counter);
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }],
        calculatedValues: [
          { name: "cv", expression: "countCalls({a})" },
          { name: "cvVar", expression: "{v} + 1" }
        ]
      });
      survey.setValue("a", 1);
      counter.count = 0;
      survey.runExpressions();
      expect(counter.count > 0, "runExpressions()").toBe(true);
      counter.count = 0;
      survey.data = { a: 1, b: 2 };
      expect(counter.count > 0, "survey.data").toBe(true);
      expect(survey.getVariable("cv"), "cv after survey.data").toBe(1);
      survey.setVariable("v", 5);
      expect(survey.getVariable("cvVar"), "setVariable of a variable it uses").toBe(6);
    } finally {
      FunctionFactory.Instance.unregister("countCalls");
    }
  });
  test("paths into a matrix {m.row1} and a dynamic panel {panel[0].q1}", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrix", name: "m", columns: ["a", "b"], rows: ["row1", "row2"] },
        { type: "paneldynamic", name: "panel", panelCount: 2, templateElements: [{ type: "text", name: "q1" }] }
      ],
      calculatedValues: [
        { name: "cvRow", expression: "{m.row1}" },
        { name: "cvPanel", expression: "{panel[0].q1}" }
      ]
    });
    survey.setValue("m", { row2: "a" });
    expect(survey.getVariable("cvRow"), "another row changed").toBeFalsy();
    survey.setValue("m", { row2: "a", row1: "b" });
    expect(survey.getVariable("cvRow"), "row1 changed").toBe("b");
    survey.clearValue("m");
    expect(survey.getVariable("cvRow"), "the matrix is cleared").toBeFalsy();
    const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
    panel.panels[1].getQuestionByName("q1").value = "second";
    expect(survey.getVariable("cvPanel"), "the second panel changed").toBeFalsy();
    panel.panels[0].getQuestionByName("q1").value = "first";
    expect(survey.getVariable("cvPanel"), "the first panel changed").toBe("first");
    panel.panels[0].getQuestionByName("q1").value = "first-2";
    expect(survey.getVariable("cvPanel"), "the first panel changed again").toBe("first-2");
  });
  test("a value cleared because its question is hidden updates the calculated value (clearInvisibleValues: onHidden)", () => {
    const survey = new SurveyModel({
      clearInvisibleValues: "onHidden",
      elements: [
        { type: "text", name: "b" },
        { type: "text", name: "q1", visibleIf: "{b} empty" }
      ],
      calculatedValues: [{ name: "cv", expression: "iif({q1} notempty, {q1}, 'none')" }]
    });
    survey.setValue("q1", "value");
    expect(survey.getVariable("cv"), "q1 has a value").toBe("value");
    survey.setValue("b", 1);
    expect(survey.getValue("q1"), "q1 is hidden and cleared").toBeUndefined();
    expect(survey.getVariable("cv"), "cv follows the cleared q1").toBe("none");
  });
  test("a custom function that reads another survey value by itself is stale while settings.calculatedValueTrackDependencies is true", () => {
    FunctionFactory.Instance.register("readOther", function (this: any) {
      return this.survey.getValue("other");
    });
    const prevTrackDependencies = settings.calculatedValueTrackDependencies;
    try {
      const createSurvey = () => new SurveyModel({
        elements: [{ type: "text", name: "a" }, { type: "text", name: "other" }],
        calculatedValues: [{ name: "cv", expression: "readOther({a})" }]
      });
      settings.calculatedValueTrackDependencies = true;
      let survey = createSurvey();
      survey.setValue("a", 1);
      survey.setValue("other", 5);
      expect(survey.getVariable("cv"), "true: other is not a parameter, cv is stale").toBeUndefined();
      survey.setValue("a", 2);
      expect(survey.getVariable("cv"), "true: a changed, cv reads other").toBe(5);

      settings.calculatedValueTrackDependencies = false;
      survey = createSurvey();
      survey.setValue("a", 1);
      survey.setValue("other", 5);
      expect(survey.getVariable("cv"), "false: runs on every value change").toBe(5);
    } finally {
      settings.calculatedValueTrackDependencies = prevTrackDependencies;
      FunctionFactory.Instance.unregister("readOther");
    }
  });
  test("names and changed keys are compared case-insensitively", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "Age" },
        { type: "text", name: "age2" },
        { type: "matrix", name: "m", columns: ["a", "b"], rows: ["row1", "row2"] },
        { type: "checkbox", name: "Fruits", choices: ["apple", "banana"], valuePropertyName: "fruit" }
      ],
      calculatedValues: [
        { name: "cv", expression: "{age} + 1" },
        { name: "cv2", expression: "{AGE2} + 1" },
        { name: "cvRow", expression: "{M.row1}" },
        { name: "cvFruits", expression: "{fruits-unwrapped} contains 'apple'" }
      ]
    });
    survey.setValue("Age", 30);
    expect(survey.getVariable("cv"), "key Age, name {age}").toBe(31);
    survey.setValue("age2", 40);
    expect(survey.getVariable("cv2"), "key age2, name {AGE2}").toBe(41);
    survey.setValue("m", { row2: "a" });
    survey.setValue("m", { row2: "a", row1: "b" });
    expect(survey.getVariable("cvRow"), "key m, name {M.row1}").toBe("b");
    survey.getQuestionByName("Fruits").renderedValue = ["apple"];
    expect(survey.getVariable("cvFruits"), "key Fruits, name {fruits-unwrapped}").toBe(true);
  });
  test("a stored value cleared or overwritten from outside is calculated again", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q" }, { type: "text", name: "other" }],
      calculatedValues: [{ name: "cv", expression: "{q} + 1", includeIntoResult: true }]
    });
    survey.setValue("q", 2);
    expect(survey.getVariable("cv"), "after q = 2").toBe(3);
    survey.setVariables({}, true);
    expect(survey.getVariable("cv"), "after the variables are cleared").toBe(3);
    expect(survey.data, "data after the variables are cleared").toEqual({ q: 2, cv: 3 });
    survey.setVariable("cv", 100);
    expect(survey.getVariable("cv"), "after the variable is overwritten").toBe(3);
    expect(survey.data, "data after the variable is overwritten").toEqual({ q: 2, cv: 3 });
  });
  test("a renamed calculated value is calculated under the new name on the next answer", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q" }, { type: "text", name: "other" }],
      calculatedValues: [{ name: "cv", expression: "{q} + 1", includeIntoResult: true }]
    });
    survey.setValue("q", 2);
    expect(survey.getVariable("cv"), "before the rename").toBe(3);
    survey.calculatedValues[0].name = "renamed";
    expect(survey.getVariable("renamed"), "right after the rename").toBeUndefined();
    survey.setValue("other", 5);
    expect(survey.getVariable("renamed"), "after an answer it does not use").toBe(3);
    expect(survey.data.renamed, "survey.data has the new name").toBe(3);
  });
});
describe("The skip check reads each name's parsed parts once", () => {
  test("an element visibleIf replaced in place follows its new variable", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "b" },
        { type: "text", name: "q", visibleIf: "{a} = 1" }
      ]
    });
    const q = survey.getQuestionByName("q");
    survey.setValue("a", 2);
    expect(q.isVisible, "a = 2").toBe(false);
    q.visibleIf = "{b} = 1";
    expect(q.isVisible, "visibleIf is {b} = 1").toBe(false);
    survey.setValue("b", 1);
    expect(q.isVisible, "b = 1").toBe(true);
    survey.setValue("b", 2);
    expect(q.isVisible, "b = 2").toBe(false);
  });
  test("a calculated value whose expression is replaced in place follows its new variable", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }],
      calculatedValues: [{ name: "cv", expression: "{a}" }]
    });
    survey.setValue("a", 1);
    expect(survey.getVariable("cv"), "a = 1").toBe(1);
    const runner = (<any>survey.calculatedValues[0]).expressionRunner;
    survey.calculatedValues[0].expression = "{b}";
    expect((<any>survey.calculatedValues[0]).expressionRunner, "the runner object is kept").toBe(runner);
    expect(survey.getVariable("cv"), "expression is {b}").toBeUndefined();
    survey.setValue("b", 5);
    expect(survey.getVariable("cv"), "b = 5").toBe(5);
    survey.setValue("a", 7);
    expect(survey.getVariable("cv"), "a = 7, not used any more").toBe(5);
  });
  test("a copyvalue trigger copies when its source changes", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }, { type: "text", name: "src" }, { type: "text", name: "dst" }],
      triggers: [{ type: "copyvalue", expression: "{a} = 1", fromName: "src", setToName: "dst" }]
    });
    survey.setValue("src", "x");
    survey.setValue("a", 1);
    expect(survey.getValue("dst"), "src = x, a = 1").toBe("x");
    survey.setValue("src", "y");
    expect(survey.getValue("dst"), "src = y").toBe("y");
  });
  test("paths, letter case and the unwrap postfix", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "dropdown", name: "d", choices: [1, 2] },
        { type: "text", name: "e", visibleIf: "{d-unwrapped} = 2" },
        { type: "matrix", name: "m", rows: ["r1", "r2"], columns: ["c1", "c2"] },
        { type: "text", name: "f", visibleIf: "{M.R1} = 'c1'" },
        { type: "text", name: "g", visibleIf: "{m.r2} = 'c1'" }
      ]
    });
    const e = survey.getQuestionByName("e");
    const f = survey.getQuestionByName("f");
    const g = survey.getQuestionByName("g");
    survey.setValue("d", 2);
    expect(e.isVisible, "d = 2").toBe(true);
    survey.setValue("m", { r1: "c1" });
    expect(f.isVisible, "m.r1 = c1: f").toBe(true);
    expect(g.isVisible, "m.r1 = c1: g").toBe(false);
    survey.setValue("m", { r1: "c1", r2: "c1" });
    expect(g.isVisible, "m.r2 = c1: g").toBe(true);
  });
  test("a calculated value runs exactly as often as before", () => {
    let count = 0;
    FunctionFactory.Instance.register("countCalls", (params: any[]) => {
      count++;
      return params[1];
    });
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "a" },
          { type: "text", name: "b" },
          { type: "matrix", name: "m", rows: ["r1", "r2"], columns: ["c1", "c2"] }
        ],
        calculatedValues: [{ name: "cv", expression: "countCalls({A}, {M.r1})" }]
      });
      const step = (title: string, action: () => void, calls: number, cv: any) => {
        count = 0;
        action();
        expect(count, title + ": calls").toBe(calls);
        expect(survey.getVariable("cv"), title + ": cv").toBe(cv);
      };
      step("b = 1", () => survey.setValue("b", 1), 0, undefined);
      step("m = { r2: c1 }", () => survey.setValue("m", { r2: "c1" }), 1, undefined);
      step("m = { r1: c2, r2: c1 }", () => survey.setValue("m", { r1: "c2", r2: "c1" }), 1, "c2");
      step("b = 2", () => survey.setValue("b", 2), 0, "c2");
      step("a = 1", () => survey.setValue("a", 1), 1, "c2");
      step("m is cleared", () => survey.clearValue("m"), 1, null);
    } finally {
      FunctionFactory.Instance.unregister("countCalls");
    }
  });
  test("a defaultValueExpression with a path follows its key", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "b" },
        { type: "text", name: "q", defaultValueExpression: "{a.x}", defaultValue: 7 }
      ]
    });
    const q = survey.getQuestionByName("q");
    survey.setValue("a", { x: 2 });
    expect(q.value, "a = { x: 2 }").toBe(2);
    survey.setValue("b", 1);
    expect(q.value, "b = 1").toBe(2);
    survey.clearValue("a");
    expect(q.value, "a is cleared").toBe(7);
    survey.setValue("a", { x: 3 });
    expect(q.value, "a = { x: 3 }").toBe(3);
  });
  test("the unwrap postfix changed after the information is built", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "dropdown", name: "d", choices: [1, 2] },
        { type: "text", name: "e", visibleIf: "{d_raw} = 2" },
        { type: "text", name: "x" }
      ]
    });
    const e = survey.getQuestionByName("e");
    survey.setValue("x", 1);
    survey.setValue("x", 2);
    expect(e.isVisible, "x = 1, x = 2").toBe(false);
    settings.expressionVariables.unwrapPostfix = "_raw";
    try {
      survey.setValue("d", 2);
      expect(e.isVisible, "postfix _raw, d = 2").toBe(true);
      survey.setValue("d", 1);
      expect(e.isVisible, "postfix _raw, d = 1").toBe(false);
    } finally {
      settings.expressionVariables.unwrapPostfix = "-unwrapped";
    }
  });
  test("the property prefix changed after the information is built", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "b", visibleIf: "{a} = 1" },
        { type: "text", name: "q", visibleIf: "{@b.isVisible}" }
      ]
    });
    const b = survey.getQuestionByName("b");
    const q = survey.getQuestionByName("q");
    survey.setValue("a", 2);
    survey.setValue("a", 3);
    expect(b.isVisible, "a = 3: b").toBe(false);
    expect(q.isVisible, "a = 3: q").toBe(false);
    settings.expressionElementPropertyPrefix = "@";
    try {
      survey.setValue("a", 1);
      expect(b.isVisible, "prefix @, a = 1: b").toBe(true);
      expect(q.isVisible, "prefix @, a = 1: q").toBe(true);
      survey.setValue("a", 4);
      expect(q.isVisible, "prefix @, a = 4: q").toBe(false);
    } finally {
      settings.expressionElementPropertyPrefix = "$";
    }
  });
  test("only the shortest prefix that is a key decides, through both entry paths", () => {
    const keySets: { [name: string]: any } = {
      same: { m: { oldValue: { r1: { x: 1 } }, newValue: { r1: { x: 1 }, r2: 5 } }, "m.r1": { x: 2 } },
      diff: { m: { oldValue: { r1: { x: 1 } }, newValue: { r1: { x: 2 } } }, "m.r1": { x: 2 } },
      onlyLong: { "m.r1": { x: 2 } }
    };
    const getter = new ValueGetter();
    expect(getter.isAnyKeyChanged(keySets.same, ["m.r1.x"]), "names: same").toBe(false);
    expect(getter.isAnyKeyChanged(keySets.diff, ["m.r1.x"]), "names: diff").toBe(true);
    expect(getter.isAnyKeyChanged(keySets.onlyLong, ["m.r1.x"]), "names: onlyLong").toBe(true);
    expect(getter.isAnyKeyChanged(keySets.same, ["M.R1.X"]), "names: same, upper case").toBe(false);
    const runner = new ExpressionRunner("{m.r1.x} = 1");
    const base: any = new Base();
    const expected: { [name: string]: boolean } = { same: true, diff: false, onlyLong: false };
    for (const name in expected) {
      expect(base.canSkipExpressionByKeys(runner, keySets[name]), "runner: " + name).toBe(expected[name]);
      expect(base.canSkipExpressionByKeys(runner, keySets[name]), "runner, again: " + name).toBe(expected[name]);
    }
  });
  test("a name pushed into the runner's variables after a check is checked too", () => {
    const runner = new ExpressionRunner("{a} = 1");
    const base: any = new Base();
    expect(base.canSkipExpressionByKeys(runner, { src: 1 }), "src is not used").toBe(true);
    runner.getVariables().push("src");
    expect(base.canSkipExpressionByKeys(runner, { src: 1 }), "src is pushed").toBe(false);
    runner.getVariables()[1] = "other";
    expect(base.canSkipExpressionByKeys(runner, { src: 1 }), "src is replaced").toBe(true);
    expect(base.canSkipExpressionByKeys(runner, { other: 1 }), "other is used").toBe(false);
  });
});
describe("The skip check shares each name's parsed parts within a survey", () => {
  const getSlot = (survey: SurveyModel, name: string): any =>
    (<any>survey.getQuestionByName(name)).getExpressionByProperty("visibleIf").getVariablesInfo()[0];
  test("two runners with the same name hold the same item after the first answer", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "x" },
        { type: "text", name: "a", visibleIf: "{q1} = 1" },
        { type: "text", name: "b", visibleIf: "{q1} = 1" }
      ]
    });
    survey.setValue("x", 1);
    const a = getSlot(survey, "a");
    expect(a, "a's slot is filled").toBeTruthy();
    expect(a.name, "a's slot name").toBe("q1");
    expect(getSlot(survey, "b"), "b holds a's item").toBe(a);
  });
  test("names that differ only in letter case hold their own items", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "x" },
        { type: "text", name: "a", visibleIf: "{q1} = 1" },
        { type: "text", name: "c", visibleIf: "{Q1} = 1" }
      ]
    });
    const a = survey.getQuestionByName("a");
    const c = survey.getQuestionByName("c");
    expect(a.isVisible, "at start: a").toBe(false);
    expect(c.isVisible, "at start: c").toBe(false);
    survey.setValue("q1", 1);
    expect(a.isVisible, "q1 = 1: a").toBe(true);
    expect(c.isVisible, "q1 = 1: c").toBe(true);
    expect(getSlot(survey, "a").name, "q1 = 1: a's slot name").toBe("q1");
    expect(getSlot(survey, "c").name, "q1 = 1: c's slot name").toBe("Q1");
    expect(getSlot(survey, "c"), "q1 = 1: two items").not.toBe(getSlot(survey, "a"));
    survey.setValue("x", 1);
    expect(a.isVisible, "x = 1: a").toBe(true);
    expect(c.isVisible, "x = 1: c").toBe(true);
    expect(getSlot(survey, "a").name, "x = 1: a's slot name").toBe("q1");
    expect(getSlot(survey, "c").name, "x = 1: c's slot name").toBe("Q1");
    expect(getSlot(survey, "c"), "x = 1: two items").not.toBe(getSlot(survey, "a"));
  });
  test("a runner whose expression changes to a name in the survey's map gets that item", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "b" },
        { type: "text", name: "x" },
        { type: "text", name: "p", visibleIf: "{a} = 1" },
        { type: "text", name: "q", visibleIf: "{b} = 1" }
      ]
    });
    const p = survey.getQuestionByName("p");
    const q = survey.getQuestionByName("q");
    survey.setValue("x", 1);
    expect(getSlot(survey, "q").name, "q's slot before the change").toBe("b");
    const runner = (<any>q).getExpressionByProperty("visibleIf");
    q.visibleIf = "{a} = 2";
    expect((<any>q).getExpressionByProperty("visibleIf"), "the runner object is kept").toBe(runner);
    expect(q.isVisible, "visibleIf is {a} = 2").toBe(false);
    survey.setValue("x", 2);
    expect(getSlot(survey, "q").name, "q's slot after the change").toBe("a");
    survey.setValue("a", 2);
    expect(q.isVisible, "a = 2: q").toBe(true);
    expect(p.isVisible, "a = 2: p").toBe(false);
    survey.setValue("a", 1);
    expect(q.isVisible, "a = 1: q").toBe(false);
    expect(p.isVisible, "a = 1: p").toBe(true);
    survey.setValue("b", 1);
    expect(q.isVisible, "b = 1: q").toBe(false);
    expect(getSlot(survey, "q"), "q holds p's item").toBe(getSlot(survey, "p"));
  });
  test("a survey trigger's names are built once per survey", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "text", name: "x" },
        { type: "text", name: "dst" },
        { type: "text", name: "q", visibleIf: "{a} = 1" }
      ],
      triggers: [{ type: "setvalue", expression: "{a} = 1", setToName: "dst", setValue: "done" }]
    });
    survey.setValue("x", 1);
    const spy = vi.spyOn(<any>ValueGetter.prototype, "getNameInfo");
    try {
      survey.setValue("x", 2);
      expect(survey.getValue("dst"), "x = 2: dst").toBeUndefined();
      survey.setValue("a", 1);
      expect(survey.getValue("dst"), "a = 1: dst").toBe("done");
      expect(survey.getQuestionByName("q").isVisible, "a = 1: q").toBe(true);
      expect(spy, "names parsed after the first answer").toHaveBeenCalledTimes(0);
    } finally {
      spy.mockRestore();
    }
  });
  test("two surveys from the same JSON do not share items", () => {
    const json = {
      elements: [
        { type: "text", name: "q1" },
        { type: "text", name: "x" },
        { type: "text", name: "a", visibleIf: "{q1} = 1" },
        { type: "text", name: "b", visibleIf: "{q1} = 1" }
      ]
    };
    const survey1 = new SurveyModel(json);
    const survey2 = new SurveyModel(json);
    survey1.setValue("x", 1);
    survey2.setValue("x", 1);
    const a1 = getSlot(survey1, "a");
    const a2 = getSlot(survey2, "a");
    expect(a1, "survey 1: a's slot is filled").toBeTruthy();
    expect(a2, "survey 2: a's slot is filled").toBeTruthy();
    expect(a2, "across the surveys").not.toBe(a1);
    expect(getSlot(survey1, "b"), "within survey 1").toBe(a1);
    expect(getSlot(survey2, "b"), "within survey 2").toBe(a2);
  });
});
// The calculated values a calculated value uses run first. They are found by the names its expression
// uses, matched exactly, and run in the order of the survey's list
describe("CalculatedValues: find the calculated values they use", () => {
  const registerTick = () => {
    const log = { counts: {} as { [name: string]: number }, sequence: [] as Array<string> };
    FunctionFactory.Instance.register("tick", (params: any[]) => {
      const name = params[0];
      log.counts[name] = (log.counts[name] || 0) + 1;
      log.sequence.push(name);
      return params[1];
    });
    const reset = () => {
      log.counts = {};
      log.sequence = [];
    };
    return { log, reset };
  };
  const createSurvey = (calculatedValues: Array<any>): SurveyModel => {
    return new SurveyModel({
      elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }],
      calculatedValues: calculatedValues
    });
  };
  test("a chain declared in reverse order calculates the values it uses first, and nothing runs on an unrelated answer", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c2} + 1)" },
        { name: "c2", expression: "tick('c2', {c3} * 2)" },
        { name: "c3", expression: "tick('c3', {a})" }
      ]);
      reset();
      survey.setValue("a", 1);
      expect(survey.getVariable("c1"), "c1 after a = 1").toBe(3);
      expect(survey.getVariable("c2"), "c2 after a = 1").toBe(2);
      expect(survey.getVariable("c3"), "c3 after a = 1").toBe(1);
      expect(log.counts, "calls after a = 1").toEqual({ c3: 1, c2: 2, c1: 2 });
      reset();
      survey.setValue("b", 1);
      expect(survey.getVariable("c1"), "c1 after b = 1").toBe(3);
      expect(survey.getVariable("c2"), "c2 after b = 1").toBe(2);
      expect(survey.getVariable("c3"), "c3 after b = 1").toBe(1);
      expect(log.counts, "calls after b = 1").toEqual({});
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("a reference in another letter case is not a dependent: the next pass corrects the value", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {C2} + 1)" },
        { name: "c2", expression: "tick('c2', {a})" }
      ]);
      reset();
      survey.setValue("a", 1);
      expect(survey.getVariable("c1"), "c1 after a = 1").toBe(2);
      expect(survey.getVariable("c2"), "c2 after a = 1").toBe(1);
      expect(log.counts, "calls after a = 1").toEqual({ c2: 1, c1: 1 });
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("a calculated value renamed at runtime is found under its new name", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c9} + 1)" },
        { name: "c2", expression: "tick('c2', {a})" }
      ]);
      survey.setValue("a", 1);
      survey.calculatedValues[1].name = "c9";
      reset();
      survey.setValue("a", 2);
      expect(survey.getVariable("c1"), "c1 after a = 2").toBe(3);
      expect(survey.getVariable("c9"), "c9 after a = 2").toBe(2);
      expect(log.counts, "calls after a = 2").toEqual({ c2: 1, c1: 2 });
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("a calculated value added at the start of the list, then one removed", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c2", expression: "tick('c2', {a})" }
      ]);
      survey.setValue("a", 1);
      survey.calculatedValues.unshift(new CalculatedValue("c1", "tick('c1', {c2} * 10)"));
      reset();
      survey.setValue("a", 2);
      expect(survey.getVariable("c1"), "c1 after a = 2").toBe(20);
      expect(survey.getVariable("c2"), "c2 after a = 2").toBe(2);
      expect(log.counts, "calls after a = 2").toEqual({ c2: 1, c1: 2 });
      survey.calculatedValues.splice(1, 1);
      reset();
      survey.setValue("a", 3);
      expect(survey.getVariable("c1"), "c1 after a = 3").toBe(20);
      expect(survey.getVariable("c2"), "c2 after a = 3: the variable stays").toBe(2);
      expect(log.counts, "calls after a = 3").toEqual({});
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("an expression replaced in place uses its new variables", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c2} + 1)" },
        { name: "c2", expression: "tick('c2', {a})" },
        { name: "c3", expression: "tick('c3', {b})" }
      ]);
      const c1: any = survey.calculatedValues[0];
      survey.setValue("a", 1);
      survey.setValue("b", 5);
      const runner = c1.expressionRunner;
      c1.expression = "tick('c1', {c3} + 100)";
      reset();
      survey.setValue("b", 6);
      expect(c1.expressionRunner, "the runner object stays the same").toBe(runner);
      expect(survey.getVariable("c1"), "c1 after b = 6").toBe(106);
      expect(survey.getVariable("c2"), "c2 after b = 6").toBe(1);
      expect(survey.getVariable("c3"), "c3 after b = 6").toBe(6);
      expect(log.counts, "calls after b = 6").toEqual({ c3: 1, c1: 2 });
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("a dotted reference to a calculated value is not a dependent", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c2.x})" },
        { name: "c2", expression: "tick('c2', {a})" }
      ]);
      reset();
      survey.setValue("a", { x: 7 });
      expect(survey.getVariable("c1"), "c1 after a = { x: 7 }").toBe(7);
      expect(survey.getVariable("c2"), "c2 after a = { x: 7 }").toEqual({ x: 7 });
      expect(log.counts, "calls after a = { x: 7 }").toEqual({ c2: 1, c1: 1 });
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("dependents run in list order, not in the order the expression names them", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c3} + {c2})" },
        { name: "c2", expression: "tick('c2', {a})" },
        { name: "c3", expression: "tick('c3', {a} * 10)" }
      ]);
      reset();
      survey.setValue("a", 1);
      expect(survey.getVariable("c1"), "c1 after a = 1").toBe(11);
      expect(survey.getVariable("c2"), "c2 after a = 1").toBe(1);
      expect(survey.getVariable("c3"), "c3 after a = 1").toBe(10);
      expect(log.counts, "calls after a = 1").toEqual({ c2: 1, c3: 1, c1: 2 });
      expect(log.sequence, "sequence after a = 1").toEqual(["c2", "c3", "c1", "c1"]);
      reset();
      survey.setValue("b", 1);
      expect(survey.getVariable("c1"), "c1 after b = 1").toBe(11);
      expect(survey.getVariable("c2"), "c2 after b = 1").toBe(1);
      expect(survey.getVariable("c3"), "c3 after b = 1").toBe(10);
      expect(log.counts, "calls after b = 1").toEqual({});
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("the runner's variables array grows in place after the dependents were found", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {a})" },
        { name: "c2", expression: "tick('c2', {a} * 10)" }
      ]);
      const c1: any = survey.calculatedValues[0];
      survey.setValue("a", 1);
      reset();
      survey.setValue("a", 2);
      expect(log.sequence, "sequence after a = 2: c2 is not a dependent yet").toEqual(["c1", "c2"]);
      const variables = c1.expressionRunner.getVariables();
      variables.push("c2");
      reset();
      survey.setValue("a", 3);
      expect(c1.expressionRunner.getVariables(), "the array stays the same object").toBe(variables);
      expect(survey.getVariable("c1"), "c1 after a = 3").toBe(3);
      expect(survey.getVariable("c2"), "c2 after a = 3").toBe(30);
      expect(log.counts, "calls after a = 3").toEqual({ c2: 1, c1: 2 });
      expect(log.sequence, "sequence after a = 3").toEqual(["c2", "c1", "c1"]);
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("two calculated values with the same name both run before their reader, in list order", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c2} + 1)" },
        { name: "c2", expression: "tick('c2a', {a} + 1)" },
        { name: "c2", expression: "tick('c2b', 1 + {a})" }
      ]);
      reset();
      survey.setValue("a", 1);
      expect(survey.getVariable("c1"), "c1 after a = 1").toBe(3);
      expect(survey.getVariable("c2"), "c2 after a = 1").toBe(2);
      expect(log.sequence, "sequence after a = 1").toEqual(["c2a", "c2b", "c1", "c1"]);
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("an indexed reference to a calculated value is not a dependent", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c2[0]})" },
        { name: "c2", expression: "tick('c2', {a})" }
      ]);
      reset();
      survey.setValue("a", 1);
      expect(survey.getVariable("c2"), "c2 after a = 1").toBe(1);
      expect(log.sequence, "sequence after a = 1: the rerun runs c1 only").toEqual(["c2", "c1"]);
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("a calculated value named like a question is a dependent of the value that reads the name", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {b} + 1)" },
        { name: "b", expression: "tick('b', {a} * 10)" }
      ]);
      reset();
      survey.setValue("a", 1);
      expect(survey.getVariable("c1"), "c1 after a = 1").toBe(11);
      expect(survey.getVariable("b"), "b after a = 1").toBe(10);
      expect(log.sequence, "sequence after a = 1").toEqual(["b", "c1", "c1"]);
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  test("one pass reads the names of the calculated values a number of times linear in their count", () => {
    const count = 1000;
    const calculatedValues = new Array<any>();
    for (let i = 0; i < count; i++) {
      calculatedValues.push({ name: "v" + i, expression: "{a} + " + i });
    }
    const survey = createSurvey(calculatedValues);
    let reads = 0;
    const getPropertyValue = Base.prototype.getPropertyValue;
    Base.prototype.getPropertyValue = function (name: string, ...args: Array<any>) {
      if (name === "name" && this instanceof CalculatedValue) reads++;
      return (<any>getPropertyValue).call(this, name, ...args);
    };
    try {
      survey.runExpressions();
    } finally {
      Base.prototype.getPropertyValue = getPropertyValue;
    }
    expect(survey.getVariable("v999"), "the values ran").toBeDefined();
    expect(reads, "name reads in one pass").toBeLessThan(20 * count);
  });
  test("doCalculation called with the list only runs the dependencies found in that list", () => {
    const { log, reset } = registerTick();
    try {
      const survey = createSurvey([
        { name: "c1", expression: "tick('c1', {c2} + 1)" },
        { name: "c2", expression: "tick('c2', {a} * 10)" }
      ]);
      survey.setValue("a", 1);
      const reader = survey.calculatedValues[0];
      survey.calculatedValues.forEach(item => item.resetCalculation());
      reset();
      reader.doCalculation(survey.calculatedValues, { survey: survey });
      expect(log.sequence, "the whole list").toEqual(["c2", "c1"]);
      survey.calculatedValues.forEach(item => item.resetCalculation());
      reset();
      reader.doCalculation([reader], { survey: survey });
      expect(log.sequence, "the reader alone").toEqual(["c1"]);
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  });
  // A handler of onVariableChanged runs inside the pass, so it can change the list while the pass runs
  const runWithHandler = (calculatedValues: Array<any>, handler: (survey: SurveyModel, name: string) => boolean): Array<any> => {
    const { log, reset } = registerTick();
    try {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "q" }], calculatedValues: calculatedValues });
      const events = new Array<string>();
      let isDone = false;
      survey.onVariableChanged.add((_, options) => {
        events.push(options.name + "=" + options.value);
        if (!isDone) isDone = handler(survey, options.name);
      });
      const results = new Array<any>();
      for (const value of [1, 2]) {
        reset();
        events.length = 0;
        survey.setValue("q", value);
        const values = {};
        survey.getVariableNames().forEach(name => values[name] = survey.getVariable(name));
        results.push({ values: values, events: events.slice(), sequence: log.sequence.slice() });
      }
      return results;
    } finally {
      FunctionFactory.Instance.unregister("tick");
    }
  };
  const tickValue = (name: string, expression: string): any => ({ name: name, expression: "tick('" + name + "', " + expression + ")" });
  test("a handler removes, during a pass, a calculated value that a later one reads", () => {
    const results = runWithHandler(
      [tickValue("a", "{q} + 1"), tickValue("b", "{q} + 10"), tickValue("c", "{q} * 2"), tickValue("d", "{e} + {c}"), tickValue("e", "{q} + 100")],
      (survey, name) => name === "a" && (survey.calculatedValues.splice(4, 1), true));
    expect(results[0], "after q = 1").toEqual({ values: { a: 2, b: 11, c: 2, d: 102, e: 100 }, events: ["a=2", "b=11", "c=2", "d=102"], sequence: ["a", "b", "c", "d", "d"] });
    expect(results[1], "after q = 2").toEqual({ values: { a: 3, b: 12, c: 4, d: 104, e: 100 }, events: ["a=3", "b=12", "c=4", "d=104"], sequence: ["a", "b", "c", "d", "d"] });
  });
  test("a handler adds, during a pass, a second calculated value with a name a reader reads", () => {
    const results = runWithHandler(
      [tickValue("a", "{q} + 1"), tickValue("b", "{q} + 10"), tickValue("c", "{q} * 2"), tickValue("d", "{e} + {c}"), tickValue("e", "{q} + 100")],
      (survey, name) => name === "a" && (survey.calculatedValues.push(new CalculatedValue("e", "tick('e2', 100 + {q})")), true));
    // The pass finds dependencies in the list it started with: in it, the value added runs after its reader
    expect(results[0], "after q = 1").toEqual({ values: { a: 2, b: 11, c: 2, d: 103, e: 101 }, events: ["a=2", "e=101", "b=11", "c=2", "d=103"], sequence: ["a", "e2", "b", "c", "e", "d", "e2", "d"] });
    expect(results[1], "after q = 2").toEqual({ values: { a: 3, b: 12, c: 4, d: 106, e: 102 }, events: ["a=3", "b=12", "c=4", "e=102", "d=106"], sequence: ["a", "b", "c", "e", "e2", "d", "d"] });
  });
  test("a handler renames, while a reader runs its dependencies, the next one", () => {
    const results = runWithHandler(
      [tickValue("a", "{q} + 1"), tickValue("d", "{e} + {f}"), tickValue("e", "{q} + 100"), tickValue("f", "{q} + 1000")],
      (survey, name) => name === "e" && (survey.getCalculatedValueByName("f").name = "f2", true));
    expect(results[0], "after q = 1").toEqual({ values: { a: 2, d: 1101, e: 101, f: 1000, f2: 1001 }, events: ["a=2", "e=101", "d=1101", "f2=1001"], sequence: ["a", "e", "d", "f", "d"] });
    expect(results[1], "after q = 2").toEqual({ values: { a: 3, d: 1102, e: 102, f: 1000, f2: 1002 }, events: ["a=3", "e=102", "d=1102", "f2=1002"], sequence: ["a", "e", "d", "f", "d"] });
  });
  test("a handler removes, while a reader runs its dependencies, the first value of the list", () => {
    const results = runWithHandler(
      [tickValue("a", "{q} + 1"), tickValue("d", "{e} + {f}"), tickValue("e", "{q} + 100"), tickValue("f", "{q} + 1000")],
      (survey, name) => name === "e" && (survey.calculatedValues.splice(0, 1), true));
    expect(results[0], "after q = 1").toEqual({ values: { a: 2, d: 1102, e: 101, f: 1001 }, events: ["a=2", "e=101", "d=1101", "f=1001", "d=1102"], sequence: ["a", "e", "d", "f", "d"] });
    expect(results[1], "after q = 2").toEqual({ values: { a: 2, d: 1104, e: 102, f: 1002 }, events: ["e=102", "f=1002", "d=1104"], sequence: ["e", "f", "d", "d"] });
  });
});
describe("CalculatedValues at load: only the calculated values of a cycle run again", () => {
  const registerLoadCounter = () => {
    const counts: { [name: string]: number } = {};
    FunctionFactory.Instance.register({
      name: "loadCount",
      func: (params: any[]) => {
        counts[params[0]] = (counts[params[0]] || 0) + 1;
        return params[1];
      },
      resultDependsOn: "parameters"
    });
    return counts;
  };
  test("a cycle reaches the same values at load, with the same number of evaluations", () => {
    const counts = registerLoadCounter();
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "x" }],
        calculatedValues: [
          { name: "a", expression: "loadCount('a', {b} + {x})" },
          { name: "b", expression: "loadCount('b', {a} + 1)" }
        ]
      });
      expect(survey.getVariable("a"), "a after load").toBe(11);
      expect(survey.getVariable("b"), "b after load").toBe(11);
      expect(counts, "evaluations at load").toEqual({ a: 11, b: 11 });
    } finally {
      FunctionFactory.Instance.unregister("loadCount");
    }
  });
  test("a calculated value and the conditions that read it are evaluated once at load", () => {
    const counts = registerLoadCounter();
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "v", visibleIf: "loadCount('visibleIf', {cv}) = 1" },
          { type: "radiogroup", name: "r", choices: [{ value: 1, visibleIf: "loadCount('choice', {cv}) = 1" }, 2] }
        ],
        calculatedValues: [{ name: "cv", expression: "loadCount('cv', 1)" }]
      });
      expect(survey.getVariable("cv"), "cv after load").toBe(1);
      expect(survey.getQuestionByName("v").isVisible, "v is visible").toBe(true);
      expect(survey.getQuestionByName("r").visibleChoices.length, "the choice is visible").toBe(2);
      expect(counts, "evaluations at load").toEqual({ cv: 1, visibleIf: 1, choice: 1 });
    } finally {
      FunctionFactory.Instance.unregister("loadCount");
    }
  });
  test("a default value expression that reads a calculated value still gets a second pass at load", () => {
    const counts = registerLoadCounter();
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "text", name: "v", visibleIf: "loadCount('visibleIf', {cv}) = 1" },
          { type: "radiogroup", name: "r", choices: [{ value: 1, visibleIf: "loadCount('choice', {cv}) = 1" }, 2] },
          { type: "text", name: "d", defaultValueExpression: "loadCount('default', {cv})" }
        ],
        calculatedValues: [{ name: "cv", expression: "loadCount('cv', 1)" }]
      });
      expect(survey.getValue("d"), "d after load").toBe(1);
      expect(survey.getQuestionByName("v").isVisible, "v is visible").toBe(true);
      expect(counts, "evaluations at load").toEqual({ default: 3, cv: 2, visibleIf: 2, choice: 2 });
    } finally {
      FunctionFactory.Instance.unregister("loadCount");
    }
  });
  test("a value a survey trigger sets when a calculated value changes reaches the conditions and the calculated values that read it", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q2" }, { type: "text", name: "q3", visibleIf: "{q2} = 5" }],
      triggers: [{ type: "setvalue", expression: "{cv} = 1", setToName: "q2", setValue: 5 }],
      calculatedValues: [
        { name: "cv2", expression: "{q2} + 1" },
        { name: "cv", expression: "1" }
      ]
    });
    expect(survey.getValue("q2"), "q2 after load").toBe(5);
    expect(survey.getQuestionByName("q3").isVisible, "q3 is visible").toBe(true);
    expect(survey.getVariable("cv2"), "cv2 after load").toBe(6);
  });
  test("a value an onVariableChanged handler sets when a calculated value changes reaches the conditions and the calculated values that read it", () => {
    const survey = new SurveyModel();
    survey.onVariableChanged.add((_, options) => {
      if (options.name === "cv") survey.setValue("q2", 5);
    });
    survey.fromJSON({
      elements: [{ type: "text", name: "q2" }, { type: "text", name: "q3", visibleIf: "{q2} = 5" }],
      calculatedValues: [
        { name: "cv2", expression: "{q2} + 1" },
        { name: "cv", expression: "1" }
      ]
    });
    expect(survey.getValue("q2"), "q2 after load").toBe(5);
    expect(survey.getQuestionByName("q3").isVisible, "q3 is visible").toBe(true);
    expect(survey.getVariable("cv2"), "cv2 after load").toBe(6);
  });
  test("a calculated value declared after the one that reads it gives its value at load: by its name, in another letter case and through a path", () => {
    const check = (expression: string, bValue: string, caseName: string) => {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "q", visibleIf: "{a} = 3" }],
        calculatedValues: [
          { name: "a", expression: expression },
          { name: "b", expression: bValue }
        ]
      });
      expect(survey.getVariable("a"), caseName + ": a after load").toBe(3);
      expect(survey.getQuestionByName("q").isVisible, caseName + ": q is visible").toBe(true);
    };
    check("{b} + 1", "2", "by its name");
    check("{B} + 1", "2", "in another letter case");
    check("{b[0]} + 1", "[2, 3]", "through a path");
  });
  test("a calculated value whose first result is undefined gets the value of a later one it reads in another letter case", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q", visibleIf: "{a} = 2" }],
      calculatedValues: [
        { name: "a", expression: "{B}" },
        { name: "b", expression: "2" }
      ]
    });
    expect(survey.getVariable("a"), "a after load").toBe(2);
    expect(survey.getQuestionByName("q").isVisible, "q is visible").toBe(true);
  });
  test("a cycle of three calculated values that settles after several loops reaches the same values at load", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "x", defaultValue: 1 }],
      calculatedValues: [
        { name: "a", expression: "iif({c} > 0, {c}, 1)" },
        { name: "b", expression: "{a} + {x}" },
        { name: "c", expression: "iif({b} >= 3, 3, {b})" }
      ]
    });
    expect(survey.getVariable("a"), "a after load").toBe(3);
    expect(survey.getVariable("b"), "b after load").toBe(4);
    expect(survey.getVariable("c"), "c after load").toBe(3);
  });
  test("a calculated value that reads a cycle gets the cycle's final value at load, declared before or after it", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "x" }],
      calculatedValues: [
        { name: "c0", expression: "{a} * 2" },
        { name: "a", expression: "{b} + {x}" },
        { name: "b", expression: "{a} + 1" },
        { name: "c", expression: "{a} * 2" }
      ]
    });
    expect(survey.getVariable("a"), "a after load").toBe(11);
    expect(survey.getVariable("b"), "b after load").toBe(11);
    expect(survey.getVariable("c0"), "c0 after load").toBe(22);
    expect(survey.getVariable("c"), "c after load").toBe(22);
  });
  test("a cycle and a default value expression that reads it share the bound of the load's passes", () => {
    const counts = registerLoadCounter();
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "x" }, { type: "text", name: "d", defaultValueExpression: "{a}" }],
        calculatedValues: [
          { name: "a", expression: "loadCount('a', {b} + {x})" },
          { name: "b", expression: "{a} + 1" }
        ]
      });
      expect(survey.getVariable("a"), "a after load").toBe(11);
      expect(survey.getVariable("b"), "b after load").toBe(11);
      expect(survey.getValue("d"), "d after load").toBe(11);
      expect(counts, "evaluations of a at load").toEqual({ a: 11 });
    } finally {
      FunctionFactory.Instance.unregister("loadCount");
    }
  });
  test("a custom function that does not say what its result depends on gets a second pass at load", () => {
    FunctionFactory.Instance.register("readLaterValue", function (this: any) {
      return this.survey.getVariable("b");
    });
    try {
      const survey = new SurveyModel({
        calculatedValues: [
          { name: "a", expression: "readLaterValue() + 1" },
          { name: "b", expression: "2" }
        ]
      });
      expect(survey.getVariable("a"), "a after load").toBe(3);
    } finally {
      FunctionFactory.Instance.unregister("readLaterValue");
    }
  });
  test("propertyValue() in a calculated value reads the element state the conditions set at load", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "x" }, { type: "text", name: "q1", visibleIf: "{x} = 1" }],
      calculatedValues: [{ name: "cv", expression: "propertyValue('q1', 'isVisible')" }]
    });
    expect(survey.getQuestionByName("q1").isVisible, "q1 is hidden").toBe(false);
    expect(survey.getVariable("cv"), "cv after load").toBe(false);
  });
  test("an onExpressionRunning handler that makes a calculated value read a later one gets a second pass at load", () => {
    const survey = new SurveyModel();
    survey.onExpressionRunning.add((_, options) => {
      if ((<any>options.element).name === "a" && options.propertyName === "expression") {
        options.expression = "{b} + 1";
      }
    });
    survey.fromJSON({
      calculatedValues: [
        { name: "a", expression: "1" },
        { name: "b", expression: "2" }
      ]
    });
    expect(survey.getVariable("a"), "a after load").toBe(3);
  });
  test("an answer after load runs the same passes as before", () => {
    const counts = registerLoadCounter();
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "x" }, { type: "text", name: "v", visibleIf: "loadCount('v', {cv}) = 2" }],
        calculatedValues: [{ name: "cv", expression: "loadCount('cv', {x} + 1)" }]
      });
      for (const key in counts) delete counts[key];
      survey.setValue("x", 1);
      expect(survey.getVariable("cv"), "cv after x = 1").toBe(2);
      expect(survey.getQuestionByName("v").isVisible, "v is visible").toBe(true);
      expect(counts, "evaluations after x = 1").toEqual({ cv: 1, v: 2 });
    } finally {
      FunctionFactory.Instance.unregister("loadCount");
    }
  });
});
describe("CalculatedValues: custom functions that read element state", () => {
  test("a calculated value whose custom function reads a matrix row's visibility sees the row shown in the same pass, #12284", () => {
    FunctionFactory.Instance.register("rowShown", function (this: any) {
      const row = this.survey.getQuestionByName("m").rows.filter((r: any) => r.value === "r2")[0];
      return !!row && row.isVisible;
    });
    try {
      const survey = new SurveyModel({
        elements: [
          { type: "radiogroup", name: "gate", choices: ["show", "hide"] },
          { type: "matrix", name: "m", columns: [1, 2], rows: ["r1", { value: "r2", visibleIf: "{gate} = 'show'" }] },
          { type: "text", name: "note" },
          { type: "text", name: "q", visibleIf: "{shown} = true" }
        ],
        calculatedValues: [{ name: "shown", expression: "rowShown({gate}, {note})" }]
      });
      const row = survey.getQuestionByName("m").rows[1];
      expect(row.isVisible, "r2 is hidden after load").toBe(false);
      expect(survey.getVariable("shown"), "shown after load").toBe(false);
      survey.setValue("gate", "show");
      expect(row.isVisible, "r2 is visible").toBe(true);
      expect(survey.getVariable("shown"), "shown after gate = show").toBe(true);
      expect(survey.getQuestionByName("q").isVisible, "q reads the new value of shown").toBe(true);
      survey.setValue("gate", "hide");
      expect(row.isVisible, "r2 is hidden again").toBe(false);
      expect(survey.getVariable("shown"), "shown after gate = hide").toBe(false);
      expect(survey.getQuestionByName("q").isVisible, "q is hidden again").toBe(false);
    } finally {
      FunctionFactory.Instance.unregister("rowShown");
    }
  });
  test("a calculated value whose custom function reads a question's visibility sees the question shown in the same pass", () => {
    FunctionFactory.Instance.register("isShown", function (this: any, params: any[]) {
      return this.survey.getQuestionByName(params[0]).isVisible;
    });
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "x" }, { type: "text", name: "q1", visibleIf: "{x} = 1" }],
        calculatedValues: [{ name: "cv", expression: "isShown('q1', {x})" }]
      });
      expect(survey.getVariable("cv"), "cv after load").toBe(false);
      survey.setValue("x", 1);
      expect(survey.getVariable("cv"), "cv after x = 1").toBe(true);
      survey.setValue("x", 2);
      expect(survey.getVariable("cv"), "cv after x = 2").toBe(false);
    } finally {
      FunctionFactory.Instance.unregister("isShown");
    }
  });
  test("a calculated value whose functions depend on their parameters only does not run again after a visibility change", () => {
    const counts: { [name: string]: number } = {};
    FunctionFactory.Instance.register({
      name: "loadCount",
      func: (params: any[]) => {
        counts[params[0]] = (counts[params[0]] || 0) + 1;
        return params[1];
      },
      resultDependsOn: "parameters"
    });
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "x" }, { type: "text", name: "q1", visibleIf: "{x} = 1" }],
        calculatedValues: [{ name: "cv", expression: "loadCount('cv', {x})" }]
      });
      for (const key in counts) delete counts[key];
      survey.setValue("x", 1);
      expect(survey.getQuestionByName("q1").isVisible, "q1 is visible").toBe(true);
      expect(counts, "evaluations after x = 1: the rerun that cv requests does not run cv").toEqual({ cv: 1 });
    } finally {
      FunctionFactory.Instance.unregister("loadCount");
    }
  });
});

describe("CalculatedValues: a NaN result is not a change", () => {
  test("A calculated value that gives NaN does not run extra conditions passes", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }, { type: "text", name: "t" }],
      calculatedValues: [{ name: "calc", expression: "round({a})" }]
    });
    expect(Number.isNaN(survey.getVariable("calc")), "round() of an empty value is NaN").toBe(true);
    const runs = vi.spyOn(<any>survey, "runConditionsCore");
    survey.setValue("t", "x");
    expect(runs, "one pass for the first change").toHaveBeenCalledTimes(1);
    runs.mockClear();
    survey.setValue("t", "y");
    expect(runs, "one pass for the second change").toHaveBeenCalledTimes(1);
    runs.mockRestore();
  });
});

describe("CalculatedValues: calculateOnComplete", () => {
  const runs: { [name: string]: number } = {};
  function withCountRun(func: () => void): void {
    for (const key in runs) delete runs[key];
    FunctionFactory.Instance.register("countRun", (params: any[]) => {
      runs[params[0]] = (runs[params[0]] || 0) + 1;
      return params[1];
    });
    try {
      func();
    } finally {
      FunctionFactory.Instance.unregister("countRun");
    }
  }
  test("calculateOnComplete is visible in Creator's property grid", () => {
    expect(Serializer.findProperty("calculatedvalue", "calculateOnComplete").visible).toBe(true);
  });
  test("The load and edits do not run a flagged value, the completion runs it once", () => {
    withCountRun(() => {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "a" }, { type: "text", name: "b" }],
        calculatedValues: [{ name: "calc_1", expression: "countRun('calc_1', {a} + {b})", includeIntoResult: true, calculateOnComplete: true }]
      });
      survey.setValue("a", 1);
      survey.setValue("b", 2);
      expect(runs.calc_1 || 0, "no run before completion").toBe(0);
      expect(survey.data, "no calc_1 before completion").toEqual({ a: 1, b: 2 });
      expect(survey.getVariable("calc_1"), "no variable before completion").toBeUndefined();
      let dataOnComplete: any;
      survey.onComplete.add(sender => { dataOnComplete = sender.data; });
      survey.completeLastPage();
      expect(runs.calc_1, "one run at completion").toBe(1);
      expect(dataOnComplete, "onComplete sees calc_1").toEqual({ a: 1, b: 2, calc_1: 3 });
      expect(survey.data, "the completed data has calc_1").toEqual({ a: 1, b: 2, calc_1: 3 });
    });
  });
  test("A flagged value reads another flagged value, in both declaration orders", () => {
    const calc1 = { name: "calc_1", expression: "countRun('calc_1', {a} * 2)", calculateOnComplete: true };
    const calc2 = { name: "calc_2", expression: "countRun('calc_2', {calc_1} + 1)", includeIntoResult: true, calculateOnComplete: true };
    [[calc1, calc2], [calc2, calc1]].forEach((calculatedValues, index) => {
      withCountRun(() => {
        const survey = new SurveyModel({ elements: [{ type: "text", name: "a" }], calculatedValues: calculatedValues });
        survey.setValue("a", 3);
        expect(runs, "no runs before completion, order #" + index).toEqual({});
        survey.completeLastPage();
        expect(runs, "each value runs once, order #" + index).toEqual({ calc_1: 1, calc_2: 1 });
        expect(survey.data, "calc_2 is right, order #" + index).toEqual({ a: 3, calc_2: 7 });
      });
    });
  });
  test("An eager value next to a flagged one: the flagged value fires nothing, an eager reader does not run it", () => {
    withCountRun(() => {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "a" }],
        calculatedValues: [
          { name: "calc_e", expression: "{a} + 1" },
          { name: "calc_f", expression: "countRun('calc_f', {a} + 2)", includeIntoResult: true, calculateOnComplete: true },
          { name: "calc_m", expression: "{calc_f}" }
        ]
      });
      const names: Array<string> = [];
      survey.onVariableChanged.add((_, options) => { names.push(options.name); });
      survey.setValue("a", 1);
      expect(survey.getVariable("calc_e"), "the eager value runs").toBe(2);
      expect(names, "only the eager value fires onVariableChanged").toEqual(["calc_e"]);
      expect(runs.calc_f || 0, "the eager reader does not run the flagged value").toBe(0);
      expect(survey.getVariable("calc_m"), "the eager reader reads an empty value").toBeUndefined();
      names.length = 0;
      survey.completeLastPage();
      expect(runs.calc_f, "one run at completion").toBe(1);
      expect(survey.getVariable("calc_f"), "the flagged value at completion").toBe(3);
      expect(names, "the completion's write fires no onVariableChanged").toEqual([]);
    });
  });
  test("The completion computes a flagged value after the invisible values are cleared", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "show" }, { type: "text", name: "q", visibleIf: "{show} = 1" }],
      calculatedValues: [
        { name: "calc_e", expression: "iif({q} notempty, 'has', 'none')", includeIntoResult: true },
        { name: "calc_f", expression: "iif({q} notempty, 'has', 'none')", includeIntoResult: true, calculateOnComplete: true }
      ]
    });
    survey.setValue("show", 1);
    survey.setValue("q", 5);
    survey.setValue("show", 2);
    expect(survey.getVariable("calc_e"), "the eager value before completion").toBe("has");
    survey.completeLastPage();
    expect(survey.data.q, "q is cleared").toBeUndefined();
    expect(survey.getVariable("calc_e"), "the eager value after the clear").toBe("none");
    expect(survey.getVariable("calc_f"), "the flagged value matches the eager one").toBe("none");
  });
  test("A flagged value reads a dynamic panel that is edited", () => {
    withCountRun(() => {
      const survey = new SurveyModel({
        elements: [{ type: "paneldynamic", name: "list", templateElements: [{ type: "text", name: "x" }] }],
        calculatedValues: [{ name: "calc_3", expression: "countRun('calc_3', sumInArray({list}, 'x'))", includeIntoResult: true, calculateOnComplete: true }]
      });
      const list = <QuestionPanelDynamicModel>survey.getQuestionByName("list");
      list.addPanel();
      list.addPanel();
      list.addPanel();
      list.panels[0].getQuestionByName("x").value = 1;
      list.panels[1].getQuestionByName("x").value = 10;
      list.panels[2].getQuestionByName("x").value = 100;
      list.panels[1].getQuestionByName("x").value = 20;
      list.removePanel(0);
      expect(runs.calc_3 || 0, "no run before completion").toBe(0);
      survey.completeLastPage();
      expect(runs.calc_3, "one run at completion").toBe(1);
      expect(survey.data.calc_3, "the sum of the panels left").toBe(120);
    });
  });
  test("Flagged values in a cycle run once each and fire nothing", () => {
    const json = {
      elements: [{ type: "text", name: "q" }],
      calculatedValues: [
        { name: "calc_a", expression: "{calc_b} + 1", includeIntoResult: true },
        { name: "calc_b", expression: "{calc_a} + 1", includeIntoResult: true }
      ]
    };
    const eager = new SurveyModel(json);
    expect({ calc_a: eager.getVariable("calc_a"), calc_b: eager.getVariable("calc_b") }, "eager at load").toEqual({ calc_a: 22, calc_b: 21 });
    json.calculatedValues.forEach(item => (<any>item).calculateOnComplete = true);
    const survey = new SurveyModel(json);
    const names: Array<string> = [];
    survey.onVariableChanged.add((_, options) => { names.push(options.name); });
    survey.completeLastPage();
    expect({ calc_a: survey.getVariable("calc_a"), calc_b: survey.getVariable("calc_b") }, "computed once").toEqual({ calc_a: 2, calc_b: 1 });
    expect(names, "no onVariableChanged").toEqual([]);
  });
  test("A data key with the name of a flagged value stays until completion, verifyData does not report it", () => {
    const json = {
      elements: [{ type: "text", name: "a" }],
      calculatedValues: [{ name: "calc_1", expression: "{a} + 1", calculateOnComplete: true }]
    };
    const survey = new SurveyModel(json);
    const issues = survey.setData({ a: 1, calc_1: 5 }, { reportUnknownProperties: true });
    expect(issues.filter(issue => issue.path === "calc_1"), "calc_1 is not an unknown property").toEqual([]);
    expect(survey.data, "the key stays before completion").toEqual({ a: 1, calc_1: 5 });
    survey.clearIncorrectValues(true);
    expect(survey.data, "clearIncorrectValues(true) keeps the key, as verifyData does").toEqual({ a: 1, calc_1: 5 });
    survey.completeLastPage();
    expect(survey.getVariable("calc_1"), "computed at completion").toBe(2);
    expect(survey.data, "the completion's write deletes the key").toEqual({ a: 1 });
  });
  test("onExpressionRunning does not fire for a flagged value before completion", () => {
    const survey = new SurveyModel();
    let count = 0;
    survey.onExpressionRunning.add((_, options) => { if ((<any>options.element)?.name === "calc_1") count++; });
    survey.fromJSON({
      elements: [{ type: "text", name: "a" }],
      calculatedValues: [{ name: "calc_1", expression: "{a} + 1", calculateOnComplete: true }]
    });
    survey.setValue("a", 1);
    survey.setValue("a", 2);
    survey.setValue("a", 3);
    expect(count, "no run, no event").toBe(0);
    survey.completeLastPage();
    expect(count, "the completion's run").toBe(1);
    expect(survey.getVariable("calc_1"), "computed at completion").toBe(4);
  });
  test("A pass builds its maps without the flagged values", () => {
    FunctionFactory.Instance.register("readsElements", (params: any[]) => params[0]);
    const positions = vi.spyOn(CalculatedValue, "getPositionsByName");
    const repeated = vi.spyOn(CalculatedValue, "getRepeatedAtLoad");
    try {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "a" }],
        calculatedValues: [
          { name: "calc_e", expression: "{a} + 1" },
          { name: "calc_f", expression: "readsElements({a})", calculateOnComplete: true }
        ]
      });
      survey.setValue("a", 1);
      const keys = () => positions.mock.results.map(res => [...res.value.keys()]);
      expect(keys().length > 0 && keys().every(names => names.join() === "calc_e"), "the positions of each pass").toBe(true);
      expect(repeated.mock.results.length, "the load builds its repeats once").toBe(1);
      expect(repeated.mock.results[0].value, "a flagged function that may read elements does not turn off the load's repeats").toEqual([]);
      survey.calculatedValues[1].calculateOnComplete = false;
      positions.mockClear();
      survey.setValue("a", 2);
      expect(keys().length > 0 && keys().every(names => names.join() === "calc_e,calc_f"), "turned off, the value is back in the passes").toBe(true);
      expect(survey.getVariable("calc_f"), "computed in the pass").toBe(2);
    } finally {
      positions.mockRestore();
      repeated.mockRestore();
      FunctionFactory.Instance.unregister("readsElements");
    }
  });
  test("The completion does not write a flagged value named __proto__ (Bug#11858)", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }],
      calculatedValues: [{ name: "__proto__", expression: "{a}", includeIntoResult: true, calculateOnComplete: true }]
    });
    survey.setValue("a", { polluted: 1 });
    survey.completeLastPage();
    expect(survey.getVariableNames(), "no variable").toEqual([]);
    expect(Object.getPrototypeOf(survey.data), "the data keeps its prototype").toBe(Object.prototype);
  });
  test("calculateOnComplete is serialized only when true; turning it off computes the value at once", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }],
      calculatedValues: [
        { name: "calc_1", expression: "{a} + 1", calculateOnComplete: true },
        { name: "calc_2", expression: "{a} + 2" }
      ]
    });
    expect(survey.calculatedValues[0].calculateOnComplete, "the property").toBe(true);
    expect(survey.calculatedValues[0].toJSON(), "serialized when true").toEqual({ name: "calc_1", expression: "{a} + 1", calculateOnComplete: true });
    expect(survey.calculatedValues[1].toJSON(), "not serialized when false").toEqual({ name: "calc_2", expression: "{a} + 2" });
    survey.setValue("a", 1);
    expect(survey.getVariable("calc_1"), "not computed while flagged").toBeUndefined();
    survey.calculatedValues[0].calculateOnComplete = false;
    expect(survey.getVariable("calc_1"), "computed at once").toBe(2);
    survey.setValue("a", 5);
    expect(survey.getVariable("calc_1"), "computed in the passes").toBe(6);
  });
  test("propertyDefaults flags every calculated value; clear() and a second completion; the complete trigger", () => {
    withCountRun(() => {
      const json = {
        elements: [{ type: "text", name: "a" }],
        calculatedValues: [{ name: "calc_1", expression: "countRun('calc_1', {a} + 1)", includeIntoResult: true }]
      };
      const survey = new SurveyModel(json, { propertyDefaults: { calculatedvalue: { calculateOnComplete: true } } });
      expect(survey.calculatedValues[0].calculateOnComplete, "the survey-wide default").toBe(true);
      survey.setValue("a", 1);
      expect(runs.calc_1 || 0, "no run before completion").toBe(0);
      survey.completeLastPage();
      expect(survey.data, "the first completion").toEqual({ a: 1, calc_1: 2 });
      survey.clear();
      survey.setValue("a", 4);
      expect(runs.calc_1, "no run after clear()").toBe(1);
      survey.completeLastPage();
      expect(runs.calc_1, "the second completion runs it again").toBe(2);
      expect(survey.data, "the second completion").toEqual({ a: 4, calc_1: 5 });
    });
    const prevExecuteComplete = settings.triggers.executeCompleteOnValueChanged;
    settings.triggers.executeCompleteOnValueChanged = true;
    try {
      withCountRun(() => {
        const survey = new SurveyModel({
          elements: [{ type: "text", name: "a" }],
          triggers: [{ type: "complete", expression: "{a} = 5" }],
          calculatedValues: [{ name: "calc_1", expression: "countRun('calc_1', {a} + 1)", includeIntoResult: true, calculateOnComplete: true }]
        });
        let completeTrigger: any;
        survey.onComplete.add((_, options) => { completeTrigger = options.completeTrigger; });
        survey.setValue("a", 5);
        expect(survey.state, "the trigger completes the survey").toBe("completed");
        expect(completeTrigger, "doComplete(true, trigger)").toBe(survey.triggers[0]);
        expect(runs.calc_1, "one run").toBe(1);
        expect(survey.data, "the trigger's completion computes it").toEqual({ a: 5, calc_1: 6 });
      });
    } finally {
      settings.triggers.executeCompleteOnValueChanged = prevExecuteComplete;
    }
  });
  test("runOnCompleteCalculations() puts the flagged values into the data before completion", () => {
    withCountRun(() => {
      const survey = new SurveyModel({
        elements: [{ type: "text", name: "show" }, { type: "text", name: "q", visibleIf: "{show} = 1" }, { type: "text", name: "a" }],
        calculatedValues: [
          { name: "calc_1", expression: "countRun('calc_1', {a} * 2)", calculateOnComplete: true },
          { name: "calc_2", expression: "countRun('calc_2', {calc_1} + 1)", includeIntoResult: true, calculateOnComplete: true },
          { name: "calc_3", expression: "iif({q} notempty, 'has', 'none')", includeIntoResult: true, calculateOnComplete: true }
        ]
      });
      const names: Array<string> = [];
      survey.onVariableChanged.add((_, options) => { names.push(options.name); });
      survey.setValue("show", 1);
      survey.setValue("q", 5);
      survey.setValue("show", 2);
      survey.setValue("a", 3);
      expect(runs, "no runs before the call").toEqual({});
      survey.runOnCompleteCalculations();
      expect(runs, "each value runs once").toEqual({ calc_1: 1, calc_2: 1 });
      expect(survey.state, "the survey is still running").toBe("running");
      expect(survey.getVariable("calc_1"), "a flagged value out of the result is a variable").toBe(6);
      expect(survey.data, "the flagged values are in the data, the invisible q is not cleared").toEqual({ show: 2, q: 5, a: 3, calc_2: 7, calc_3: "has" });
      expect(names, "the write fires no onVariableChanged").toEqual([]);
      survey.setValue("a", 4);
      expect(runs, "an edit does not run them").toEqual({ calc_1: 1, calc_2: 1 });
      expect(survey.data.calc_2, "the value is kept until the next call").toBe(7);
      survey.runOnCompleteCalculations();
      expect(runs, "the second call runs them again").toEqual({ calc_1: 2, calc_2: 2 });
      expect(survey.data.calc_2, "the second call").toBe(9);
      survey.completeLastPage();
      expect(runs, "the completion runs them again").toEqual({ calc_1: 3, calc_2: 3 });
      expect(survey.data, "the completion clears q first").toEqual({ show: 2, a: 4, calc_2: 9, calc_3: "none" });
    });
  });
  test("runOnCompleteCalculations() without flagged values does not change the data", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "a" }],
      calculatedValues: [{ name: "calc_e", expression: "{a} + 1", includeIntoResult: true }]
    });
    survey.setValue("a", 1);
    survey.runOnCompleteCalculations();
    expect(survey.data, "the eager value only").toEqual({ a: 1, calc_e: 2 });
  });
});

describe("An async expression re-runs when a value it reads changes while it runs, fix #12548", () => {
  function registerLookup(name: string, calls: Array<string>, ms: number = 10): void {
    FunctionFactory.Instance.register(name, function (params: any[]) {
      calls.push(String(params[0]));
      setTimeout(() => this.returnResult("result for " + params[0]), ms);
      return false;
    }, true);
  }
  function delay(ms: number): Promise<void> {
    return new Promise<void>(resolve => { setTimeout(resolve, ms); });
  }
  test("calculated value and expression question", async () => {
    const calls: Array<string> = [];
    registerLookup("lookup12548", calls);
    try {
      const survey = new SurveyModel({
        calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
        elements: [
          { type: "text", name: "id" },
          { type: "expression", name: "expr", expression: "lookup12548({id})" },
        ],
      });
      survey.setValue("id", "x1");
      await delay(50);
      expect(calls, "the runs started at load are followed by one run each with the new value").toEqual(["undefined", "undefined", "x1", "x1"]);
      expect(survey.getVariable("calc")).toBe("result for x1");
      expect(survey.getValue("expr")).toBe("result for x1");
      expect(survey.getRunningAsyncOperations()).toEqual([]);
    } finally {
      FunctionFactory.Instance.unregister("lookup12548");
    }
  });
  test("a calculated value that reads another async one", async () => {
    const calls: Array<string> = [];
    registerLookup("lookupA12548", calls, 5);
    registerLookup("lookupB12548", calls, 20);
    try {
      const survey = new SurveyModel({
        calculatedValues: [
          { name: "b", expression: "lookupB12548({a})" },
          { name: "a", expression: "lookupA12548({id})" },
        ],
        elements: [{ type: "text", name: "id" }],
      });
      survey.setValue("id", "x1");
      await delay(100);
      expect(survey.getVariable("a")).toBe("result for x1");
      expect(survey.getVariable("b")).toBe("result for result for x1");
      expect(survey.getRunningAsyncOperations()).toEqual([]);
    } finally {
      FunctionFactory.Instance.unregister("lookupA12548");
      FunctionFactory.Instance.unregister("lookupB12548");
    }
  });
  test("an unrelated value change does not re-run the expression", async () => {
    const calls: Array<string> = [];
    registerLookup("lookup12548", calls);
    try {
      const survey = new SurveyModel({
        calculatedValues: [{ name: "calc", expression: "lookup12548({id})" }],
        elements: [{ type: "text", name: "id" }, { type: "text", name: "other" }],
      });
      await delay(30);
      survey.setValue("id", "x1");
      survey.setValue("other", "y");
      await delay(30);
      expect(calls).toEqual(["undefined", "x1"]);
      expect(survey.getVariable("calc")).toBe("result for x1");
    } finally {
      FunctionFactory.Instance.unregister("lookup12548");
    }
  });
});
