import { parse } from "../../src/expressions/expressionParserCore";
import { ConditionRunner } from "../../src/conditions/conditionRunner";
import { ExpressionRunner } from "../../src/expressions/expressionRunner";
import { ConditionsParser } from "../../src/conditions/conditionsParser";
import { ConsoleWarnings } from "../../src/console-warnings";
import {
  Const,
  BinaryOperand,
  Operand,
  FunctionOperand,
} from "../../src/expressions/expressions";

import { ProcessValue, VariableGetterContext } from "../../src/conditions/conditionProcessValue";
import { FunctionFactory } from "../../src/functionsfactory";
import { settings } from "../../src/settings";
import { Helpers } from "../../src/helpers";

import { describe, test, expect, vi } from "vitest";
describe("Expressions", () => {
  test("Logic Operand", () => {
    var expression = parse("true");
    expect(expression.toString()).toBe("true");
    expect(expression.evaluate()).toBe(true);

    expression = parse("true || true && false");
    expect(expression.evaluate()).toBe(true);

    expression = parse("false && true && false");
    expect(expression.evaluate()).toBe(false);

    expression = parse("false || true || false || false || true || true");
    expect(expression.toString()).toBe("(((((false or true) or false) or false) or true) or true)");
    expect(expression.evaluate()).toBe(true);
  });

  test("Comparable Operand", () => {
    var expression = parse("1 = 1");
    expect(expression.evaluate()).toBe(true);

    expression = parse("1 != 1");
    expect(expression.evaluate()).toBe(false);

    expression = parse("false || 1 > -101");
    expect(expression.toString()).toBe("(false or (1 > -101))");
    expect(expression.evaluate()).toBe(true);

    expression = parse("true && 5 <= 12 || !(5 > 2)");
    expect(expression.toString()).toBe("((true and (5 <= 12)) or ! (5 > 2))");
    expect(expression.evaluate()).toBe(true);
  });

  test("Arithmetic Operand", () => {
    var expression = parse("2 + 2 * 2");
    expect(expression.evaluate()).toBe(6);

    expression = parse("!(2 + 2 * 2 notequal 6)");
    expect(expression.evaluate()).toBe(true);

    expression = parse("2 + 2 < 3 + 3 && 5 < 10");
    expect(expression.toString()).toBe("(((2 + 2) < (3 + 3)) and (5 < 10))");
    expect(expression.evaluate()).toBe(true);
  });

  test("Concat strings", () => {
    var expression = parse("'ab' + 'cd'");
    expect(expression.evaluate()).toBe("abcd");
    expression = parse("'ab' + ' ' + 'cd'");
    expect(expression.evaluate()).toBe("ab cd");
    expression = parse("1 + 'a' + 2");
    expect(expression.evaluate()).toBe("1a2");
    expression = parse("1 + ' ' + 2");
    expect(expression.evaluate()).toBe("1 2");
    expression = parse('"p1. " + "p2"');
    expect(expression.evaluate()).toBe("p1. p2");
  });

  test("Variable Const", () => {
    var varOperand = parse("'Im-Variable'");
    expect(varOperand.toString()).toBe("'Im-Variable'");
    expect(varOperand.evaluate()).toBe("Im-Variable");

    var constOperand = parse("{ImConst}");
    expect(constOperand.toString()).toBe("{ImConst}");

    var processValue = new ProcessValue(new VariableGetterContext({ ImConst: 7 }));
    expect(constOperand.evaluate(processValue)).toBe(7);
  });

  function checkItemCondition(op: string, expectedOp: string): boolean {
    let expr = new ConditionsParser().parseExpression("'a'" + op + "2");
    return (<any>expr).operatorName === expectedOp;
  }

  test("Parse item conditions", () => {
  //equal
    expect(checkItemCondition("=", "equal"), "= is equal").toBeTruthy();
    expect(checkItemCondition("==", "equal"), "== is equal").toBeTruthy();
    expect(checkItemCondition(" Equal ", "equal"), "equal is equal").toBeTruthy();
    expect(checkItemCondition(" equals ", "equal"), "equals is equal").toBeTruthy();
    //not equal
    expect(checkItemCondition("<>", "notequal"), "<> is notequal").toBeTruthy();
    expect(checkItemCondition("!=", "notequal"), "!= is notequal").toBeTruthy();
    expect(checkItemCondition(" notequals ", "notequal"), "notequals is notequal").toBeTruthy();
    expect(checkItemCondition(" NotEqual ", "notequal"), "NotEqual is notequal").toBeTruthy();
    //greater
    expect(checkItemCondition(">", "greater"), "> is greater").toBeTruthy();
    expect(checkItemCondition(" Greater ", "greater"), "Greater is greater").toBeTruthy();
    //less
    expect(checkItemCondition("<", "less"), "< is less").toBeTruthy();
    expect(checkItemCondition(" Less ", "less"), "Less is less").toBeTruthy();
    //greaterorequal
    expect(checkItemCondition(">=", "greaterorequal"), ">= is greaterorequal").toBeTruthy();
    expect(checkItemCondition("=>", "greaterorequal"), "=> is greaterorequal").toBeTruthy();
    expect(checkItemCondition(" GreaterOrEqual ", "greaterorequal"), "GreaterorEqual is greaterorequal").toBeTruthy();
    //lessorequal
    expect(checkItemCondition("<=", "lessorequal"), "<= is lessorequal").toBeTruthy();
    expect(checkItemCondition("=<", "lessorequal"), "=< is lessorequal").toBeTruthy();
    expect(checkItemCondition(" LessOrEqual ", "lessorequal"), "LessOrEqual is lessorequal").toBeTruthy();
    //contains
    expect(checkItemCondition(" Contains ", "contains"), "Contains is contains").toBeTruthy();
    expect(checkItemCondition(" contain ", "contains"), "contain is contains").toBeTruthy();
    expect(checkItemCondition("*=", "contains"), "*= is contains").toBeTruthy();
    //notcontains
    expect(checkItemCondition(" NotContains ", "notcontains"), "NotContains is notcontains").toBeTruthy();
    expect(checkItemCondition(" NotContain ", "notcontains"), "NotContain is notcontains").toBeTruthy();
  });

  test("Condition: without right condition", () => {
    expect(parse("'a' empty"), "empty").toBeTruthy();
    expect(parse("'a' notempty"), "notempty").toBeTruthy();

    expect(parse("{row.user_id} notempty and {roles} notempty")).toBeTruthy();
  });

  test("Condition: on item - no spaces", () => {
    var expr = parse("5>2");
    expect(expr.evaluate()).toBe(true);
  });

  test("[] notcontains 0 returns false #10869", () => {
    let runner = new ConditionRunner("{a} notcontains 0");
    expect(runner.runValues({ a: [] }), "[] notcontains 0").toBe(true);
    expect(runner.runValues({ a: [1, 2] }), "[1,2] notcontains 0").toBe(true);
    expect(runner.runValues({ a: [0, 1] }), "[0,1] notcontains 0").toBe(false);

    runner = new ConditionRunner("{a} notcontains '0'");
    expect(runner.runValues({ a: [] }), "[] notcontains '0'").toBe(true);
    expect(runner.runValues({ a: [1, 2] }), "[1,2] notcontains '0'").toBe(true);
    expect(runner.runValues({ a: [0, 1] }), "[0,1] notcontains '0'").toBe(false);
  });

  test("Run one condition", () => {
    var runner = new ConditionRunner("{a} > 5");
    var values = { a: 6 };
    expect(runner.runValues(values), "6 > 5").toBe(true);
    values = { a: 5 };
    expect(runner.runValues(values), "5 > 5").toBe(false);
    var values2 = { b: 5 };
    expect(runner.runValues(values2), "undefined > 5").toBe(false);
  });

  test("Run complex condition", () => {
    var runner = new ConditionRunner(
      "{age} >= 21 and ({sex} = 'male' or {kids} > 1)"
    );
    var values = { age: 21, sex: "male", kids: 1 };
    expect(runner.runValues(values), "21 >= 21 and (male = male or 1 > 1)").toBe(true);
    var values = { age: 21, sex: "female", kids: 1 };
    expect(runner.runValues(values), "21 >= 21 and (male = female or 1 > 1)").toBe(false);
    var values = { age: 21, sex: "female", kids: 2 };
    expect(runner.runValues(values), "21 >= 21 and (male = female or 2 > 1)").toBe(true);
    var values = { age: 20, sex: "male", kids: 2 };
    expect(runner.runValues(values), "20 >= 21 and (male = male or 2 > 1)").toBe(false);
  });

  test("Run condition with nested properties", () => {
    var runner = new ConditionRunner("{age.min} >= 35 and ({age.max} <= 80");
    var values = { age: { min: 36, max: 40 } };
    expect(runner.runValues(values), "min > 35 max < 80").toBe(true);
    values.age.min = 21;
    expect(runner.runValues(values), "min < 35 max < 80").toBe(false);
  });

  test("Condition check #303", () => {
    var runner = new ConditionRunner(
      "({question-fruit} = 'fruit-apple' and {question-apple-variety} = 'apple-variety-red-delicious') or ({question-fruit} = 'fruit-orange' and {question-orange-variety} = 'orange-variety-blood')"
    );
    var values = {};
    expect(runner.runValues(values), "nothing was set").toBe(false);
    values = {
      "question-fruit": "fruit-apple",
      "question-apple-variety": "apple-variety-red-delicious",
    };
    expect(runner.runValues(values), "The first part is correct").toBe(true);
    values["question-fruit"] = "fruit-orange";
    expect(runner.runValues(values), "the value is incorrect").toBe(false);
    values["question-orange-variety"] = "orange-variety-blood";
    expect(runner.runValues(values), "The second part is correct").toBe(true);
  });

  test("Condition check empty for undefined variables #323", () => {
    var runner = new ConditionRunner("{var1} empty");
    var values = {};
    expect(runner.runValues(values), "it is empty").toBe(true);
    values = { var1: 1 };
    expect(runner.runValues(values), "it is not empty").toBe(false);
  });

  test("Condition check for undefined variables #323", () => {
    var runner = new ConditionRunner("{var1} < 3 or {var1} empty");
    var values = {};
    expect(runner.runValues(values), "empty should work").toBe(true);
    values = { var1: 1 };
    expect(runner.runValues(values), "1 < 3").toBe(true);
    values = { var1: 5 };
    expect(runner.runValues(values), "5 > 3").toBe(false);
  });

  test("Check non equal, #377", () => {
    var runner = new ConditionRunner("{var1} != 3");
    var values = {};
    expect(runner.runValues(values), "empty should give true").toBe(true);
    values = { var1: 1 };
    expect(runner.runValues(values), "1 != 3").toBe(true);
    values = { var1: 3 };
    expect(runner.runValues(values), "3 == 3").toBe(false);
  });

  test("Condition check for undefined #518", () => {
    var runner = new ConditionRunner("{var1} == undefined");
    var values = {};
    expect(runner.runValues(values), "undefined should work").toBe(true);
    values = { var1: undefined };
    expect(runner.runValues(values), "undefined should work").toBe(true);
    values = { var1: "a" };
    expect(runner.runValues(values), "string is not undefined").toBe(false);

    runner = new ConditionRunner("{var1} != undefined");
    values = {};
    expect(runner.runValues(values), "undefined should work").toBe(false);
    values = { var1: undefined };
    expect(runner.runValues(values), "undefined should work").toBe(false);
    values = { var1: "a" };
    expect(runner.runValues(values), "string is not undefined").toBe(true);
  });
  test("Run count function with arrays", () => {
    var runner = new ExpressionRunner("count({var1})");
    var values = { var1: [2, 5], var2: 3 };
    expect(runner.runValues(values), "two rows").toBe(2);
  });

  test("Run sum function", () => {
    var runner = new ExpressionRunner("sum({var1},{var2},{var3},{var4})");
    var values = { var1: 2, var2: 3, var3: 4, var4: 5 };
    expect(runner.runValues(values), "2 + 3 + 4 + 5 == 14").toBe(14);
    values.var1 = 1;
    expect(runner.runValues(values), "1 + 3 + 4 + 5 == 13").toBe(13);
  });

  test("Run sum function with arrays, Bug #1808", () => {
    var runner = new ExpressionRunner("sum({var1},{var2})");
    var values = { var1: [2, 5], var2: 3 };
    expect(runner.runValues(values), "2 + 5 + 3 == 10").toBe(10);
  });
  test("Run sum function with arrays, convert values from string to value", () => {
    var runner = new ExpressionRunner("sum({var1},{var2})");
    var values = { var1: ["2", "5"], var2: 3 };
    expect(runner.runValues(values), "2 + 5 + 3 == 10").toBe(10);
  });

  test("Run min function", () => {
    var runner = new ExpressionRunner("min({var1},{var2})");
    var values = { var1: [4, 2, 5], var2: 3 };
    expect(runner.runValues(values), "4, 2, 5, 3, min is 2").toBe(2);
  });

  test("Run max function", () => {
    var runner = new ExpressionRunner("max({var1},{var2})");
    var values = { var1: [4, 2, 5, 3], var2: 3 };
    expect(runner.runValues(values), "4, 2, 5, 3, max is 5").toBe(5);
  });

  test("Run min/max functions with zeros, Bug #2229", () => {
    var runner = new ExpressionRunner("min({var1},{var2})");
    var values = { var1: 0, var2: 3 };
    expect(runner.runValues(values), "0, 3, min is 0").toBe(0);
    runner = new ExpressionRunner("max({var1},{var2})");
    values = { var1: 0, var2: -3 };
    expect(runner.runValues(values), "0, -3, max is 0").toBe(0);
  });
  test("Run round() function without precision", () => {
    const runner = new ExpressionRunner("round({num})");
    var values = { num: 0.5 };
    expect(runner.runValues(values), "0.5 is rounded to 1").toBe(1);
    values = { num: -0.5 };
    expect(runner.runValues(values), "-0.5 is rounded to -1").toBe(-1);
    (<any>values).num = "0.5";
    expect(runner.runValues(values), "A string value \"0.5\" is rounded to a numeric value 1").toEqual(1);
    (<any>values).num = "-0.5";
    expect(runner.runValues(values), "A string value \"-0.5\" is rounded to a numeric value -1").toEqual(-1);
    (<any>values).num = undefined;
    expect(runner.runValues(values), "The value passed to the round() function is not a number").toEqual(NaN);
  });
  test("Run round() function with precision", () => {
    const runner = new ExpressionRunner("round({num}, {precision})");
    var values = { num: 1.005, precision: 2 };
    expect(runner.runValues(values), "1.005 is rounded to 1.01").toBe(1.01);
    values = { num: 2.175, precision: 2 };
    expect(runner.runValues(values), "2.175 is rounded to 2.18").toBe(2.18);
    values = { num: 5.015, precision: 2 };
    expect(runner.runValues(values), "5.015 is rounded to 5.02").toBe(5.02);
    values = { num: 1, precision: 2 };
    expect(runner.runValues(values), "1 is rounded to 1 with precision of 2").toBe(1);
    values = { num: -1.005, precision: 2 };
    expect(runner.runValues(values), "-1.005 is rounded to -1.01").toBe(-1.01);
    values = { num: -2.175, precision: 2 };
    expect(runner.runValues(values), "-2.175 is rounded to -2.18").toBe(-2.18);
    values = { num: -5.015, precision: 2 };
    expect(runner.runValues(values), "-5.015 is rounded to -5.02").toBe(-5.02);
    values = { num: -1, precision: 2 };
    expect(runner.runValues(values), "-1 is rounded to -1 with precision of 2").toBe(-1);
    (<any>values).precision = "test";
    expect(runner.runValues(values), "The precision value passed to the round() function is not a number").toEqual(NaN);
  });
  test("Run round() function with precision and an empty value", () => {
    const runner = new ExpressionRunner("round({num}, 2)");
    expect(runner.runValues({}), "The value is not set").toEqual(NaN);
    expect(runner.runValues({ num: null }), "The value is null").toEqual(NaN);
    expect(runner.runValues({ num: [] }), "The value is an empty array").toEqual(NaN);
    expect(runner.runValues({ num: 0 }), "0 is not an empty value").toBe(0);
    expect(runner.runValues({ num: 10.456 }), "The value is set").toBe(10.46);
    expect(runner.runValues({ num: [10.456] }), "The value is an array with one number").toBe(10.46);
    expect(new ExpressionRunner("round({num}, {precision})").runValues({ num: 10.456 }), "The precision is not set").toBe(10);
  });
  test("Run trunc() function without precision", () => {
    const runner = new ExpressionRunner("trunc({num})");
    var values = { num: 1.5 };
    expect(runner.runValues(values), "1.5 is truncated to 1").toBe(1);
    values = { num: -1.5 };
    expect(runner.runValues(values), "-1.5 is truncated to -1").toBe(-1);
    values = { num: -0.5 };
    expect(runner.runValues(values), "-0.5 is truncated to 0").toBe(-0);
    (<any>values).num = "-0.5";
    expect(runner.runValues(values), "A string value \"-0.5\" is truncated to a numeric value 0").toBe(-0);
    (<any>values).num = undefined;
    expect(Number.isNaN(runner.runValues(values)), "The value passed to the trunc() function is not a number").toBe(true);
  });
  test("Run trunc() function with precision", () => {
    const runner = new ExpressionRunner("trunc({num}, {precision})");
    var values = { num: 1.005, precision: 2 };
    expect(runner.runValues(values), "1.005 is truncated to 1 with precision of 2").toBe(1);
    values = { num: 2.175, precision: 1 };
    expect(runner.runValues(values), "2.175 is truncated to 2.1 with precision of 1").toBe(2.1);
    values = { num: 5.015, precision: 2 };
    expect(runner.runValues(values), "5.015 is truncated to 5.01 with precision of 2").toBe(5.01);
    values = { num: -1.005, precision: 2 };
    expect(runner.runValues(values), "-1.005 is truncated to -1 with precision of 2").toBe(-1);
    values = { num: -2.175, precision: 1 };
    expect(runner.runValues(values), "-2.175 is truncated to -2.1 with precision of 1").toBe(-2.1);
    values = { num: -5.015, precision: 2 };
    expect(runner.runValues(values), "-5.015 is truncated to -5.01 with precision of 2").toBe(-5.01);
    (<any>values).precision = "test";
    expect(runner.runValues(values), "The precision value passed to the truncated() function is not a number").toEqual(NaN);
  });
  test("Run trunc() function with precision and an empty value", () => {
    const runner = new ExpressionRunner("trunc({num}, 2)");
    expect(runner.runValues({}), "The value is not set").toEqual(NaN);
    expect(runner.runValues({ num: null }), "The value is null").toEqual(NaN);
    expect(runner.runValues({ num: [] }), "The value is an empty array").toEqual(NaN);
    expect(runner.runValues({ num: 0 }), "0 is not an empty value").toBe(0);
    expect(runner.runValues({ num: 10.456 }), "The value is set").toBe(10.45);
    expect(runner.runValues({ num: [10.456] }), "The value is an array with one number").toBe(10.45);
    expect(new ExpressionRunner("trunc({num}, {precision})").runValues({ num: 10.456 }), "The precision is not set").toBe(10);
  });
  test("Aggregate functions skip an empty value rounded by round() or trunc()", () => {
    const run = (expression: string, values: any = { b: 10.456 }): any => new ExpressionRunner(expression).runValues(values);
    expect(run("sum(round({a}, 0), round({b}, 0))"), "sum, round, precision is 0").toBe(10);
    expect(run("sum(round({a}, 2), round({b}, 2))"), "sum, round, precision is 2").toBe(10.46);
    expect(run("sum(round({a}), round({b}))"), "sum, round, no precision").toBe(10);
    expect(run("sum(trunc({a}, 2), trunc({b}, 2))"), "sum, trunc, precision is 2").toBe(10.45);
    expect(run("avg(round({a}, 2), round({b}, 2))"), "avg").toBe(10.46);
    expect(run("min(round({a}, 2), round({b}, 2))"), "min").toBe(10.46);
    expect(run("max(round({a}, 2), round({b}, 2))"), "max, the empty value is the first").toBe(10.46);
    expect(run("max(round({b}, 2), round({a}, 2))"), "max, the empty value is the last").toBe(10.46);
    expect(run("count(round({a}, 2), round({b}, 2))"), "count").toBe(1);
    expect(run("sum(round({a}, 2), round({b}, 2))", {}), "sum, all values are empty").toBe(0);
  });
  test("Run trunc() function with a number written in exponent notation", () => {
    const runner = new ExpressionRunner("trunc({num}, {precision})");
    expect(runner.runValues({ num: 0.0000001 }), "1e-7 is truncated to 0").toBe(0);
    expect(runner.runValues({ num: -0.0000005 }), "-5e-7 is truncated to -0").toBe(-0);
    expect(runner.runValues({ num: 0.00000015, precision: 2 }), "1.5e-7 is truncated to 0 with precision of 2").toBe(0);
    expect(runner.runValues({ num: 0.00000012345, precision: 9 }), "1.2345e-7 is truncated to 1.23e-7 with precision of 9").toBe(0.000000123);
    expect(runner.runValues({ num: 1e21 }), "1e21 has no fraction part").toBe(1e21);
    expect(runner.runValues({ num: -1.5e22, precision: 2 }), "-1.5e22 has no fraction part").toBe(-1.5e22);
    expect(runner.runValues({ num: -0.00000012345, precision: 9 }), "-1.2345e-7 is truncated to -1.23e-7 with precision of 9").toBe(-0.000000123);
    expect(runner.runValues({ num: 0.0000001, precision: 7 }), "1e-7 stays 1e-7 with precision of 7").toBe(0.0000001);
    expect(runner.runValues({ num: "1.5e-7", precision: 2 }), "A string value \"1.5e-7\" is truncated to 0").toBe(0);
    expect(runner.runValues({ num: "1e22" }), "A string value \"1e22\" is returned as a number").toBe(1e22);
    expect(runner.runValues({ num: " 1.57", precision: 1 }), "A string value with a leading space is read as a number").toBe(1.5);
  });
  test("Run age function", () => {
    var runner = new ConditionRunner("age({bithday}) >= 21");
    var values = { bithday: new Date(1974, 1, 1) };
    expect(runner.runValues(values), "true, bithday of 1974 >= 21").toBe(true);
    var curDate = new Date(Date.now());
    values.bithday = new Date(curDate.getFullYear() - 10, 1, 1);
    expect(runner.runValues(values), "false, the person is 10 years old").toBe(false);
  });
  test("Run age function, Bug#2562", () => {
    var runner = new ExpressionRunner("age({birthday})");
    var values = { birthday: new Date(1974, 1, 1) };
    var date = new Date(Date.now());
    date.setFullYear(date.getFullYear() - 80);
    values = { birthday: date };
    expect(runner.runValues(values), "80 years old, bithday is today").toBe(80);
    date = new Date(date.getTime() + 60 * 60 * 24 * 1000);
    values.birthday = date;
    expect(runner.runValues(values), "one day till 80").toBe(79);
  });
  test("Run dateDiff by years function", () => {
    const runner = new ExpressionRunner("dateDiff({birthday}, {currentDate}, 'years')");
    const values = { birthday: new Date(1974, 10, 10), currentDate: new Date(2014, 11, 11) };
    expect(runner.runValues(values), "Use the second parameter").toBe(40);
  });
  test("Run age by months function", () => {
    const runner = new ExpressionRunner("age({birthday}, 'months')");
    var date = new Date(Date.now());
    date.setFullYear(date.getFullYear() - 10);
    const values = { birthday: date };
    expect(runner.runValues(values), "10 years old, bithday is today").toBe(10 * 12);
    date = new Date(date.getTime() + 60 * 60 * 24 * 1000);
    values.birthday = date;
    expect(runner.runValues(values), "9 years + 11 months").toBe(9 * 12 + 11);
  });
  test("Run dateDiff by months", () => {
    const runner = new ExpressionRunner("dateDiff({birthday}, {currentDate}, 'months')");
    const values = { birthday: new Date(2012, 10, 10), currentDate: new Date(2014, 11, 11) };
    expect(runner.runValues(values), "Use the second parameter, #1").toBe(2 * 12 + 1);
    values.currentDate = new Date(2014, 11, 9);
    expect(runner.runValues(values), "Use the second parameter, #2").toBe(2 * 12);
  });
  test("Run dateDiff by days", () => {
    var runner = new ExpressionRunner("dateDiff({d1}, {d2})");
    var d1 = new Date("2021-01-01");
    var d2 = new Date("2021-02-02");
    const values = { d1: d1, d2: d2 };
    expect(runner.runValues(values), "32 days").toBe(32);
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Comparing a date with a string does not change the date", () => {
    const createStart = () => new Date(2026, 11, 30, 14, 35, 20, 123);
    ["=", "<>", ">", "<", ">=", "<="].forEach(op => {
      ["{start} " + op + " '2026-12-30'", "'2026-12-30' " + op + " {start}"].forEach(expression => {
        const values = { start: createStart() };
        new ConditionRunner(expression).runValues(values);
        expect(values.start, expression).toEqual(createStart());
      });
    });
  });
  test("Comparing a date with a string gives the same result on either side of the operator", () => {
    const start = new Date(2026, 11, 30, 14, 35, 20, 123);
    const mirror: { [op: string]: string } = { "=": "=", "<>": "<>", ">": "<", "<": ">", ">=": "<=", "<=": ">=" };
    ["=", "<>", ">", "<", ">=", "<="].forEach(op => {
      ["'2026-12-30'", "'2026-12-30T14:35'", "'2026-12-29'", "'2026-12-31'"].forEach(str => {
        const dateFirst = new ConditionRunner("{start} " + op + " " + str).runValues({ start: start });
        const stringFirst = new ConditionRunner(str + " " + mirror[op] + " {start}").runValues({ start: start });
        expect(stringFirst, str + " " + mirror[op] + " {start}").toBe(dateFirst);
      });
    });
    expect(new ConditionRunner("'2026-12-30' = {start}").runValues({ start: start }), "a date string on the left").toBe(true);
    expect(new ConditionRunner("'2026-12-30' >= {start}").runValues({ start: start }), "a date string on the left, >=").toBe(true);
    expect(new ConditionRunner("'2026-12-30' < {start}").runValues({ start: start }), "a date string on the left, <").toBe(false);
  });
  // Runs every expression as it is written and with its sides swapped
  function checkDateComparison(values: any, str: string, expected: "less" | "equal" | "greater"): void {
    const run = (expression: string): boolean => new ConditionRunner(expression).runValues(values);
    const info = "{start} is " + expected + ": ";
    [["{start} = " + str, "equal"], [str + " = {start}", "equal"],
      ["{start} > " + str, "greater"], [str + " < {start}", "greater"],
      ["{start} < " + str, "less"], [str + " > {start}", "less"]].forEach(item => {
      expect(run(item[0]), info + item[0]).toBe(item[1] === expected);
    });
    [["{start} <> " + str, "equal"], [str + " <> {start}", "equal"],
      ["{start} <= " + str, "greater"], [str + " >= {start}", "greater"],
      ["{start} >= " + str, "less"], [str + " <= {start}", "less"]].forEach(item => {
      expect(run(item[0]), info + item[0]).toBe(item[1] !== expected);
    });
  }
  test("A question with a date string keeps the time of the date it is compared with", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 11, 30, 14, 35, 20));
      const values = { d: "2026-12-30", start: "2026-12-30T14:35", end: "2026-12-31" };
      const run = (expression: string): boolean => new ConditionRunner(expression).runValues(values);
      expect(run("{d} < currentDate()"), "{d} < currentDate()").toBe(true);
      expect(run("{d} <= currentDate()"), "{d} <= currentDate()").toBe(true);
      expect(run("{d} = currentDate()"), "{d} = currentDate()").toBe(false);
      expect(run("{d} >= currentDate()"), "{d} >= currentDate()").toBe(false);
      expect(run("{end} >= dateAdd({start}, 1, 'days')"), "less than 24 hours").toBe(false);
      expect(run("{end} < dateAdd({start}, 1, 'days')"), "less than 24 hours, <").toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
  test("A date in the first minute of a day is not equal to a later time of that day", () => {
    checkDateComparison({ start: new Date(2026, 11, 30, 0, 0, 20) }, "'2026-12-30T14:35'", "less");
    checkDateComparison({ start: new Date(2026, 11, 30, 0, 0, 20) }, "'2026-12-30T00:00'", "equal");
  });
  test("A date at midnight is the whole day for a string with a time", () => {
    checkDateComparison({ start: new Date(2026, 11, 30) }, "'2026-12-30T14:35'", "equal");
    expect(new ConditionRunner("{at} = {start}").runValues({ at: "2026-12-30T14:35", start: new Date(2026, 11, 30) }),
      "a question on the left").toBe(true);
  });
  test("A date string is a UTC day, settings.storeUtcDates = true", () => {
    const storeUtcDates = settings.storeUtcDates;
    settings.storeUtcDates = true;
    try {
      // One of the two moments belongs to another local day in every time zone but UTC
      ["2026-12-30T00:30:00Z", "2026-12-30T23:30:00Z"].forEach(moment => {
        const values = { start: new Date(moment) };
        checkDateComparison(values, "'2026-12-29'", "greater");
        checkDateComparison(values, "'2026-12-30'", "equal");
        checkDateComparison(values, "'2026-12-31'", "less");
      });
      checkDateComparison({ start: new Date(2026, 11, 30, 14, 35) }, "'12/30/2026'", "equal");
    } finally {
      settings.storeUtcDates = storeUtcDates;
    }
  });
  test("The precision of a date string comes from its time and not from its length", () => {
    const start = new Date(2026, 0, 5, 9, 35, 20);
    ["'1/5/2026'", "'January 5, 2026'", "'1/5/2026 9:35'", "'1/5/2026 9:35:20'", "'January 5, 2026 9:35'"].forEach(str => {
      checkDateComparison({ start: start }, str, "equal");
    });
    checkDateComparison({ start: start }, "'1/5/2026 9:34'", "greater");
    checkDateComparison({ start: start }, "'1/5/2026 9:36'", "less");
    checkDateComparison({ start: start }, "'1/5/2026 9:35:21'", "less");
  });
  test("Run dateDiff by hours", () => {
    const runner = new ExpressionRunner("dateDiff({d1}, {d2}, 'hours')");
    const d1 = new Date("2021-02-02");
    const d2 = new Date("2021-02-03");
    d1.setHours(1, 0, 0, 0);
    d2.setHours(12, 0, 0, 0);
    const values = { d1: d1, d2: d2 };
    expect(runner.runValues(values), "35 hours").toBe(24 + 11);
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Run dateDiff by minutes", () => {
    const runner = new ExpressionRunner("dateDiff({d1}, {d2}, 'minutes')");
    const d1 = new Date("2021-02-01");
    const d2 = new Date("2021-02-02");
    d1.setHours(1, 10, 0, 0);
    d2.setHours(12, 25, 0, 0);
    const values = { d1: d1, d2: d2 };
    expect(runner.runValues(values), "hours").toBe((24 + 11) * 60 + 15);
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Run dateDiff by minutes Bug#10177", () => {
    const runner = new ExpressionRunner("dateDiff({d1}, {d2}, 'minutes')");
    const d1 = new Date("2025-07-25T13:00");
    const d2 = new Date("2025-07-25T13:05");
    const values = { d1: d1, d2: d2 };
    expect(runner.runValues(values), "minutes").toBe(5);
  });
  test("Run dateDiff by seconds #10176", () => {
    const runner = new ExpressionRunner("dateDiff({d1}, {d2}, 'seconds')");
    const d1 = new Date("2025-07-25T02:13:48");
    const d2 = new Date("2025-07-25T02:15:05");
    const values = { d1: d1, d2: d2 };
    expect(runner.runValues(values), "seconds").toBe(77);
  });
  test("Run dateDiff by days across DST boundary Bug#11029", () => {
    const savedOnDateCreated = settings.onDateCreated;
    settings.onDateCreated = (newDate: Date, reason: string, val: any): Date => {
    // Emulate US Central Time (CST=UTC-6, CDT=UTC-5)
      const year = newDate.getFullYear();
      const month = newDate.getMonth();
      const day = newDate.getDate();
      let isDST = false;
      if (month > 2 && month < 10) {
        isDST = true;
      } else if (month === 2) {
        const marchFirst = new Date(year, 2, 1).getDay();
        const secondSunday = marchFirst === 0 ? 8 : (7 - marchFirst) + 8;
        isDST = day > secondSunday;
      } else if (month === 10) {
        const novFirst = new Date(year, 10, 1).getDay();
        const firstSunday = novFirst === 0 ? 1 : (7 - novFirst) + 1;
        isDST = day <= firstSunday;
      }
      const offsetHours = isDST ? 5 : 6;
      return new Date(Date.UTC(year, month, day, offsetHours, 0, 0, 0));
    };
    const runner = new ExpressionRunner("dateDiff({d1}, {d2}, 'days')");
    const values: any = { d1: "2026-03-15", d2: "2027-03-14" };
    expect(runner.runValues(values), "days between 2026-03-15 and 2027-03-14").toBe(364);
    values.d2 = "2027-03-15";
    expect(runner.runValues(values), "days between 2026-03-15 and 2027-03-15").toBe(365);
    settings.onDateCreated = savedOnDateCreated;
  });
  test("Run dateAdd() for days", () => {
    const d1 = new Date("2021-01-01");
    const values = { d1: d1 };
    var runner = new ExpressionRunner("dateAdd({d1}, 32)");
    expect(runner.runValues(values), "February 2, 2021").toEqual(new Date("2021-02-02"));
    runner = new ExpressionRunner("dateAdd({d1}, -10)");
    expect(runner.runValues(values), "December 22, 2020").toEqual(new Date("2020-12-22"));
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Run dateAdd() for months", () => {
    const d1 = new Date("2021-01-01");
    const values = { d1: d1 };
    var runner = new ExpressionRunner("dateAdd({d1}, 13, 'months')");
    expect(runner.runValues(values), "February 1, 2022").toEqual(new Date("2022-02-01"));
    runner = new ExpressionRunner("dateAdd({d1}, -2, 'months')");
    expect(runner.runValues(values), "November 1, 2020").toEqual(new Date("2020-11-01"));
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Run dateAdd() for years", () => {
    const d1 = new Date("2020-02-29");
    const values = { d1: d1 };
    var runner = new ExpressionRunner("dateAdd({d1}, 2, 'years')");
    expect(runner.runValues(values), "March 1, 2022").toEqual(new Date("2022-03-01"));
    runner = new ExpressionRunner("dateAdd({d1}, -2, 'years')");
    expect(runner.runValues(values), "March 1, 2018").toEqual(new Date("2018-03-01"));
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Run dateAdd() for hours", () => {
    const d1 = new Date("2026-02-28T00:00:00");
    const values = { d1: d1 };
    var runner = new ExpressionRunner("dateAdd({d1}, 2, 'hours')");
    expect(runner.runValues(values), "Add 2 hours to 2026-02-28T00:00:00").toEqual(new Date("2026-02-28T02:00:00"));
    runner = new ExpressionRunner("dateAdd({d1}, -2, 'hours')");
    expect(runner.runValues(values), "Subtract 2 hours from 2026-02-28T00:00:00").toEqual(new Date("2026-02-27T22:00:00"));
    runner = new ExpressionRunner("dateAdd({d1}, 48, 'hours')");
    expect(runner.runValues(values), "Add 48 (2 days) hours to 2026-02-28T00:00:00").toEqual(new Date("2026-03-02T00:00:00"));
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Run dateAdd() for minutes", () => {
    const d1 = new Date("2026-02-28T00:00:00");
    const values = { d1: d1 };
    var runner = new ExpressionRunner("dateAdd({d1}, 2, 'minutes')");
    expect(runner.runValues(values), "Add 2 minutes to 2026-02-28T00:00:00").toEqual(new Date("2026-02-28T00:02:00"));
    runner = new ExpressionRunner("dateAdd({d1}, -2, 'minutes')");
    expect(runner.runValues(values), "Subtract 2 minutes from 2026-02-28T00:00:00").toEqual(new Date("2026-02-27T23:58:00"));
    runner = new ExpressionRunner("dateAdd({d1}, 48, 'minutes')");
    expect(runner.runValues(values), "Add 48 minutes to 2026-02-28T00:00:00").toEqual(new Date("2026-02-28T00:48:00"));
    runner = new ExpressionRunner("dateAdd({d1}, 2880, 'minutes')");
    expect(runner.runValues(values), "Add 2880 (2 days) minutes to 2026-02-28T00:00:00").toEqual(new Date("2026-03-02T00:00:00"));
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("Run dateAdd() for seconds", () => {
    const d1 = new Date("2026-02-28T00:00:00");
    const values = { d1: d1 };
    var runner = new ExpressionRunner("dateAdd({d1}, 2, 'seconds')");
    expect(runner.runValues(values), "Add 2 seconds to 2026-02-28T00:00:00").toEqual(new Date("2026-02-28T00:00:02"));
    runner = new ExpressionRunner("dateAdd({d1}, -2, 'seconds')");
    expect(runner.runValues(values), "Subtract 2 seconds from 2026-02-28T00:00:00").toEqual(new Date("2026-02-27T23:59:58"));
    runner = new ExpressionRunner("dateAdd({d1}, 48, 'seconds')");
    expect(runner.runValues(values), "Add 48 seconds to 2026-02-28T00:00:00").toEqual(new Date("2026-02-28T00:00:48"));
    runner = new ExpressionRunner("dateAdd({d1}, 172800, 'seconds')");
    expect(runner.runValues(values), "Add 172800 (2 days) seconds to 2026-02-28T00:00:00").toEqual(new Date("2026-03-02T00:00:00"));
    (<any>values).d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBeNull();
  });
  test("dateAdd() returns the same date when the amount is 0, #12323", () => {
    const d1 = new Date("2024-01-05T00:00:00");
    const units = ["days", "months", "years", "hours", "minutes", "seconds"];
    units.forEach(unit => {
      expect(new ExpressionRunner("dateAdd({d1}, 0, '" + unit + "')").runValues({ d1: d1 }), "literal 0 " + unit).toEqual(d1);
      expect(new ExpressionRunner("dateAdd({d1}, {n}, '" + unit + "')").runValues({ d1: d1, n: 0 }), "variable 0 " + unit).toEqual(d1);
    });
    expect(new ExpressionRunner("dateAdd({d1}, 0)").runValues({ d1: d1 }), "0 with the default interval").toEqual(d1);
  });
  test("dateAdd() converts a string amount to a number, #12323", () => {
    const d1 = new Date("2024-01-05T00:00:00");
    const values = { d1: d1, n: "2" };
    expect(new ExpressionRunner("dateAdd({d1}, '1', 'days')").runValues(values), "'1' days").toEqual(new Date("2024-01-06T00:00:00"));
    expect(new ExpressionRunner("dateAdd({d1}, '-1', 'days')").runValues(values), "'-1' days").toEqual(new Date("2024-01-04T00:00:00"));
    expect(new ExpressionRunner("dateAdd({d1}, {n}, 'months')").runValues(values), "'2' months from a variable").toEqual(new Date("2024-03-05T00:00:00"));
    expect(new ExpressionRunner("dateAdd({d1}, '1', 'years')").runValues(values), "'1' years").toEqual(new Date("2025-01-05T00:00:00"));
    expect(new ExpressionRunner("dateAdd({d1}, '1', 'hours')").runValues(values), "'1' hours").toEqual(new Date("2024-01-05T01:00:00"));
  });
  test("dateAdd() returns null when the amount is empty or not a number, #12323", () => {
    const d1 = new Date("2024-01-05T00:00:00");
    expect(new ExpressionRunner("dateAdd({d1}, {n})").runValues({ d1: d1 }), "the amount is undefined").toBeNull();
    expect(new ExpressionRunner("dateAdd({d1}, {n})").runValues({ d1: d1, n: null }), "the amount is null").toBeNull();
    expect(new ExpressionRunner("dateAdd({d1}, {n})").runValues({ d1: d1, n: "" }), "the amount is an empty string").toBeNull();
    expect(new ExpressionRunner("dateAdd({d1}, 'abc')").runValues({ d1: d1 }), "the amount is not a number").toBeNull();
  });
  test("Run getYear() function", () => {
    var runner = new ExpressionRunner("getYear({birthday})");
    var values = { birthday: new Date(1974, 1, 1) };
    expect(runner.runValues(values)).toBe(1974);
  });

  test("Run currentYear() function", () => {
    var runner = new ExpressionRunner("currentYear()");
    expect(runner.runValues({})).toBe(new Date().getFullYear());
  });
  function getDateStr(date: Date): string {
    return Helpers.convertDateToString(date);
  }
  test("Run today function", () => {
    var runner = new ExpressionRunner("today()");
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    var todayStr = getDateStr(date).slice(0, 10);
    const runVal = runner.runValues({});
    expect(getDateStr(runVal), "check today").toBe(todayStr);
  });

  test("Compare date with today", () => {
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    var condition = new ConditionRunner("{d} < today()");
    const val = { d: yesterday };
    expect(condition.runValues(val), "yesterday < today").toBe(true);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate < today").toBe(false);
    expect(condition.runValues(val), "tomorrow < today").toBe(false);

    condition = new ConditionRunner("{d} <= today()");
    val.d = yesterday;
    expect(condition.runValues(val), "yesterday <= today").toBe(true);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate <= today").toBe(true);
    val.d = tomorrow;
    expect(condition.runValues(val), "tomorrow <= today").toBe(false);

    condition = new ConditionRunner("{d} >= today()");
    val.d = yesterday;
    expect(condition.runValues(val), "yesterday >= today").toBe(false);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate >= today").toBe(true);
    val.d = tomorrow;
    expect(condition.runValues(val), "tomorrow >= today").toBe(true);

    condition = new ConditionRunner("{d} > today()");
    val.d = yesterday;
    expect(condition.runValues(val), "yesterday > today").toBe(false);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate > today").toBe(false);
    val.d = tomorrow;
    expect(condition.runValues(val), "tomorrow > today").toBe(true);
  });

  test("Compare date with today, settings.storeUtcDates = true", () => {
    settings.storeUtcDates = true;
    const todayDate = new Date();
    todayDate.setUTCHours(0, 0, 0, 0);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setUTCHours(0, 0, 0, 0);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setUTCHours(0, 0, 0, 0);
    var condition = new ConditionRunner("{d} < today()");
    const val = { d: yesterday };
    expect(condition.runValues(val), "yesterday < today").toBe(true);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate < today").toBe(false);
    expect(condition.runValues(val), "tomorrow < today").toBe(false);

    condition = new ConditionRunner("{d} <= today()");
    val.d = yesterday;
    expect(condition.runValues(val), "yesterday <= today").toBe(true);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate <= today").toBe(true);
    val.d = tomorrow;
    expect(condition.runValues(val), "tomorrow <= today").toBe(false);

    condition = new ConditionRunner("{d} >= today()");
    val.d = yesterday;
    expect(condition.runValues(val), "yesterday >= today").toBe(false);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate >= today").toBe(true);
    val.d = tomorrow;
    expect(condition.runValues(val), "tomorrow >= today").toBe(true);

    condition = new ConditionRunner("{d} > today()");
    val.d = yesterday;
    expect(condition.runValues(val), "yesterday > today").toBe(false);
    val.d = todayDate;
    expect(condition.runValues(val), "todayDate > today").toBe(false);
    val.d = tomorrow;
    expect(condition.runValues(val), "tomorrow > today").toBe(true);
    settings.storeUtcDates = false;
  });

  test("Run age function with empty value", () => {
    var runner = new ConditionRunner("age({bithday}) >= 21");
    var runner2 = new ConditionRunner("age({bithday}) < 21");
    var values = {};
    expect(runner.runValues(values), "1. false, bithday is empty").toBe(false);
    expect(runner2.runValues(values), "2. false, bithday is empty").toBe(false);
  });

  test("Run function with properties", () => {
    function isEqual(params: any[]): any {
      return this.propValue == params[0];
    }
    FunctionFactory.Instance.register("isEqual", isEqual);

    var runner = new ConditionRunner("isEqual({val}) == true");
    var values = { val: 3 };
    var properties = { propValue: 3 };
    expect(runner.runValues(values, properties), "3 = 3").toBe(true);
    properties.propValue = 5;
    expect(runner.runValues(values, properties), "3 != 5").toBe(false);
    FunctionFactory.Instance.unregister("isEqual");
  });

  test("Support true/false constants, #643", () => {
    var runner = new ConditionRunner("true && {year} >= 21");
    var values = { year: 22 };
    expect(runner.runValues(values), "true, true && 22 >= 21").toBe(true);
    values = { year: 20 };
    expect(runner.runValues(values), "false, true && 20 >= 21").toBe(false);

    runner = new ConditionRunner("true or {year} >= 21");
    values = { year: 22 };
    expect(runner.runValues(values), "true, true or 22 >= 21").toBe(true);
    values = { year: 20 };
    expect(runner.runValues(values), "true, true or 20 >= 21").toBe(true);

    runner = new ConditionRunner("false && {year} >= 21");
    values = { year: 22 };
    expect(runner.runValues(values), "false, false && 22 >= 21").toBe(false);
    values = { year: 20 };
    expect(runner.runValues(values), "false, false && 20 >= 21").toBe(false);

    runner = new ConditionRunner("false or {year} >= 21");
    values = { year: 22 };
    expect(runner.runValues(values), "true, false or 22 >= 21").toBe(true);
    values = { year: 20 };
    expect(runner.runValues(values), "false, false or 20 >= 21").toBe(false);
  });

  test("true/false as string, bug#729", () => {
    var runner = new ConditionRunner("{isTrue} = 'true'");
    var values = { isTrue: "true" };
    expect(runner.runValues(values), "true, 'true' = 'true'").toBe(true);
  });

  test("true/false as constant in the left", () => {
    var runner = new ConditionRunner("true = {isTrue}");
    var values = { isTrue: "false" };
    expect(runner.runValues(values), "false, true = false").toBe(false);
  });

  test("Constant string with dash (-) doens't work correctly", () => {
    var runner = new ConditionRunner("{a} = '01-01-2018'");
    var values = { a: "01-01" };
    expect(runner.runValues(values), "'01-01' = '01-01-2018'").toBe(false);
    values.a = "01-01-2018";
    expect(runner.runValues(values), "'01-01-2018' = '01-01-2018'").toBe(true);
  });

  test("Bug with contains, bug#781", () => {
    var runner = new ConditionRunner("{ResultaatSelectie} contains '1'");
    var values = { ResultaatSelectie: ["1"] };
    expect(runner.runValues(values), "['1'] contains '1'").toBe(true);
    values = { ResultaatSelectie: ["2"] };
    expect(runner.runValues(values), "['2'] contains '1'").toBe(false);
  });

  test("Check contains with empty array, Bug #2193", () => {
    var runner = new ConditionRunner("[] contains 'C1'");
    expect(runner.runValues({}), "[] doesn't contain 'C1'").toBe(false);
    var parser = new ConditionsParser();
    var operand = parser.parseExpression("[] contains 'C1'");
    expect(operand, "The expression parse correctly").toBeTruthy();
  });

  test("contains as equal", () => {
    var runner = new ConditionRunner("{val} contains 'value'");
    var values = { val: "value" };
    expect(runner.runValues(values), "'value' contains 'value'").toBe(true);
  });

  test("contains for complex object", () => {
    var runner = new ConditionRunner("{val} contains {item}");
    var values = { val: [{ id: 1 }, { id: 2 }], item: { id: 1 } };
    expect(runner.runValues(values), "works with complex object").toBe(true);
  });
  test("contains for string & respect case-sensetive flag, Bug#10784", () => {
    var runner = new ConditionRunner("'AbcDEf' contains {val}");
    var values = { val: "bC" };
    expect(runner.runValues(values), "caseSensitive is false by default").toBe(true);
    settings.comparator.caseSensitive = true;
    expect(runner.runValues(values), "caseSensitive is true").toBe(false);
    settings.comparator.caseSensitive = false;
  });
  test("0 is not an empty value", () => {
    var runner = new ConditionRunner("{val} = 0");
    var values = { val: 0 };
    expect(runner.runValues(values), "0 = 0").toBe(true);
  });
  test("0 is not an empty value (variable with complex identifier). Bug T2441 (https://surveyjs.answerdesk.io/internal/ticket/details/T2441)", () => {
    var runner = new ConditionRunner("{complexIdentifier} = 0");
    var values = { complexIdentifier: 0 };
    expect(runner.runValues(values), "0 = 0").toBe(true);
  });
  test("Bug with contains, support string.indexof, bug#831", () => {
    var runner = new ConditionRunner("{str} contains '1'");
    var values = { str: "12345" };
    expect(runner.runValues(values), "'12345' contains '1'").toBe(true);
    values = { str: "2345" };
    expect(runner.runValues(values), "'2345' contains '1'").toBe(false);
    runner = new ConditionRunner("{str} notcontains '1'");
    expect(runner.runValues(values), "'2345' notcontains '1'").toBe(true);
    values = { str: "12345" };
    expect(runner.runValues(values), "'12345' notcontains '1'").toBe(false);
  });

  test("Bug with contains, bug#1039", () => {
    var runner = new ConditionRunner("{ValueType} contains '3b'");
    var values = { ValueType: ["3b"] };
    expect(runner.runValues(values), "['3b'] contains '3b'").toBe(true);
    values = { ValueType: ["1"] };
    expect(runner.runValues(values), "['1'] contains '3b'").toBe(false);
  });

  test("Add support for array for cotains operator, issue#1366", () => {
    var runner = new ConditionRunner("{value} contains ['a', 'b']");
    var values = { value: ["a", "b"] };
    expect(runner.runValues(values), "['a', 'b'] contains ['a', 'b']").toBe(true);
    values = { value: ["a", "c"] };
    expect(runner.runValues(values), "['a', 'c'] contains ['a', 'b']").toBe(false);
    values = { value: ["a", "b", "c"] };
    expect(runner.runValues(values), "['a', 'b', 'c'] contains ['a', 'b']").toBe(true);
  });

  test("Escape quotes, bug#786", () => {
    var runner = new ConditionRunner("{text} = 'I\\'m here'");
    var values = { text: "I'm here" };
    expect(runner.runValues(values), "text equals I'm here").toBe(true);

    var runner = new ConditionRunner(
      "'I said: \\\"I\\'m here\\\"' contains {text}"
    );
    var values = { text: "I'm here" };
    expect(runner.runValues(values), "I said contains text").toBe(true);
  });

  test("Support equals and notequals, #781", () => {
    var runner = new ConditionRunner("{a} equals 1");
    var values = { a: 1 };
    expect(runner.runValues(values), "1 equals 1").toBe(true);
    values = { a: 2 };
    expect(runner.runValues(values), "2 equals 1").toBe(false);
  });
  test("Allow differnt symbols in variable name, bug#803", () => {
    var runner = new ConditionRunner("{complex name #$%?dd} = 1");
    var values = { "complex name #$%?dd": 1 };
    expect(runner.runValues(values), "1= 1").toBe(true);
    values = { "complex name #$%?dd": 2 };
    expect(runner.runValues(values), "2 <> 1").toBe(false);
  });

  test("Support array", () => {
    var runner = new ConditionRunner("{a} equals [1, 2]");
    var values = { a: [1, 2] };
    expect(runner.runValues(values), "[1, 2] equals [1, 2]").toBe(true);
    values = { a: [2] };
    expect(runner.runValues(values), "[2] equals [1, 2]").toBe(false);
    values = { a: [2, 1] };
    expect(runner.runValues(values), "[2, 1] equals [1, 2]").toBe(true);
  });

  test("ExpressionOperand: Simple expression", () => {
    var runner = new ConditionRunner("{a} - 1 > 5");
    var values = { a: 7 };
    expect(runner.runValues(values), "6 > 5").toBe(true);
    values = { a: 6 };
    expect(runner.runValues(values), "5 > 5").toBe(false);
  });

  test("ExpressionOperand: brackets", () => {
    var runner = new ConditionRunner("({a} + {b}) * 2 >= 10");
    var values = { a: 1, b: 3 };
    expect(runner.runValues(values), "(1 + 3) * 2 >= 10").toBe(false);
  });

  test("ExpressionOperand: brackets 2", () => {
    var runner = new ConditionRunner("({a} + {b} + {c}) / 3 >= 3");
    var values = { a: 1, b: 3, c: 2 };
    expect(runner.runValues(values), "(1 + 3 + 2) / 3 >= 3").toBe(false);
    values.c = 5;
    expect(runner.runValues(values), "(1 + 3 + 4) / 3 >= 3").toBe(true);
  });

  test("ConditionRunner: (1+2)*3", () => {
    var runner = new ExpressionRunner("(1+2)*3");
    expect(runner.runValues({}), "(1+2)*3 is 9").toBe(9);
  });

  test("ConditionRunner: (1+2)*(3+2) / 5", () => {
    var runner = new ExpressionRunner("(1+2)*(3+2) / 5");
    expect(runner.runValues({}), "(1+2)*(3+2) / 5 is 3").toBe(3);
  });

  test("ConditionRunner: 10 % 3", () => {
    var runner = new ExpressionRunner("10 % 3");
    expect(runner.runValues({}), "10 % 3 is 1").toBe(1);
    var condition = new ConditionRunner("({val1} + {val2}) % 2 = 0");
    expect(condition.runValues({ val1: 1, val2: 3 }), "(1+3)%2=0").toBe(true);
    expect(condition.runValues({ val1: 2, val2: 3 }), "(2+3)%2=0").toBe(false);
  });

  test("ExpressionRunner: sumInArray", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1')");
    var values = { a: [{ val1: 10 }, { val2: 10 }, { val1: 20 }] };
    expect(runner.runValues(values), "10 + 20").toBe(30);
    values = { a: [{ val2: 1 }] };
    expect(runner.runValues(values), "There is no values").toBe(0);
  });

  test("ExpressionRunner: sumInArray, for objects", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1')");
    var values = {
      a: { row1: { val1: 10 }, row2: { val2: 10 }, row3: { val1: 20 } },
    };
    expect(runner.runValues(values), "10 + 20").toBe(30);
  });
  test("ExpressionRunner: sumInArray with conditional logic", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1', '{val2} > 3')");
    var values = { a: [{ val1: 1, val2: 4 }, { val1: 2, val2: 3 }, { val1: 3, val2: 5 }] };
    expect(runner.runValues(values), "1 + 3").toBe(4);
  });
  test("ExpressionRunner: sumInArray with conditional logic as operand", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1', {val2} > 3)");
    var values = { a: [{ val1: 1, val2: 4 }, { val1: 2, val2: 3 }, { val1: 3, val2: 5 }] };
    expect(runner.runValues(values), "1 + 3").toBe(4);
  });
  test("ExpressionRunner: countInArray with conditional logic & strings", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1', {val2} <> 'item1')");
    var values = { a: [{ val1: 1, val2: "item2" }, { val1: 2, val2: "item1" }, { val1: 3, val2: "item3" }] };
    expect(runner.runValues(values), "1 + 3").toBe(4);
  });
  test("ExpressionRunner: sumInArray with conditional logic & strings & for object value", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1', {val2} <> 'item1')");
    var values = { a: { row1: { val1: 1, val2: "item2" }, row2: { val1: 2, val2: "item1" }, row3: { val1: 3, val2: "item3" } } };
    expect(runner.runValues(values), "1 + 3").toBe(4);
  });
  test("ExpressionRunner: countInArray with conditional logic & strings & for object value, #1", () => {
    var runner = new ExpressionRunner("countInArray({a}, 'val1', {val2} <> 'item1')");
    var values = { a: { row1: { val1: 1, val2: "item2" }, row2: { val1: 2, val2: "item1" }, row3: { val1: 3, val2: "item3" } } };
    expect(runner.runValues(values), "1 & 3").toBe(2);
  });
  test("ExpressionRunner: countInArray with conditional logic & strings & for object value, #2", () => {
    var runner = new ExpressionRunner("countInArray({question1}, 'c1', {c1} notempty)");
    var values = { "question1": { "Row 1": { "c1": 3 }, "Row 2": { "c1": 2 } } };
    expect(runner.runValues(values), "1 & 2").toBe(2);
  });
  test("ExpressionRunner: UnaryOperand, Bug#10068", () => {
    const operandNotEmpty = parse("{a} notempty");
    expect(operandNotEmpty.getType(), "Operand is unary, #1").toBe("unary");
    expect(operandNotEmpty.toString(), "Operand expression is correct, #1").toBe("{a} notempty");
    const operandEmpty = parse("{a} empty");
    expect(operandEmpty.getType(), "Operand is unary, #2").toBe("unary");
    expect(operandEmpty.toString(), "Operand expression is correct, #2").toBe("{a} empty");
  });
  test("ExpressionRunner: countInArray", () => {
    var runner = new ExpressionRunner("countInArray({a}, 'val1')");
    var values = { a: [{ val1: 10 }, { val2: 10 }, { val1: 20 }] };
    expect(runner.runValues(values), "10 + 20").toBe(2);
    values = { a: [{ val2: 1 }] };
    expect(runner.runValues(values), "There is no values").toBe(0);
    var emptyValue = { a: {} };
    expect(runner.runValues(emptyValue), "object is empty").toBe(0);
  });
  test("ExpressionRunner: countInArray, value as string", () => {
    var runner = new ExpressionRunner("countInArray({a}, 'val1')");
    var values = { a: [{ val1: "abc" }, { val2: 10 }, { val1: "cde" }] };
    expect(runner.runValues(values), "two items in array").toBe(2);
  });
  test("ExpressionRunner: an inArray filter with a quote inside a string", () => {
    // The filter is parsed again from its toString()
    const values = { arr: [{ a: 1, b: "it's" }, { a: 2, b: "x" }, { a: 4, b: "a\"b" }] };
    expect(new ExpressionRunner(String.raw`sumInArray({arr}, 'a', {b} = 'it\'s')`).runValues(values), "#1").toBe(1);
    expect(new ExpressionRunner(String.raw`sumInArray({arr}, 'a', {b} = 'a\"b')`).runValues(values), "#2").toBe(4);
    expect(new ExpressionRunner(String.raw`countInArray({arr}, 'a', {b} <> 'it\'s')`).runValues(values), "#3").toBe(2);
    expect(new ExpressionRunner(String.raw`sumInArray({arr}, 'a', {b} = "it's")`).runValues(values), "#4").toBe(1);
  });

  test("ConditionRunner, iif simple", () => {
    var runner = new ExpressionRunner("iif({a}, 'high', 'low')");
    var values = { a: true };
    expect(runner.runValues(values), "true").toBe("high");
    values.a = false;
    expect(runner.runValues(values), "false").toBe("low");
  });

  test("ExpressionRunner, iif with expression", () => {
    var runner = new ExpressionRunner("iif({a} + {b} > 20, 'high', 'low')");
    var values = { a: 10, b: 20 };
    expect(runner.runValues(values), "10 + 20 > 20").toBe("high");
    values.b = 5;
    expect(runner.runValues(values), "10 + 5 < 20").toBe("low");
  });

  test("ConditionRunner, iif nested using", () => {
    var runner = new ExpressionRunner(
      "iif({a} + {b} > 20, 'high', iif({a} + {b} > 10, 'medium', 'low'))"
    );
    var values = { a: 10, b: 20 };
    expect(runner.runValues(values), "10 + 20 > 20").toBe("high");
    values.b = 5;
    expect(runner.runValues(values), "10 + 5 > 10 && 10 + 5 < 20").toBe("medium");
    values.a = 1;
    expect(runner.runValues(values), "1 + 5 < 10").toBe("low");
  });

  test("ConditionRunner, iif nested using 2", () => {
    var runner = new ExpressionRunner(
      "iif(({a} + {b}) > 20, ({a} * 5 + {b}), iif({a} + {b} > 10, 5*({a}+ {b}), {a}))"
    );
    var values = { a: 10, b: 20 };
    expect(runner.runValues(values), "10 + 20 > 20").toBe(10 * 5 + 20);
    values.b = 5;
    expect(runner.runValues(values), "10 + 5 > 10 && 10 + 5 < 20").toBe(5 * (10 + 5));
    values.a = 1;
    expect(runner.runValues(values), "1 + 5 < 10").toBe(1);
  });

  test("ConditionRunner, iif with empty parameter, Bug#2732", () => {
    var runner = new ExpressionRunner("iif({a}, 'yes', '')");
    var values = { a: true };
    expect(runner.runValues(values), "true").toBe("yes");
    values.a = false;
    expect(runner.runValues(values), "false").toBe("");
  });

  test("parse iif with empty parameter, Bug#2732", () => {
    var expression = parse("iif(1, 'yes', '')");
    expect(expression, "Expression parse correctly").toBeTruthy();
    expression = parse('iif(1, "yes", "")');
    expect(expression, "Expression parse correctly, #2").toBeTruthy();
  });

  test("ConditionRunner, iif nested using with function, Bug T1302, (https://surveyjs.answerdesk.io/ticket/details/T1302)", () => {
    function incValue(params: any[]): any {
      return params[0] + 1;
    }
    FunctionFactory.Instance.register("incValue", incValue);

    var runner = new ExpressionRunner(
      'incValue(iif(({REVIEW_COVER} contains "REVIEW_SM") and ({REVIEW_COVER} contains "REVIEW_GL"), ({RATES_PROPERTY_SD}+{RATES_LIABILITY_SD}+{RATES_SEXUAL_MOL_END_SD}), iif(({REVIEW_COVER} notcontains "REVIEW_SM") and ({REVIEW_COVER} contains "REVIEW_GL"), ({RATES_PROPERTY_SD}+{RATES_LIABILITY_SD}), ({RATES_PROPERTY_SD}))))'
    );
    var values = {
      REVIEW_COVER: ["REVIEW_SM", "REVIEW_GL"],
      RATES_PROPERTY_SD: 1,
      RATES_LIABILITY_SD: 2,
      RATES_SEXUAL_MOL_END_SD: 3,
    };
    expect(runner.runValues(values), "the first condition is calling").toBe(1 + 2 + 3 + 1);
    FunctionFactory.Instance.unregister("incValue");
  });

  test("ConditionRunner, ^ operator", () => {
    var runner = new ExpressionRunner("{a} ^ 3 + {b} ^ 0.5");
    var values = { a: 10, b: 400 };
    expect(runner.runValues(values), "10^3 + 400^0.5 = 1000 + 20").toBe(1020);
  });

  test("Variable may have '-' and '+' in their names", () => {
    var runner = new ConditionRunner("{2-3+4} = 1");
    var values = { "2-3+4": 1 };
    expect(runner.runValues(values), "1 = 1").toBe(true);
    values = { "2-3+4": 2 };
    expect(runner.runValues(values), "2 != 1").toBe(false);
  });

  test("Variable equals 0x1 works incorrectly, Bug#1180", () => {
    var runner = new ConditionRunner("{val} notempty");
    var values = { val: "0x1" };
    expect(runner.runValues(values), "0x1 is not empty").toBe(true);

    runner = new ConditionRunner("{val} = 2");
    values = { val: "0x1" };
    expect(runner.runValues(values), "0x1 is not 2").toBe(false);
    values = { val: "0x2" };
    expect(runner.runValues(values), "0x2 is not 2").toBe(true);
  });

  test("notempty with 0 and false, bug#1792", () => {
    var runner = new ConditionRunner("{val} notempty");
    var values: any = { val: 0 };
    expect(runner.runValues(values), "0 is not empty").toBe(true);
    values.val = "0";
    expect(runner.runValues(values), "'0' is not empty").toBe(true);
    values.val = false;
    expect(runner.runValues(values), "false is not empty").toBe(true);
  });

  test("contain and noncontain for null arrays", () => {
    var runner = new ConditionRunner("{val} contain 1");
    var values = {};
    expect(runner.runValues(values), "undefined doesn't contain 1 - false").toBe(false);
    runner = new ConditionRunner("{val} notcontain 1");
    values = {};
    expect(runner.runValues(values), "undefined doesn't contain 1 - true").toBe(true);
  });

  test("length for defined arrays", () => {
    var runner = new ConditionRunner("{val.length} > 1");
    expect(runner.runValues({ val: [] }), "empty array length returns 0").toBe(false);
    expect(runner.runValues({ val: [1] }), "array length returns 1").toBe(false);
    expect(runner.runValues({ val: [1, 2] }), "array length returns 2").toBe(true);
    expect(runner.runValues({ val: [1, 2, 3] }), "array length returns 3").toBe(true);
  });

  test("length for undefined arrays", () => {
    var runner = new ConditionRunner("{val.length} = 0");
    expect(runner.runValues({ val: [] }), "empty array length returns 0").toBe(true);
    expect(runner.runValues({}), "undefined length returns 0").toBe(true);
    expect(runner.runValues({ val: undefined }), "undefined length returns 0").toBe(true);
    expect(runner.runValues({ val: null }), "null length returns 0").toBe(true);
    runner = new ConditionRunner("{val.length} < 4");
    expect(runner.runValues({ val: [] }), "empty array length < 4").toBe(true);
    expect(runner.runValues({}), "undefined length < 4").toBe(true);
    expect(runner.runValues({ val: undefined }), "undefined length  < 4").toBe(true);
    expect(runner.runValues({ val: null }), "null length  < 4").toBe(true);
  });

  test("length for arrays that becomes undefined, Bug#2432", () => {
    var runner = new ConditionRunner("{val.length} < 3");
    var data = { val: [1, 2] };

    expect(runner.runValues(data), "[1,2].length < 3").toBe(true);
    data.val = undefined;
    expect(runner.runValues(data), "undefined.length < 3").toBe(true);
  });

  test("contain and noncontain for strings", () => {
    var runner = new ConditionRunner("{val} contain 'ab'");
    var values = {};
    expect(runner.runValues(values), "contains: undefined doesn't contain 'ab' - false").toBe(false);
    values = { val: "ba" };
    expect(runner.runValues(values), "contains: 'ba' doesn't contain 'ab' - false").toBe(false);
    values = { val: "babc" };
    expect(runner.runValues(values), "contains: 'babc' contains 'ab' - true").toBe(true);

    runner = new ConditionRunner("{val} notcontain 'ab'");
    values = {};
    expect(runner.runValues(values), "notcontains: undefined doesn't contain 'ab' - true").toBe(true);
    values = { val: "ba" };
    expect(runner.runValues(values), "notcontains: 'ba' doesn't contain 'ab' - true").toBe(true);
    values = { val: "babc" };
    expect(runner.runValues(values), "notcontains: 'babc' contains 'ab' - false").toBe(false);
  });

  test("ConditionRunner: 7 * (({q1} * 0.4) + ({q2} * 0.6)), bug# 1423", () => {
    var runner = new ExpressionRunner("7 * ((10 * 0.4) + (20 * 0.6))");
    expect(runner.runValues({}), "7 * ((10 * 0.4) + (20 * 0.6)) is 112").toBe(7 * (4 + 12));
  });

  test("0x digits", () => {
    var runner = new ExpressionRunner("0x1 + 0x2 + {x}");
    var values = { x: 0x3 };
    expect(runner.runValues(values), "0x: 1 + 2 + 3 equal 6").toBe(6);
  });

  test("dont fault in invalid input", () => {
    var condRunner = new ConditionRunner("2 @ 2");
    expect(condRunner.canRun()).toBeFalsy();

    var exprRunner = new ExpressionRunner("00101 @@ 0101");
    expect(exprRunner.canRun()).toBeFalsy();
  });

  test("Get variables in expression", () => {
    var runner = new ExpressionRunner(
      "{val1} - {val2} + myFunc({val3}, {val4.prop}) < {val5} and {val6}=1"
    );
    var vars = runner.getVariables();
    expect(vars.length, "There are 6 variables in expression").toBe(6);
    expect(vars[0], "the first variable").toBe("val1");
    expect(vars[5], "the last variable").toBe("val6");
  });
  test("Support negative index in arrays, Issue#10607", () => {
    const runner = new ExpressionRunner("{val1[-1]} + {val1[-3]} + {val1[0]}");
    const values = { val1: [10, 20, 30, 40, 50] };
    expect(runner.runValues(values), "50 + 30 + 10 = 90").toBe(50 + 30 + 10);
  });
  test("Test binary operator anyof", () => {
    var runner = new ConditionRunner("{value} anyof ['a', 'b']");
    var values = { value: ["a", "c"] };
    expect(runner.runValues(values), "['a', 'c'] anyof ['a', 'b']").toBe(true);
    values = { value: ["a", "b"] };
    expect(runner.runValues(values), "['a', 'b'] anyof ['a', 'b']").toBe(true);
    values = { value: ["c", "d"] };
    expect(runner.runValues(values), "['c', 'd'] anyof ['a', 'b']").toBe(false);
    values = { value: [] };
    expect(runner.runValues(values), "[] anyof ['a', 'b']").toBe(false);
    values = { value: null };
    expect(runner.runValues(values), "null anyof ['a', 'b']").toBe(false);
  });
  test("Test binary operator noneof", () => {
    var runner = new ConditionRunner("{value} noneof ['a', 'b']");
    var values = { value: ["a", "c"] };
    expect(runner.runValues(values), "['a', 'c'] noneof ['a', 'b']").toBe(false);
    values = { value: ["a", "b"] };
    expect(runner.runValues(values), "['a', 'b'] noneof ['a', 'b']").toBe(false);
    values = { value: ["c", "d"] };
    expect(runner.runValues(values), "['c', 'd'] noneof ['a', 'b']").toBe(true);
    values = { value: [] };
    expect(runner.runValues(values), "[] noneof ['a', 'b']").toBe(true);
    values = { value: null };
    expect(runner.runValues(values), "null noneof ['a', 'b']").toBe(true);
  });
  test("Test binary operator anyof with 0", () => {
    var runner = new ConditionRunner("{value} anyof [7, 3, 0]");
    var values = { value: 3 };
    expect(runner.runValues(values), "3 anyof [7, 3, 0]").toBe(true);
    values.value = 0;
    expect(runner.runValues(values), "0 anyof [7, 3, 0]").toBe(true);
    values.value = 1;
    expect(runner.runValues(values), "1 anyof [7, 3, 0]").toBe(false);
  });
  test("Test operator anyof for non-array var", () => {
    var runner = new ConditionRunner("{value} anyof ['a', 'b', 'c']");
    var values = { value: "a" };
    expect(runner.runValues(values), "'a' anyof ['a', 'b', 'c']").toBe(true);
    values.value = "e";
    expect(runner.runValues(values), "'e' anyof ['a', 'b', 'c']").toBe(false);
  });
  test("Test binary operator allof", () => {
    var runner = new ConditionRunner("{value} allof ['a', 'b']");
    var values = { value: ["a", "c"] };
    expect(runner.runValues(values), "['a', 'c'] allof ['a', 'b']").toBe(false);
    values = { value: ["a", "b", "c"] };
    expect(runner.runValues(values), "['a', 'b', 'c'] allof ['a', 'b']").toBe(true);
    values = { value: ["c", "d"] };
    expect(runner.runValues(values), "['c', 'd'] allof ['a', 'b']").toBe(false);
  });

  test("Compare object with string", () => {
    var runner = new ConditionRunner("{value} = '1'");
    var values: any = { value: 1 };
    expect(runner.runValues(values), "1 = '1'").toBe(true);
  });

  test("Compare undefined object with string", () => {
    var runner = new ConditionRunner("{value} = 'undefined'");
    var values: any = {};
    expect(runner.runValues(values), "undefined = 'undefined'").toBe(true);
  });

  test("Compare two undefined variables", () => {
    var values: any = { v1: undefined, v2: undefined };
    expect(new ConditionRunner("{v1} = {v2}").runValues(values), "undefined = undefined").toBe(true);
    expect(new ConditionRunner("{v1} != {v2}").runValues(values), "undefined != undefined").toBe(false);
    expect(new ConditionRunner("{v1} <= {v2}").runValues(values), "undefined <= undefined").toBe(true);
    expect(new ConditionRunner("{v1} >= {v2}").runValues(values), "undefined >= undefined").toBe(true);
    expect(new ConditionRunner("{v1} < {v2}").runValues(values), "undefined < undefined").toBe(false);
    expect(new ConditionRunner("{v1} > {v2}").runValues(values), "undefined > undefined").toBe(false);
    values.v1 = 1;
    expect(new ConditionRunner("{v1} > {v2}").runValues(values), "1 > undefined").toBe(false);
    expect(new ConditionRunner("{v1} < {v2}").runValues(values), "1 < undefined").toBe(false);
  });

  test("Support apostrophes in value name", () => {
    var runner = new ConditionRunner("{a'b\"c} = 1");
    var values: any = { "a'b\"c": 1 };
    expect(runner.runValues(values), "1 = 1").toBe(true);
    values = { "a'b\"c": 2 };
    expect(runner.runValues(values), "2 = 1").toBe(false);
  });

  test("String as numbers", () => {
    var runner = new ExpressionRunner("({a} + {b}) * {c}");
    var values: any = { a: "2", b: "3", c: "4" };
    expect(runner.runValues(values), "convert strings to numbers").toBe(20);
  });

  test("True/False strings do not work, Bug #https://surveyjs.answerdesk.io/ticket/details/T2425", () => {
    var runner = new ConditionRunner("{a} = 'True'");
    var values: any = { a: "False" };
    expect(runner.runValues(values), "'True' = 'False'").toBe(false);
    values.a = "True";
    expect(runner.runValues(values), "'True' = 'True'").toBe(true);
    values.a = false;
    expect(runner.runValues(values), "false = 'True'").toBe(false);
    values.a = true;
    expect(runner.runValues(values), "true = 'True'").toBe(true);

    runner = new ConditionRunner("{a} = 'False'");
    values.a = "False";
    expect(runner.runValues(values), "'False' = 'False'").toBe(true);
    values.a = "True";
    expect(runner.runValues(values), "'True' = 'False'").toBe(false);
    values.a = false;
    expect(runner.runValues(values), "'False' = false").toBe(true);
    values.a = true;
    expect(runner.runValues(values), "'False'=true").toBe(false);
  });

  test("Use dot, '.' in names", () => {
    var runner = new ConditionRunner("{a.b.c.d} = 1");
    var values: any = { "a.b.c.d": 1 };
    expect(runner.runValues(values), "1 = 1").toBe(true);
  });

  test("Async function", () => {
    function asyncFunc(params: any): any {
      this.returnResult(params[0] * 3);
      return false;
    }
    FunctionFactory.Instance.register("asyncFunc", asyncFunc, true);

    var runner = new ConditionRunner("asyncFunc({a}) = 15");
    var runnerResult = null;
    runner.onRunComplete = function(result: any) {
      runnerResult = result;
    };
    expect(runner.isAsync, "The condition is async").toBe(true);
    var values = { a: 3 };
    runner.runValues(values);
    expect(runnerResult, "3*3 = 15").toBe(false);
    values.a = 5;
    runner.runValues(values);
    expect(runnerResult, "5*3 = 15").toBe(true);
    FunctionFactory.Instance.unregister("asyncFunc");
  });

  test("Async function inside the sync function, Bug#8732", () => {
    function asyncFunc(params: any): any {
      this.returnResult(params[0] * 3);
      return false;
    }
    FunctionFactory.Instance.register("asyncFunc", asyncFunc, true);
    function syncFunc(params: any): any {
      return params[0] + 10;
    }
    FunctionFactory.Instance.register("syncFunc", syncFunc);

    const runner = new ExpressionRunner("syncFunc(asyncFunc({a}))");
    expect(runner.canRun(), "The expression is valid").toBe(true);
    expect(runner.isAsync, "It is async").toBe(true);
    var runnerResult = null;
    runner.onRunComplete = function(result: any) {
      runnerResult = result;
    };
    var values = { a: 3 };
    runner.runValues(values);
    expect(runnerResult, "3*3 + 10").toBe(19);
    values.a = 5;
    runner.runValues(values);
    expect(runnerResult, "5*3 + 10").toBe(25);
    FunctionFactory.Instance.unregister("asyncFunc");
    FunctionFactory.Instance.unregister("syncFunc");
  });
  test("Async function inside the async function, Bug#8742", () => {
    function asyncFunc1(params: any): any {
      this.returnResult(params[0] * 3);
      return false;
    }
    FunctionFactory.Instance.register("asyncFunc1", asyncFunc1, true);
    function asyncFunc2(params: any): any {
      this.returnResult(params[0] + 10);
      return false;
    }
    FunctionFactory.Instance.register("asyncFunc2", asyncFunc2, true);

    var runner = new ExpressionRunner("asyncFunc2(asyncFunc1({a}))");
    expect(runner.canRun(), "The expression is valid").toBe(true);
    expect(runner.isAsync, "It is async").toBe(true);
    var runnerResult = null;
    runner.onRunComplete = function(result: any) {
      runnerResult = result;
    };
    var values = { a: 3 };
    runner.runValues(values);
    expect(runnerResult, "3*3 + 10").toBe(19);
    values.a = 5;
    runner.runValues(values);
    expect(runnerResult, "5*3 + 10").toBe(25);
    FunctionFactory.Instance.unregister("asyncFunc1");
    FunctionFactory.Instance.unregister("asyncFunc2");
  });
  test("Async & sync nested functions, Bug #8732 #8742", () => {
    function asyncFunc1(params: any): any {
      this.returnResult(params[0] * 10 + params[1]);
      return false;
    }
    FunctionFactory.Instance.register("asyncFunc1", asyncFunc1, true);
    function asyncFunc2(params: any): any {
      this.returnResult(params[0] + params[1] + 10);
      return false;
    }
    FunctionFactory.Instance.register("asyncFunc2", asyncFunc2, true);
    function syncFunc1(params: any): any {
      return params[0] * 5 + params[1];
    }
    FunctionFactory.Instance.register("syncFunc1", syncFunc1);
    function syncFunc2(params: any): any {
      return params[0] + params[1] + 5;
    }
    FunctionFactory.Instance.register("syncFunc2", syncFunc2);
    const expression = "asyncFunc2({e}, asyncFunc1({a}, asyncFunc1({b}, syncFunc2({c}, {d}))))" +
  " + syncFunc2({e}, syncFunc1({a}, syncFunc1({b}, asyncFunc2({c}, {d}))))";
    var runner = new ExpressionRunner(expression);
    expect(runner.canRun(), "The expression is valid").toBe(true);
    expect(runner.isAsync, "It is async").toBe(true);
    var runnerResult = null;
    runner.onRunComplete = function(result: any) {
      runnerResult = result;
    };
    var values = { a: 1, b: 2, c: 3, d: 4, e: 5 };
    // (1) syncFunc2({c}, {d}) = 3 + 4 + 5 = 12
    // (2) asyncFunc1({b}, [1]) = 2 * 10 + 12 = 32
    // (3) asyncFunc1({a}, [2]) = 1 * 10 + 32 = 42
    // (4) asyncFunc2({e}, [3]) = 5 + 42 + 10 = 57

    // (1) asyncFunc2({c}, {d}) = 3 + 4 + 10 = 17
    // (2) syncFunc1({b}, [1]) = 2 * 5 + 17 = 27
    // (3) syncFunc1({a}, [2]) = 1 * 5 + 27 = 32
    // (4) syncFunc2({e}, [3]) = 5 + 32 + 5 = 42
    runner.runValues(values);
    expect(runnerResult, "#1").toBe(57 + 42);

    FunctionFactory.Instance.unregister("asyncFunc1");
    FunctionFactory.Instance.unregister("asyncFunc2");
    FunctionFactory.Instance.unregister("syncFunc1");
    FunctionFactory.Instance.unregister("syncFunc2");
  });

  test("Use onRunComplete for sync functions", () => {
    function syncFunc(params: any): any {
      return params[0] * 3;
    }
    FunctionFactory.Instance.register("syncFunc", syncFunc);

    var runner = new ConditionRunner("syncFunc({a}) = 15");
    var runnerResult = null;
    runner.onRunComplete = function(result: any) {
      runnerResult = result;
    };
    expect(runner.isAsync, "The condition is sync").toBe(false);
    var values = { a: 3 };
    runner.runValues(values);
    expect(runnerResult, "3*3 = 15").toBe(false);
    values.a = 5;
    runner.runValues(values);
    expect(runnerResult, "5*3 = 15").toBe(true);
    FunctionFactory.Instance.unregister("syncFunc");
  });

  test("Several async functions in expression", () => {
    var returnResult1: (res: any) => void = (res) => {};
    var returnResult2: (res: any) => void = (res) => {};
    var returnResult3: (res: any) => void = (res) => {};
    function asyncFunc1(params: any): any {
      returnResult1 = this.returnResult;
      return false;
    }
    function asyncFunc2(params: any): any {
      returnResult2 = this.returnResult;
      return false;
    }
    function asyncFunc3(params: any): any {
      returnResult3 = this.returnResult;
      return false;
    }
    FunctionFactory.Instance.register("asyncFunc1", asyncFunc1, true);
    FunctionFactory.Instance.register("asyncFunc2", asyncFunc2, true);
    FunctionFactory.Instance.register("asyncFunc3", asyncFunc3, true);

    var runner = new ConditionRunner(
      "asyncFunc1() + asyncFunc2() + asyncFunc3() = 10"
    );
    let idBefore: number = -1;
    let idAfter: number = -1;
    runner.onBeforeAsyncRun = (id: number) => { idBefore = id; };
    runner.onAfterAsyncRun = (id: number) => { idAfter = id; };
    var runnerResult = null;
    runner.onRunComplete = function(result: any) {
      runnerResult = result;
    };
    expect(runner.isAsync, "The condition is async").toBe(true);
    var values = { a: 3 };
    expect(idBefore, "idBefore #1").toBe(-1);
    expect(idAfter, "idAfter #1").toBe(-1);
    runner.runValues(values);
    expect(idBefore, "idBefore #2").not.toBe(-1);
    expect(idAfter, "idAfter #2").toBe(-1);
    expect(runnerResult, "It is not ready, async functions do not return anything").toBeNull();
    returnResult2(2);
    expect(runnerResult, "It is not ready, asyncfunc1 and asyncfunc3 functions do not return anything").toBeNull();
    expect(idBefore, "idBefore #3").not.toBe(-1);
    expect(idAfter, "idAfter #3").toBe(-1);
    returnResult1(7);
    expect(runnerResult, "It is not ready, asyncfunc3 function doesn't return anything").toBeNull();
    expect(idBefore, "idBefore #4").not.toBe(-1);
    expect(idAfter, "idAfter #4").toBe(-1);
    returnResult3(1);
    expect(runnerResult, "evulate successfull").toBe(true);
    expect(idBefore, "idBefore #5").not.toBe(-1);
    expect(idAfter, "idAfter #5").toBe(idBefore);
    FunctionFactory.Instance.unregister("asyncFunc1");
    FunctionFactory.Instance.unregister("asyncFunc2");
    FunctionFactory.Instance.unregister("asyncFunc3");
  });

  test("isString function", () => {
    function isString(params: any[]): any {
      return typeof params[0] == "string";
    }
    FunctionFactory.Instance.register("isString", isString);

    var runner = new ConditionRunner("isString({val}) == true");
    var values: any = { val: "3" };
    var properties = {};
    expect(runner.runValues(values, properties), "3 is Numeric").toBe(false);
    values.val = false;
    expect(runner.runValues(values, properties), "false is boolean").toBe(false);
    values.val = "abc";
    expect(runner.runValues(values, properties), "'abc' is string").toBe(true);
    values.val = "0x2323";
    expect(runner.runValues(values, properties), "'0x2323' is number").toBe(false);
    values.val = "0xbe0eb53f46cd790cd13851d5eff43d12404d33e8";
    expect(runner.runValues(values, properties), "'0xbe0eb53f46cd790cd13851d5eff43d12404d33e8' is string").toBe(true);
    FunctionFactory.Instance.unregister("isString");
  });
  test('express with iif and "[" inside, Bug#1942', () => {
  // prettier-ignore
    var expression = "{val1} + iif({val2} = \"item2\", \"[\" + {val1} + \"]\", \"x\")";
    var runner = new ExpressionRunner(expression);
    var values: any = { val1: "1", val2: "item2" };
    expect(runner.runValues(values), "val1 + [val1]").toBe("1[1]");
    values.val2 = "item1";
    expect(runner.runValues(values), "1 + 'x'").toBe("1x");
    values.val1 = undefined;
    expect(runner.runValues(values), "undefined + 'x'").toBe("x");
    // prettier-ignore
    expression = "{val1} + \"x\"";
    var runner = new ExpressionRunner(expression);
    expect(runner.runValues(values), "undefined + 'x' without iif").toBe("x");
    expression = '{val1} + "[" + {val1} + "]"';
    var runner = new ExpressionRunner(expression);
    expect(runner.runValues(values), "undefined + '[' + undefined + ']' without iif").toBe("[]");
  });
  test('expression with "{", Bug#2337', () => {
  // prettier-ignore
    var expression = "{val1} + '\{ text' + '\}'";
    var runner = new ExpressionRunner(expression);
    var values: any = { val1: "1" };
    expect(runner.runValues(values), "{").toBe("1{ text}");

    expression = "{val1} + '{ text' + '}'";
    runner = new ExpressionRunner(expression);
    var values: any = { val1: "1" };
    expect(runner.runValues(values), "{ without escape").toBe("1{ text}");
  });
  test("Disable converting string to number, #2376", () => {
    var runner = new ExpressionRunner("{val1} + {val2}");
    var values: any = { val1: "1", val2: "102" };
    expect(runner.runValues(values), "Convert strings to numbers").toBe(103);

    runner = new ExpressionRunner("{#val1} + {#val2}");
    expect(runner.runValues(values), "do not convert the value").toBe("1102");
    let expr = new ConditionsParser().parseExpression("{#val1} + {#val2}");
    expect(expr.toString(), "Do not loose '#'").toBe("({#val1} + {#val2})");
  });

  test("ExpressionRunner: age", () => {
    var runner = new ExpressionRunner("age({d})");
    var d = new Date();
    d.setDate(d.getDate() - 1);
    d.setFullYear(d.getFullYear() - 10);
    var values = { d: d };
    expect(runner.runValues(values), "10 year").toBe(10);
  /* TODO case stop worked on December 31. Do we need minus age?
  d = new Date();
  d.setDate(d.getDate() + 1);
  d.setFullYear(d.getFullYear() + 10);
  values.d = d;
  expect(runner.run(values), "Date in the future, 10 years").toBe(-10);
  */
  });

  test("ExpressionRunner: diffsDays", () => {
    var runner = new ExpressionRunner("diffDays({d1}, {d2})");
    var d1 = new Date("2021-01-01");
    var d2 = new Date("2021-02-02");
    var values = { d1: d1, d2: d2 };
    expect(runner.runValues(values), "32 days").toBe(32);
    values.d1 = undefined;
    expect(runner.runValues(values), "a value is undefined").toBe(0);
  });
  test("ExpressionRunner: diffsDays with times", () => {
    var runner = new ExpressionRunner("diffDays({d1}, {d2})");
    var d1 = new Date("2021-03-10T05:00:00");
    var d2 = new Date("2021-03-11T04:00:00");
    var values = { d1: d1, d2: d2 };
    expect(runner.runValues(values), "1 day").toBe(1);
    values.d2 = new Date("2021-03-10T23:00:00");
    expect(runner.runValues(values), "0 days").toBe(0);
  });

  test("parse({val} == '000')", () => {
    var op = <BinaryOperand>(
    new ConditionsParser().parseExpression("{val} == '000'")
  );
    expect(op.rightOperand.getType(), "variable type").toBe("const");
    expect((<Const>op.rightOperand).toString(), "value is string with quotes").toBe("'000'");
    expect((<Const>op.rightOperand).correctValue, "correct value is string").toBe("000");
  });

  test("000 == '000', '00' != '000', '0' != '000', 0 != '000'", () => {
    var runner = new ConditionRunner("{val} == '000'");
    var values: any = { val: "000" };
    expect(runner.runValues(values), "000 == '000'").toBe(true);
    values.val = "00";
    expect(runner.runValues(values), "'00' != '000'").toBe(false);
    values.val = "0";
    expect(runner.runValues(values), "'0' != '000', '0' and '000' converted to number").toBe(true);
    values.val = 0;
    expect(runner.runValues(values), "0 != '000', convert '000' to number").toBe(true);
  });
  test("True and False as strings'", () => {
    var runner = new ConditionRunner("{val} = 'TRUE'");
    var values: any = { val: "TRUE" };
    expect(runner.runValues(values), "TRUE == 'TRUE'").toBe(true);
    runner = new ConditionRunner("{val} contains 'TRU'");
    expect(runner.runValues(values), "TRUE contains TRU").toBe(true);
    runner = new ConditionRunner("{val} contains 'FALSE'");
    expect(runner.runValues(values), "TRUE contains FALSE").toBe(false);
    values.val = "FALSE";
    expect(runner.runValues(values), "FALSE contains FALSE").toBe(true);
  });
  test("ExpressionRunner: fix incorrect JavaScript multiplication", () => {
    var runner = new ExpressionRunner("3 * 0.6");
    expect(runner.runValues({}), "It works correctly").toBe(1.8);
  });
  test("ExpressionRunner: fix incorrect JavaScript summary", () => {
    var runner = new ExpressionRunner("0.3 + 0.6");
    expect(runner.runValues({}), "It works correctly").toBe(0.9);
  });
  test("ExpressionRunner: fix incorrect JavaScript summary", () => {
    var runner = new ExpressionRunner("0.9 - 0.6");
    expect(runner.runValues({}), "It works correctly").toBe(0.3);
  });
  test("ExpressionRunner: fix incorrect JavaScript summary in sum function", () => {
    var runner = new ExpressionRunner("sum([0.3, 0.6]");
    expect(runner.runValues({}), "It works correctly, sum function").toBe(0.9);
  });
  test("ExpressionRunner: fix incorrect JavaScript summary in avg function", () => {
    var runner = new ExpressionRunner("avg([0.3, 0.6]");
    expect(runner.runValues({}), "It works correctly, avg function").toBe(0.45);
  });
  test("ExpressionRunner: fix incorrect JavaScript summary in sumInArray function", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1')");
    var values = { a: [{ val1: 0.3 }, { val2: 10 }, { val1: 0.6 }] };
    expect(runner.runValues(values), "It works correctly, sumInArray func").toBe(0.9);
  });
  test("ExpressionRunner: fix incorrect JavaScript summary in avgInArray function", () => {
    var runner = new ExpressionRunner("avgInArray({a}, 'val1')");
    var values = { a: [{ val1: 0.3 }, { val2: 10 }, { val1: 0.6 }] };
    expect(runner.runValues(values), "It works correctly, avgInArray func").toBe(0.45);
  });
  test("ExpressionRunner: sumInArray function, float and string", () => {
    var runner = new ExpressionRunner("sumInArray({a}, 'val1')");
    var values = { a: [{ val1: 0.3 }, { val1: "10" }, { val1: "0.6" }, { val1: "abc" }] };
    expect(runner.runValues(values), "It works correctly, sumInArray func").toBe(10.9);
  });
  test("ExpressionRunner: minInArray function, float and string", () => {
    var runner = new ExpressionRunner("minInArray({a}, 'val1')");
    var values = { a: [{ val1: 3 }, { val1: "1" }, { val1: "abc" }] };
    expect(runner.runValues(values), "It works correctly, minInArray func").toBe(1);
  });
  test("ExpressionRunner: maxInArray function, float and string", () => {
    var runner = new ExpressionRunner("maxInArray({a}, 'val1')");
    var values = { a: [{ val1: -3 }, { val1: "-1" }, { val1: "abc" }] };
    expect(runner.runValues(values), "It works correctly, maxInArray func").toBe(-1);
  });
  test("ExpressionRunner: minInArray with return column", () => {
    var runner = new ExpressionRunner("minInArray({a}, 'price', 'name')");
    var values = { a: [{ price: 30, name: "C" }, { price: 10, name: "A" }, { price: 20, name: "B" }] };
    expect(runner.runValues(values), "returns name from row with min price").toBe("A");
  });
  test("ExpressionRunner: maxInArray with return column", () => {
    var runner = new ExpressionRunner("maxInArray({a}, 'price', 'name')");
    var values = { a: [{ price: 30, name: "C" }, { price: 10, name: "A" }, { price: 20, name: "B" }] };
    expect(runner.runValues(values), "returns name from row with max price").toBe("C");
  });
  test("ExpressionRunner: minInArray with return column and condition", () => {
    var runner = new ExpressionRunner("minInArray({a}, 'price', 'name', {active} = true)");
    var values = { a: [{ price: 5, name: "X", active: false }, { price: 30, name: "C", active: true }, { price: 10, name: "A", active: true }] };
    expect(runner.runValues(values), "returns name from row with min price where active is true").toBe("A");
  });
  test("ExpressionRunner: maxInArray with return column and condition", () => {
    var runner = new ExpressionRunner("maxInArray({a}, 'price', 'name', {active} = true)");
    var values = { a: [{ price: 50, name: "X", active: false }, { price: 30, name: "C", active: true }, { price: 10, name: "A", active: true }] };
    expect(runner.runValues(values), "returns name from row with max price where active is true").toBe("C");
  });
  test("ExpressionRunner: minInArray with condition as quoted string", () => {
    var runner = new ExpressionRunner("minInArray({a}, 'val1', '{val2} > 3')");
    var values = { a: [{ val1: 1, val2: 4 }, { val1: 2, val2: 3 }, { val1: 3, val2: 5 }] };
    expect(runner.runValues(values), "min of val1 where val2 > 3").toBe(1);
  });
  test("ExpressionRunner: maxInArray with condition as quoted string", () => {
    var runner = new ExpressionRunner("maxInArray({a}, 'val1', '{val2} > 3')");
    var values = { a: [{ val1: 1, val2: 4 }, { val1: 2, val2: 3 }, { val1: 3, val2: 5 }] };
    expect(runner.runValues(values), "max of val1 where val2 > 3").toBe(3);
  });
  test("ExpressionRunner: minInArray with condition as operand", () => {
    var runner = new ExpressionRunner("minInArray({a}, 'val1', {val2} > 3)");
    var values = { a: [{ val1: 1, val2: 4 }, { val1: 2, val2: 3 }, { val1: 3, val2: 5 }] };
    expect(runner.runValues(values), "min of val1 where val2 > 3").toBe(1);
  });
  test("ExpressionRunner: maxInArray with condition as operand", () => {
    var runner = new ExpressionRunner("maxInArray({a}, 'val1', {val2} > 3)");
    var values = { a: [{ val1: 1, val2: 4 }, { val1: 2, val2: 3 }, { val1: 3, val2: 5 }] };
    expect(runner.runValues(values), "max of val1 where val2 > 3").toBe(3);
  });

  test("Operand.isEqual()", () => {
    const getOperand = (expression: string): Operand => {
      return new ConditionsParser().parseExpression(expression);
    };
    const compareOperands = (exp1: string, exp2: string): boolean => {
      return getOperand(exp1).isEqual(getOperand(exp2));
    };
    expect(compareOperands("{val} = 1", "{val} = 2"), "#1").toBe(false);
    expect(compareOperands("{val} = 1", "{val} = 1")).toBe(true), "#2";
    expect(compareOperands("{val} = 1 and func({a}) < 3", "{val} = 1 and func({a}) < 3"), "#3").toBe(true);
    expect(compareOperands("{val} = 1 and func({a}) < 3", "{val} = 1 and func({b}) < 3"), "#4").toBe(false);
    expect(compareOperands("func({a}) < 3", "func({b}) < 3"), "#4.1").toBe(false);
    expect(compareOperands("func({a, b, 5}) < 3", "func({a, b, 5}) < 3"), "#4.2").toBe(true);
    expect(compareOperands("{a} < 3", "{b} < 3"), "#4.3").toBe(false);
    expect(compareOperands("{val} = 1 and func({a}) < 3", "{val} = 1 or func({a}) < 3"), "#5").toBe(false);
    expect(compareOperands("{val} = 1", "{val} != 1"), "#6").toBe(false);
  });

  test("Expression decimal + string", () => {
    const expression = new ExpressionRunner("0.1 + 'abc'");
    expect(expression.runValues({})).toBe("0.1abc");
  });
  test("string contancts without brackets", () => {
    let expression = new ExpressionRunner("{a} = abc");
    expect(expression.runValues({ a: "abcd" }), "#1").toBe(false);
    expect(expression.runValues({ a: "abc" }), "#2").toBe(true);
    expression = new ExpressionRunner("{a} = ab_cd");
    expect(expression.runValues({ a: "abcd" }), "#3").toBe(false);
    expect(expression.runValues({ a: "ab_cd" }), "#4").toBe(true);
  });
  test("Expression string as ==", () => {
    const node = <Const>new ConditionsParser().parseExpression("'=='");
    expect(node.getType()).toBe("const");
    expect(node.correctValue).toBe("==");
    expect(new ExpressionRunner("'=='").runValues({})).toBe("==");
    expect(new ExpressionRunner("'aa' + '=='").runValues({})).toBe("aa==");
  });
  test("Arrays and plus operations", () => {
    const runner1 = new ExpressionRunner("{a} + {b}");
    const values1 = { a: [1, 2, 3], b: [4, 5] };
    expect(runner1.runValues(values1), "Contact arrays").toEqual([1, 2, 3, 4, 5]);
    const runner2 = new ExpressionRunner("{a} + ' '");
    const values2 = { a: ["a", "b", "c"] };
    expect(runner2.runValues(values2), "Contact strings").toBe("a, b, c ");
    const runner3 = new ExpressionRunner("{a} + 4");
    const values3 = { a: [1, 2, 3] };
    expect(runner3.runValues(values3), "summary of numbers").toBe(10);
    const runner4 = new ExpressionRunner("{a} + ''");
    const values4 = { a: [1, 2, 3] };
    expect(runner4.runValues(values4), "summary of numbers").toBe("1, 2, 3");
  });
  test("today(1) <= today(10)", () => {
    const runner = new ExpressionRunner("today(1) <= today(10)");
    expect(runner.runValues({}), "today(1) <= today(10)").toEqual(true);
  });

  test("today(daysToAdd) adds a string offset as a number", () => {
    const base = new ExpressionRunner("today()").runValues({}) as Date;
    const addDays = (n: number) => { const d = new Date(base.getTime()); d.setDate(d.getDate() + n); return d.getTime(); };
    expect(new ExpressionRunner("today('1')").runValues({}).getTime(), "string literal").toBe(addDays(1));
    expect(new ExpressionRunner("today('-3')").runValues({}).getTime(), "negative string literal").toBe(addDays(-3));
    expect(new ExpressionRunner("today(iif({a} = 1, '2', '3'))").runValues({ a: 1 }).getTime(), "string from a function").toBe(addDays(2));
    // "2" is converted to a number before the function is called, "02" reaches the function as a string
    expect(new ExpressionRunner("today({n})").runValues({ n: "2" }).getTime(), "string value").toBe(addDays(2));
    expect(new ExpressionRunner("today({n})").runValues({ n: "02" }).getTime(), "string value with a leading zero").toBe(addDays(2));
    expect(new ExpressionRunner("today(1)").runValues({}).getTime(), "number").toBe(addDays(1));
    expect(new ExpressionRunner("today(0)").runValues({}).getTime(), "zero").toBe(addDays(0));
    expect(new ExpressionRunner("today()").runValues({}).getTime(), "no offset").toBe(addDays(0));
  });

  test("today(daysToAdd) returns null if the offset is not a number", () => {
    expect(new ExpressionRunner("today('abc')").runValues({}), "string literal").toBe(null);
    expect(new ExpressionRunner("today({n})").runValues({ n: "2 days" }), "string value").toBe(null);
    expect(new ExpressionRunner("{d} >= today({n})").runValues({ d: "2099-01-01", n: "two" }), "comparison").toBe(false);
  });

  test("today(daysToAdd) returns today if the offset is empty", () => {
    const today = (new ExpressionRunner("today()").runValues({}) as Date).getTime();
    expect(new ExpressionRunner("today({n})").runValues({}).getTime(), "no value").toBe(today);
    expect(new ExpressionRunner("today({n})").runValues({ n: null }).getTime(), "null").toBe(today);
    expect(new ExpressionRunner("today({n})").runValues({ n: "" }).getTime(), "empty string").toBe(today);
    expect(new ExpressionRunner("today('')").runValues({}).getTime(), "empty string literal").toBe(today);
  });

  test("today(daysToAdd) adds a day for a true offset", () => {
    const today = new ExpressionRunner("today()").runValues({}) as Date;
    const tomorrow = new Date(today.getTime());
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(new ExpressionRunner("today({n})").runValues({ n: true }).getTime(), "true").toBe(tomorrow.getTime());
    expect(new ExpressionRunner("today(5 > 3)").runValues({}).getTime(), "comparison").toBe(tomorrow.getTime());
    expect(new ExpressionRunner("today({n})").runValues({ n: false }).getTime(), "false").toBe(today.getTime());
  });

  test("year, month, day, weekday", () => {
    let runner = new ExpressionRunner("year('2023-07-28')");
    expect(runner.runValues({}), "year").toEqual(2023);
    runner = new ExpressionRunner("month('2023-07-28')");
    expect(runner.runValues({}), "month").toEqual(7);
    runner = new ExpressionRunner("day('2023-07-28')");
    expect(runner.runValues({}), "day").toEqual(28);
    runner = new ExpressionRunner("weekday('2023-07-28')");
    expect(runner.runValues({}), "weekday").toEqual(5);
    runner = new ExpressionRunner("year()");
    expect(runner.runValues({}), "current year").toEqual(new Date().getFullYear());
    runner = new ExpressionRunner("month()");
    expect(runner.runValues({}), "current month").toEqual(new Date().getMonth() + 1);
    runner = new ExpressionRunner("day()");
    expect(runner.runValues({}), "current day").toEqual(new Date().getDate());
    runner = new ExpressionRunner("weekday()");
    expect(runner.runValues({}), "current weekday").toEqual(new Date().getDay());
  });
  test("Sum two float numbers as string", () => {
    let runner = new ExpressionRunner("{a} + {b}");
    expect(runner.runValues({ a: "1.1", b: "2.2" }), "#1").toBe(3.3);
    expect(runner.runValues({ a: "0.1", b: "0.2" }), "#2").toBe(0.3);
  });
  test("Warn in console if the expression is invalid", () => {
    const prev = ConsoleWarnings.warn;
    let reportText: string = "";
    ConsoleWarnings.warn = (text: string) => {
      reportText = text;
    };
    const runner = new ExpressionRunner("{a} ++");
    expect(reportText).toBeFalsy();
    runner.runValues({ a: 1 });
    expect(reportText).toBe("Invalid expression: '{a} ++'.");

    reportText = "";
    runner.expression = "{a} + 1";
    runner.runValues({ a: 1 });
    expect(reportText).toBeFalsy();

    runner.expression = "tooday()";
    expect(reportText).toBeFalsy();
    runner.runValues({});
    expect(reportText).toBe("Unknown function name: 'tooday'.");

    reportText = "";
    runner.expression = "today";
    runner.runValues({});
    expect(reportText).toBeFalsy();
    ConsoleWarnings.warn = prev;
  });
  test("Custom function returns object&array, #7050", () => {
    function func1(params: any[]): any {
      return { a: 1, b: 2 };
    }
    function func2(params: any[]): any {
      return [{ a: 1 }, { b: 2 }];
    }
    FunctionFactory.Instance.register("func1", func1);
    FunctionFactory.Instance.register("func2", func2);

    let runner = new ExpressionRunner("func1()");
    expect(runner.runValues({}, {}), "function returns object").toEqual({ a: 1, b: 2 });
    runner.expression = "func2()";
    expect(runner.runValues({}, {}), "function returns array").toEqual([{ a: 1 }, { b: 2 }]);

    FunctionFactory.Instance.unregister("func1");
    FunctionFactory.Instance.unregister("func2");
  });
  test("ExpressionRunner: substring", () => {
    var runner = new ExpressionRunner("substring({s}, 1, 3)");
    const values: any = { s: "abcdef" };
    expect(runner.runValues(values), "abcdef").toBe("bc");
    values.s = undefined;
    expect(runner.runValues(values), "undefined").toBe("");
    values.s = 10;
    expect(runner.runValues(values), "10, a number is read as its text, Bug#12502").toBe("0");
  });
  test("ExpressionRunner: apply custom converter, #8634", () => {
    const newParseNumber = (stringValue: any, numericValue: number): number => {
      if (typeof stringValue !== "string" || !stringValue) return numericValue;
      if (stringValue.indexOf(",") < 0) return numericValue;
      while(stringValue.indexOf(",") > -1) {
        stringValue = stringValue.replace(",", "");
      }
      return Helpers.getNumber(stringValue);
    };
    const oldCallback = settings.parseNumber;
    settings.parseNumber = newParseNumber;

    var runner = new ExpressionRunner("{a} + {b}");
    const values: any = { a: "100,000", b: "10,000" };
    expect(runner.runValues(values), "apply custom convertr").toBe(110000);

    settings.parseNumber = oldCallback;
  });
  test("ExpressionRunner: do not convert to number extreme large strings", () => {
    const runner = new ExpressionRunner("{a} + 2");
    const values: any = { a: "999999999999999" };
    expect(runner.runValues(values), "it is a number").toBe(1000000000000001);
    values.a = "9999999999999999";
    expect(runner.runValues(values), "it is a string").toBe("99999999999999992");
  });
  test("No params for iif function, Bug#9674", () => {
    let runner = new ExpressionRunner("iif()");
    const values: any = {};
    expect(runner.runValues(values), "Empty paramsters, #1").toBeNull();
    runner = new ExpressionRunner("iif('')");
    expect(runner.runValues(values), "Empty paramsters, #2").toBeNull();
  });
  test("No params for getDate function, Bug#9674", () => {
    const runner = new ExpressionRunner("getDate()");
    const values: any = {};
    expect(runner.runValues(values), "Empty paramsters, #1").toBeNull();
  });
  test("Operand.addOperandsToList", () => {
    let operand = new ConditionsParser().parseExpression("{a} + {b}");
    let list: any[] = [];
    operand.addOperandsToList(list);
    expect(list.length, "operands in the list #1").toBe(3);
    operand = new ConditionsParser().parseExpression("func({a}, 'd', 3) * 4 + {b} > 0");
    list = [];
    operand.addOperandsToList(list);
    expect(list.length, "operands in the list #1").toBe(11);
  });
  test("ExpressionRunner vs context", () => {
    const runner = new ExpressionRunner("{a} + {b}");
    expect(runner.runContext(new VariableGetterContext({ a: 1, b: 2 })), "#1").toBe(3);
  });
  test("Condition vs not boolean, Bug#10412", () => {
    const exp = "(age({a}) >= 18) and !{b} and !{c}";
    const operand = new ConditionsParser().parseExpression(exp);
    expect(operand.toString(), "the expression is valid").toBe("(((age({a}) >= 18) and ! {b}) and ! {c})");
    const runner = new ExpressionRunner(exp);
    expect(runner.runContext(new VariableGetterContext({ a: "2000-01-01", b: false, c: false })), "#1").toBe(true);
    expect(runner.runContext(new VariableGetterContext({ a: "2000-01-01", b: true, c: false })), "#2").toBe(false);
    expect(runner.runContext(new VariableGetterContext({ a: "2000-01-01", b: "false", c: false })), "#3").toBe(true);
    expect(runner.runContext(new VariableGetterContext({ a: "2000-01-01", b: "true", c: false })), "#4").toBe(false);
    expect(runner.runContext(new VariableGetterContext({ a: "2000-01-01", b: true, c: true })), "#5").toBe(false);

    expect(runner.runContext(new VariableGetterContext({ a: "2020-01-01", b: false, c: false })), "#6").toBe(false);
    expect(runner.runContext(new VariableGetterContext({ a: "2020-01-01", b: true, c: false })), "#7").toBe(false);
    expect(runner.runContext(new VariableGetterContext({ a: "2020-01-01", b: "false", c: false })), "#8").toBe(false);
    expect(runner.runContext(new VariableGetterContext({ a: "2020-01-01", b: "true", c: false })), "#9").toBe(false);
    expect(runner.runContext(new VariableGetterContext({ a: "2020-01-01", b: true, c: true })), "#10").toBe(false);
  });
  test("Unary not !, Bug#10412", () => {
    const exp = "!{b} and !{c}";
    const operand = new ConditionsParser().parseExpression(exp);
    expect(operand.toString(), "the expression is valid").toBe("(! {b} and ! {c})");
    const runner = new ExpressionRunner(exp);
    expect(runner.runContext(new VariableGetterContext({ b: false, c: false })), "#1").toBe(true);
    expect(runner.runContext(new VariableGetterContext({ b: true, c: false })), "#3").toBe(false);
    expect(runner.runContext(new VariableGetterContext({ b: "false", c: false })), "#5").toBe(true);
    expect(runner.runContext(new VariableGetterContext({ b: "true", c: false })), "#6").toBe(false);
  });
  test("Work with objects like constants, Bug#10448", () => {
    let runner = new ExpressionRunner("{\"key\": 1}");
    expect(runner.runContext(new VariableGetterContext({})), "#1").toEqual({ key: 1 });
    runner = new ExpressionRunner("{\"key\": \"value\"} = {\"key\": \"value\"}");
    expect(runner.runContext(new VariableGetterContext({})), "#2").toBe(true);
    runner = new ExpressionRunner("{\"key\": \"value\"} = {\"key\": \"value1\"}");
    expect(runner.runContext(new VariableGetterContext({})), "#3").toBe(false);
  });
  test("null/undefined as a function argument, Bug#12130", () => {
    let runner = new ExpressionRunner("iif({a} = 1, 'x', null)");
    expect(runner.canRun(), "#1 canRun").toBe(true);
    expect(runner.runValues({ a: 1 }), "#1 condition is true").toBe("x");
    expect(runner.runValues({ a: 2 }), "#1 condition is false").toBeNull();
    runner = new ExpressionRunner("iif({a} = 1, 'x', undefined)");
    expect(runner.runValues({ a: 2 }), "#2").toBeNull();
    runner = new ExpressionRunner("iif({a}, null, {b})");
    expect(runner.runValues({ a: true, b: 1 }), "#3 null branch").toBeNull();
    expect(runner.runValues({ a: false, b: 1 }), "#3 variable branch").toBe(1);
    expect(runner.getVariables(), "#3 variables").toEqual(["a", "b"]);
    expect(runner.hasFunction(), "#3 hasFunction").toBe(true);
    expect(runner.isAsync, "#3 isAsync").toBe(false);

    const parser = new ConditionsParser();
    const operand = parser.parseExpression("iif({a} = 1, 'x', null)");
    expect(operand.toString(), "#4 toString keeps null").toBe("iif(({a} == 1), 'x', null)");
    expect(parser.parseExpression(operand.toString()).toString(), "#4 round trip").toBe("iif(({a} == 1), 'x', null)");
    expect(operand.isEqual(parser.parseExpression("iif({a} = 1, 'x', null)")), "#5 equal").toBe(true);
    expect(operand.isEqual(parser.parseExpression("iif({a} = 1, 'x', 'y')")), "#5 not equal, null vs const").toBe(false);
    expect(parser.parseExpression("iif({a} = 1, 'x', 'y')").isEqual(operand), "#5 not equal, const vs null").toBe(false);

    expect(parser.parseExpression("f()").toString(), "#6 no params").toBe("f()");
    expect((<FunctionOperand>parser.parseExpression("f()")).paramValues.length, "#6 no params, length").toBe(0);
    expect((<FunctionOperand>parser.parseExpression("f(null)")).paramValues.length, "#7 null param, length").toBe(1);
    expect(parser.parseExpression("f(null)").toString(), "#7 null param").toBe("f(null)");
    expect(parser.parseExpression("f(null, {a})").toString(), "#8 the first param is null").toBe("f(null, {a})");
    expect(parser.parseExpression("{a} anyof [null, 1]").toString(), "#9 array starts with null").toBe("({a} anyof [null, 1])");
    runner = new ExpressionRunner("iif(null, 1, {b})");
    expect(runner.runValues({ b: 2 }), "#10 null condition").toBe(2);
    expect(runner.getVariables(), "#10 variables").toEqual(["b"]);
  });
  test("The other quote inside a string literal needs no escape", () => {
    expect(new ExpressionRunner(String.raw`'a"b'`).runValues({}), "#1 double quote in single quotes").toBe("a\"b");
    expect(new ExpressionRunner(String.raw`"a'b"`).runValues({}), "#2 single quote in double quotes").toBe("a'b");
    expect(new ConditionRunner(String.raw`{a} = "it's"`).runValues({ a: "it's" }), "#3 in a condition").toBe(true);
    expect(new ExpressionRunner(String.raw`'a\"b'`).runValues({}), "#4 escaped double quote").toBe("a\"b");
    expect(new ExpressionRunner(String.raw`"a\'b"`).runValues({}), "#5 escaped single quote").toBe("a'b");
  });
  test("toString() of a string literal parses back to the same value", () => {
    const cases: Array<[string, string, any]> = [
      [String.raw`'it\'s'`, String.raw`'it\'s'`, "it's"],
      [String.raw`"x\'y"`, String.raw`'x\'y'`, "x'y"],
      [String.raw`'x\"y'`, String.raw`'x\"y'`, "x\"y"],
      [String.raw`"x\"y"`, String.raw`'x\"y'`, "x\"y"],
      [String.raw`{a} = 'it\'s'`, String.raw`({a} == 'it\'s')`, true],
      [String.raw`'a"b'`, String.raw`'a\"b'`, "a\"b"],
      [String.raw`"a'b"`, String.raw`'a\'b'`, "a'b"],
      [String.raw`{a} = "it's"`, String.raw`({a} == 'it\'s')`, true],
      [String.raw`'a\\"b'`, String.raw`'a\\"b'`, String.raw`a\"b`],
      [String.raw`"a\\"b"`, String.raw`'a\\"b'`, String.raw`a\"b`],
      [String.raw`'a\\'b'`, String.raw`'a\\'b'`, String.raw`a\'b`],
      [String.raw`"''"`, String.raw`'\'\''`, "''"],
      ["''", "''", ""],
      ["'abc'", "'abc'", "abc"],
    ];
    const values = { a: "it's" };
    cases.forEach(([text, expectedText, expectedValue]) => {
      const operand = new ConditionsParser().parseExpression(text);
      expect(operand.toString(), text + " toString").toBe(expectedText);
      expect(new ExpressionRunner(text).runValues(values), text + " value").toEqual(expectedValue);
      const reparsed = new ConditionsParser().parseExpression(expectedText);
      expect(reparsed && reparsed.toString(), text + " toString of the parsed toString").toBe(expectedText);
      expect(new ExpressionRunner(expectedText).runValues(values), text + " value of the parsed toString").toEqual(expectedValue);
    });
  });
  test("null/undefined as a unary operand", () => {
    const parser = new ConditionsParser();
    const texts = {
      "!null": "! null",
      "negate undefined": "! null",
      "null empty": "null empty",
      "null notempty": "null notempty",
      "!undefined": "! null",
      "!null empty": "! null empty"
    };
    for (const text in texts) {
      const operand = parser.parseExpression(text);
      expect(operand.toString(), "toString: " + text).toBe(texts[text]);
      const reparsed = parser.parseExpression(operand.toString());
      expect(reparsed.toString(), "round trip: " + text).toBe(texts[text]);
      expect(reparsed.isEqual(operand), "equal after round trip: " + text).toBe(true);
    }

    expect(new ExpressionRunner("!null").runValues({}), "!null").toBe(true);
    expect(new ExpressionRunner("null empty").runValues({}), "null empty").toBe(true);
    expect(new ExpressionRunner("null notempty").runValues({}), "null notempty").toBe(false);
    const condition = new ConditionRunner("{a} = 1 or !null");
    expect(condition.runValues({ a: 2 }), "{a} = 1 or !null").toBe(true);
    expect(condition.hasFunction(), "hasFunction").toBe(false);
    expect(condition.isAsync, "isAsync").toBe(false);
    expect(parser.parseExpression("{a} = 1 or !null").toString(), "inside a binary operand").toBe("(({a} == 1) or ! null)");

    expect(new ExpressionRunner("{a} empty or !null").getVariables(), "variables").toEqual(["a"]);
  });
});

describe("Expression parser: nesting and error offsets", () => {
  const nestedIif = (depth: number, inner: string): string => {
    let text = inner;
    for (let i = 1; i <= depth; i++) text = `iif({a} > ${i}, ${i}, ${text})`;
    return text;
  };
  const nestedAndOr = (depth: number): string => {
    let text = "{a0}";
    for (let i = 1; i <= depth; i++) text = `({a${i}} ${i % 2 ? "and" : "or"} ${text})`;
    return text;
  };
  const deepParens = "(".repeat(200) + "1" + ")".repeat(200);
  const deepIif = nestedIif(60, "{a}");
  const deepNot = "!".repeat(100) + "{a}";
  const deepAndOr = nestedAndOr(60);
  const parseWithError = (text: string): { operand: Operand, at: number } => {
    const parser = new ConditionsParser();
    const operand = parser.parseExpression(text);
    return { operand, at: parser.error ? parser.error.at : undefined };
  };

  test("Deeply nested expressions parse and round-trip through toString()", () => {
    const cases = { deepParens, deepIif, deepNot, deepAndOr };
    Object.keys(cases).forEach(name => {
      const operand = new ConditionsParser().parseExpression(cases[name]);
      expect(operand, name + " parses").toBeTruthy();
      const text = operand.toString();
      expect(new ConditionsParser().parseExpression(text).toString(), name + " round-trips").toBe(text);
    });
    expect(new ConditionsParser().parseExpression(deepParens).toString(), "parentheses collapse").toBe("1");
  });
  test("Deeply nested expressions with an error at the end fail at the end", () => {
    const cases: Array<[string, string, number]> = [
      ["parentheses, missing operand after the last and", deepParens + " and", 405],
      ["unclosed parentheses, unclosed string", "(".repeat(200) + "{a} = 'x", 208],
      ["iif, unclosed string in the innermost argument", nestedIif(60, "'x"), 1124],
      ["negations, missing operand after the last and", deepNot + " and", 107],
      ["and/or, missing operand after the last and", deepAndOr + " and", 689],
    ];
    cases.forEach(([name, text, at]) => {
      const res = parseWithError(text);
      expect(res.operand, name + " does not parse").toBeUndefined();
      expect(res.at, name + " error offset").toBe(at);
    });
  });
  test("Invalid expressions report the same error offset", () => {
    const cases: Array<[string, number]> = [
      ["1)", 1],
      ["(1))", 3],
      ["()", 1],
      ["max(1,,2)", 6],
      ["max(1, )", 7],
      ["{a + 1", 6],
      ["1 + * 2", 4],
      ["{a} foo 1", 4],
      ["{a} = 'x", 8],
      ["{a} anyof [1,", 13],
      ["1 +", 3],
      ["and 1", 4],
      ["{a} = = 1", 6],
    ];
    cases.forEach(([text, at]) => {
      const res = parseWithError(text);
      expect(res.operand, text + " does not parse").toBeUndefined();
      expect(res.at, text + " error offset").toBe(at);
    });
  });
  test("A missing closing parenthesis is accepted", () => {
    const cases: Array<[string, string]> = [
      ["(1", "1"],
      ["({a} + 1", "({a} + 1)"],
      ["max(1, 2", "max(1, 2)"],
      ["iif(1, 2, 3", "iif(1, 2, 3)"],
      ["{a} = (1 + 2", "({a} == (1 + 2))"],
      ["[1, 2", "[1, 2]"],
    ];
    cases.forEach(([text, expected]) => {
      const res = parseWithError(text);
      expect(res.at, text + " has no error").toBeUndefined();
      expect(res.operand.toString(), text).toBe(expected);
    });
  });
  test("A parser reused for another text does not keep the previous error", () => {
    const parser = new ConditionsParser();
    expect(parser.parseExpression("1 +")).toBeUndefined();
    expect(parser.error.at).toBe(3);
    const operand = parser.parseExpression("1 + 2");
    expect(operand.toString()).toBe("(1 + 2)");
    expect(parser.error).toBeUndefined();
  });
});

describe("Expression parser: atoms and variable names", () => {
  const parseResult = (text: string): string | number => {
    const parser = new ConditionsParser();
    const operand = parser.parseExpression(text);
    return operand ? operand.toString() : parser.error.at;
  };
  const checkCases = (cases: Array<[string, string | number]>): void => {
    cases.forEach(([text, expected]) => {
      expect(parseResult(text), text).toBe(expected);
    });
  };

  test("empty / notempty after an atom", () => {
    checkCases([
      ["{a} empty", "{a} empty"],
      ["{a} notempty", "{a} notempty"],
      ["{a}empty", "{a} empty"],
      ["'x' empty", "'x' empty"],
      ["1 notempty", "1 notempty"],
      ["!{a} empty", "! {a} empty"],
      ["negate {a} notempty", "! {a} notempty"],
      ["{a} empty and {b} notempty", "({a} empty and {b} notempty)"],
      ["{a} emptyx", 9],
      ["{a} empty = true", "({a} empty == true)"],
      ["{a.b[0]} notempty", "{a.b[0]} notempty"],
    ]);
    const negated = <any>new ConditionsParser().parseExpression("!{a} empty");
    expect(negated.operator, "! applies to {a} empty").toBe("negate");
    expect(negated.expression.operator, "empty applies to {a}").toBe("empty");
  });
  test("Variable names", () => {
    checkCases([
      ["{a}", "{a}"],
      ["{a b}", "{a b}"],
      ["{a.b[1].c}", "{a.b[1].c}"],
      ["{$q.isVisible}", "{$q.isVisible}"],
      ["{a-unwrapped}", "{a-unwrapped}"],
      ["{ a }", "{ a }"],
      ["{}", 1],
      ["{a{b}", 2],
      ["{a}}", 3],
    ]);
  });
  test("An unclosed [ inside an unclosed ( is parsed in linear time", () => {
    const start = performance.now();
    parseResult("(1 and [".repeat(30));
    expect(performance.now() - start).toBeLessThan(50);
  });
});

describe("Expression parser: PEG behaviours", () => {
  const parseResult = (text: string): string | number => {
    const parser = new ConditionsParser();
    const operand = parser.parseExpression(text);
    return operand ? operand.toString() : parser.error.at;
  };
  const checkCases = (cases: Array<[string, string | number]>): void => {
    cases.forEach(([text, expected]) => {
      expect(parseResult(text), text).toBe(expected);
    });
  };

  test("Keywords have no word boundary", () => {
    checkCases([
      ["1 order", "(1 or der)"],
      ["{a} andy", "({a} and y)"],
      ["{a} containsX", "({a} contains X)"],
      ["trueish", 7],
      ["nullable", 8],
    ]);
  });
  test("null and undefined are case-sensitive null operands", () => {
    checkCases([
      ["{a} = NULL", "({a} == NULL)"],
      ["{a} = null", "({a} == )"],
      ["{a} = undefined", "({a} == )"],
      ["f(null, 1)", "f(null, 1)"],
      ["f(null)", "f(null)"],
      ["[null, 1]", "[null, 1]"],
    ]);
    ["null", " null ", "undefined"].forEach(text => {
      const parser = new ConditionsParser();
      expect(parser.parseExpression(text), text).toBeNull();
      expect(parser.error, text + " has no error").toBeUndefined();
    });
  });
  test("Optional parts: closers, the operand of a binary function, the head of a sequence", () => {
    checkCases([
      ["[ ]", 2],
      ["{a} contains", "({a} contains )"],
      ["(1", "1"],
      ["max(1", "max(1)"],
      ["{a} anyof ['x'", "({a} anyof ['x'])"],
      ["f(,1)", "f()"],
      ["[1,,2]", 3],
    ]);
  });
  test("Every level is left-associative and keywords are case-insensitive", () => {
    checkCases([
      ["2 ^ 3 ^ 2", "((2 ^ 3) ^ 2)"],
      ["1 = 2 = 3", "((1 == 2) == 3)"],
      ["{a} AND {b}", "({a} and {b})"],
      ["NEGATE {a}", "! {a}"],
      ["negate{a}", "! {a}"],
    ]);
  });
  test("Numbers, names and variables", () => {
    checkCases([
      ["-{a}", 1],
      ["0x1F", 3],
      ["1e5", "100000"],
      ["01", 2],
      ["1.", 2],
      ["a.b", 1],
      ["{a}.b", 3],
      ["f(1)(2)", 4],
      ["'a<>b' = {c}", "('a!=b' == {c})"],
      ["{ a b }", "{ a b }"],
      ["{a} <> 1 or {b} != 2", "(({a} != 1) or ({b} != 2))"],
    ]);
  });
});

describe("Expression parser: a number literal with an exponent", () => {
  const parseResult = (text: string): string | number => {
    const parser = new ConditionsParser();
    const operand = parser.parseExpression(text);
    return operand ? operand.toString() : parser.error.at;
  };
  test("An exponent directly after a number is part of the number", () => {
    const cases: Array<[string, number]> = [["1e1", 10], ["1.5e3", 1500], ["1E+21", 1e21], ["2e-7", 2e-7], ["0e5", 0],
      ["0.5E2", 50], ["-1e2", -100], ["12e02", 1200]];
    cases.forEach(([text, value]) => {
      const operand = <Const>parse(text);
      expect(operand.getType(), text).toBe("const");
      expect(operand.correctValue, text).toBe(value);
    });
  });
  test("A condition with an exponent literal compares numbers", () => {
    const small = new ConditionRunner("{q} = 1e-7");
    expect(small.runValues({ q: 0.0000001 }), "q = 0.0000001").toBe(true);
    expect(small.runValues({ q: 0.000001 }), "q = 0.000001").toBe(false);
    const large = new ConditionRunner("{q} > 1.5e3");
    expect(large.runValues({ q: 1501 }), "q = 1501").toBe(true);
    expect(large.runValues({ q: 1500 }), "q = 1500").toBe(false);
  });
  test("An e that does not start a complete exponent is not part of the number", () => {
    expect(parseResult("{q} = 2e"), "no digits after e").toBe(8);
    expect(parseResult("{q} = 2e+"), "no digits after the sign").toBe(9);
    expect(parseResult("{q} = 1 e1"), "space before e").toBe(8);
    expect(parseResult("{q}e1 = 1"), "after a variable").toBe(3);
    expect(parseResult("{q} = 1e1x"), "a letter after the exponent").toBe(9);
    expect(parseResult("{q} = 1e1.5"), "a fraction in the exponent").toBe(9);
    expect(parseResult("{q} = e1"), "e1 is a name").toBe("({q} == e1)");
    expect(parseResult("1empty"), "a postfix operator after a number").toBe("1 empty");
    expect(parseResult("1e5empty"), "a postfix operator after an exponent").toBe("100000 empty");
    expect(parseResult("{q} = a1e5"), "a name with digits").toBe("({q} == a1e5)");
  });
  test("toString of a number written with an exponent parses back to the same number", () => {
    ["{q} = 1e21", "{q} = 1e-7", "{q} = -2.5e+30"].forEach(text => {
      const operand = parse(text);
      const printed = operand.toString();
      const reparsed = parse(printed);
      expect(reparsed.toString(), text).toBe(printed);
      expect(reparsed.isEqual(operand), text).toBe(true);
      expect((<any>reparsed).rightOperand.correctValue, text).toBe((<any>operand).rightOperand.correctValue);
    });
    expect(parse("{q} = 1e21").toString()).toBe("({q} == 1e+21)");
    expect(parse("{q} = 1e-7").toString()).toBe("({q} == 1e-7)");
  });
});

describe("Expression parser: deep nesting", () => {
  // About half of the depth at which the parser generated by peggy ran out of stack in Node
  const parseDeep = (text: string): Operand => {
    const parser = new ConditionsParser();
    const operand = parser.parseExpression(text);
    expect(parser.error, "no error").toBeUndefined();
    expect(operand, "parses").toBeTruthy();
    return operand;
  };
  const depthOf = (operand: any, next: (op: any) => any): number => {
    let depth = 0;
    while(!!operand) {
      depth++;
      operand = next(operand);
    }
    return depth;
  };
  test("600 nested parentheses", () => {
    const operand = parseDeep("(".repeat(600) + "1" + ")".repeat(600));
    expect(operand.toString()).toBe("1");
  });
  test("400 nested iif", () => {
    const operand = parseDeep("iif(1, ".repeat(400) + "1" + ", 2)".repeat(400));
    expect(depthOf(operand, op => op.getType() === "function" ? op.paramValues[1] : undefined)).toBe(401);
  });
  test("4,000 negations", () => {
    const operand = parseDeep("!".repeat(4000) + "{a}");
    expect(depthOf(operand, op => op.getType() === "unary" ? op.expression : undefined)).toBe(4001);
  });
  test("500 nested and/or", () => {
    let text = "{a}";
    for (let i = 0; i < 500; i++) text = "({b" + i + "} " + (i % 2 ? "or" : "and") + " " + text + ")";
    const operand = parseDeep(text);
    expect(depthOf(operand, op => op.getType() === "binary" ? op.rightOperand : undefined)).toBe(501);
  });
  test("400 nested arrays", () => {
    const operand = parseDeep("[".repeat(400) + "1" + "]".repeat(400));
    expect(depthOf(operand, op => op.getType() === "array" ? op.values[0] : undefined)).toBe(401);
  });
  test("Nesting beyond the stack is reported as an error without a position", () => {
    const parser = new ConditionsParser();
    expect(parser.parseExpression("(".repeat(100000) + "1" + ")".repeat(100000))).toBeUndefined();
    expect(parser.error, "error").toBeTruthy();
    expect(parser.error.code).toBe("The expression is nested too deeply to parse.");
    expect(parser.error.at).toBeUndefined();
  });
  test("A text that is not a string gives no operand and no error", () => {
    const parser = new ConditionsParser();
    expect(parser.parseExpression(null)).toBeUndefined();
    expect(parser.error).toBeUndefined();
  });
});

describe("Expression parser: NaN operands", () => {
  test("Two NaN values are equal in expressions", () => {
    const values = { a: "abc", b: "xyz" };
    expect(new ConditionRunner("({a} * 1) = ({b} * 1)").runValues(values), "=").toBe(true);
    expect(new ConditionRunner("({a} * 1) <> ({b} * 1)").runValues(values), "<>").toBe(false);
    expect(new ConditionRunner("({a} * 1) >= ({b} * 1)").runValues(values), ">=").toBe(true);
    expect(new ConditionRunner("[({a} * 1)] contains ({b} * 1)").runValues(values), "contains").toBe(true);
    expect(new ConditionRunner("({a} * 1) = 0").runValues(values), "NaN = 0").toBe(false);
  });
});
