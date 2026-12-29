import { describe, expect, test, afterEach, vi } from "vitest";
import { SurveyModel } from "../../src/survey";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";
import { QuestionDropdownModel } from "../../src/question_dropdown";
import { ContainerName, IContainer, containerNames, fixedNames, recordNames, titles, createContainer, clearContainers, plain, keepEmptyOn } from "./container-kit";

// What each container keeps of a stored value through an inner write, and what its owner reads as its value.
// The survey's column is the reference: a value that differs from it is marked with "differs" in the tables.

const allNames = containerNames.concat(fixedNames);
type Expected = { [name in ContainerName]?: any };
// The survey's value for every container, then the containers that differ.
const table = (surveyValue: any, differs: Expected = {}): Expected => {
  const res: Expected = {};
  allNames.forEach(name => { res[name] = name in differs ? differs[name] : surveyValue; });
  return res;
};
const inner = [
  { type: "text", name: "t" },
  { type: "dropdown", name: "c", choices: ["a"], showCommentArea: true },
  { type: "dropdown", name: "k", valueName: "kv", choices: ["a"] }
];
// One test per container: run() returns what the test reads, compared with the container's row of the table.
const pinEach = (title: string, expected: Expected, run: (c: IContainer) => any): void => {
  allNames.forEach(name => {
    test(titles[name] + ": " + title, () => {
      const res = run(createContainer(name, inner));
      expect(plain(res)).toStrictEqual(expected[name]);
    });
  });
};
// Reading a question builds the record; a matrix detail panel opens.
const build = (c: IContainer): void => { c.q("t"); };

describe("a key no question owns, set from code, through an inner write", () => {
  afterEach(() => { clearContainers(); });
  pinEach("the stored value after a question's value changes", table({ t: "y", raw: 1, "c-Comment": "note" }), c => {
    build(c);
    c.setValue({ t: "x", raw: 1, "c-Comment": "note" });
    c.q("t").value = "y";
    return c.stored();
  });
  pinEach("the stored value after a question's value changes, the record built after the set", table({ t: "y", raw: 1, "c-Comment": "note" }), c => {
    c.setValue({ t: "x", raw: 1, "c-Comment": "note" });
    c.q("t").value = "y";
    return c.stored();
  });
  pinEach("the stored value after a question's comment changes", table({ c: "a", "c-Comment": "n2", raw: 1 }), c => {
    build(c);
    c.setValue({ c: "a", "c-Comment": "note", raw: 1 });
    c.q("c").comment = "n2";
    return c.stored();
  });
  pinEach("survey.data after the only answered question is cleared", table(undefined, {
    survey: { raw: { x: 1 } },
    dynamicPanel: { pd: [{ raw: { x: 1 } }] },
    matrixCell: { m: [{ raw: { x: 1 } }] },
    matrixDetail: { m: [{ raw: { x: 1 } }] },
    fixedCell: { m: { r1: { raw: { x: 1 } } } },
    fixedDetail: { m: { r1: { raw: { x: 1 } } } },
    composite: { cq: { raw: { x: 1 } } }
  }), c => {
    build(c);
    c.setValue({ raw: { x: 1 } });
    c.q("t").value = "y";
    expect(plain(c.stored()), "#1: the key stays next to the value").toStrictEqual({ raw: { x: 1 }, t: "y" });
    c.q("t").clearValue();
    return c.survey.data;
  });
});

describe("the container's value read through its owner (paneldynamic.value, row.value, composite.value)", () => {
  afterEach(() => { clearContainers(); });
  const value = { t: "x", raw: 1, "c-Comment": "note", kv: "a" };
  // Every container's value is the stored object: an unowned key and a comment without a value are there.
  pinEach("a value set into the built container", table(value), c => {
    build(c);
    c.setValue(value);
    expect(plain(c.stored()), "#1: the stored value").toStrictEqual(value);
    return c.ownerValue();
  });
  // A matrix detail key is in the row's value before its panel opens.
  pinEach("a value set before the container is built", table(value), c => {
    c.setValue(value);
    return c.ownerValue();
  });
  pinEach("a comment next to a value, set before the container is built, read once its questions are", table({ c: "a", "c-Comment": "note", raw: 1 }), c => {
    c.setValue({ c: "a", "c-Comment": "note", raw: 1 });
    c.q("c");
    return c.ownerValue();
  });
  pinEach("a comment typed without a value: the stored value", table({ t: "x", "c-Comment": "alone" }), c => {
    c.q("c").comment = "alone";
    c.q("t").value = "x";
    return c.stored();
  });
  pinEach("a comment typed without a value: the owner's value", table({ t: "x", "c-Comment": "alone" }), c => {
    c.q("c").comment = "alone";
    c.q("t").value = "x";
    return c.ownerValue();
  });
});

describe("a panel's getValue() is composed from its questions", () => {
  afterEach(() => { clearContainers(); });
  // The survey's page and a Dynamic Panel record's panel read the same way: an unowned key and a comment without
  // a value are in the stored value, not in getValue().
  (<Array<ContainerName>>["survey", "dynamicPanel"]).forEach(name => {
    test(titles[name] + ": the panel's getValue() against the stored value", () => {
      const c = createContainer(name, inner);
      build(c);
      c.setValue({ t: "x", raw: 1, kv: "a" });
      c.q("c").comment = "alone";
      expect(plain(c.stored()), "#1: the stored value").toStrictEqual({ t: "x", raw: 1, kv: "a", "c-Comment": "alone" });
      const panel = name === "survey" ? c.survey.pages[0] : (<any>c.owner).panels[0];
      expect(plain(panel.getValue()), "#2: getValue()").toStrictEqual({ t: "x", kv: "a" });
    });
  });
});

describe("a record's item reads the stored record", () => {
  afterEach(() => { clearContainers(); });
  const value = { t: "x", raw: 1, "c-Comment": "note" };
  recordNames.concat(fixedNames).forEach(name => {
    test(titles[name] + ": getAllValues(), getRecord() and getValue() hold every stored key", () => {
      const c = createContainer(name, inner);
      build(c);
      c.setValue(value);
      const item: any = name === "dynamicPanel" ? (<any>c.owner).panels[0].data : (<any>c.owner).visibleRows[0];
      expect(plain(item.getAllValues()), "#1").toStrictEqual(value);
      expect(plain(item.getRecord()), "#2").toStrictEqual(value);
      expect(item.getValue("raw"), "#3").toBe(1);
    });
  });
});

describe("the record a matrix write hands its events", () => {
  afterEach(() => { clearContainers(); });
  const matrices: Array<ContainerName> = ["matrixCell", "matrixDetail", "fixedCell", "fixedDetail"];
  const record = { t: "x", raw: 1, "c-Comment": "alone" };
  const written = { t: "y", raw: 1, "c-Comment": "alone" };
  // onMatrixCellValidate runs for a cell; a detail write validated on value changing validates the row's cells too.
  [{ text: "on value changed", survey: { checkErrorsMode: "onValueChanged" } }, { text: "on value changing", survey: { checkErrorsMode: "onValueChanging" } }].forEach(mode => {
    matrices.forEach(name => {
      test(titles[name] + ": rowValue holds a key no question owns and a lone comment, validated " + mode.text, () => {
        const c = createContainer(name, inner, { survey: mode.survey });
        build(c);
        c.setValue(record);
        const seen: any = {};
        c.survey.onMatrixCellValueChanging.add((_, o) => { seen.changing = plain(o.rowValue); });
        c.survey.onMatrixCellValueChanged.add((_, o) => { seen.changed = plain(o.rowValue); });
        c.survey.onMatrixCellValidate.add((_, o) => { seen.validate = plain(o.rowValue); });
        c.q("t").value = "y";
        const isValidated = name === "matrixCell" || name === "fixedCell" || mode.survey.checkErrorsMode === "onValueChanging";
        expect("validate" in seen, "#1: a cell is validated; a detail write only on value changing").toBe(isValidated);
        expect(seen, "#2").toStrictEqual(Object.assign({ changing: written, changed: written }, isValidated ? { validate: written } : {}));
        expect(plain(c.stored())).toStrictEqual(written);
      });
    });
  });
  // Validated on value changing, a comment is checked before it is stored: rowValue holds the new one.
  (<Array<ContainerName>>["matrixCell", "fixedCell"]).forEach(name => {
    test(titles[name] + ": onMatrixCellValidate of a comment write validated on value changing sees the new comment", () => {
      const c = createContainer(name, inner, { survey: { checkErrorsMode: "onValueChanging" } });
      build(c);
      c.setValue({ c: "a", "c-Comment": "old", raw: 1 });
      const seen: Array<any> = [];
      c.survey.onMatrixCellValidate.add((_, o) => { if (o.columnName === "c") seen.push(o.rowValue["c-Comment"]); });
      c.q("c").comment = "new";
      expect(seen[0], "#1: the first validation").toBe("new");
      expect(plain(c.stored()), "#2").toStrictEqual({ c: "a", "c-Comment": "new", raw: 1 });
    });
  });
  test(titles.dynamicPanel + ": getRecord() of onDynamicPanelValueChanging and onDynamicPanelValueChanged", () => {
    const c = createContainer("dynamicPanel", inner);
    build(c);
    c.setValue(record);
    const seen: any = {};
    c.survey.onDynamicPanelValueChanging.add((_, o) => { seen.changing = plain(o.getRecord()); });
    c.survey.onDynamicPanelValueChanged.add((_, o) => { seen.changed = plain(o.getRecord()); });
    c.q("t").value = "y";
    expect(seen).toStrictEqual({ changing: record, changed: written });
  });
});

describe("setRowValue and the row.value setter over a record with a key no question owns", () => {
  afterEach(() => { clearContainers(); });
  const matrices: Array<ContainerName> = ["matrixCell", "matrixDetail", "fixedCell", "fixedDetail"];
  const record = { t: "x", raw: 1, "c-Comment": "note" };
  // setRowValue replaces the keys of the row's questions and adds the given ones; a key no question owns stays.
  matrices.forEach(name => {
    test(titles[name] + ": setRowValue, the row built", () => {
      const c = createContainer(name, inner);
      build(c);
      c.setValue(record);
      (<any>c.owner).setRowValue(0, { t: "y", extra: 2 });
      expect(plain(c.stored())).toStrictEqual({ raw: 1, "c-Comment": "note", t: "y", extra: 2 });
    });
    // A record on another page has no row: setRowValue writes it by value (writeRecordWithoutItem).
    test(titles[name] + ": setRowValue, the record off the page", () => {
      const isFixed = name === "fixedCell" || name === "fixedDetail";
      const c = createContainer(name, inner, { owner: Object.assign({ pageSize: 1 }, isFixed ? { rows: ["r1", "r2"] } : { rowCount: 2 }) });
      c.survey.setValue("m", isFixed ? { r1: { t: "a" }, r2: record } : [{ t: "a" }, record]);
      build(c);
      const write = vi.spyOn(<any>c.owner, "writeRecordWithoutItem");
      (<any>c.owner).setRowValue(1, { t: "y", extra: 2 });
      expect(write, "#1: no row").toHaveBeenCalledTimes(1);
      const stored = isFixed ? c.survey.data.m.r2 : c.survey.data.m[1];
      expect(plain(stored), "#2").toStrictEqual({ raw: 1, "c-Comment": "note", t: "y", extra: 2 });
    });
    // The setter pushes the value into the row's questions; the record is not written.
    test(titles[name] + ": the row.value setter", () => {
      const c = createContainer(name, inner);
      build(c);
      c.setValue(record);
      const row = (<any>c.owner).visibleRows[0];
      row.value = { t: "y", extra: 2 };
      expect(plain(c.stored()), "#1: the record").toStrictEqual(record);
      expect(c.q("t").value, "#2: the question").toBe("y");
    });
  });
});

describe("a composite's converters that keep a key no question owns", () => {
  afterEach(() => { clearContainers(); });
  // The stored shape { s, other } is the content panel's { street, other }.
  const converters = {
    valueFromQuestion: (val: any): any => !val ? {} : { street: val.s, other: val.other },
    valueToQuestion: (val: any): any => {
      const res: any = {};
      if (!!val && val.street !== undefined) res.s = val.street;
      if (!!val && val.other !== undefined) res.other = val.other;
      return res;
    }
  };
  test("an inner write keeps the converted key", () => {
    ComponentCollection.Instance.add(Object.assign({ name: "pinconverted", elementsJSON: [{ type: "text", name: "street" }] }, converters));
    const survey = new SurveyModel({ elements: [{ type: "pinconverted", name: "cq" }] });
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    cq.value = { s: "a", other: 1 };
    const street = cq.contentPanel.getQuestionByName("street");
    expect(street.value, "#1: the question").toBe("a");
    street.value = "b";
    expect(plain(survey.data), "#2").toStrictEqual({ cq: { s: "b", other: 1 } });
    expect(plain(cq.value), "#3").toStrictEqual({ s: "b", other: 1 });
  });
  // Creator's coloralpha: "color/opacity" is stored, nothing without a color, so the panel alone holds an opacity set first.
  test("a converter that can't store part of the panel: an inner write takes the panel's answers", () => {
    ComponentCollection.Instance.add({ name: "pinlossy",
      elementsJSON: [{ type: "text", name: "color" }, { type: "text", inputType: "number", name: "opacity", defaultValue: 100 }],
      valueToQuestion: (val: any): any => !!val && !!val.color ? val.color + "/" + val.opacity : undefined,
      valueFromQuestion: (val: any): any => typeof val === "string" ? { color: val.split("/")[0], opacity: +val.split("/")[1] } : { color: "", opacity: 100 } });
    const survey = new SurveyModel({ elements: [{ type: "pinlossy", name: "cq" }] });
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    cq.contentPanel.getQuestionByName("opacity").value = 50;
    expect(survey.data, "#1: nothing to store").toStrictEqual({});
    cq.contentPanel.getQuestionByName("color").value = "#f00";
    expect(survey.data, "#2").toStrictEqual({ cq: "#f00/50" });
    survey.data = { cq: "#0f0/30" };
    cq.contentPanel.getQuestionByName("color").value = "#00f";
    expect(survey.data, "#3").toStrictEqual({ cq: "#00f/30" });
  });
  test("a comment goes through the converters", () => {
    const rename = (val: any, from: string, to: string): any => {
      const res: any = {};
      Object.keys(val || {}).forEach(key => { res[to + key.substring(from.length)] = val[key]; });
      return res;
    };
    ComponentCollection.Instance.add({ name: "pinrenamed",
      elementsJSON: [{ type: "dropdown", name: "street", choices: ["a"], showOtherItem: true }, { type: "text", name: "zip" }],
      valueToQuestion: (val: any): any => rename(val, "", "x_"), valueFromQuestion: (val: any): any => rename(val, "x_", "") });
    const survey = new SurveyModel({ elements: [{ type: "pinrenamed", name: "cq" }] });
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    const street = cq.contentPanel.getQuestionByName("street");
    street.value = "other";
    street.comment = "my street";
    cq.contentPanel.getQuestionByName("zip").value = "1";
    expect(plain(survey.data), "#1").toStrictEqual({ cq: { x_street: "other", "x_street-Comment": "my street", x_zip: "1" } });
    expect(street.comment, "#2").toBe("my street");
  });
  test("the composite's onValueChanged callback reads the new value", () => {
    const values: Array<any> = [];
    ComponentCollection.Instance.add({ name: "pincallback", elementsJSON: [{ type: "text", name: "first" }, { type: "text", name: "last" }],
      onValueChanged: (question: any): void => { values.push(plain(question.value)); } });
    const survey = new SurveyModel({ elements: [{ type: "pincallback", name: "cq" }] });
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    cq.contentPanel.getQuestionByName("first").value = "John";
    cq.contentPanel.getQuestionByName("last").value = "Doe";
    expect(values).toStrictEqual([{ first: "John" }, { first: "John", last: "Doe" }]);
  });
});
describe("one key written into a composite's value", () => {
  afterEach(() => { ComponentCollection.Instance.clear(); });
  const create = (): { survey: SurveyModel, cq: QuestionCompositeModel, q: (name: string) => any } => {
    ComponentCollection.Instance.add({
      name: "onekey",
      elementsJSON: [{ type: "text", name: "t" }, { type: "checkbox", name: "c", choices: [1, 2, 3] }]
    });
    const survey = new SurveyModel({ elements: [{ type: "onekey", name: "cq" }] });
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    return { survey, cq, q: name => cq.contentPanel.getQuestionByName(name) };
  };
  test("the value holds the inner question's own array: edited in place, it is stored by the next write", () => {
    const { survey, cq, q } = create();
    q("c").value = [1];
    expect(cq.value.c, "#1").toBe(q("c").value);
    q("c").value.push(2);
    q("t").value = "after";
    expect(survey.data, "#2").toStrictEqual({ cq: { t: "after", c: [1, 2] } });
  });
  test("\"__proto__\" is not stored and doesn't change the value's prototype", () => {
    const { survey, cq, q } = create();
    q("t").value = "a";
    cq.setValue("__proto__", { evil: 1 }, false);
    expect(cq.value.evil, "#1").toBeUndefined();
    expect(Object.keys(cq.value), "#2").toStrictEqual(["t"]);
    expect(survey.data, "#3").toStrictEqual({ cq: { t: "a" } });
  });
  test("\"__proto__\" doesn't change the prototype of an edited object", () => {
    ComponentCollection.Instance.add({ name: "editurl", elementsJSON: [{ type: "text", name: "url" }] });
    const edited = new QuestionDropdownModel("q1");
    const survey = new SurveyModel({ elements: [{ type: "editurl", name: "choicesByUrl" }] });
    survey.editingObj = edited;
    const cq = <QuestionCompositeModel>survey.getQuestionByName("choicesByUrl");
    cq.setValue("__proto__", { evil: 1 }, false);
    expect(edited.choicesByUrl.getType?.(), "#1").toBe("choicesByUrl");
    cq.contentPanel.getQuestionByName("url").value = "abc";
    expect(edited.choicesByUrl.url, "#2").toBe("abc");
  });
});

describe("a matrix row's one-field write and what the build leaves", () => {
  afterEach(() => { clearContainers(); });
  const matrices: Array<ContainerName> = ["matrixCell", "matrixDetail", "fixedCell", "fixedDetail"];
  // A kept "" goes when the field is written undefined, as survey.setValue removes it; the Dynamic Panel's item for comparison.
  (<Array<ContainerName>>["survey", "dynamicPanel"]).concat(matrices).forEach(name => {
    test(titles[name] + ": a kept \"\" removed by a direct setValue(name, undefined), keepEmptyValues on", () => {
      const c = createContainer(name, inner, { surveyOptions: keepEmptyOn });
      build(c);
      c.setValue({ t: "", raw: 1 });
      expect(plain(c.stored()), "#1: kept").toStrictEqual({ t: "", raw: 1 });
      const item: any = name === "survey" ? c.survey : name === "dynamicPanel" ? (<any>c.owner).panels[0].data : (<any>c.owner).visibleRows[0];
      item.setValue("t", undefined);
      expect(plain(c.stored()), "#2: removed").toStrictEqual({ raw: 1 });
    });
  });
  // A whitespace-only answer is a value: building the rows leaves the records as given.
  matrices.forEach(name => {
    test(titles[name] + ": whitespace-only answers stay as given after the rows are built", () => {
      const isFixed = name === "fixedCell" || name === "fixedDetail";
      const records = [{ t: "  " }, { t: "  ", kv: "a" }];
      const c = createContainer(name, inner, { owner: isFixed ? { rows: ["r1", "r2"] } : { rowCount: 2 },
        data: { m: isFixed ? { r1: records[0], r2: records[1] } : records } });
      (<any>c.owner).visibleRows.forEach((row: any) => { if (row.hasPanel) row.showDetailPanel(); });
      expect(plain(c.survey.data), "#1").toStrictEqual({ m: isFixed ? { r1: records[0], r2: records[1] } : records });
      expect((<any>c.owner).visibleRows[1].getQuestionByName("t").value, "#2: the question").toBe("  ");
    });
  });
});
describe("a record's write: what the owner stores", () => {
  afterEach(() => { clearContainers(); });
  const records = recordNames.concat(fixedNames);
  const itemOf = (c: IContainer): any => c.name === "dynamicPanel" ? (<any>c.owner).panels[0].data : (<any>c.owner).visibleRows[0];
  const storedOf = (c: IContainer): any => {
    const val = c.owner.value;
    return Array.isArray(val) ? val[0] : val.r1;
  };
  const checkbox = [{ type: "checkbox", name: "b", choices: [1, 2, 3] }];
  records.forEach(name => {
    test(titles[name] + ": an override of updateItemValue gets a copy of the question's array", () => {
      const c = createContainer(name, checkbox);
      const b = c.q("b");
      const owner = <any>c.owner;
      const updateItemValue = owner.updateItemValue;
      const values: Array<any> = [];
      owner.updateItemValue = function(item: any, key: string, val: any, isDeleting: boolean): void {
        values.push(val);
        updateItemValue.call(this, item, key, val, isDeleting);
      };
      b.value = [1];
      expect(values, "#1").toStrictEqual([[1]]);
      expect(values[0], "#2: not the question's own").not.toBe(b.value);
      expect(storedOf(c).b, "#3: the question's own is not stored").not.toBe(b.value);
    });
    test(titles[name] + ": an object an override of updateItemValue passes on is stored as given", () => {
      class Answer { constructor(public text: string) { } }
      const c = createContainer(name, inner);
      const t = c.q("t");
      const owner = <any>c.owner;
      const updateItemValue = owner.updateItemValue;
      const answer = new Answer("x");
      owner.updateItemValue = function(item: any, key: string, val: any, isDeleting: boolean): void {
        updateItemValue.call(this, item, key, answer, isDeleting);
      };
      t.value = "x";
      expect(storedOf(c).t).toBe(answer);
    });
    test(titles[name] + ": \"__proto__\" is not stored and does not replace the record's prototype", () => {
      const c = createContainer(name, inner);
      c.q("t").value = "x";
      itemOf(c).setValue("__proto__", { evil: 1 });
      const record = storedOf(c);
      expect(record.evil, "#1").toBeUndefined();
      expect(Object.getPrototypeOf(record), "#2").toBe(Object.prototype);
      expect(Object.keys(record), "#3").toStrictEqual(["t"]);
    });
  });
  records.forEach(name => {
    test(titles[name] + ": a comment equal to the answer is a change of the comment", () => {
      const c = createContainer(name, inner);
      const names: Array<string> = [];
      c.survey.onDynamicPanelValueChanging.add((_, options) => { names.push(options.name); });
      c.survey.onMatrixCellValueChanging.add((_, options) => { names.push(options.columnName); });
      c.q("c").value = "a";
      c.q("c").comment = "a";
      expect(names.length, "#1").toBe(2);
      expect(plain(storedOf(c)), "#2").toStrictEqual({ c: "a", "c-Comment": "a" });
    });
    test(titles[name] + ": a Changing handler that puts the stored value back stops the write", () => {
      const c = createContainer(name, inner);
      const t = c.q("t");
      t.value = "x";
      const restore = (_: any, options: any): void => { options.value = "x"; };
      c.survey.onDynamicPanelValueChanging.add(restore);
      c.survey.onMatrixCellValueChanging.add(restore);
      const write = vi.spyOn(<any>c.owner, "updateItemValue");
      t.value = "y";
      expect(write, "#1").not.toHaveBeenCalled();
      expect(t.value, "#2").toBe("x");
    });
  });
  fixedNames.forEach(name => {
    test(titles[name] + ": \"__proto__\" written into a row without a record raises no Changed event", () => {
      const c = createContainer(name, inner);
      let count = 0;
      c.survey.onMatrixCellValueChanged.add(() => { count++; });
      itemOf(c).setValue("__proto__", { evil: 1 });
      expect(count).toBe(0);
    });
  });
  (<Array<ContainerName>>["matrixCell", "matrixDetail", "fixedCell", "fixedDetail"]).forEach(name => {
    test(titles[name] + ": getRowValue() and getItemData() give copies of the record", () => {
      const c = createContainer(name, inner);
      c.q("t").value = "x";
      const owner = <any>c.owner;
      owner.getRowValue(0).t = "edited";
      owner.getItemData(itemOf(c)).t = "edited";
      expect(storedOf(c)).toStrictEqual({ t: "x" });
    });
    test(titles[name] + ": a handler that edits the array it validates on value changing does not edit the stored one", () => {
      const c = createContainer(name, checkbox, { survey: { checkErrorsMode: "onValueChanging" } });
      const b = c.q("b");
      let count = 0;
      const pushValue = (_: any, options: any): void => {
        if (options.name === "m" || !Array.isArray(options.value)) return;
        count++;
        options.value.push(3);
      };
      c.survey.onValidateQuestion.add(pushValue);
      c.survey.onMatrixCellValidate.add(pushValue);
      b.value = [1];
      expect(count, "#1: the handlers run").toBeGreaterThan(0);
      expect(storedOf(c), "#2").toStrictEqual({ b: [1] });
    });
  });
});
// A composite holding a records question: the records the inner question pads are no answer, as the survey's own
// records question with empty records is empty. cq.value stays the stored object.
describe("a composite's emptiness: each content question by its own rule", () => {
  afterEach(() => { clearContainers(); });
  const addCmp = (inner: any): void => { ComponentCollection.Instance.add({ name: "pinempty", elementsJSON: [{ type: "text", name: "a" }, inner] }); };
  const innerMatrix = { type: "matrixdynamic", name: "m", columns: [{ name: "c", cellType: "text" }] };
  const innerPanel = { type: "paneldynamic", name: "p", panelCount: 1, templateElements: [{ type: "text", name: "t" }] };
  const create = (inner: any): { survey: SurveyModel, cq: QuestionCompositeModel } => {
    addCmp(inner);
    const survey = new SurveyModel({ elements: [{ type: "pinempty", name: "cq", isRequired: true }] });
    return { survey: survey, cq: <QuestionCompositeModel>survey.getQuestionByName("cq") };
  };
  ([["an inner matrix", innerMatrix, { m: [{}, {}] }], ["an inner Dynamic Panel", innerPanel, { p: [{}] }]] as Array<[string, any, any]>).forEach(([title, inner, stored]) => {
    test(title + " with untouched records: empty, required fails, not counted as answered", () => {
      const { survey, cq } = create(inner);
      expect(plain(cq.value), "#1: the stored object").toStrictEqual(stored);
      expect(plain(survey.data), "#2").toStrictEqual({ cq: stored });
      expect(cq.isEmpty(), "#3").toBe(true);
      expect(cq.isAnswered, "#4").toBe(false);
      expect(survey.getProgressInfo().answeredQuestionCount, "#5").toBe(0);
      expect(survey.validate(), "#6: required").toBe(false);
      expect(cq.errors.map(e => e.getErrorType()), "#7").toEqual(["required"]);
    });
    test(title + ": typed into a, then cleared, is empty again", () => {
      const { survey, cq } = create(inner);
      const a = cq.contentPanel.getQuestionByName("a");
      a.value = "x";
      expect(cq.isEmpty(), "#1").toBe(false);
      expect(cq.isAnswered, "#2").toBe(true);
      a.value = undefined;
      expect(plain(cq.value), "#3").toStrictEqual(stored);
      expect(cq.isEmpty(), "#4").toBe(true);
      expect(cq.isAnswered, "#5").toBe(false);
      expect(survey.getProgressInfo().answeredQuestionCount, "#6").toBe(0);
    });
  });
  test("an answered inner matrix cell is an answer", () => {
    const { survey, cq } = create(innerMatrix);
    (<any>cq.contentPanel.getQuestionByName("m")).visibleRows[0].cells[0].question.value = "x";
    expect(cq.isEmpty(), "#1").toBe(false);
    expect(survey.getProgressInfo().answeredQuestionCount, "#2").toBe(1);
    expect(survey.validate(), "#3").toBe(true);
  });
  test("a key no question owns is an answer", () => {
    const { survey, cq } = create(innerMatrix);
    cq.value = { zz: 1 };
    expect(cq.isEmpty(), "#1").toBe(false);
    expect(survey.validate(), "#2").toBe(true);
  });
  test("a comment alone is no answer, as at the top level", () => {
    const { survey, cq } = create(innerMatrix);
    cq.contentPanel.getQuestionByName("a").comment = "hello";
    expect(plain(cq.value), "#1").toStrictEqual({ m: [{}, {}], "a-Comment": "hello" });
    expect(cq.isEmpty(), "#2").toBe(true);
    expect(survey.validate(), "#3").toBe(false);
  });
  // The matrix row's record holds the padded records of a detail matrix once its panel is shown: no answer.
  test("a required matrix whose detail matrix holds only its padded records is empty", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "md", isRequired: true, rowCount: 1, detailPanelMode: "underRow",
      columns: [{ name: "a", cellType: "text" }], detailElements: [innerMatrix] }] });
    const md = <any>survey.getQuestionByName("md");
    md.visibleRows[0].showDetailPanel();
    expect(plain(survey.data), "#1: the padded records are stored").toStrictEqual({ md: [{ m: [{}, {}] }] });
    expect(md.visibleRows[0].isEmpty, "#2: the row").toBe(true);
    expect(md.isEmpty(), "#3").toBe(true);
    expect(survey.validate(), "#4: required").toBe(false);
    md.visibleRows[0].detailPanel.getQuestionByName("m").visibleRows[0].cells[0].question.value = "x";
    expect(md.visibleRows[0].isEmpty, "#5: an answered inner cell").toBe(false);
    expect(survey.validate(), "#6").toBe(true);
  });
  // A Dynamic Panel record holding only an inner matrix's padded records is empty, as a matrix row holding them.
  test("a Dynamic Panel record with an inner matrix's padded records is empty, and required fails", () => {
    const survey = new SurveyModel({ elements: [{ type: "paneldynamic", name: "pd", isRequired: true, panelCount: 1, templateElements: [innerMatrix] }] });
    const pd = <any>survey.getQuestionByName("pd");
    expect(plain(survey.data), "#1").toStrictEqual({ pd: [{ m: [{}, {}] }] });
    expect(pd.isEmpty(), "#2").toBe(true);
    expect(survey.validate(), "#3").toBe(false);
  });
});
