import { FunctionFactory, registerFunction } from "../../src/functionsfactory";
import { coreFunctionNames } from "../test-baseline";

import { describe, test, expect } from "vitest";

describe("Function metadata", () => {
  test("a registration keeps its description, parameters and return type", () => {
    registerFunction({
      name: "aiexMeta", func: () => 1, description: "Doubles a number",
      parameters: [{ name: "value", type: "number" }, { name: "times", type: "number", optional: true }],
      returnType: "number",
    });
    const reg = FunctionFactory.Instance.getRegistrations().filter(r => r.name === "aiexMeta")[0];
    expect(reg.description).toBe("Doubles a number");
    expect(reg.returnType).toBe("number");
    expect(reg.parameters).toEqual([{ name: "value", type: "number" }, { name: "times", type: "number", optional: true }]);
    // the registration hands out copies: changing them does not change the factory
    reg.parameters[0].name = "changed";
    const again = FunctionFactory.Instance.getRegistrations().filter(r => r.name === "aiexMeta")[0];
    expect(again.parameters[0].name).toBe("value");
    FunctionFactory.Instance.unregister("aiexMeta");
  });
  test("a registration without metadata has none", () => {
    FunctionFactory.Instance.register("aiexPlain", () => 1);
    const reg = FunctionFactory.Instance.getRegistrations().filter(r => r.name === "aiexPlain")[0];
    expect(reg.description).toBeUndefined();
    expect(reg.parameters).toBeUndefined();
    expect(reg.returnType).toBeUndefined();
    expect(Object.keys(reg).sort()).toEqual(["func", "isAsync", "name", "useCache"]);
    expect(reg.visible).toBeUndefined();
    FunctionFactory.Instance.unregister("aiexPlain");
  });
  test("every built-in function is described", () => {
    const builtIns = ["sum", "min", "max", "count", "avg", "round", "trunc", "sumInArray", "minInArray", "maxInArray",
      "countInArray", "avgInArray", "iif", "getDate", "age", "dateDiff", "dateAdd", "isContainerReady", "isDisplayMode",
      "currentDate", "today", "getYear", "currentYear", "diffDays", "year", "month", "day", "weekday", "displayValue",
      "propertyValue", "substring", "getComment"];
    const regs = FunctionFactory.Instance.getRegistrations().filter(r => builtIns.indexOf(r.name) > -1);
    expect(regs.map(r => r.name).sort()).toEqual(builtIns.slice().sort());
    regs.forEach(r => {
      expect(r.description, r.name).toBeTruthy();
      expect(Array.isArray(r.parameters), r.name).toBe(true);
      expect(r.returnType, r.name).toBeTruthy();
      r.parameters.forEach(p => expect(p.name && p.type, r.name).toBeTruthy());
    });
    const iif = regs.filter(r => r.name === "iif")[0];
    expect(iif.parameters.map(p => p.name)).toEqual(["condition", "valueIfTrue", "valueIfFalse"]);
    const sum = regs.filter(r => r.name === "sum")[0];
    expect(sum.parameters[0].isRest).toBe(true);
    // the flags the short form gave keep their meaning
    const displayValue = regs.filter(r => r.name === "displayValue")[0];
    expect(displayValue.isAsync).toBe(true);
    expect(displayValue.useCache).toBe(false);
    expect(regs.filter(r => r.name === "sumInArray")[0].originalValueParams).toEqual([0]);
  });
  test("a registration keeps what its result depends on", () => {
    registerFunction({ name: "aiexDepends", func: () => 1, resultDependsOn: "parameters" });
    const reg = FunctionFactory.Instance.getRegistrations().filter(r => r.name === "aiexDepends")[0];
    expect(reg.resultDependsOn).toBe("parameters");
    FunctionFactory.Instance.unregister("aiexDepends");
  });
  test("registrations preserve visibility for custom and built-in functions", () => {
    registerFunction({ name: "aiexHidden", func: () => 1, visible: false });
    registerFunction({ name: "aiexVisible", func: () => 1, visible: true });
    const regs = FunctionFactory.Instance.getRegistrations();
    expect(regs.filter(r => r.name === "aiexHidden")[0].visible).toBe(false);
    expect(regs.filter(r => r.name === "aiexVisible")[0].visible).toBe(true);
    FunctionFactory.Instance.unregister("aiexHidden");
    FunctionFactory.Instance.unregister("aiexVisible");
    // a hidden function still runs
    expect(FunctionFactory.Instance.run("diffDays", ["2026-01-01", "2026-01-11"], {}, [])).toBe(10);
    const hidden = FunctionFactory.Instance.getRegistrations().filter(r => r.visible === false).map(r => r.name);
    expect(hidden).toEqual(["currentYear", "diffDays", "getComment", "getYear", "hasValue", "propertyValue"]);
  });
  test("every function survey-core registers says what its result depends on", () => {
    expect(coreFunctionNames.length > 0, "survey-core registers functions").toBe(true);
    const regs = FunctionFactory.Instance.getRegistrations().filter(r => coreFunctionNames.indexOf(r.name) > -1);
    expect(regs.map(r => r.name)).toEqual(coreFunctionNames);
    regs.forEach(r => {
      expect(["parameters", "survey", "elements"].indexOf(r.resultDependsOn) > -1, r.name + ": " + r.resultDependsOn).toBe(true);
    });
    const elements = regs.filter(r => r.resultDependsOn === "elements").map(r => r.name).sort();
    expect(elements).toEqual(["displayValue", "isContainerReady", "propertyValue"]);
  });
});
