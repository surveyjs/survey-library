import { describe, test, expect } from "vitest";
import { createFilter, records } from "./filter-test-helpers";
import { applyFilter } from "../../src/data-source/data-source-filter";
import { FilterPreset } from "../../src/filter/filter-preset";
import { FilterField } from "../../src/filter/filter-field";
import { SurveyModel } from "../../src/survey";
import { QuestionFilterModel } from "../../src/question_filter";
import { ComponentCollection } from "../../src/question_custom";
import "../../src/localization/german";

describe("QuestionFilterModel: quick search", () => {
  test("a string field searches with contains", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "an";
    expect(q.combinedExpression).toBe("{name} contains 'an'");
  });
  test("a choice field matches on display text and expands into anyof", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["country"] });
    q.searchString = "an";
    expect(q.combinedExpression, "Germany and France, not Great Britain")
      .toBe("{country} anyof ['de', 'fr']");
  });
  test("a search that matches no choice filters everything out", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["country"] });
    q.searchString = "zz";
    expect(q.combinedExpression, "#1").toBe("false");
    expect(applyFilter(records, q.combinedExpression), "#2").toEqual([]);
  });
  test("a built-in choice item is never expanded into anyof", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["country"],
      fields: [{ name: "country", fieldType: "dropdown", showOtherItem: true, showNoneItem: true,
        choices: [{ value: "de", text: "Germany" }, { value: "fr", text: "France" }] }] });
    q.searchString = "o";
    // "Other (describe)" and "None" both contain the text, and neither is a value a record holds.
    // Counting them as a match would also take the "false" answer away from the field.
    expect(q.combinedExpression, "#1").toBe("false");
    q.searchString = "an";
    expect(q.combinedExpression, "#2: a real choice still expands").toBe("{country} anyof ['de', 'fr']");
  });
  test("an unknown searchField name is skipped, not turned into a variable", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["nosuchfield", "name"] });
    q.searchString = "an";
    expect(q.combinedExpression).toBe("{name} contains 'an'");
  });
  test("no field to search leaves the control unfiltered", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["nosuchfield"] });
    q.searchString = "an";
    expect(q.combinedExpression, "a configuration gap must not hide every record").toBe("");
  });
  test("the search is combined with the selected preset, both sides parenthesized", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"],
      presets: [{ name: "adults", expression: "{age} > 18" }], defaultPreset: "adults" });
    q.searchString = "an";
    expect(q.combinedExpression).toBe("({age} > 18) and ({name} contains 'an')");
  });
  test("showSearchBar false hides the bar only: a search the application sets still filters", () => {
    const q = createFilter({ showSearchBar: false, searchFields: ["name"] });
    q.searchString = "an";
    expect(q.combinedExpression).toBe("{name} contains 'an'");
  });
  test("a search restored from uiState filters while the bar is hidden", () => {
    const survey = new SurveyModel({ elements: [{ type: "filter", name: "f1", showSearchBar: false, searchFields: ["name"],
      fields: [{ name: "name" }, { name: "age" }] }] });
    survey.uiState = { questions: { f1: { filter: { searchString: "an" } } } };
    const q = <QuestionFilterModel>survey.getQuestionByName("f1");
    expect([q.searchString, q.combinedExpression]).toEqual(["an", "{name} contains 'an'"]);
  });

  test("the result actually runs over records", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "an";
    expect(applyFilter(records, q.combinedExpression)).toEqual([0, 2]);
  });
  test("an empty searchFields searches every field", () => {
    const q = createFilter({ showSearchBar: true });
    q.searchString = "an";
    expect(q.combinedExpression, "#1")
      .toBe("{name} contains 'an' or {country} anyof ['de', 'fr'] or {age} contains 'an'");
    expect(applyFilter(records, q.combinedExpression), "#2").toEqual([0, 1, 2]);
  });

  test("changing searchFields recomputes the expression", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "an";
    q.searchFields = ["country"];
    expect(q.combinedExpression).toBe("{country} anyof ['de', 'fr']");
  });
  test("turning showSearchBar off keeps the search", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "an";
    expect(q.combinedExpression, "#1").toBe("{name} contains 'an'");
    q.showSearchBar = false;
    expect(q.combinedExpression, "#2").toBe("{name} contains 'an'");
  });
  test("a blank search text is no search", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "   ";
    expect(q.combinedExpression).toBe("");
  });
  test("changing the choices of a field is picked up by the search", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["country"] });
    q.searchString = "an";
    (<any>q.fields[1]).choices = [{ value: "de", text: "Germany" }, { value: "ie", text: "Ireland" }];
    expect(q.combinedExpression).toBe("{country} anyof ['de', 'ie']");
  });
  test("a search text with an apostrophe still parses and runs", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "n'A";
    expect(q.combinedExpression, "#1").toBe("{name} contains 'n\\'A'");
    expect(applyFilter([{ name: "Ann'Ann" }, { name: "Bob" }], q.combinedExpression), "#2").toEqual([0]);
  });
  test("a search text with a double quote still parses and runs", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "n\"A";
    expect(q.combinedExpression, "#1").toBe("{name} contains 'n\\\"A'");
    expect(applyFilter([{ name: "Ann\"Ann" }, { name: "Bob" }], q.combinedExpression), "#2").toEqual([0]);
  });
  test("the composed expression runs correctly over records", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"],
      presets: [{ name: "adults", expression: "{age} > 18" }], defaultPreset: "adults" });
    q.searchString = "an";
    expect(applyFilter(records, q.combinedExpression)).toEqual([0, 2]);
  });
  test("an or-chained item expression is not swallowed by the search", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"],
      presets: [{ name: "edges", expression: "{age} < 18 or {age} > 35" }], defaultPreset: "edges" });
    q.searchString = "an";
    expect(q.combinedExpression, "#1").toBe("({age} < 18 or {age} > 35) and ({name} contains 'an')");
    expect(applyFilter(records, q.combinedExpression), "#2: Frank is 30 and drops out").toEqual([2]);
  });
});

describe("QuestionFilterModel: filterExpression staleness", () => {
  // items = [] goes through Base.setArrayPropertyDirectly -> setArray, which empties the
  // destination through the prototype splice, so the wrapped onRemove never fires.
  test("assigning an empty items array clears the expression", () => {
    const q = createFilter({ presets: [{ name: "adults", expression: "{age} > 18" }], defaultPreset: "adults" });
    expect(q.combinedExpression, "#1").toBe("{age} > 18");
    q.presets = [];
    expect(q.activePreset, "#2").toBe(undefined);
    expect(q.combinedExpression, "#3").toBe("");
  });
  test("replacing the items array recomputes the expression", () => {
    const q = createFilter({ presets: [{ name: "adults", expression: "{age} > 18" }], defaultPreset: "adults" });
    const item = new FilterPreset("adults");
    item.expression = "{age} > 21";
    q.presets = [item];
    expect(q.combinedExpression).toBe("{age} > 21");
  });
  // fields takes the same setArray path as presets: the prototype splice skips onFieldRemoved and
  // an empty src pushes nothing, so only the property change itself can report it.
  test("assigning an empty fields array clears the expression", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "an";
    expect(q.combinedExpression, "#1").toBe("{name} contains 'an'");
    q.fields = [];
    expect(q.getSearchFields().length, "#2").toBe(0);
    expect(q.combinedExpression, "#3: zero fields cannot still filter by one").toBe("");
  });
  test("replacing the fields array recomputes the expression", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"] });
    q.searchString = "an";
    const field = new FilterField("name");
    field.valueName = "fullName";
    q.fields = [field];
    expect(q.combinedExpression).toBe("{fullName} contains 'an'");
  });
});

describe("QuestionFilterModel: fields", () => {
  test("getFilterFields describes the standalone fields", () => {
    const q = createFilter({});
    const fields = q.getFilterFields();
    expect(fields.map((f) => f.name), "#1").toEqual(["name", "country", "age"]);
    expect(fields[1].fieldType, "#2").toBe("dropdown");
    expect(fields[0].valueName, "#3").toBe("name");
  });
  test("a field with a valueName is searched by its valueName", () => {
    const q = createFilter({ showSearchBar: true, searchFields: ["name"],
      fields: [{ name: "name", valueName: "fullName" }] });
    q.searchString = "an";
    expect(q.combinedExpression).toBe("{fullName} contains 'an'");
  });
});

// https://github.com/surveyjs/survey-library/issues/12677
describe("QuestionFilterModel: quick search in Yes/No answers", () => {
  const createMatrix = (column: any = {}): { survey: SurveyModel, q: QuestionFilterModel } => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "f1", targetQuestion: "orders" },
      { type: "matrixdynamic", name: "orders", columns: [Object.assign({ name: "paid", cellType: "boolean" }, column)] }] });
    return { survey, q: <QuestionFilterModel>survey.getQuestionByName("f1") };
  };
  const search = (q: QuestionFilterModel, text: string): string => {
    q.searchString = text;
    return q.combinedExpression;
  };
  const answers = [{ paid: true }, { paid: false }, {}];

  test("the labels are searched, not the stored true and false", () => {
    const { q } = createMatrix();
    expect(search(q, "yes"), "#1").toBe("{paid} anyof [true]");
    expect(applyFilter(answers, q.combinedExpression), "#2").toEqual([0]);
    expect(search(q, "No"), "#3").toBe("{paid} anyof [false]");
    expect(applyFilter(answers, q.combinedExpression), "#4: an empty answer is not No").toEqual([1]);
    expect(search(q, "true"), "#5").toBe("false");
    expect(search(q, "a"), "#6: the letter is in false only").toBe("false");
  });
  test("the example of the issue: a choice column next to a boolean one", () => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "f1", targetQuestion: "orders" },
      { type: "matrixdynamic", name: "orders", columns: [
        { name: "color", cellType: "dropdown", choices: [{ value: 1, text: "Red" }] }, { name: "paid", cellType: "boolean" }] }] });
    const q = <QuestionFilterModel>survey.getQuestionByName("f1");
    expect(search(q, "Red"), "#1").toBe("{color} anyof [1]");
    expect(search(q, "Yes"), "#2").toBe("{paid} anyof [true]");
    expect(search(q, "e"), "#3").toBe("{color} anyof [1] or {paid} anyof [true]");
  });
  test("custom labels and custom values", () => {
    const { q } = createMatrix({ labelTrue: "Paid", labelFalse: "Not paid", valueTrue: "Y", valueFalse: "N" });
    expect(search(q, "not"), "#1").toBe("{paid} anyof ['N']");
    expect(search(q, "paid"), "#2").toBe("{paid} anyof ['N', 'Y']");
    expect(applyFilter([{ paid: "Y" }, { paid: "N" }, {}], q.combinedExpression), "#3").toEqual([0, 1]);
  });
  test("the labels are searched in the survey's locale", () => {
    const custom = createMatrix({ labelTrue: { default: "Paid", de: "Bezahlt" }, labelFalse: { default: "Open", de: "Offen" } });
    custom.survey.locale = "de";
    expect(search(custom.q, "bezahlt"), "#1").toBe("{paid} anyof [true]");
    expect(search(custom.q, "Paid"), "#2").toBe("false");
    const standard = createMatrix();
    standard.survey.locale = "de";
    expect(search(standard.q, "Ja"), "#3").toBe("{paid} anyof [true]");
    expect(search(standard.q, "Nein"), "#4").toBe("{paid} anyof [false]");
  });
  test("a standalone boolean field", () => {
    const q = createFilter({ fields: [{ name: "paid", fieldType: "boolean", labelTrue: "Done" }] });
    expect(search(q, "done"), "#1").toBe("{paid} anyof [true]");
    expect(search(q, "no"), "#2").toBe("{paid} anyof [false]");
  });
  test("a boolean question in a dynamic panel", () => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "f1", targetQuestion: "p" },
      { type: "paneldynamic", name: "p", templateElements: [{ type: "boolean", name: "paid" }] }] });
    expect(search(<QuestionFilterModel>survey.getQuestionByName("f1"), "yes")).toBe("{paid} anyof [true]");
  });
  test("a custom question over a boolean one", () => {
    ComponentCollection.Instance.add({ name: "paidflag", questionJSON: { type: "boolean", labelTrue: "Paid", labelFalse: "Open" } });
    try {
      const { q } = createMatrix({ cellType: "paidflag" });
      expect(search(q, "open")).toBe("{paid} anyof [false]");
    } finally {
      ComponentCollection.Instance.clear();
    }
  });
});
