import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { FunctionFactory } from "../../src/functionsfactory";
import { IContainer, ContainerName, containerNames, recordNames, fixedNames, titles, prefixes, createContainer, clearContainers, blurText, plain,
  keepEmptyOn } from "./container-kit";

// What each container stores when a value empties: the respondent's clear, a clear from code and a clear of a hidden
// question. Every expectation is the container's own value (survey.data for the survey); undefined: the value is gone.

const all: Array<ContainerName> = containerNames.concat(fixedNames);
type Expectations = { [name in ContainerName]?: any };
// The survey's own value leaves out the question outside the container that hides one inside it.
const check = (container: IContainer, expected: any, message?: string): void => {
  const val = plain(container.stored());
  if (container.name === "survey" && !!val) delete val.flag;
  expect(val, message).toStrictEqual(expected);
};
const forEachContainer = (names: Array<ContainerName>, expected: Expectations, title: string, run: (name: ContainerName) => IContainer): void => {
  names.forEach(name => {
    test(titles[name] + ": " + title, () => {
      const container = run(name);
      check(container, expected[name]);
      // The whole data: a value that goes takes its owner's key with it (the composite's cq, a matrixdropdown's m).
      expect(plain(container.survey.data), "survey.data").toStrictEqual(expected[name] === undefined ? {} : container.wrap(expected[name]));
    });
  });
};

describe("container empty values: a text the respondent clears to \"\"", () => {
  afterEach(() => { clearContainers(); });
  const inner = [{ type: "text", name: "t" }, { type: "text", name: "u" }];
  const run = (name: ContainerName, options: any, onlyKey: boolean): IContainer => {
    const container = createContainer(name, inner, { surveyOptions: options });
    if (!onlyKey) blurText(container.q("u"), "keep");
    blurText(container.q("t"), "x");
    blurText(container.q("t"), "");
    return container;
  };
  // keepEmptyValues off: every container removes the key.
  const offNextToValue: Expectations = { survey: { u: "keep" }, dynamicPanel: { u: "keep" }, matrixCell: { u: "keep" }, matrixDetail: { u: "keep" },
    composite: { u: "keep" }, fixedCell: { u: "keep" }, fixedDetail: { u: "keep" } };
  forEachContainer(all, offNextToValue, "keepEmptyValues off, next to another value: the key is removed", name => run(name, undefined, false));
  // The last key: a record stays as {}, the composite's and a matrixdropdown row's value go.
  const offOnlyKey: Expectations = { survey: {}, dynamicPanel: {}, matrixCell: {}, matrixDetail: {},
    composite: undefined, fixedCell: undefined, fixedDetail: undefined };
  forEachContainer(all, offOnlyKey, "keepEmptyValues off, the only key: the key is removed", name => run(name, undefined, true));
  // keepEmptyValues on: every container keeps "".
  const onNextToValue: Expectations = { survey: { u: "keep", t: "" }, dynamicPanel: { u: "keep", t: "" }, matrixCell: { u: "keep", t: "" },
    matrixDetail: { u: "keep", t: "" }, composite: { u: "keep", t: "" }, fixedCell: { u: "keep", t: "" }, fixedDetail: { u: "keep", t: "" } };
  forEachContainer(all, onNextToValue, "keepEmptyValues on, next to another value: every container keeps \"\"",
    name => run(name, keepEmptyOn, false));
  const onOnlyKey: Expectations = { survey: { t: "" }, dynamicPanel: { t: "" }, matrixCell: { t: "" }, matrixDetail: { t: "" },
    composite: { t: "" }, fixedCell: { t: "" }, fixedDetail: { t: "" } };
  forEachContainer(all, onOnlyKey, "keepEmptyValues on, the only key: every container keeps \"\"",
    name => run(name, keepEmptyOn, true));
});

describe("container empty values: a kept empty value with keepEmptyValues on", () => {
  afterEach(() => { clearContainers(); });
  const inner = [{ type: "text", name: "t" }, { type: "text", name: "u" }, { type: "text", name: "v" }];
  const keptThenWritten: Expectations = { survey: { u: "keep", t: "", v: "y" }, dynamicPanel: { u: "keep", t: "", v: "y" },
    matrixCell: { u: "keep", t: "", v: "y" }, matrixDetail: { u: "keep", t: "", v: "y" }, fixedCell: { u: "keep", t: "", v: "y" },
    fixedDetail: { u: "keep", t: "", v: "y" }, composite: { u: "keep", t: "", v: "y" } };
  forEachContainer(all, keptThenWritten, "a kept \"\", then another question of the container written: the key stays", name => {
    const container = createContainer(name, inner, { surveyOptions: keepEmptyOn });
    blurText(container.q("u"), "keep");
    blurText(container.q("t"), "x");
    blurText(container.q("t"), "");
    blurText(container.q("v"), "y");
    return container;
  });
  const keptThenCleared: Expectations = { survey: { u: "keep" }, dynamicPanel: { u: "keep" }, matrixCell: { u: "keep" }, matrixDetail: { u: "keep" },
    fixedCell: { u: "keep" }, fixedDetail: { u: "keep" }, composite: { u: "keep" } };
  forEachContainer(all, keptThenCleared, "a kept \"\", then clearValue(): the key goes", name => {
    const container = createContainer(name, inner, { surveyOptions: keepEmptyOn });
    blurText(container.q("u"), "keep");
    blurText(container.q("t"), "x");
    blurText(container.q("t"), "");
    container.q("t").clearValue();
    return container;
  });
  const selects = [{ type: "dropdown", name: "d", choices: ["a", "b"] }, { type: "checkbox", name: "c", choices: ["a", "b"] }];
  const selectsCleared: Expectations = { survey: { d: null, c: [] }, dynamicPanel: { d: null, c: [] }, matrixCell: { d: null, c: [] },
    matrixDetail: { d: null, c: [] }, fixedCell: { d: null, c: [] }, fixedDetail: { d: null, c: [] }, composite: { d: null, c: [] } };
  forEachContainer(all, selectsCleared, "a dropdown and a checkbox cleared by the respondent: null and [] are kept", name => {
    const container = createContainer(name, selects, { surveyOptions: keepEmptyOn });
    container.q("d").value = "a";
    container.q("c").value = ["a"];
    container.q("d").clearValueFromUI();
    container.q("c").clearValueFromUI();
    return container;
  });
  // The survey deletes an emptied comment whatever the setting (setComment).
  const commentCleared: Expectations = { survey: { u: "keep", d: "a" }, dynamicPanel: { u: "keep", d: "a" }, matrixCell: { u: "keep", d: "a" },
    matrixDetail: { u: "keep", d: "a" }, composite: { u: "keep", d: "a" }, fixedCell: { u: "keep", d: "a" }, fixedDetail: { u: "keep", d: "a" } };
  forEachContainer(all, commentCleared, "a comment cleared: the comment key goes", name => {
    const container = createContainer(name, [{ type: "dropdown", name: "d", choices: ["a"], showCommentArea: true }, { type: "text", name: "u" }],
      { surveyOptions: keepEmptyOn });
    container.q("u").value = "keep";
    container.q("d").value = "a";
    container.q("d").comment = "note";
    container.q("d").comment = "";
    return container;
  });
  /* A kept "" is the last value left when a system clear removes another key. A matrixdropdown's value { r1: { t: "" } }
     and a composite's { t: "" } are empty values by the survey's rule (an object of empty values) and their owner
     writes them inside the clear, so the survey removes them; the other containers keep t: "". */
  const keptLeft: Expectations = { survey: { t: "" }, dynamicPanel: { t: "" }, matrixCell: { t: "" }, matrixDetail: { t: "" },
    fixedCell: undefined, fixedDetail: undefined, composite: undefined };
  forEachContainer(all, keptLeft, "a kept \"\", then another question cleared by clearValue()", name => {
    const container = createContainer(name, inner, { surveyOptions: keepEmptyOn });
    blurText(container.q("t"), "x");
    blurText(container.q("t"), "");
    blurText(container.q("u"), "y");
    container.q("u").clearValue();
    return container;
  });
  const records: Array<ContainerName> = ["dynamicPanel", "matrixCell", "matrixDetail", "fixedCell", "fixedDetail"];
  const loaded: Expectations = { dynamicPanel: { t: "", u: "keep" }, matrixCell: { t: "", u: "keep" }, matrixDetail: { t: "", u: "keep" },
    fixedCell: { t: "", u: "keep" }, fixedDetail: { t: "", u: "keep" } };
  [{ text: "on", options: keepEmptyOn }, { text: "off", options: undefined }].forEach(setting => {
    forEachContainer(records, loaded, "loaded data with {t: \"\"} in a record, once the rows or panels are built, keepEmptyValues " +
      setting.text + ": kept", name => {
      const container = createContainer(name, inner, { surveyOptions: setting.options });
      container.survey.data = container.wrap({ t: "", u: "keep" });
      expect(container.q("t").isEmpty(), "t is built").toBe(true);
      return container;
    });
  });
});

describe("container empty values: a whitespace-only answer is a value", () => {
  afterEach(() => { clearContainers(); });
  const spaces: Expectations = { survey: { t: "  " }, dynamicPanel: { t: "  " }, matrixCell: { t: "  " }, matrixDetail: { t: "  " },
    composite: { t: "  " }, fixedCell: { t: "  " }, fixedDetail: { t: "  " } };
  [{ text: "on", options: keepEmptyOn }, { text: "off", options: undefined }].forEach(setting => {
    forEachContainer(all, spaces, "keepEmptyValues " + setting.text + ": \"  \" typed into an empty text is stored", name => {
      const container = createContainer(name, [{ type: "text", name: "t" }], { surveyOptions: setting.options });
      blurText(container.q("t"), "  ");
      return container;
    });
  });
});

describe("container empty values: a system clear with keepEmptyValues on removes the key", () => {
  afterEach(() => { clearContainers(); });
  const nextToValue: Expectations = { survey: { u: "keep" }, dynamicPanel: { u: "keep" }, matrixCell: { u: "keep" }, matrixDetail: { u: "keep" },
    composite: { u: "keep" }, fixedCell: { u: "keep" }, fixedDetail: { u: "keep" } };
  forEachContainer(all, nextToValue, "clearValue() from code", name => {
    const container = createContainer(name, [{ type: "text", name: "t" }, { type: "text", name: "u" }], { surveyOptions: keepEmptyOn });
    container.q("u").value = "keep";
    container.q("t").value = "x";
    container.q("t").clearValue();
    return container;
  });
  const onlyKey: Expectations = { survey: {}, dynamicPanel: {}, matrixCell: {}, matrixDetail: {},
    composite: undefined, fixedCell: undefined, fixedDetail: undefined };
  forEachContainer(all, onlyKey, "clearValue() from code, the only key", name => {
    const container = createContainer(name, [{ type: "text", name: "t" }], { surveyOptions: keepEmptyOn });
    container.q("t").value = "x";
    container.q("t").clearValue();
    return container;
  });
  const hidden: Expectations = { survey: { a: "hide" }, dynamicPanel: { a: "hide" }, matrixCell: { a: "hide" }, matrixDetail: { a: "hide" },
    composite: { a: "hide" }, fixedCell: { a: "hide" }, fixedDetail: { a: "hide" } };
  forEachContainer(all, hidden, "a question hidden under clearInvisibleValues \"onHidden\"", name => {
    const container = createContainer(name, [{ type: "text", name: "a" }, { type: "text", name: "b", visibleIf: "{" + prefixes[name] + "a} != 'hide'" }],
      { surveyOptions: keepEmptyOn, survey: { clearInvisibleValues: "onHidden" } });
    container.q("b").value = "x";
    container.q("a").value = "hide";
    expect(container.q("b").isVisible, "b is hidden").toBe(false);
    return container;
  });
});

describe("container empty values: a question hidden inside the container", () => {
  afterEach(() => { clearContainers(); });
  const kept = { a: "hide", b: "x" };
  const cleared = { a: "hide" };
  // before: right after the question hides; after: once the survey completes.
  interface IHiddenCase { before: any, after: any }
  const onHidden: IHiddenCase = { before: cleared, after: cleared };
  const onComplete: IHiddenCase = { before: kept, after: cleared };
  const cases: Array<{ mode: string, expected: { [name in ContainerName]?: IHiddenCase } }> = [
    { mode: "onHidden", expected: { survey: onHidden, dynamicPanel: onHidden, matrixCell: onHidden, matrixDetail: onHidden,
      composite: onHidden, fixedCell: onHidden, fixedDetail: onHidden } },
    { mode: "onComplete", expected: { survey: onComplete, dynamicPanel: onComplete, matrixCell: onComplete, matrixDetail: onComplete,
      composite: onComplete, fixedCell: onComplete, fixedDetail: onComplete } }
  ];
  const hiders: Array<{ text: string, elements: (name: ContainerName) => Array<any>, outer?: Array<any>, hide: (container: IContainer) => void }> = [
    { text: "by its visibleIf on a value of the same container",
      elements: name => [{ type: "text", name: "a" }, { type: "text", name: "b", visibleIf: "{" + prefixes[name] + "a} != 'hide'" }],
      hide: container => { container.q("a").value = "hide"; } },
    { text: "by visible = false from code",
      elements: () => [{ type: "text", name: "a" }, { type: "text", name: "b" }],
      hide: container => { container.q("a").value = "hide"; container.q("b").visible = false; } },
    { text: "by its visibleIf on a question outside the container",
      elements: () => [{ type: "text", name: "a" }, { type: "text", name: "b", visibleIf: "{flag} != 1" }],
      outer: [{ type: "text", name: "flag" }],
      hide: container => { container.q("a").value = "hide"; container.survey.setValue("flag", 1); } }
  ];
  cases.forEach(item => {
    hiders.forEach(hider => {
      all.forEach(name => {
        test(titles[name] + ", clearInvisibleValues \"" + item.mode + "\": hidden " + hider.text, () => {
          const container = createContainer(name, hider.elements(name), { survey: { clearInvisibleValues: item.mode }, outer: hider.outer });
          container.q("b").value = "x";
          hider.hide(container);
          expect(container.q("b").isVisible, "b is hidden").toBe(false);
          check(container, item.expected[name].before, "when it hides");
          container.survey.doComplete();
          check(container, item.expected[name].after, "after complete");
        });
      });
    });
  });
  // A record whose object is never built is judged at complete.
  const unbuilt: Array<{ mode: string, panel: any, matrix: any }> = [
    { mode: "onHidden", panel: [cleared], matrix: [cleared] },
    { mode: "onComplete", panel: [cleared], matrix: [cleared] },
    { mode: "none", panel: [kept], matrix: [kept] }
  ];
  unbuilt.forEach(item => {
    test("a record without a built object, clearInvisibleValues \"" + item.mode + "\": the Dynamic Panel and the matrix at complete", () => {
      const panelSurvey = new SurveyModel({ clearInvisibleValues: item.mode, elements: [{ type: "paneldynamic", name: "pd",
        templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b", visibleIf: "{panel.a} != 'hide'" }] }] });
      panelSurvey.data = { pd: [kept] };
      panelSurvey.doComplete();
      expect(plain(panelSurvey.data.pd), "the Dynamic Panel").toStrictEqual(item.panel);
      const matrixSurvey = new SurveyModel({ clearInvisibleValues: item.mode, elements: [{ type: "matrixdynamic", name: "m",
        columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", visibleIf: "{row.a} != 'hide'" }] }] });
      matrixSurvey.data = { m: [kept] };
      matrixSurvey.doComplete();
      expect(plain(matrixSurvey.data.m), "the matrix").toStrictEqual(item.matrix);
    });
  });
  recordNames.concat(fixedNames).forEach(name => {
    test(titles[name] + ": a question's own clearIfInvisible \"none\" keeps its answer at complete", () => {
      const container = createContainer(name, [{ type: "text", name: "a" },
        { type: "text", name: "b", visibleIf: "{" + prefixes[name] + "a} != 'hide'", clearIfInvisible: "none" }], { survey: { clearInvisibleValues: "onComplete" } });
      container.q("b").value = "x";
      container.q("a").value = "hide";
      container.survey.doComplete();
      check(container, kept);
    });
  });
});

describe("container empty values: a whole record hidden by its owner", () => {
  // Every records type drops a record its owner hides: when it hides under onHidden, at complete under onComplete.
  interface IRecordHideCase { text: string, json: any, data: any, flag: any, hidden: any, read: (survey: SurveyModel) => void }
  const records: Array<IRecordHideCase> = [
    { text: "a matrixdynamic row hidden by rowsVisibleIf",
      json: { type: "matrixdynamic", name: "m", rowCount: 2, rowsVisibleIf: "{row.a} != {flag}", columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] },
      data: [{ a: "1", b: "x" }, { a: "2", b: "y" }], flag: "1", hidden: [{ a: "2", b: "y" }],
      read: survey => { (<any>survey.getQuestionByName("m")).visibleRows; } },
    { text: "a matrixdynamic row hidden by rowsVisibleIf, the rows never built",
      json: { type: "matrixdynamic", name: "m", rowCount: 2, rowsVisibleIf: "{row.a} != {flag}", columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] },
      data: [{ a: "1", b: "x" }, { a: "2", b: "y" }], flag: "1", hidden: [{ a: "2", b: "y" }], read: () => {} },
    { text: "a matrixdropdown row hidden by rowsVisibleIf",
      json: { type: "matrixdropdown", name: "m", rows: ["r1", "r2"], rowsVisibleIf: "{item} != {flag}", columns: [{ name: "a", cellType: "text" }] },
      data: { r1: { a: "x" }, r2: { a: "y" } }, flag: "r1", hidden: { r2: { a: "y" } },
      read: survey => { (<any>survey.getQuestionByName("m")).visibleRows; } },
    { text: "a matrixdropdown row hidden by its own visibleIf",
      json: { type: "matrixdropdown", name: "m", rows: [{ value: "r1", visibleIf: "{flag} != 'r1'" }, "r2"], columns: [{ name: "a", cellType: "text" }] },
      data: { r1: { a: "x" }, r2: { a: "y" } }, flag: "r1", hidden: { r2: { a: "y" } },
      read: survey => { (<any>survey.getQuestionByName("m")).visibleRows; } },
    { text: "a Dynamic Panel panel hidden by templateVisibleIf",
      json: { type: "paneldynamic", name: "m", templateVisibleIf: "{panel.a} != {flag}", templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b" }] },
      data: [{ a: "1", b: "x" }, { a: "2", b: "y" }], flag: "1", hidden: [{ a: "2", b: "y" }],
      read: survey => { (<any>survey.getQuestionByName("m")).panels; } },
    // The Dynamic Panel builds its panels with the value: they hide at once.
    { text: "a Dynamic Panel panel hidden by templateVisibleIf, the panels never read",
      json: { type: "paneldynamic", name: "m", templateVisibleIf: "{panel.a} != {flag}", templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b" }] },
      data: [{ a: "1", b: "x" }, { a: "2", b: "y" }], flag: "1", hidden: [{ a: "2", b: "y" }], read: () => {} }
  ];
  // before: right after the record hides; after: once the survey completes.
  const modes: Array<{ mode: string, before: (item: IRecordHideCase) => any, after: (item: IRecordHideCase) => any }> = [
    { mode: "onHidden", before: item => item.hidden, after: item => item.hidden },
    { mode: "onComplete", before: item => item.data, after: item => item.hidden },
    { mode: "none", before: item => item.data, after: item => item.data }
  ];
  records.forEach(item => {
    modes.forEach(mode => {
      test(item.text + ", clearInvisibleValues \"" + mode.mode + "\"", () => {
        const survey = new SurveyModel({ clearInvisibleValues: mode.mode, elements: [{ type: "text", name: "flag" }, item.json] });
        survey.data = { m: item.data };
        item.read(survey);
        survey.setValue("flag", item.flag);
        // The rows never built are judged at complete only.
        const isBuilt = item.text.indexOf("never built") < 0;
        expect(plain(survey.data.m), "when it hides").toStrictEqual(isBuilt ? mode.before(item) : item.data);
        survey.doComplete();
        expect(plain(survey.data.m), "after complete").toStrictEqual(mode.after(item));
      });
    });
  });
});

describe("container empty values: a hidden record, one rule in every records type", () => {
  // Three records; b hides inside a record where a is "hide". The owner hides record i by {flag} = flag(i).
  interface IRecordsKind { text: string; json: (extra?: any) => any; wrap: (records: Array<any>) => any; flag: (i: number) => string;
    read: (question: any) => void; }
  const columns = (prefix: string): Array<any> => [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", visibleIf: "{" + prefix + "a} != 'hide'" }];
  const asArray = (records: Array<any>): any => records.filter(r => r !== undefined);
  const kinds: Array<IRecordsKind> = [
    { text: "a Dynamic Panel", flag: i => String(i + 1), wrap: asArray, read: q => { q.panels; },
      json: extra => Object.assign({ type: "paneldynamic", name: "m", templateVisibleIf: "{panel.a} != {flag}",
        templateElements: columns("panel.").map(c => ({ type: "text", name: c.name, visibleIf: c.visibleIf })) }, extra) },
    { text: "a matrixdynamic", flag: i => String(i + 1), wrap: asArray, read: q => { q.visibleRows; },
      json: extra => Object.assign({ type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.a} != {flag}", columns: columns("row.") }, extra) },
    { text: "a matrixdropdown", flag: i => "r" + (i + 1), read: q => { q.visibleRows; },
      wrap: records => { const res: any = {}; records.forEach((r, i) => { if (r !== undefined) res["r" + (i + 1)] = r; }); return res; },
      json: extra => Object.assign({ type: "matrixdropdown", name: "m", rows: ["r1", "r2", "r3"], rowsVisibleIf: "{item} != {flag}", columns: columns("row.") }, extra) }
  ];
  const r1 = { a: "1", b: "x" }, r2 = { a: "2", b: "y" }, r3 = { a: "3", b: "z" };
  const createSurvey = (kind: IRecordsKind, mode: string, elements: Array<any>, records: Array<any>): SurveyModel => {
    const survey = new SurveyModel({ clearInvisibleValues: mode, elements: [{ type: "text", name: "flag" }].concat(elements) });
    survey.data = { m: kind.wrap(records) };
    survey.getAllQuestions().forEach(q => { if (q.name !== "flag") kind.read(q); });
    return survey;
  };
  kinds.forEach(kind => {
    ["onHidden", "onComplete"].forEach(mode => {
      test(kind.text + ", clearInvisibleValues \"" + mode + "\": a hidden record whose value another question shares is kept", () => {
        const survey = createSurvey(kind, mode, [kind.json(), Object.assign(kind.json({ valueName: "m" }), { name: "m2", rowsVisibleIf: undefined, templateVisibleIf: undefined })], [r1, r2]);
        survey.setValue("flag", kind.flag(0));
        expect(plain(survey.data.m), "when it hides").toStrictEqual(kind.wrap([r1, r2]));
        survey.doComplete();
        expect(plain(survey.data.m), "after complete").toStrictEqual(kind.wrap([r1, r2]));
      });
      test(kind.text + " with clearIfInvisible \"none\", clearInvisibleValues \"" + mode + "\": the hidden record is kept, a question hidden in a visible record is cleared", () => {
        const hiding = { a: "hide", b: "y" };
        const survey = createSurvey(kind, mode, [kind.json({ clearIfInvisible: "none" })], [r1, hiding]);
        survey.setValue("flag", kind.flag(0));
        expect(plain(survey.data.m), "when it hides").toStrictEqual(kind.wrap([r1, hiding]));
        survey.doComplete();
        expect(plain(survey.data.m), "after complete").toStrictEqual(kind.wrap([r1, { a: "hide" }]));
      });
    });
    [{ mode: "onHidden", before: [r1, r2, undefined], after: [r1, r2, undefined] }, { mode: "onComplete", before: [r1, r2, r3], after: [r1, r2, undefined] },
      { mode: "none", before: [r1, r2, r3], after: [r1, r2, r3] }].forEach(item => {
      test(kind.text + " paged in memory, clearInvisibleValues \"" + item.mode + "\": a record hidden off the page is cleared as one on the page", () => {
        const survey = createSurvey(kind, item.mode, [kind.json({ pageSize: 1 })], [r1, r2, r3]);
        survey.setValue("flag", kind.flag(2));
        expect(plain(survey.data.m), "when it hides").toStrictEqual(kind.wrap(item.before));
        survey.doComplete();
        expect(plain(survey.data.m), "after complete").toStrictEqual(kind.wrap(item.after));
      });
    });
  });
  test("a Dynamic Panel, clearInvisibleValues \"onHidden\": panelCount drops by the hidden panel, which does not come back", () => {
    const survey = createSurvey(kinds[0], "onHidden", [kinds[0].json()], [r1, r2]);
    const panel = <any>survey.getQuestionByName("m");
    survey.setValue("flag", "1");
    expect(panel.panelCount, "the hidden panel goes").toBe(1);
    expect(plain(survey.data.m)).toStrictEqual([r2]);
    survey.setValue("flag", "x");
    expect(panel.panelCount, "the condition passes again").toBe(1);
    expect(plain(survey.data.m)).toStrictEqual([r2]);
  });
  [{ mode: "onHidden", value: undefined }, { mode: "onComplete", value: [{ a: "1" }] }].forEach(item => {
    test("a matrix with a value hidden before its rows are built builds no rows, clearInvisibleValues \"" + item.mode + "\"", () => {
      const survey = new SurveyModel({ clearInvisibleValues: item.mode, elements: [{ type: "text", name: "flag" },
        { type: "matrixdynamic", name: "m", rowCount: 0, visibleIf: "{flag} != 'hide'", columns: [{ name: "a", cellType: "text" }] }] });
      survey.data = { m: [{ a: "1" }] };
      survey.setValue("flag", "hide");
      expect((<any>survey.getQuestionByName("m")).generatedVisibleRows, "no rows").toBeFalsy();
      expect(plain(survey.data.m)).toStrictEqual(item.value);
    });
  });
  // A page never visited: the matrix builds its rows at complete, the Dynamic Panel does not build its panels (Andrew, 2026-12-14).
  ["onHidden", "onComplete"].forEach(mode => {
    test("a records question on a page never visited, clearInvisibleValues \"" + mode + "\": the matrix drops the hidden record, the Dynamic Panel keeps it", () => {
      const survey = new SurveyModel({ clearInvisibleValues: mode, pages: [{ elements: [{ type: "text", name: "flag" }] },
        { elements: [kinds[0].json(), Object.assign(kinds[1].json(), { name: "mx" })] }] });
      survey.data = { m: [r1, { a: "hide" }], mx: [r1, { a: "hide" }] };
      survey.setValue("flag", "hide");
      survey.doComplete();
      expect((<any>survey.getQuestionByName("m")).panelsCore.length, "no panels").toBe(0);
      expect(plain(survey.data.m), "the Dynamic Panel").toStrictEqual([r1, { a: "hide" }]);
      expect(plain(survey.data.mx), "the matrix").toStrictEqual([r1]);
    });
  });
  // The record hides by an edit of its own: the records after it stay shown and validated.
  [{ text: "a Dynamic Panel", json: { type: "paneldynamic", name: "m", templateVisibleIf: "{panel.a} != 'hide'",
    templateElements: [{ type: "text", name: "a" }, { type: "text", name: "b", isRequired: true }] },
  objects: (q: any): Array<any> => q.panels, shown: (q: any): Array<any> => q.panels.filter((p: any) => p.isVisible) },
  { text: "a matrixdynamic", json: { type: "matrixdynamic", name: "m", rowCount: 0, rowsVisibleIf: "{row.a} != 'hide'",
    columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", isRequired: true }] },
  objects: (q: any): Array<any> => q.visibleRows, shown: (q: any): Array<any> => q.visibleRows }].forEach(kind => {
    test(kind.text + ", clearInvisibleValues \"onHidden\": a record hidden by its own edit goes, the next one stays shown", () => {
      const survey = new SurveyModel({ clearInvisibleValues: "onHidden", elements: [kind.json] });
      survey.data = { m: [{ a: "1", b: "x" }, { a: "3", b: "z" }, { a: "4" }] };
      const q = <any>survey.getQuestionByName("m");
      kind.objects(q)[1].getQuestionByName("a").value = "hide";
      expect(plain(survey.data.m)).toStrictEqual([{ a: "1", b: "x" }, { a: "4" }]);
      expect(kind.shown(q).map((o: any) => o.getQuestionByName("a").value), "shown").toStrictEqual(["1", "4"]);
      expect(survey.tryComplete(), "the record left is validated").toBe(false);
    });
  });
  // Step 05's: the incorrect-values rule drops a hidden row's key, whatever clearInvisibleValues says.
  test("matrixdropdown.clearIncorrectValues drops a row rowsVisibleIf hides, clearInvisibleValues \"none\"", () => {
    const survey = createSurvey(kinds[2], "none", [kinds[2].json()], [r1, r2]);
    survey.setValue("flag", "r1");
    (<any>survey.getQuestionByName("m")).clearIncorrectValues();
    expect(plain(survey.data.m)).toStrictEqual({ r2: r2 });
  });
});

describe("container empty values: a matrix row that edits a survey element (Survey Creator)", () => {
  test("a cleared cell removes the property, it does not write \"\" into the element", () => {
    [undefined, keepEmptyOn].forEach(options => {
      const element = new SurveyModel({ elements: [{ type: "dropdown", name: "q1", choices: [{ value: "a", text: "A text" }, "b"] }] }).getQuestionByName("q1");
      const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "choices",
        columns: [{ cellType: "text", name: "value" }, { cellType: "text", name: "text" }] }] }, options);
      survey.editingObj = element;
      const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("choices");
      matrix.visibleRows[0].getQuestionByColumnName("text").value = "";
      expect(element.toJSON().choices, JSON.stringify(options)).toEqual(["a", "b"]);
    });
  });
});

describe("container empty values: what a handler writes while the records are cleaned at complete", () => {
  let factor = 0;
  beforeEach(() => { FunctionFactory.Instance.register("cleanupFactor", () => factor); });
  afterEach(() => { FunctionFactory.Instance.unregister("cleanupFactor"); });
  // The handler writes when the expression e changes: for a record off the page, that is in the object built to clean it.
  const inner = [{ type: "expression", name: "e", expression: "cleanupFactor()" }, { type: "checkbox", name: "b", choices: [{ value: 1, visibleIf: "1 = 1" }, 2], showCommentArea: true },
    { type: "dropdown", name: "d", choices: ["a"], choicesVisibleIf: "1 = 1" }];
  const complete = (name: ContainerName, pageSize: number, isKeepEmptyOn: boolean, write: (item: any, owner: any) => void): Array<any> => {
    factor = 1;
    const container = createContainer(name, inner, { owner: { pageSize: pageSize }, surveyOptions: isKeepEmptyOn ? keepEmptyOn : undefined });
    const survey = container.survey;
    const onChanging = (_: any, options: any): void => {
      if ((options.columnName || options.name) === "e") write(options.row || options.panel, container.owner);
    };
    survey.onMatrixCellValueChanging.add(onChanging);
    survey.onDynamicPanelValueChanging.add(onChanging);
    const key = name === "dynamicPanel" ? "pd" : "m";
    survey.data = { [key]: [1, 2, 3].map(() => ({ e: 100, b: [9], d: "a", "b-Comment": "note" })) };
    const owner = <any>container.owner;
    if (name === "dynamicPanel") owner.panels; else owner.visibleRows.forEach((row: any) => { if (row.hasPanel) row.showDetailPanel(); });
    factor = 2;
    survey.doComplete();
    return survey.data[key];
  };
  const completeEmptied = (name: ContainerName, pageSize: number, isKeepEmptyOn: boolean): Array<any> =>
    complete(name, pageSize, isKeepEmptyOn, item => { item.getQuestionByName("d").value = ""; })
      .map(record => ({ d: record.d, hasKey: "d" in record }));
  recordNames.forEach(name => {
    test(titles[name] + ": keepEmptyValues on, a record off the page keeps \"\" as a record on the page does", () => {
      const kept = [1, 2, 3].map(() => ({ d: "", hasKey: true }));
      expect(completeEmptied(name, 0, true), "#1: not paged").toStrictEqual(kept);
      expect(completeEmptied(name, 1, true), "#2: paged").toStrictEqual(kept);
    });
    test(titles[name] + ": keepEmptyValues off, the key is removed on the page and off it", () => {
      const removed = [1, 2, 3].map(() => ({ d: undefined, hasKey: false }));
      expect(completeEmptied(name, 0, false), "#1: not paged").toStrictEqual(removed);
      expect(completeEmptied(name, 1, false), "#2: paged").toStrictEqual(removed);
    });
    test(titles[name] + ": keepEmptyValues on, a comment cleared for a record off the page is removed", () => {
      const records = complete(name, 1, true, item => { item.getQuestionByName("b").comment = ""; });
      expect(records.map(record => "b-Comment" in record)).toStrictEqual([false, false, false]);
    });
  });
  test("a matrix row: a whole row written for a record off the page is merged into its record", () => {
    const written: Array<any> = [];
    complete("matrixCell", 1, false, (row, matrix) => {
      if (matrix.visibleRows.indexOf(row) > -1) return;
      matrix.updateItemValue(row, "", { b: [2] }, false);
      written.push(plain(matrix.getItemData(row)));
    });
    expect(written.length, "#1: the rows off the page").toBeGreaterThan(0);
    written.forEach(record => { expect(record, "#2").toStrictEqual({ b: [2], "b-Comment": "note" }); });
  });
});
