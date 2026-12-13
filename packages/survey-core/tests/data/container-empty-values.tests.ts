import { afterEach, describe, expect, test } from "vitest";
import { SurveyModel } from "../../src/survey";
import { IContainer, ContainerName, containerNames, fixedNames, titles, prefixes, createContainer, clearContainers, blurText, plain,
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
  // keepEmptyValues on: only the survey keeps "".
  const onNextToValue: Expectations = { survey: { u: "keep", t: "" }, dynamicPanel: { u: "keep" }, matrixCell: { u: "keep" }, matrixDetail: { u: "keep" },
    composite: { u: "keep" }, fixedCell: { u: "keep" }, fixedDetail: { u: "keep" } };
  forEachContainer(all, onNextToValue, "keepEmptyValues on, next to another value: the survey keeps \"\", the others remove the key",
    name => run(name, keepEmptyOn, false));
  // The composite keeps an empty object, a matrixdropdown row goes.
  const onOnlyKey: Expectations = { survey: { t: "" }, dynamicPanel: {}, matrixCell: {}, matrixDetail: {},
    composite: {}, fixedCell: undefined, fixedDetail: undefined };
  forEachContainer(all, onOnlyKey, "keepEmptyValues on, the only key: the survey keeps \"\", the others remove the key",
    name => run(name, keepEmptyOn, true));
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
  // The matrix never clears a hidden cell or detail question at complete: it drops only the hidden rows.
  const matrixOnComplete: IHiddenCase = { before: kept, after: kept };
  const cases: Array<{ mode: string, expected: { [name in ContainerName]?: IHiddenCase } }> = [
    { mode: "onHidden", expected: { survey: onHidden, dynamicPanel: onHidden, matrixCell: onHidden, matrixDetail: onHidden,
      composite: onHidden, fixedCell: onHidden, fixedDetail: onHidden } },
    { mode: "onComplete", expected: { survey: onComplete, dynamicPanel: onComplete, matrixCell: matrixOnComplete, matrixDetail: matrixOnComplete,
      composite: onComplete, fixedCell: matrixOnComplete, fixedDetail: matrixOnComplete } }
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
  // A record whose object is never built: the Dynamic Panel judges the stored record at complete, the matrix does not.
  const unbuilt: Array<{ mode: string, panel: any, matrix: any }> = [
    { mode: "onHidden", panel: [cleared], matrix: [kept] },
    { mode: "onComplete", panel: [cleared], matrix: [kept] },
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
});

describe("container empty values: a whole record hidden by its owner", () => {
  // The matrix drops a hidden row's record; the Dynamic Panel keeps a hidden panel's record.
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
      data: [{ a: "1", b: "x" }, { a: "2", b: "y" }], flag: "1", hidden: [{ a: "1", b: "x" }, { a: "2", b: "y" }],
      read: survey => { (<any>survey.getQuestionByName("m")).panels; } }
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
