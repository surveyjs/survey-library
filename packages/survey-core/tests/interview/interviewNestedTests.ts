// @vitest-environment node
// Dynamic panels, matrices, multiple text and composites, one input at a time - in Node, like the
// rest of the module.
import { createInterview, InterviewErrorCodes } from "survey-core/interview";
import type { IInterview } from "survey-core/interview";
import {
  ArrayDataSource, ComponentCollection, ElementFactory, QuestionMatrixDynamicModel, QuestionPanelDynamicModel,
  Serializer, SurveyModel, settings,
} from "survey-core";
import type { ISurveyWebRequest, ISurveyWebResponse } from "survey-core";
import { MAX_NESTING_DEPTH, getAddress } from "../../src/interview/interview-address";
import { ensureDetailPanels } from "../../src/interview/interview-detail";

import { afterEach, describe, expect, test } from "vitest";

// The dynamic panel of Issue#11818: two questions per entry, the first required, and a templateTitle
// that pipes the entry's own answer so that the summary lists "Aspirin" and not "Panel 1".
function medicationsJson(extra?: any): any {
  return {
    title: "Health check",
    elements: [Object.assign({
      type: "paneldynamic", name: "medications", title: "Medications", templateTitle: "{panel.name}",
      panelCount: 0,
      templateElements: [
        { type: "text", name: "name", title: "Name", isRequired: true },
        { type: "text", name: "dose", title: "Dose" },
      ],
    }, extra || {})],
  };
}

// add, then the two questions of the new entry.
async function addEntry(iv: IInterview, name: string, dose: string): Promise<void> {
  await iv.answer({ action: "add" });
  await iv.answer(name);
  await iv.answer(dose);
}

const registeredComponents: Array<string> = [];
function registerComponent(json: any): void {
  ComponentCollection.Instance.add(json);
  registeredComponents.push(json.name);
}

const customTypes: Array<string> = [];
afterEach(() => {
  while(registeredComponents.length > 0) {
    ComponentCollection.Instance.remove(registeredComponents.pop());
  }
  while(customTypes.length > 0) {
    ElementFactory.Instance.unregisterElement(customTypes.pop(), true);
  }
});

describe("interview nested inputs (issue #11818)", () => {
  test("A dynamic panel, end to end: summary, add, fill, done", async () => {
    const iv = await createInterview(medicationsJson());
    // An empty container is asked for through its summary step, exactly as the mode shows it: the
    // question's own "no entries" line and its own add caption, nothing the interview wrote.
    expect(iv.describe()).toEqual({
      title: "Health check",
      progress: { answered: 0, remainingRequired: 0 },
      answered: {},
      current: {
        name: "medications", type: "paneldynamic", title: "Medications", required: false, valueType: "array",
        summary: {
          noEntriesText: "No entries yet.\nClick the button below to add a new entry.",
          canAdd: true,
          addText: "Add new",
        },
      },
    });

    let result = await iv.answer({ action: "add" });
    expect(result.errors).toEqual([]);
    expect(result.becameVisible).toEqual(["medications[0].name", "medications[0].dose"]);
    expect(result.becameRequired).toEqual(["medications[0].name"]);
    expect(result.current.name).toBe("medications[0].name");
    // The model follows: a UI on the same model shows the question the interview is asking for.
    expect(iv.survey.currentSingleQuestion.name).toBe("medications");
    expect(iv.survey.currentSingleQuestion.singleInputQuestion.name).toBe("name");
    // A freshly added entry is empty by definition, and nobody has been asked for it yet.
    expect(result.current.error).toBe(undefined);

    await iv.answer("Aspirin");
    result = await iv.answer("10mg");
    // Back on the summary, with the entry titled by the piped templateTitle.
    expect(result.current.name).toBe("medications");
    expect(result.current.summary).toEqual({
      entries: [{ index: 0, title: "Aspirin", canRemove: true }],
      canAdd: true,
      addText: "Add new",
    });

    await addEntry(iv, "Ibuprofen", "20mg");
    expect(iv.current().summary.entries).toEqual([
      { index: 0, title: "Aspirin", canRemove: true },
      { index: 1, title: "Ibuprofen", canRemove: true },
    ]);

    result = await iv.answer({ action: "done" });
    expect(result.errors).toEqual([]);
    expect(result.current).toBe(null);
    // The container's whole value under its own address, once the step counts as answered; the
    // nested inputs stay listed under theirs.
    expect(iv.describe().answered).toEqual({
      "medications[0].name": "Aspirin",
      "medications[0].dose": "10mg",
      "medications[1].name": "Ibuprofen",
      "medications[1].dose": "20mg",
      medications: [{ name: "Aspirin", dose: "10mg" }, { name: "Ibuprofen", dose: "20mg" }],
    });
    const completed = await iv.complete();
    expect(completed.completed).toBe(true);
    expect(completed.data).toEqual({
      medications: [{ name: "Aspirin", dose: "10mg" }, { name: "Ibuprofen", dose: "20mg" }],
    });
  });

  test("An entry that is added and never filled keeps the container unanswered", async () => {
    const iv = await createInterview(medicationsJson());
    await iv.answer({ action: "add" });
    // "done" while the required question of the new entry is empty: the summary counts as answered,
    // and complete() is where the unanswered required input becomes an error.
    const result = await iv.answer({ action: "done" });
    expect(result.current.name).toBe("medications[0].name");
    const completed = await iv.complete();
    expect(completed.completed).toBe(false);
    expect(completed.errors).toEqual([{ name: "medications[0].name", message: "Response required." }]);
  });

  test("remove: the entry goes, the addresses after it shift, the old ones are reported hidden", async () => {
    const iv = await createInterview(medicationsJson());
    await addEntry(iv, "Aspirin", "10mg");
    await addEntry(iv, "Ibuprofen", "20mg");
    const result = await iv.answer({ action: "remove", index: 0 });
    expect(result.errors).toEqual([]);
    // The entries after the removed one move down, so the highest addresses are the ones that stop
    // existing; the remaining entry is reported at [0], where it now is.
    expect(result.becameHidden).toEqual(["medications[1].name", "medications[1].dose"]);
    expect(result.becameVisible).toEqual([]);
    expect(result.current.summary.entries).toEqual([{ index: 0, title: "Ibuprofen", canRemove: true }]);
    expect(iv.survey.data).toEqual({ medications: [{ name: "Ibuprofen", dose: "20mg" }] });
    expect(result.answered["medications[0].name"]).toBe("Ibuprofen");
  });

  // The skipped set was keyed by address, and the removal moves the next entry to the skipped one's
  // address. Issue#11818
  test("A skip stays with its entry: after a removal, the next entry's optional field is still asked", async () => {
    const iv = await createInterview(medicationsJson());
    await iv.answer({ action: "add" });
    await iv.answer("Aspirin");
    expect(iv.current().name).toBe("medications[0].dose");
    await iv.skip();
    await iv.answer({ action: "add" });
    await iv.answer("Ibuprofen");
    expect(iv.current().name).toBe("medications[1].dose");
    const result = await iv.answer("medications", { action: "remove", index: 0 });
    expect(result.errors).toEqual([]);
    expect(iv.survey.data).toEqual({ medications: [{ name: "Ibuprofen" }] });
    expect(result.current.name).toBe("medications[0].dose");
  });

  test("A skip in a filtered dynamic panel holds while the filter rebuilds the entries", async () => {
    const survey = new SurveyModel(medicationsJson({ filterExpression: "{name} notempty" }));
    survey.data = { medications: [{ name: "Aspirin" }, { name: "Ibuprofen" }] };
    const iv = await createInterview(survey);
    expect(iv.current().name).toBe("medications[0].dose");
    await iv.skip();
    expect(iv.current().name).toBe("medications[1].dose");
    await iv.answer("20mg");
    expect(iv.current().name).toBe("medications");
  });

  test("A skip of a single-choice matrix row holds when the matrix rebuilds its row questions", async () => {
    const iv = await createInterview({
      elements: [
        { type: "matrix", name: "m", rows: ["price", "quality", { value: "speed", visibleIf: "{m.quality} = 'high'" }],
          columns: ["low", "high"] },
        { type: "text", name: "next" },
      ],
    });
    expect(iv.current().name).toBe("m.price");
    await iv.skip();
    expect(iv.current().name).toBe("m.quality");
    // Revealing a row rebuilds the questions the mode synthesizes per row.
    await iv.answer("high");
    expect(iv.current().name).toBe("m.speed");
    await iv.answer("low");
    expect(iv.current().name).toBe("next");
  });

  // Known gap: the sort hands the row objects - and the cell questions in them - to other records, so
  // a skip follows the position, as it did when the skipped set was keyed by address. Issue#11818
  test.fails("A skip in a sorted dynamic matrix holds while the sort moves the rows", async () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, columns: [
        { name: "c", cellType: "text" }, { name: "note", cellType: "text" },
      ] }],
    });
    survey.data = { m: [{ c: "b" }, { c: "a" }] };
    (<any>survey.getQuestionByName("m")).sort("c", "asc");
    const iv = await createInterview(survey);
    expect(iv.current().name).toBe("m[0].note");
    await iv.skip();
    expect(iv.current().name).toBe("m[1].note");
    // "0" sorts first: the rows trade places, and the skipped note goes with its row "a".
    expect((await iv.answer("m[1].c", "0")).errors).toEqual([]);
    expect(iv.survey.data.m).toEqual([{ c: "0" }, { c: "a" }]);
    expect(iv.current().name).toBe("m[0].note");
    await iv.answer("n");
    expect(iv.current().name).toBe("m");
  });

  test("A populated entry with confirmDelete is removed without a prompt", async () => {
    // settings.confirmActionAsync is deliberately left untouched: removePanelUI would hand the entry
    // to a dialog nobody answers in Node, and the test would hang instead of failing.
    const iv = await createInterview(medicationsJson({ confirmDelete: true }));
    await addEntry(iv, "Aspirin", "10mg");
    const result = await iv.answer({ action: "remove", index: 0 });
    expect(result.errors).toEqual([]);
    expect(iv.survey.data).toEqual({});
    expect(settings.confirmActionAsync).toBeTypeOf("function");
  });

  test("edit: every input of the entry is asked again, answered or not, and then the summary", async () => {
    const iv = await createInterview(medicationsJson());
    await addEntry(iv, "Aspirin", "10mg");
    await addEntry(iv, "Ibuprofen", "20mg");
    const result = await iv.answer({ action: "edit", index: 0 });
    expect(result.current.name).toBe("medications[0].name");
    // It stays current for the reads that follow, or the next answer(value) would land on the
    // summary step the rule would have picked.
    expect(iv.current().name).toBe("medications[0].name");
    expect(result.answered["medications[0].name"], "the value to edit is in the description").toBe("Aspirin");
    expect(iv.survey.currentSingleQuestion.singleInputQuestion.name).toBe("name");
    let written = await iv.answer("Paracetamol");
    expect(written.current.name).toBe("medications[0].dose");
    expect(iv.survey.currentSingleQuestion.singleInputQuestion.name).toBe("dose");
    written = await iv.answer("30mg");
    // The rule takes over again: everything else is answered and valid, so the summary is next.
    expect(written.current.name).toBe("medications");
    expect(iv.survey.data.medications).toEqual([{ name: "Paracetamol", dose: "30mg" }, { name: "Ibuprofen", dose: "20mg" }]);
    expect((await iv.answer({ action: "done" })).current).toBe(null);
  });

  test.each([
    ["a dynamic matrix", { type: "matrixdynamic", rowCount: 0, columns: [{ name: "a", cellType: "text", isRequired: true }, { name: "b", cellType: "text" }] },
      ["list[1].a", "list[1].b"]],
    ["a detail panel", { type: "matrixdynamic", rowCount: 0, columns: [{ name: "a", cellType: "text" }], detailPanelMode: "underRow",
      detailElements: [{ type: "text", name: "b" }] }, ["list[1].a", "list[1].b"]],
    ["a static panel in an entry", { type: "paneldynamic", templateElements: [
      { type: "panel", name: "p", elements: [{ type: "text", name: "a", isRequired: true }] }, { type: "text", name: "b" }] },
    ["list[1].a", "list[1].b"]],
  ])("edit: skip() keeps the value and moves to the next input of the entry, a required one included: %s", async (_, json: any, names) => {
    const survey = new SurveyModel({ elements: [{ ...json, name: "list" }] });
    const data = { list: [{ a: "x", b: "y" }, { a: "z", b: "w" }] };
    survey.data = data;
    const iv = await createInterview(survey);
    let result = await iv.answer({ action: "edit", index: 1 });
    const asked: Array<string> = [];
    while(!result.current.summary && asked.length < 5) {
      asked.push(result.current.name);
      result = await iv.skip();
      expect(result.errors).toEqual([]);
    }
    expect(asked).toEqual(names);
    expect(result.current.name).toBe("list");
    expect(survey.data).toEqual(data);
    // Kept, not skipped: a skipped item is left out of the map.
    expect(result.answered["list[1].a"]).toBe("z");
  });

  test("edit: an input skipped earlier is asked again; an empty required one still cannot be skipped", async () => {
    const iv = await createInterview(medicationsJson());
    await iv.answer({ action: "add" });
    await iv.answer("Aspirin");
    await iv.skip();
    expect(iv.current().name).toBe("medications");
    await iv.answer({ action: "edit", index: 0 });
    await iv.answer(null);
    expect(iv.current().name).toBe("medications[0].name");
    expect((await iv.skip()).errors[0].code).toBe(InterviewErrorCodes.requiredCannotSkip);
    expect((await iv.answer("Ibuprofen")).current.name).toBe("medications[0].dose");
    const skipped = await iv.skip();
    expect(skipped.current.name).toBe("medications");
    expect(iv.survey.data).toEqual({ medications: [{ name: "Ibuprofen" }] });
  });

  test("edit: an invalid value stays current, and an input the edit reveals is asked in its place", async () => {
    const iv = await createInterview({ elements: [{ type: "paneldynamic", name: "pets", templateElements: [
      { type: "text", name: "kind", validators: [{ type: "text", maxLength: 3 }] },
      { type: "text", name: "breed", visibleIf: "{panel.kind} = 'dog'" },
      { type: "text", name: "age" },
    ] }] });
    await iv.answer({ action: "add" });
    await iv.answer("cat");
    await iv.answer("3");
    await iv.answer({ action: "edit", index: 0 });
    const wrong = await iv.answer("horse");
    expect(wrong.errors.length).toBe(1);
    expect(wrong.current.name).toBe("pets[0].kind");
    expect((await iv.answer("dog")).current.name).toBe("pets[0].breed");
    expect((await iv.answer("Poodle")).current.name).toBe("pets[0].age");
    expect((await iv.answer("4")).current.name).toBe("pets");
    expect(iv.survey.data).toEqual({ pets: [{ kind: "dog", breed: "Poodle", age: "4" }] });
  });

  function ordersJson(): any {
    return { elements: [{ type: "text", name: "owner" }, { type: "paneldynamic", name: "orders", templateElements: [
      { type: "text", name: "code" },
      { type: "paneldynamic", name: "items", templateElements: [{ type: "text", name: "sku" }, { type: "text", name: "qty" }] },
      { type: "text", name: "note" },
    ] }] };
  }
  async function createOrders(): Promise<IInterview> {
    const survey = new SurveyModel(ordersJson());
    survey.data = { owner: "Jane", orders: [
      { code: "1", items: [{ sku: "a", qty: "1" }], note: "n1" }, { code: "2", note: "n2" }] };
    const iv = await createInterview(survey);
    await iv.answer("orders[0].items", { action: "done" });
    await iv.answer("orders[1].items", { action: "done" });
    expect(iv.current().name).toBe("orders");
    return iv;
  }

  test("edit: a list nested in the entry is walked, edited and grown, and the entry goes on after it", async () => {
    const iv = await createOrders();
    const steps: Array<[string, () => Promise<any>]> = [
      ["orders", () => iv.answer({ action: "edit", index: 0 })],
      ["orders[0].code", () => iv.skip()],
      ["orders[0].items[0].sku", () => iv.skip()],
      ["orders[0].items[0].qty", () => iv.skip()],
      ["orders[0].items", () => iv.answer({ action: "edit", index: 0 })],
      ["orders[0].items[0].sku", () => iv.answer("b")],
      ["orders[0].items[0].qty", () => iv.skip()],
      ["orders[0].items", () => iv.answer({ action: "add" })],
      ["orders[0].items[1].sku", () => iv.answer("c")],
      ["orders[0].items[1].qty", () => iv.answer("5")],
      ["orders[0].items", () => iv.answer({ action: "remove", index: 0 })],
      ["orders[0].items", () => iv.answer({ action: "done" })],
      ["orders[0].note", () => iv.answer("n3")],
      ["orders", () => iv.answer({ action: "done" })],
    ];
    for (let i = 0; i < steps.length; i++) {
      expect(iv.current().name, "step " + i).toBe(steps[i][0]);
      expect((await steps[i][1]()).errors).toEqual([]);
    }
    expect(iv.current()).toBe(null);
    expect(iv.survey.data).toEqual({ owner: "Jane", orders: [
      { code: "1", items: [{ sku: "c", qty: "5" }], note: "n3" }, { code: "2", note: "n2" }] });
  });

  test("edit: a write by address elsewhere, or a refused action, does not end it", async () => {
    const iv = await createOrders();
    await iv.answer({ action: "edit", index: 1 });
    expect((await iv.answer("owner", "John")).current.name).toBe("orders[1].code");
    expect((await iv.answer("orders", { action: "remove", index: 7 })).current.name).toBe("orders[1].code");
    // Answered out of turn, so it is not asked for any more.
    expect((await iv.answer("orders[1].note", "n4")).current.name).toBe("orders[1].code");
    expect((await iv.skip()).current.name).toBe("orders[1].items");
    expect((await iv.answer({ action: "done" })).current.name).toBe("orders");
  });

  test.each([
    ["done", { action: "done" }, null],
    ["edit of another entry", { action: "edit", index: 1 }, "orders[1].code"],
    ["add", { action: "add" }, "orders[2].code"],
    ["remove", { action: "remove", index: 0 }, "orders"],
  ])("edit: an action on the list itself ends it: %s", async (_, action, name) => {
    const iv = await createOrders();
    await iv.answer({ action: "edit", index: 0 });
    expect(iv.current().name).toBe("orders[0].code");
    const { current } = await iv.answer("orders", action);
    expect(!!current ? current.name : null).toBe(name);
  });

  test("edit: the entry goes first, whatever else is unanswered, and complete() does not wait for it", async () => {
    const survey = new SurveyModel(ordersJson());
    survey.data = { orders: [{ code: "1", note: "n" }] };
    const iv = await createInterview(survey);
    expect(iv.current().name).toBe("owner");
    expect((await iv.answer("orders", { action: "edit", index: 0 })).current.name).toBe("orders[0].code");
    expect((await iv.complete()).completed).toBe(true);
  });

  test("cannotAdd at maxPanelCount, cannotRemove with allowRemovePanel false", async () => {
    const full = await createInterview(medicationsJson({ maxPanelCount: 1 }));
    await addEntry(full, "Aspirin", "10mg");
    expect(full.current().summary).toEqual({
      entries: [{ index: 0, title: "Aspirin", canRemove: true }],
      canAdd: false,
    });
    const added = await full.answer({ action: "add" });
    expect(added.errors.length).toBe(1);
    expect(added.errors[0].code).toBe(InterviewErrorCodes.cannotAdd);
    expect(full.survey.data.medications.length).toBe(1);

    const fixed = await createInterview(medicationsJson({ allowRemovePanel: false, panelCount: 1 }));
    await fixed.answer("Aspirin");
    await fixed.answer("10mg");
    expect(fixed.current().summary.entries).toEqual([{ index: 0, title: "Aspirin", canRemove: false }]);
    const removed = await fixed.answer({ action: "remove", index: 0 });
    expect(removed.errors.length).toBe(1);
    expect(removed.errors[0].code).toBe(InterviewErrorCodes.cannotRemove);
    expect(fixed.survey.data.medications.length).toBe(1);
  });

  test("A summary step takes an action, and only one it offers", async () => {
    const iv = await createInterview(medicationsJson({ panelCount: 1 }));
    await iv.answer("Aspirin");
    await iv.answer("10mg");
    expect(iv.current().name).toBe("medications");
    const cases = [
      ["a value", "Aspirin"],
      ["an unknown action", { action: "nope" }],
      ["a missing index", { action: "remove" }],
      ["an out-of-range index", { action: "edit", index: 3 }],
    ];
    for (let i = 0; i < cases.length; i++) {
      const result = await iv.answer(cases[i][1]);
      expect(result.errors.length, <string>cases[i][0]).toBe(1);
      expect(result.errors[0].code, <string>cases[i][0]).toBe(InterviewErrorCodes.badAction);
      // Nothing was done: the same step is still current and the data is untouched.
      expect(result.current.name, <string>cases[i][0]).toBe("medications");
    }
    expect(iv.survey.data).toEqual({ medications: [{ name: "Aspirin", dose: "10mg" }] });
    // And the reverse: an action object where a value belongs.
    const wrong = await iv.answer("medications[0].dose", { action: "add" });
    expect(wrong.errors[0].code).toBe(InterviewErrorCodes.badAction);
  });

  test("A required container with no entries is current, invalid, and reported by complete()", async () => {
    const iv = await createInterview(medicationsJson({ isRequired: true }));
    expect(iv.current().name).toBe("medications");
    expect(iv.current().required).toBe(true);
    // "done" does not finish it: the model's own rule says a required container with no entries is
    // invalid, and an invalid step stays current.
    const done = await iv.answer({ action: "done" });
    expect(done.current.name).toBe("medications");
    const completed = await iv.complete();
    expect(completed.completed).toBe(false);
    expect(completed.errors).toEqual([{ name: "medications", message: "Response required." }]);
  });

  test("done advances past a filled required dynamic panel", async () => {
    const iv = await createInterview({
      elements: [
        {
          type: "paneldynamic", name: "records", isRequired: true, panelCount: 1,
          templateElements: [{ type: "text", name: "name", isRequired: true }],
        },
        { type: "text", name: "next", isRequired: true },
      ],
    });
    await iv.answer("Alice");
    expect(iv.current().name).toBe("records");
    const result = await iv.answer({ action: "done" });
    expect(result.errors).toEqual([]);
    expect(result.current.name).toBe("next");
    expect(iv.current().name).toBe("next");
    await iv.answer("Finished");
    expect(iv.current()).toBeNull();
    expect((await iv.complete()).completed).toBe(true);
  });

  test("A required dynamic panel re-opens on add, and done finishes it again", async () => {
    const iv = await createInterview({
      elements: [
        {
          type: "paneldynamic", name: "records", isRequired: true, panelCount: 1,
          templateElements: [{ type: "text", name: "name", isRequired: true }],
        },
        { type: "text", name: "next" },
      ],
    });
    await iv.answer("Alice");
    await iv.answer({ action: "done" });
    expect(iv.current().name).toBe("next");
    const added = await iv.answer("records", { action: "add" });
    expect(added.current.name).toBe("records[1].name");
    await iv.answer("Bob");
    expect(iv.current().name, "the list is open again once the new entry is filled").toBe("records");
    await iv.answer({ action: "done" });
    expect(iv.current().name).toBe("next");
  });

  test("done advances past a filled required dynamic matrix, and a removal re-opens it", async () => {
    const iv = await createInterview({
      elements: [
        {
          type: "matrixdynamic", name: "items", isRequired: true, rowCount: 2, minRowCount: 1,
          columns: [{ name: "sku", cellType: "text", isRequired: true }],
        },
        { type: "text", name: "next" },
      ],
    });
    await iv.answer("A-1");
    await iv.answer("A-2");
    expect(iv.current().name).toBe("items");
    const done = await iv.answer({ action: "done" });
    expect(done.errors).toEqual([]);
    expect(done.current.name).toBe("next");
    await iv.answer("items", { action: "remove", index: 1 });
    expect(iv.current().name).toBe("items");
    await iv.answer({ action: "done" });
    expect(iv.current().name).toBe("next");
    expect(iv.survey.data.items).toEqual([{ sku: "A-1" }]);
  });

  test("A duplicated key is reported under every entry that carries it", async () => {
    const iv = await createInterview(medicationsJson({ keyName: "name" }));
    await addEntry(iv, "Aspirin", "10mg");
    await addEntry(iv, "Aspirin", "20mg");
    const completed = await iv.complete();
    expect(completed.completed).toBe(false);
    // KeyDuplicationError is put on the question that holds the key, not on the container, so it is
    // reported at that question's address - where a consumer can ask for a different value.
    // The model marks every entry of a duplicate group, the first one included.
    expect(completed.errors).toEqual([
      { name: "medications[0].name", message: "This value should be unique." },
      { name: "medications[1].name", message: "This value should be unique." },
    ]);
  });

  test("A minimum row count is reported under the container itself", async () => {
    const iv = await createInterview({
      elements: [{ type: "matrixdynamic", name: "items", rowCount: 2, minRowCount: 2, isRequired: true,
        columns: [{ name: "sku", cellType: "text" }] }],
    });
    await iv.answer("A-1");
    await iv.skip();
    expect(iv.current().name).toBe("items");
    const completed = await iv.complete();
    expect(completed.completed).toBe(false);
    expect(completed.errors.length).toBe(1);
    expect(completed.errors[0].name).toBe("items");
    // The container's summary step is current and carries the error the model wrote on it - a
    // MinRowCountError belongs to the matrix, not to any one cell.
    expect(iv.current().name).toBe("items");
    expect(iv.current().error).toBe(completed.errors[0].message);
  });

  test("A visibleIf inside the template reports the indexed address", async () => {
    const iv = await createInterview({
      elements: [{ type: "paneldynamic", name: "medications", panelCount: 1, templateElements: [
        { type: "boolean", name: "hasSideEffects", title: "Side effects?" },
        { type: "text", name: "sideEffects", visibleIf: "{panel.hasSideEffects} = true" },
      ] }],
    });
    expect(iv.current().name).toBe("medications[0].hasSideEffects");
    const result = await iv.answer(true);
    expect(result.becameVisible).toEqual(["medications[0].sideEffects"]);
    expect(result.current.name).toBe("medications[0].sideEffects");
  });

  test("A complete and valid entry is still reachable by address, and the model follows", async () => {
    const iv = await createInterview(medicationsJson());
    await addEntry(iv, "Aspirin", "10mg");
    await addEntry(iv, "Ibuprofen", "20mg");
    // The mode's own navigation list drops a panel that is complete and valid; the inventory does
    // not, so the address still answers.
    const result = await iv.answer("medications[0].dose", "15mg");
    expect(result.errors).toEqual([]);
    expect(iv.survey.data.medications[0].dose).toBe("15mg");
    expect(iv.survey.currentSingleQuestion.name).toBe("medications");
  });

  test("readOnly and enableIf on a template question, per entry", async () => {
    const iv = await createInterview({
      elements: [{ type: "paneldynamic", name: "medications", panelCount: 2, templateElements: [
        { type: "text", name: "name" },
        { type: "text", name: "note", readOnly: true },
        { type: "text", name: "dose", enableIf: "{panel.name} notempty" },
      ] }],
    });
    // Read-only by property: not an item at all, in either entry.
    const addresses: Array<string> = [];
    for (let guard = 0; guard < 10; guard++) {
      const current = iv.current();
      if (!current) break;
      addresses.push(current.name);
      await iv.skip();
    }
    expect(addresses.indexOf("medications[0].note")).toBe(-1);
    expect(addresses.indexOf("medications[1].note")).toBe(-1);
    // The enableIf question is off while the name of its own entry is empty, so it is never current;
    // answering the name of entry 0 turns entry 0's on and leaves entry 1's off.
    expect(addresses.indexOf("medications[0].dose")).toBe(-1);
    const fresh = await createInterview({
      elements: [{ type: "paneldynamic", name: "medications", panelCount: 2, templateElements: [
        { type: "text", name: "name" },
        { type: "text", name: "dose", enableIf: "{panel.name} notempty" },
      ] }],
    });
    const result = await fresh.answer("Aspirin");
    expect(result.current.name).toBe("medications[0].dose");
    const disabled = await fresh.answer("medications[1].dose", "20mg");
    expect(disabled.errors[0].code).toBe(InterviewErrorCodes.notAskable);
  });

  test("A dynamic matrix: the same flow on rows, with the model's row titles", async () => {
    const iv = await createInterview({
      elements: [{ type: "matrixdynamic", name: "items", title: "Items", rowCount: 1,
        columns: [{ name: "sku", cellType: "text", title: "SKU" },
          { name: "qty", cellType: "text", inputType: "number", title: "Qty" }] }],
    });
    expect(iv.current().name).toBe("items[0].sku");
    expect(iv.current().entry).toBe("Row 1");
    await iv.answer("A-1");
    let result = await iv.answer(2);
    expect(result.current.name).toBe("items");
    expect(result.current.summary).toEqual({
      entries: [{ index: 0, title: "Row 1", canRemove: true }],
      canAdd: true,
      addText: "Add Row",
    });
    result = await iv.answer({ action: "add" });
    expect(result.becameVisible).toEqual(["items[1].sku", "items[1].qty"]);
    expect(result.current.name).toBe("items[1].sku");
    expect(result.current.entry).toBe("Row 2");
    await iv.answer("A-2");
    await iv.answer(3);
    result = await iv.answer({ action: "remove", index: 0 });
    expect(result.errors).toEqual([]);
    expect(iv.survey.data).toEqual({ items: [{ sku: "A-2", qty: 3 }] });
  });

  test("singleInputTitleTemplate renames the entries", async () => {
    const iv = await createInterview({
      elements: [{ type: "matrixdynamic", name: "items", rowCount: 1,
        singleInputTitleTemplate: "Item {rowIndex}: {row.sku}",
        columns: [{ name: "sku", cellType: "text" }] }],
    });
    const result = await iv.answer("A-1");
    expect(result.current.summary.entries).toEqual([
      { index: 0, title: "Item 1: A-1", canRemove: true },
    ]);
  });

  test("A matrix dropdown: a cell per row, no summary step", async () => {
    const iv = await createInterview({
      elements: [
        { type: "dropdown", name: "region", choices: ["east", "west"] },
        { type: "matrixdropdown", name: "matrix", title: "Matrix", rows: ["row1", "row2"],
          columns: [{ name: "column1", cellType: "dropdown", choicesFromQuestion: "region" }] },
      ],
    });
    await iv.answer("east");
    const item = iv.current();
    expect(item.name).toBe("matrix.row1.column1");
    expect(item.entry).toBe("row1");
    // The cell's choices are read off the live model, so choicesFromQuestion is already applied.
    expect(item.choices.map((choice: any) => choice.value)).toEqual(["east", "west"]);
    const result = await iv.answer("east");
    expect(result.current.name).toBe("matrix.row2.column1");
    await iv.answer("west");
    // No summary step: a matrix dropdown has a fixed set of rows and nothing to add or remove.
    expect(iv.current()).toBe(null);
    expect(iv.survey.data.matrix).toEqual({ row1: { column1: "east" }, row2: { column1: "west" } });
  });

  test("A single-choice matrix: one item per row, the columns as its choices", async () => {
    const iv = await createInterview({
      elements: [{ type: "matrix", name: "satisfaction", title: "Satisfaction", eachRowRequired: true,
        rows: [{ value: "price", text: "Price" }, { value: "quality", text: "Quality" }],
        columns: ["low", "high"] }],
    });
    const item = iv.current();
    expect(item.name).toBe("satisfaction.price");
    expect(item.type).toBe("radiogroup");
    expect(item.title).toBe("Price");
    expect(item.required).toBe(true);
    expect(item.choices.map((choice: any) => choice.value)).toEqual(["low", "high"]);
    const result = await iv.answer("low");
    expect(result.errors).toEqual([]);
    // Writing the synthesized question writes the row: if this ever stops working the fix belongs to
    // the model, not here.
    expect(iv.survey.data.satisfaction).toEqual({ price: "low" });
    expect(result.current.name).toBe("satisfaction.quality");
    const wrong = await iv.answer("middle");
    expect(wrong.errors[0].code).toBe(InterviewErrorCodes.notAChoice);
    await iv.answer("high");
    expect(iv.survey.data.satisfaction).toEqual({ price: "low", quality: "high" });
    expect((await iv.complete()).completed).toBe(true);
  });

  test("A single-choice matrix that is left half empty is reported under the matrix", async () => {
    const iv = await createInterview({
      elements: [{ type: "matrix", name: "satisfaction", isAllRowRequired: true,
        rows: ["price", "quality"], columns: ["low", "high"] }],
    });
    await iv.answer("low");
    await iv.skip();
    const completed = await iv.complete();
    expect(completed.completed).toBe(false);
    // The container's own error: its rows are items, the matrix itself is not, so nothing else would
    // have carried it.
    expect(completed.errors.some(error => error.name === "satisfaction")).toBe(true);
  });

  test("A single-choice matrix asks the rows a rowsVisibleIf reveals", async () => {
    const iv = await createInterview({ elements: [
      { type: "checkbox", name: "q1", choices: ["a", "b", "c"], isRequired: true },
      { type: "matrix", name: "m", rows: ["a", "b", "c"], columns: ["x", "y"],
        rowsVisibleIf: "{q1} contains {item}", eachRowRequired: true, isRequired: true }] });
    const r = await iv.answer(["a", "b"]);
    expect(r.current ? r.current.name : null, "the first revealed row is current").toBe("m.a");
    expect(r.becameVisible).toEqual(["m.a", "m.b"]);
    const refused = await iv.complete();
    expect(refused.completed, "a required matrix with no answers must not complete").toBe(false);
    await iv.answer("x");
    const second = await iv.answer("y");
    expect(second.current).toBe(null);
    expect(iv.survey.data.m).toEqual({ a: "x", b: "y" });
    expect((await iv.complete()).completed).toBe(true);
  });

  test("A single-choice matrix offers the columns a columnsVisibleIf shows now", async () => {
    const iv = await createInterview({ elements: [
      { type: "checkbox", name: "cols", choices: ["x", "y", "z"], defaultValue: ["x", "y"] },
      { type: "matrix", name: "m", rows: ["a", "b"], columns: ["x", "y", "z"],
        columnsVisibleIf: "{cols} contains {item}" }] });
    expect(iv.current().name).toBe("m.a");
    expect(iv.current().choices.map((choice: any) => choice.value)).toEqual(["x", "y"]);
    await iv.answer("cols", ["y", "z"]);
    expect(iv.current().name).toBe("m.a");
    expect(iv.current().choices.map((choice: any) => choice.value)).toEqual(["y", "z"]);
    const refused = await iv.answer("x");
    expect(refused.errors[0].code, "a hidden column is not a choice").toBe(InterviewErrorCodes.notAChoice);
    expect((await iv.answer("z")).errors).toEqual([]);
    expect(iv.survey.data.m).toEqual({ a: "z" });
  });

  test("A multiple text and a composite: one item per part", async () => {
    registerComponent({
      name: "addressbox", title: "Address",
      elementsJSON: [
        { type: "text", name: "street", title: "Street", isRequired: true },
        { type: "text", name: "city", title: "City" },
      ],
    });
    const iv = await createInterview({
      elements: [
        { type: "multipletext", name: "contact", title: "Contact",
          items: [{ name: "email", title: "Email", inputType: "email" }, { name: "phone", title: "Phone" }] },
        { type: "addressbox", name: "address" },
      ],
    });
    const item = iv.current();
    expect(item.name).toBe("contact.email");
    expect(item.title).toBe("Email");
    expect(item.inputType).toBe("email");
    // No entry breadcrumb: a multiple text has no entries to be in.
    expect(item.entry).toBe(undefined);
    await iv.answer("a@b.com");
    expect(iv.current().name).toBe("contact.phone");
    await iv.answer("555");
    const street = iv.current();
    expect(street.name).toBe("address.street");
    expect(street.required).toBe(true);
    await iv.answer("Main 1");
    await iv.answer("Springfield");
    expect(iv.current()).toBe(null);
    expect(iv.survey.data).toEqual({
      contact: { email: "a@b.com", phone: "555" },
      address: { street: "Main 1", city: "Springfield" },
    });
  });

  test("onCheckSingleInputPerPageMode: the container is one input and takes the whole array", async () => {
    const survey = new SurveyModel(medicationsJson({ panelCount: 1 }));
    survey.onCheckSingleInputPerPageMode.add((sender, options) => {
      if (options.question.name === "medications") options.enabled = false;
    });
    const iv = await createInterview(survey);
    const item = iv.current();
    expect(item.name).toBe("medications");
    expect(item.valueType).toBe("array");
    // Not a summary step: there is nothing to add or remove one entry at a time any more.
    expect(item.summary).toBe(undefined);
    const result = await iv.answer([{ name: "Aspirin", dose: "10mg" }]);
    expect(result.errors).toEqual([]);
    expect(iv.survey.data).toEqual({ medications: [{ name: "Aspirin", dose: "10mg" }] });
    expect(result.current).toBe(null);
  });

  test("The describer's items is what the item keeps when nesting is off", async () => {
    const survey = new SurveyModel({
      elements: [
        { type: "multipletext", name: "contact", title: "Contact",
          items: [{ name: "email", title: "Email" }] },
      ],
    });
    // The host folds the container back into one input holding the whole object, which is then
    // described with the describer's own "items".
    survey.onCheckSingleInputPerPageMode.add((sender, options) => { options.enabled = false; });
    const iv = await createInterview(survey);
    expect(iv.describe().current.items.map(item => item.name)).toEqual(["email"]);
  });

  test("onGetLoopQuestions: a nested question the host drops is not an item", async () => {
    const survey = new SurveyModel(medicationsJson({ panelCount: 1 }));
    survey.onGetLoopQuestions.add((sender, options) => {
      for (let i = options.nestedQuestions.length - 1; i >= 0; i--) {
        if (options.nestedQuestions[i].name === "dose") options.nestedQuestions.splice(i, 1);
      }
    });
    const iv = await createInterview(survey);
    expect(iv.current().name).toBe("medications[0].name");
    const result = await iv.answer("Aspirin");
    expect(result.current.name).toBe("medications");
    const dropped = await iv.answer("medications[0].dose", "10mg");
    expect(dropped.errors[0].code).toBe(InterviewErrorCodes.unknownQuestion);
  });

  test("A container inside a container has its own summary step, at its own address", async () => {
    const iv = await createInterview({
      elements: [{ type: "paneldynamic", name: "orders", panelCount: 1, templateElements: [
        { type: "text", name: "ref", title: "Reference" },
        { type: "matrixdynamic", name: "items", rowCount: 1, columns: [{ name: "sku", cellType: "text" }] },
      ] }],
    });
    await iv.answer("PO-1");
    await iv.answer("A-1");
    // The inner matrix's own summary, reached through the panel it lives in.
    const inner = iv.current();
    expect(inner.name).toBe("orders[0].items");
    expect(inner.summary.entries).toEqual([{ index: 0, title: "Row 1", canRemove: true }]);
    const added = await iv.answer({ action: "add" });
    expect(added.becameVisible).toEqual(["orders[0].items[1].sku"]);
    expect(added.current.name).toBe("orders[0].items[1].sku");
    await iv.answer("A-2");
    // Done with the inner list, then done with the outer one.
    let result = await iv.answer({ action: "done" });
    expect(result.current.name).toBe("orders");
    result = await iv.answer({ action: "done" });
    expect(result.current).toBe(null);
    expect(iv.survey.data).toEqual({
      orders: [{ ref: "PO-1", items: [{ sku: "A-1" }, { sku: "A-2" }] }],
    });
  });

  test("A matrix's empty rows inside a dynamic panel's entry carry no error until complete()", async () => {
    // The matrix stores a record for every row, an empty one as {} (Bug#12147), so the entry holds a
    // value and the dynamic panel is not empty: validating it validates the empty required sku.
    const iv = await createInterview({
      elements: [{ type: "paneldynamic", name: "orders", panelCount: 1, templateElements: [
        { type: "text", name: "ref", title: "Reference" },
        { type: "matrixdynamic", name: "items", rowCount: 1,
          columns: [{ name: "sku", cellType: "text", isRequired: true }] },
      ] }],
    });
    expect(iv.survey.data).toEqual({ orders: [{ items: [{}] }] });
    const getSku = (index: number): any =>
      iv.survey.getQuestionByName("orders").panels[index].getQuestionByName("items").visibleRows[0].cells[0].question;
    expect(getSku(0).errors).toEqual([]);
    await iv.answer("PO-1");
    const sku = iv.current();
    expect(sku.name).toBe("orders[0].items[0].sku");
    expect(sku.error).toBeUndefined();
    await iv.answer("A-1");
    await iv.answer({ action: "done" });
    // A new entry of the panel comes with the matrix's empty row, and nobody has asked for its sku yet.
    const added = await iv.answer({ action: "add" });
    expect(added.errors).toEqual([]);
    expect(added.current.name).toBe("orders[1].ref");
    expect(added.current.error).toBeUndefined();
    expect(getSku(1).errors).toEqual([]);
    expect(iv.survey.data).toEqual({ orders: [{ ref: "PO-1", items: [{ sku: "A-1" }] }, { items: [{}] }] });
    // complete() is where an unanswered required input becomes an error.
    const completed = await iv.complete();
    expect(completed.errors.map(error => error.name)).toEqual(["orders[1].items[0].sku"]);
  });

  // A UI on the same model stands where its respondent is, so the entry is never read off that place.
  const records = [{ a: "x" }, { a: "z" }];
  const cells = [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }];
  const inputs = [{ type: "text", name: "a" }, { type: "text", name: "b" }];
  test.each([
    ["paneldynamic", { panelCount: 1, templateTitle: "Pet #{panelIndex}", templateElements: inputs }, "list[0].a", "Pet #1"],
    ["matrixdynamic", { rowCount: 1, columns: cells }, "list[0].a", "Row 1"],
    ["matrixdynamic", { rowCount: 1, singleInputTitleTemplate: "Pet #{rowIndex}", columns: cells }, "list[0].a", "Pet #1"],
    ["matrixdropdown", { rows: ["r1"], columns: cells }, "list.r1.a", "r1"],
  ])("entry: a %s revealed past the interview has its title processed, %#", async (type, json: any, name, entry) => {
    const survey = new SurveyModel({ elements: [
      { type: "boolean", name: "hasPet" },
      { ...json, type: type, name: "list", visibleIf: "{hasPet} = true" },
    ] });
    const iv = await createInterview(survey);
    survey.setValue("hasPet", true);
    expect(survey.currentSingleQuestion.name, "the model did not move").toBe("hasPet");
    expect(iv.current().name).toBe(name);
    expect(iv.current().entry).toBe(entry);
    expect(survey.currentSingleQuestion.name, "nor did the read move it").toBe("hasPet");
  });

  test.each([
    ["paneldynamic, a templateTitle", { type: "paneldynamic", templateTitle: "#{panelIndex} {panel.a}", templateElements: inputs }, records, "#2 z"],
    ["paneldynamic, the default title", { type: "paneldynamic", templateElements: inputs }, records, "Panel 2"],
    ["paneldynamic, a question in a static panel", { type: "paneldynamic", templateElements: [{ type: "panel", name: "p", elements: inputs }] },
      records, "Panel 2"],
    ["matrixdynamic, the default title", { type: "matrixdynamic", columns: cells }, records, "Row 2"],
    ["matrixdynamic, a singleInputTitleTemplate", { type: "matrixdynamic", singleInputTitleTemplate: "#{rowIndex} {row.a}", columns: cells },
      records, "#2 z"],
    ["matrixdropdown, the row name", { type: "matrixdropdown", columns: cells, rows: ["r1", { value: "r2", text: "Second" }] },
      { r1: records[0], r2: records[1] }, "Second"],
  ])("entry: the input's own entry, while the model stands on another one: %s", async (_, json: any, value: any, entry: string) => {
    const survey = new SurveyModel({ elements: [{ ...json, name: "list" }] });
    survey.data = { list: value };
    const iv = await createInterview(survey);
    const list: any = survey.getQuestionByName("list");
    const first = list.singleInputQuestion;
    expect(first.name, "the model stands on the first entry").toBe("b");
    first.value = "y";
    expect(list.singleInputQuestion, "and stays there").toBe(first);
    expect(iv.current().entry).toBe(entry);
    expect(list.singleInputQuestion, "a read does not move it").toBe(first);
  });

  test("entry: onTextMarkdown applies, as in the UI", async () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q" },
      { type: "paneldynamic", name: "list", panelCount: 1, templateTitle: "*{panelIndex}*", templateElements: inputs }] });
    survey.onTextMarkdown.add((_, options) => {
      if (options.text.indexOf("*") === 0) options.html = options.text.replace("*", "<b>").replace("*", "</b>");
    });
    survey.data = { q: "answered" };
    const iv = await createInterview(survey);
    expect(iv.current().entry, "the model stands on the input").toBe("<b>1</b>");
    survey.currentSingleQuestion = survey.getQuestionByName("q");
    expect(iv.current().entry, "the model stands on another question").toBe("<b>1</b>");
  });

  const summaryCases: Array<any> = [
    ["paneldynamic", { type: "paneldynamic", templateTitle: "#{panelIndex} {panel.a}", templateElements: inputs }],
    ["matrixdynamic", { type: "matrixdynamic", rowCount: 0, singleInputTitleTemplate: "#{rowIndex} {row.a}", columns: cells }],
  ];
  test.each(summaryCases)("summary: complete while the model stands on the last input of an entry: %s", async (type, json: any) => {
    const survey = new SurveyModel({ elements: [{ ...json, name: "list" }] });
    survey.data = { list: [{ a: "x", b: "y" }, { a: "z" }] };
    const iv = await createInterview(survey);
    const list: any = survey.getQuestionByName("list");
    const last = list.singleInputQuestion;
    expect(last.name, "the model stands on the only empty input").toBe("b");
    last.value = "w";
    expect(list.singleInputQuestion, "and stays there").toBe(last);
    const item = iv.current();
    expect(item.name).toBe("list");
    expect(item.summary).toEqual({
      entries: [{ index: 0, title: "#1 x", canRemove: true }, { index: 1, title: "#2 z", canRemove: true }],
      canAdd: true,
      addText: type === "paneldynamic" ? "Add new" : "Add Row",
    });
    expect(list.singleInputQuestion, "a read does not move it").toBe(last);
    const removed = await iv.answer({ action: "remove", index: 0 });
    expect(removed.errors).toEqual([]);
    expect(survey.data).toEqual({ list: [{ a: "z", b: "w" }] });
    expect(removed.current.summary.entries).toEqual([{ index: 0, title: "#1 z", canRemove: true }]);
  });

  test.each(summaryCases)("summary: an empty container revealed past the interview: %s", async (type, json: any) => {
    const survey = new SurveyModel({ elements: [
      { type: "boolean", name: "hasPet" },
      { ...json, name: "list", visibleIf: "{hasPet} = true" },
    ] });
    const iv = await createInterview(survey);
    survey.setValue("hasPet", true);
    const list: any = survey.getQuestionByName("list");
    const summary = iv.current().summary;
    expect(summary).toEqual({
      noEntriesText: (type === "paneldynamic" ? list.locNoEntriesText : list.locNoRowsText).textOrHtml,
      canAdd: true,
      addText: type === "paneldynamic" ? "Add new" : "Add Row",
    });
    expect(survey.currentSingleQuestion.name, "a read does not move the model").toBe("hasPet");
    survey.currentSingleQuestion = list;
    expect(iv.current().summary, "the same as with the model on the step").toEqual(summary);
  });

  test("summary: what the model does not allow is not offered, wherever it stands", async () => {
    const survey = new SurveyModel({ elements: [{ type: "text", name: "q" },
      { type: "paneldynamic", name: "list", maxPanelCount: 1, allowRemovePanel: false, templateElements: inputs }] });
    survey.data = { q: "answered", list: [{ a: "x", b: "y" }] };
    const iv = await createInterview(survey);
    survey.currentSingleQuestion = survey.getQuestionByName("q");
    expect(iv.current().summary).toEqual({ entries: [{ index: 0, title: "Panel 1", canRemove: false }], canAdd: false });
  });

  test("summary: a container nested in an entry, while the model stands in it", async () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "orders", templateElements: [
      { type: "matrixdynamic", name: "items", rowCount: 0, columns: cells }] }] });
    survey.data = { orders: [{ items: [{ a: "x" }] }] };
    const iv = await createInterview(survey);
    expect(iv.current().name).toBe("orders[0].items[0].b");
    const items = (<any>survey.getQuestionByName("orders")).panels[0].getQuestionByName("items");
    items.visibleRows[0].cells[1].question.value = "y";
    expect(iv.current().name).toBe("orders[0].items");
    expect(iv.current().summary).toEqual({
      entries: [{ index: 0, title: "Row 1", canRemove: true }], canAdd: true, addText: "Add Row" });
  });

  test("summary: a read leaves nothing subscribed to the container's captions", async () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "list", templateElements: inputs }] });
    survey.data = { list: [{ a: "x", b: "y" }] };
    const iv = await createInterview(survey);
    const list: any = survey.getQuestionByName("list");
    const count = () => [list.locEditPanelText.onStringChanged.length, list.locRemovePanelText.onStringChanged.length];
    const before = count();
    for (let i = 0; i < 3; i++) iv.current();
    expect(count()).toEqual(before);
  });

  test("The description of a nested input: address, entry, and the summary shape", async () => {
    const iv = await createInterview(medicationsJson({ panelCount: 1 }));
    await iv.answer("Aspirin");
    expect(iv.describe()).toEqual({
      title: "Health check",
      progress: { answered: 1, remainingRequired: 0 },
      answered: { "medications[0].name": "Aspirin" },
      current: {
        name: "medications[0].dose", type: "text", title: "Dose", required: false, valueType: "string",
        entry: "Aspirin",
      },
    });
    await iv.answer("10mg");
    expect(iv.describe()).toEqual({
      title: "Health check",
      progress: { answered: 2, remainingRequired: 0 },
      answered: { "medications[0].name": "Aspirin", "medications[0].dose": "10mg" },
      current: {
        name: "medications", type: "paneldynamic", title: "Medications", required: false, valueType: "array",
        summary: {
          entries: [{ index: 0, title: "Aspirin", canRemove: true }],
          canAdd: true,
          addText: "Add new",
        },
      },
    });
  });

  test("A dynamic container backed by a dataSource is never current, and its addresses are notAskable", async () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "items", rowCount: 0, columns: [{ name: "sku", cellType: "text" }] },
      { type: "text", name: "note" },
    ] });
    const source = ArrayDataSource.fromArray([{ sku: "A-1" }]);
    (<any>survey.getQuestionByName("items")).dataSource = source;
    const iv = await createInterview(survey);
    expect(iv.current().name).toBe("note");
    const summary = await iv.answer("items", { action: "add" });
    expect(summary.errors.map(error => ({ name: error.name, code: error.code })))
      .toEqual([{ name: "items", code: InterviewErrorCodes.notAskable }]);
    const cell = await iv.answer("items[0].sku", "B-2");
    expect(cell.errors.map(error => ({ name: error.name, code: error.code })))
      .toEqual([{ name: "items[0].sku", code: InterviewErrorCodes.notAskable }]);
    expect(source.array).toEqual([{ sku: "A-1" }]);
  });

  test("A container inside an entry backed by a dataSource is skipped by the walk and refused by address", async () => {
    const survey = new SurveyModel(medicationsJson({ panelCount: 1, templateElements: [
      { type: "text", name: "name", title: "Name" },
      { type: "matrixdynamic", name: "items", rowCount: 0, columns: [{ name: "sku", cellType: "text" }] },
    ] }));
    const source = ArrayDataSource.fromArray([{ sku: "A-1" }]);
    (<any>survey.getQuestionByName("medications")).panels[0].getQuestionByName("items").dataSource = source;
    const iv = await createInterview(survey);
    expect(iv.current().name).toBe("medications[0].name");
    await iv.answer("Aspirin");
    expect(iv.current().name).toBe("medications");
    const cell = await iv.answer("medications[0].items[0].sku", "B-2");
    expect(cell.errors.map(error => ({ name: error.name, code: error.code })))
      .toEqual([{ name: "medications[0].items[0].sku", code: InterviewErrorCodes.notAskable }]);
    expect(source.array).toEqual([{ sku: "A-1" }]);
  });

  test.each(["paneldynamic", "matrixdynamic"])("A %s with pageSize: every entry is asked while it is the current question", async (type) => {
    const iv = await createInterview(pagedSurvey(type, false));
    expect(iv.survey.currentSingleQuestion.name).toBe("meds");
    const asked: Array<string> = [];
    for (let i = 1; i <= 5; i++) {
      asked.push(iv.current().name);
      await iv.answer("d" + i);
    }
    expect(asked).toEqual(["meds[0].dose", "meds[1].dose", "meds[2].dose", "meds[3].dose", "meds[4].dose"]);
    expect(iv.survey.data.meds[4]).toEqual({ name: "n5", dose: "d5" });
  });

  test.each(["paneldynamic", "matrixdynamic"])("A %s with pageSize: an entry past the first page is reachable while another question is current", async (type) => {
    const iv = await createInterview(pagedSurvey(type, true));
    expect(iv.survey.currentSingleQuestion.name).toBe("intro");
    const result = await iv.answer("meds[4].dose", "d5");
    expect(result.errors).toEqual([]);
    expect(iv.survey.data.meds[4]).toEqual({ name: "n5", dose: "d5" });
  });
});

const NOTES = {
  type: "paneldynamic", name: "notes", title: "Notes", panelCount: 0,
  templateElements: [{ type: "text", name: "text", title: "Note" }],
};

// A model a UI renders too: the interview must not touch what the respondent sees. The rows hold no
// data on purpose: stored values create the panels before the hand-over.
function createUnderRowSingle(rowCount: number, detail: any = { type: "text", name: "note" }) {
  const survey = new SurveyModel({
    elements: [
      { type: "matrixdynamic", name: "items", rowCount: rowCount, cellType: "text", columns: [{ name: "sku" }],
        detailPanelMode: "underRowSingle", detailElements: [detail] },
    ],
  });
  const events: Array<string> = [];
  survey.onMatrixDetailPanelVisibleChanged.add((_, options) => {
    events.push(options.rowIndex + ":" + options.visible);
  });
  return { survey, events, matrix: <any>survey.getQuestionByName("items") };
}

describe("interview detail panels and the depth ceiling (issue #11818)", () => {
  test("Detail panels: every visible row the host allows gets one at hand-over", async () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdynamic", name: "items", rowCount: 2, cellType: "text", columns: [{ name: "sku" }],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "note", title: "Note" }, NOTES] },
      ],
    });
    const matrix: any = survey.getQuestionByName("items");
    // The host excludes the second row: it gets no panel from the interview either.
    matrix.onHasDetailPanelCallback = (row: any) => row.rowIndex !== 2;
    await createInterview(survey);
    // No detailPanelShowOnAdding, no UI and no validation: the interview created the panel of the
    // first row in createInterview.
    expect(matrix.visibleRows.map(row => !!row.detailPanel)).toEqual([true, false]);
    expect(matrix.visibleRows.map(row => row.isDetailPanelShowing)).toEqual([false, false]);
  });

  test("Detail panels: a detail question is an item from the first current() on", async () => {
    const iv = await createInterview({
      elements: [
        { type: "matrixdynamic", name: "items", rowCount: 1, cellType: "text", columns: [{ name: "sku" }],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "note", title: "Note" }, NOTES] },
      ],
    });
    expect(iv.current().name).toBe("items[0].sku");
    const sku = await iv.answer("A-1");
    expect(sku.current.name).toBe("items[0].note");
    const note = await iv.answer("fragile");
    // The nested dynamic panel of the detail panel has its summary step at its own address.
    expect(note.current.name).toBe("items[0].notes");
    expect(note.current.summary.canAdd).toBe(true);
  });

  test("Choices a created detail panel loads are drained by the call that created it", async () => {
    const createSurvey = (): SurveyModel => {
      const survey = new SurveyModel();
      survey.webProvider = {
        sendRequest: (request: ISurveyWebRequest, onResponse: (response: ISurveyWebResponse) => void): void => {
          setTimeout(() => onResponse({ status: 200, response: ["Berlin", "Paris"] }), 10);
        },
      };
      survey.fromJSON({
        elements: [
          { type: "text", name: "mode" },
          { type: "matrixdropdown", name: "matrix", rows: ["r1", "r2"], cellType: "text",
            rowsVisibleIf: "{item} = 'r1' or {mode} = 'all'", columns: [{ name: "col" }],
            detailPanelMode: "underRow",
            detailElements: [{ type: "dropdown", name: "city", choicesByUrl: { url: "https://example.com/cities" } }] },
        ],
      });
      return survey;
    };
    const cityOf = (survey: SurveyModel): any =>
      (<any>survey.getQuestionByName("matrix")).visibleRows[1].detailPanel.getQuestionByName("city");
    const survey = createSurvey();
    const iv = await createInterview(survey);
    // The write that revealed the row.
    await iv.answer("mode", "all");
    expect(survey.getRunningAsyncOperations()).toEqual([]);
    expect(cityOf(survey).visibleChoices.map(choice => choice.value)).toEqual(["Berlin", "Paris"]);

    // timeout 0: the same call does not wait, and says what the model holds at that instant.
    const eager = createSurvey();
    const fast = await createInterview(eager, { timeout: 0 });
    await fast.answer("mode", "all");
    expect(cityOf(eager).visibleChoices).toEqual([]);
  });

  test("Hand-over creates detail panels without expanding a row, Issue#11818", async () => {
    const { survey, events, matrix } = createUnderRowSingle(2);
    await createInterview(survey);
    expect(events).toEqual([]);
    expect(matrix.visibleRows.map(row => !!row.detailPanel)).toEqual([true, true]);
    expect(matrix.visibleRows.map(row => row.isDetailPanelShowing)).toEqual([false, false]);
  });

  test("A row the summary step adds gets its detail panel without being expanded, Issue#11818", async () => {
    const { survey, events, matrix } = createUnderRowSingle(0);
    const iv = await createInterview(survey);
    const added = await iv.answer({ action: "add" });
    expect(added.errors).toEqual([]);
    expect(added.current.name).toBe("items[0].sku");
    const sku = await iv.answer("A");
    expect(sku.current.name).toBe("items[0].note");
    expect(events).toEqual([]);
    expect(!!matrix.visibleRows[0].detailPanel).toBe(true);
    expect(matrix.visibleRows[0].isDetailPanelShowing).toBe(false);
  });

  test("The model still opens a row whose detail panel fails a validation, Issue#11818", async () => {
    const detail = { type: "text", name: "note", validators: [{ type: "regex", regex: "^ok$" }] };
    const { survey, events, matrix } = createUnderRowSingle(1, detail);
    const iv = await createInterview(survey);
    expect(events).toEqual([]);
    // The interview validates the input it writes, not the row, so the row stays closed.
    const res = await iv.answer("items[0].note", "bad");
    expect(res.errors).toHaveLength(1);
    expect(events).toEqual([]);
    // complete() runs the model's own validation, which opens the row to show the error.
    const done = await iv.complete();
    expect(done.completed).toBe(false);
    expect(events).toEqual(["0:true"]);
    expect(matrix.visibleRows[0].isDetailPanelShowing).toBe(true);
  });

  test("The depth ceiling: the grammar, the inventory, the document and the panels agree", async () => {
    // 22 dynamic containers deep, each with one entry and a "leaf" beside the next container: p<k>
    // sits at depth k, and the leaf inside it at depth k + 1. Dynamic matrices whose detail panel holds
    // the next one rather than dynamic panels: the model itself builds a chain of 22 nested dynamic
    // panels in time that grows several-fold per level (a single SurveyModel takes seconds at 10), while
    // the matrix chain builds in milliseconds - and its entries are addressed by the same grammar,
    // "p0[0].p1[0].leaf".
    const deepJson = (): any => {
      let template: Array<any> = [{ type: "text", name: "leaf" }];
      for (let level = 21; level >= 0; level--) {
        const container = { type: "matrixdynamic", name: "p" + level, rowCount: 1,
          columns: [{ name: "c", cellType: "text" }], detailPanelMode: "underRow", detailElements: template };
        template = [{ type: "text", name: "leaf" }, container];
      }
      return { elements: [template[1]] };
    };
    const iv = await createInterview(deepJson());
    const pathTo = (depth: number): string => {
      const segments: Array<string> = [];
      for (let level = 0; level < depth; level++) segments.push("p" + level + "[0]");
      return segments.join(".");
    };

    // The leaf at depth 20 exists: 21 segments, an item.
    const leaf20 = pathTo(MAX_NESTING_DEPTH) + ".leaf";
    expect(leaf20.split(".").length).toBe(MAX_NESTING_DEPTH + 1);
    expect((await iv.answer(leaf20, "deep")).errors).toEqual([]);
    // The leaf at depth 21 does not: no address, no item, and its text is not an address.
    // The interview created no panel at the ceiling; the test opens the one the leaf lives in.
    const deepLeaf = findDeepLeaf(iv.survey, 21);
    expect(getAddress(deepLeaf)).toBeUndefined();
    const bad = await iv.answer(pathTo(21) + ".leaf", "x");
    expect(bad.errors[0].code).toBe(InterviewErrorCodes.badAddress);
    expect(JSON.stringify(iv.describe())).not.toContain("p21");
    // A value below the ceiling, written past the interview, is in no progress, no answered map and
    // no change report: those are taken over the inputs above the ceiling only.
    deepLeaf.value = "below";
    const description = iv.describe();
    expect(description.progress.answered).toBe(1);
    expect(JSON.stringify(description)).not.toContain("below");
    expect(JSON.stringify(description)).not.toContain("p21");
    const changed = await iv.answer(leaf20, "deeper");
    expect(changed.becameVisible).toEqual([]);

    // The materialization pass stops at the same depth: panels down to depth 20 and none below.
    const matrices = new SurveyModel(deepJson());
    ensureDetailPanels(matrices);
    let matrix: any = matrices.getQuestionByName("p0");
    let created = 0;
    for (let level = 0; level <= 21 && !!matrix; level++) {
      const row = matrix.visibleRows[0];
      if (!row.detailPanel) break;
      created++;
      matrix = row.detailPanel.getQuestionByName("p" + (level + 1));
    }
    expect(created).toBe(MAX_NESTING_DEPTH);
  });
});

// Five entries and a pageSize of two, the required "dose" of every entry empty. "intro" comes first
// when introFirst is set, and is then the current question.
function pagedSurvey(type: string, introFirst: boolean): SurveyModel {
  const fields = [{ name: "name" }, { name: "dose", isRequired: true }];
  const container = type === "paneldynamic" ?
    { type: type, name: "meds", pageSize: 2, templateElements: fields.map(field => Object.assign({ type: "text" }, field)) } :
    { type: type, name: "meds", pageSize: 2, rowCount: 0, columns: fields.map(field => Object.assign({ cellType: "text" }, field)) };
  const intro = { type: "text", name: "intro" };
  const survey = new SurveyModel({ elements: introFirst ? [intro, container] : [container, intro] });
  survey.data = { meds: [1, 2, 3, 4, 5].map(i => ({ name: "n" + i })) };
  return survey;
}

class MyPanels extends QuestionPanelDynamicModel {
  public getType(): string { return "mypanels"; }
}

class MyRows extends QuestionMatrixDynamicModel {
  public getType(): string { return "myrows"; }
}

function registerType(name: string, parent: string, creator: (name: string) => any): void {
  Serializer.addClass(name, [], () => creator(""), parent);
  ElementFactory.Instance.registerElement(name, creator);
  customTypes.push(name);
}

function registerMyPanels(): void {
  registerType("mypanels", "paneldynamic", (name: string) => new MyPanels(name));
}

function registerMyRows(): void {
  registerType("myrows", "matrixdynamic", (name: string) => new MyRows(name));
}

function myPanelsJson(name: string, count: number): any {
  return { type: "mypanels", name: name, panelCount: count, templateElements: [{ type: "text", name: "a" }] };
}

function myRowsJson(name: string, count: number): any {
  return { type: "myrows", name: name, rowCount: count, columns: [{ name: "a", cellType: "text" }] };
}

// The type name is the only difference from the built-in containers: the interview knows a dynamic
// container by what it can do.
describe.each([
  ["a dynamic panel subclass", registerMyPanels, myPanelsJson],
  ["a dynamic matrix subclass", registerMyRows, myRowsJson],
])("%s under its own type name, Issue#11818", (_title: string, register: () => void,
  containerJson: (name: string, count: number) => any) => {
  test("zero entries: the summary step is reached, and add, answer and remove work", async () => {
    register();
    const iv = await createInterview({ elements: [containerJson("c", 0)] });
    expect((<any>iv.current()).name).toBe("c");
    expect((<any>iv.current()).summary).toBeDefined();
    expect((await iv.answer({ action: "add" })).errors).toEqual([]);
    expect((<any>iv.current()).name).toBe("c[0].a");
    await iv.answer("x");
    expect((<any>iv.current()).name).toBe("c");
    expect((<any>iv.current()).summary.entries.length).toBe(1);
    expect((await iv.answer({ action: "remove", index: 0 })).errors).toEqual([]);
    expect((<any>iv.current()).summary.entries).toBeUndefined();
  });

  test("entries present: answering them reaches the summary step, and done ends it", async () => {
    register();
    const iv = await createInterview({ elements: [containerJson("c", 2)] });
    await iv.answer("1");
    await iv.answer("2");
    expect((<any>iv.current()).name).toBe("c");
    expect((<any>iv.current()).summary.entries.length).toBe(2);
    await iv.answer({ action: "done" });
    expect(iv.current()).toBeNull();
  });

  test("inside a template: the nested container has a summary step", async () => {
    register();
    const iv = await createInterview({ elements: [{
      type: "paneldynamic", name: "o", panelCount: 1, templateElements: [containerJson("m", 0)],
    }] });
    expect((<any>iv.current()).name).toBe("o[0].m");
    expect((<any>iv.current()).summary).toBeDefined();
    await iv.answer({ action: "add" });
    expect((<any>iv.current()).name).toBe("o[0].m[0].a");
  });
});

test("a summary remove counts over the visible rows: rowsVisibleIf hides a row in front of it, Issue#11818", async () => {
  const iv = await createInterview({ elements: [{
    type: "matrixdynamic", name: "rows", rowCount: 0, rowsVisibleIf: "{row.a} != 'hide'",
    columns: [{ name: "a", cellType: "text" }],
    defaultValue: [{ a: "hide" }, { a: "two" }, { a: "three" }],
  }] });
  expect((await iv.answer("rows", { action: "remove", index: 0 })).errors).toEqual([]);
  expect(iv.survey.data.rows).toEqual([{ a: "hide" }, { a: "three" }]);
});

// The leaf in the detail panel of the only row of p<depth - 1>, walked down through the live rows. A
// panel nothing created yet - the one at the ceiling - is opened on the way.
function findDeepLeaf(survey: SurveyModel, depth: number): any {
  const panelOf = (matrix: any): any => {
    const row = matrix.visibleRows[0];
    if (!row.detailPanel) row.showDetailPanel();
    return row.detailPanel;
  };
  let container: any = survey.getQuestionByName("p0");
  for (let level = 1; level < depth; level++) {
    container = panelOf(container).getQuestionByName("p" + level);
  }
  return panelOf(container).getQuestionByName("leaf");
}
