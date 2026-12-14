import { describe, expect, test, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";
import { ContainerName, IContainer, containerNames, fixedNames, recordNames, titles, createContainer, clearContainers, plain } from "./container-kit";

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
        const isCell = name === "matrixCell" || name === "fixedCell";
        expect("validate" in seen, "#1: a cell is validated").toBe(isCell || "validate" in seen);
        expect(seen, "#2").toStrictEqual(Object.assign({ changing: written, changed: written }, "validate" in seen ? { validate: written } : {}));
        expect(plain(c.stored())).toStrictEqual(written);
      });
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
    [{ text: "the row built", isBuilt: true }, { text: "the row not built", isBuilt: false }].forEach(mode => {
      test(titles[name] + ": setRowValue, " + mode.text, () => {
        const c = createContainer(name, inner);
        if (mode.isBuilt) build(c);
        c.setValue(record);
        (<any>c.owner).setRowValue(0, { t: "y", extra: 2 });
        expect(plain(c.stored())).toStrictEqual({ raw: 1, "c-Comment": "note", t: "y", extra: 2 });
      });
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
});
