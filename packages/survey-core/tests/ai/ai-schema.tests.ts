import { describe, test, expect } from "vitest";
import { validateBySchema } from "../../src/plugins/ai/service/schema";

// The JSON Schema subset of the tool schemas: every call of a model is checked by it.
describe("validateBySchema", () => {
  const schema = { type: "object", additionalProperties: false, required: ["a"], properties: {
    a: { type: "string", maxLength: 3 }, n: { type: "integer", minimum: 1, maximum: 5 }, k: { type: "string", enum: ["x", "y"] },
    list: { type: "array", maxItems: 1, items: { type: "string" } } } };
  test("a valid value: no errors; null for an optional field is allowed", () => {
    expect(validateBySchema(schema, { a: "ab" }), "#1").toEqual([]);
    expect(validateBySchema(schema, { a: "x", n: null }), "#2").toEqual([]);
  });
  test("every error with its path", () => {
    expect(validateBySchema(schema, { a: "abcd", n: 7, k: "z", list: [1, "b"], extra: 1 })).toEqual([
      "args.a: longer than 3", "args.n: greater than 5", "args.k: must be one of x, y", "args.list: more than 1 items",
      "args.list[0]: expected string", "args.extra: not allowed"]);
  });
  test("a missing required field; a value of another type", () => {
    expect(validateBySchema(schema, {}), "#1").toEqual(["args.a: required"]);
    expect(validateBySchema(schema, "text"), "#2").toEqual(["args: expected object"]);
  });
  test("an Object.prototype member is not a property of the schema", () => {
    expect(validateBySchema(schema, { a: "x", constructor: 1 })).toEqual(["args.constructor: not allowed"]);
  });
});
