import { describe, expect, test } from "vitest";
import { DataScope } from "../../src/data/data-scope";
import { RecordDataStore } from "../../src/data/data-store";
import { SurveyModel } from "../../src/survey";

// The survey's rules over a record of a row or a panel: an object with its values by key.

function createScope(record: any, isKeepEmptyOn: boolean = false): DataScope {
  return new DataScope(new SurveyModel({}, { runtimeSettings: { keepEmptyValues: isKeepEmptyOn } }), new RecordDataStore(record));
}

describe("DataScope over a record", () => {
  test("isValueChanged(): \"\", null and a missing key are one empty value, types and letter case differ", () => {
    const scope = createScope({ a: 5, b: "x", c: "" });
    expect([scope.isValueChanged("a", 5), scope.isValueChanged("a", "5")], "a number").toStrictEqual([false, true]);
    expect([scope.isValueChanged("b", "x"), scope.isValueChanged("b", "X")], "a string").toStrictEqual([false, true]);
    expect([scope.isValueChanged("c", null), scope.isValueChanged("missing", "")], "empty values").toStrictEqual([false, false]);
  });
  test("isValueChanged(): with keepEmptyValues on, an empty value that removes a kept one is a change", () => {
    const scope = createScope({ a: "" }, true);
    expect(scope.isValueChanged("a", null), "null is kept as \"\" is").toBe(false);
    expect(scope.isValueChanged("a", undefined), "undefined removes the key").toBe(true);
    expect(scope.isValueChanged("missing", undefined), "nothing to remove").toBe(false);
  });
  test("write() stores a copy, an empty value removes its key unless keepEmptyValues is on", () => {
    const record: any = { b: "x" };
    const value = [1];
    expect(createScope(record).write("a", value), "#1").toBe(record.a);
    expect(record.a, "#2").toStrictEqual([1]);
    expect(record.a, "#3").not.toBe(value);
    createScope(record).write("a", "");
    createScope(record, true).write("b", "");
    expect(record, "#4").toStrictEqual({ b: "" });
  });
  test("set() stores the value as given, delete() removes the key", () => {
    const record: any = { b: 1 };
    const value = [1];
    const scope = createScope(record);
    scope.set("a", value);
    scope.delete("b");
    expect(scope.getKeys(), "#1").toStrictEqual(["a"]);
    expect(record.a, "#2").toBe(value);
  });
  test("merge() stores the value as given, an empty value removes its key", () => {
    const record: any = { b: "x", c: "y" };
    const value = [1];
    const scope = createScope(record);
    scope.merge("a", value);
    scope.merge("b", "");
    scope.merge("c", undefined);
    expect(record, "#1").toStrictEqual({ a: [1] });
    expect(record.a, "#2").toBe(value);
  });
  test("merge(): keepEmptyValues keeps an empty value but not undefined, a system clear removes it too", () => {
    const survey = new SurveyModel({}, { runtimeSettings: { keepEmptyValues: true } });
    const record: any = { a: "x", b: "x" };
    const scope = new DataScope(survey, new RecordDataStore(record));
    scope.merge("a", "");
    scope.merge("b", undefined);
    expect(record, "#1").toStrictEqual({ a: "" });
    survey.runDeletingEmptyValues(() => scope.merge("a", ""));
    expect(record, "#2").toStrictEqual({});
  });
  test("\"__proto__\" is never stored", () => {
    const record: any = {};
    const scope = createScope(record);
    scope.set("__proto__", { evil: 1 });
    scope.write("__proto__", { evil: 1 });
    scope.merge("__proto__", { evil: 1 });
    expect(record.evil, "#1").toBeUndefined();
    expect(Object.getPrototypeOf(record), "#2").toBe(Object.prototype);
  });
});
