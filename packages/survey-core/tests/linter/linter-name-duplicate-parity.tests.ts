import { describe, test, expect } from "vitest";
import { lintSurvey, ILintFinding } from "../../src/linter/index";

// The Creator's JSON tab used to find duplicate names with its own walk over a survey model, and
// most of these fixtures come from that walk's tests. One rule is different: a name is unique
// inside its record. The pages, panels and questions outside records share one namespace, each
// dynamic-panel template has its own, and so has each matrix: its columns and its detail panel
// together. Multiple-text items are unique per question.
function duplicates(json: any): Array<ILintFinding> {
  return lintSurvey(json).findings.filter(f => f.ruleId === "name/duplicate");
}

describe("name/duplicate - parity with the Creator's JSON tab", () => {
  test("a page, a question and another question sharing names: the later ones are reported", () => {
    const findings = duplicates({
      pages: [{
        name: "page1",
        elements: [
          { type: "text", name: "q1" },
          { type: "text", name: "page1" },
          { type: "text", name: "q1" },
        ],
      }],
    });
    expect(findings.map(f => f.path)).toEqual(["pages[0].elements[1]", "pages[0].elements[2]"]);
  });
  test("the same question name in the templates of two dynamic panels is not a duplicate", () => {
    expect(duplicates({
      elements: [
        { type: "paneldynamic", name: "q1", templateElements: [{ type: "text", name: "q2" }] },
        { type: "paneldynamic", name: "q3", templateElements: [{ type: "text", name: "q2" }] },
      ],
    })).toEqual([]);
  });
  test("a template question and a survey question may share a name", () => {
    expect(duplicates({
      elements: [
        { type: "paneldynamic", name: "p1", templateElements: [{ type: "text", name: "q4" }] },
        { type: "text", name: "q4" },
      ],
    })).toEqual([]);
  });
  test("a duplicate inside one template is reported once", () => {
    expect(duplicates({
      elements: [{
        type: "paneldynamic", name: "p1",
        templateElements: [{ type: "text", name: "inner" }, { type: "text", name: "inner" }],
      }],
    })).toHaveLength(1);
  });
  test("a detail-panel question and a survey question may share a name", () => {
    expect(duplicates({
      elements: [
        {
          type: "matrixdynamic", name: "m1", detailPanelMode: "underRow",
          columns: [{ name: "col1" }], detailElements: [{ type: "text", name: "q2" }],
        },
        { type: "text", name: "q2" },
      ],
    })).toEqual([]);
  });
  test("one name in the survey, two templates, a nested template and a detail panel is not a duplicate", () => {
    // A new object each time: the linter walks one object only once
    const city = (): any => ({ type: "text", name: "city" });
    expect(duplicates({
      elements: [
        city(),
        { type: "paneldynamic", name: "p1", templateElements: [
          city(), { type: "paneldynamic", name: "nested", templateElements: [city()] }
        ] },
        { type: "paneldynamic", name: "p2", templateElements: [{ type: "panel", name: "address", elements: [city()] }] },
        { type: "matrixdynamic", name: "m1", detailPanelMode: "underRow", columns: [{ name: "col1" }], detailElements: [city()] },
      ],
    })).toEqual([]);
  });
  test("a duplicate inside one record is reported once, with the record it is in", () => {
    const check = (element: any, path: string, scope: string): void => {
      const findings = duplicates({ elements: [{ type: "text", name: "city" }, element] });
      expect(findings.map(f => f.path), path).toEqual([path]);
      expect(findings[0].messageData.scope, path).toBe(scope);
    };
    const elements = [{ type: "text", name: "city" }, { type: "panel", name: "address", elements: [{ type: "text", name: "City" }] }];
    check({ type: "paneldynamic", name: "p1", templateElements: elements },
      "elements[1].templateElements[1].elements[0]", "dynamic panel \"p1\"");
    check({ type: "paneldynamic", templateElements: elements },
      "elements[1].templateElements[1].elements[0]", "dynamic panel \"elements[1]\"");
    check({ type: "matrixdynamic", name: "m1", detailPanelMode: "underRow", columns: [{ name: "col1" }], detailElements: elements },
      "elements[1].detailElements[1].elements[0]", "matrix \"m1\"");
    check({ type: "matrixdynamic", name: "m1", detailPanelMode: "underRow", columns: [{ name: "city" }], detailElements: [elements[0]] },
      "elements[1].detailElements[0]", "matrix \"m1\"");
  });
  test("column names are unique per matrix", () => {
    expect(duplicates({
      elements: [
        { type: "matrixdynamic", name: "q1", columns: [{ name: "col1" }] },
        { type: "matrixdynamic", name: "q2", columns: [{ name: "col1" }] },
      ],
    })).toHaveLength(0);
    const findings = duplicates({
      elements: [{ type: "matrixdynamic", name: "q1", columns: [{ name: "col1" }, { name: "col1" }] }],
    });
    expect(findings).toHaveLength(1);
    expect(findings[0].path).toBe("elements[0].columns[1]");
  });
  test("item names are unique per multiple-text question", () => {
    expect(duplicates({
      elements: [
        { type: "multipletext", name: "q1", items: [{ name: "col1" }] },
        { type: "multipletext", name: "q2", items: [{ name: "col1" }] },
      ],
    })).toHaveLength(0);
    expect(duplicates({
      elements: [{ type: "multipletext", name: "q1", items: [{ name: "col1" }, { name: "col1" }] }],
    })).toHaveLength(1);
  });
  test("a column and a question may share a name - different namespaces", () => {
    expect(duplicates({
      elements: [
        { type: "matrixdynamic", name: "m1", columns: [{ name: "col1" }] },
        { type: "text", name: "col1" },
      ],
    })).toHaveLength(0);
  });
  test("names are compared case-insensitively, the way the designer compares them", () => {
    expect(duplicates({
      elements: [{ type: "text", name: "Q1" }, { type: "text", name: "q1" }],
    })).toHaveLength(1);
  });
});
