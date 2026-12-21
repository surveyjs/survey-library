import { describe, test, expect, vi, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { IDynamicDataReadRequest } from "../../src/dynamic-data/dynamic-data-interfaces";

/* A panel that is selected for the first time - a tab, a carousel slide - renders outside a build: the values
   its nested dynamic panels write on that render go out as one write of the question, as a view build stores
   the panels it renders. One conditions pass instead of one per nested container. */

interface ITabOptions {
  mode?: "tab" | "carousel";
  pageSize?: number;
  count?: number;
  checkErrorsMode?: string;
}
function createSurvey(options: ITabOptions = {}): SurveyModel {
  const question: any = {
    type: "paneldynamic", name: "list", displayMode: options.mode || "tab",
    templateElements: [
      { type: "text", name: "t" },
      { type: "expression", name: "e", expression: "{panel.t} + '!'" },
      { type: "matrixdynamic", name: "m", rowCount: 2, columns: [
        { name: "a", cellType: "text", defaultValue: 1 },
        { name: "x", cellType: "expression", expression: "{row.a} + 1" }] },
      { type: "paneldynamic", name: "inner", panelCount: 1, templateElements: [{ type: "text", name: "b", defaultValue: 2 }] },
      { type: "paneldynamic", name: "inner2", panelCount: 1, templateElements: [{ type: "text", name: "c" }] }
    ]
  };
  if (options.pageSize) question.pageSize = options.pageSize;
  const json: any = { pages: [
    { name: "start", elements: [{ type: "text", name: "first" }] },
    { name: "records", elements: [question] }
  ] };
  if (options.checkErrorsMode) json.checkErrorsMode = options.checkErrorsMode;
  const survey = new SurveyModel(json);
  const records: Array<any> = [];
  for (let i = 0; i < (options.count || 3); i++) records.push({ t: "r" + i });
  survey.data = { list: records };
  return survey;
}
function getList(survey: SurveyModel): QuestionPanelDynamicModel {
  return <QuestionPanelDynamicModel>survey.getQuestionByName("list");
}
function enterPage(survey: SurveyModel): QuestionPanelDynamicModel {
  survey.currentPage = survey.getPageByName("records");
  const q = getList(survey);
  q.renderedPanels;
  return q;
}
function countPasses(survey: SurveyModel, func: () => void): number {
  const spy = vi.spyOn(<any>survey, "runConditionsCore");
  try {
    func();
    return spy.mock.calls.length;
  } finally {
    spy.mockRestore();
  }
}
function select(q: QuestionPanelDynamicModel, visibleIndex: number): void {
  q.currentPanel = q.visiblePanels[visibleIndex];
  q.renderedPanels;
}
function findRecord(survey: SurveyModel, t: string): any {
  return survey.data.list.filter((r: any) => r.t === t)[0];
}
// What a rendered record holds; the nested containers' first render wrote inner and inner2.
const renderedRecord = (t: string): any => ({ t, e: t + "!", m: [{ a: 1, x: 2 }, { a: 1, x: 2 }], inner: [{ b: 2 }], inner2: [{}] });

describe("a tab's first render writes its nested values in one write", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("the first selection of a tab runs one conditions pass and stores the nested values", () => {
    const survey = createSurvey();
    const q = enterPage(survey);
    expect(findRecord(survey, "r1").inner, "a tab that was not rendered holds no nested panels").toBeUndefined();
    expect(countPasses(survey, () => select(q, 1)), "one pass, not one per nested dynamic panel").toBe(1);
    expect(findRecord(survey, "r1"), "the nested defaults apply on the first render").toEqual(renderedRecord("r1"));
    expect(findRecord(survey, "r2").inner, "the third tab is not rendered").toBeUndefined();
  });

  test("revisiting a rendered tab runs no pass", () => {
    const survey = createSurvey();
    const q = enterPage(survey);
    select(q, 1);
    select(q, 0);
    const before = JSON.stringify(survey.data);
    expect(countPasses(survey, () => select(q, 1))).toBe(0);
    expect(JSON.stringify(survey.data)).toBe(before);
  });

  test("paged: a tab on the same page and a selection that moves the page run one pass each", () => {
    const survey = createSurvey({ pageSize: 2, count: 4 });
    const q = enterPage(survey);
    expect(countPasses(survey, () => select(q, 1)), "the second tab of page 1").toBe(1);
    expect(findRecord(survey, "r1")).toEqual(renderedRecord("r1"));
    expect(countPasses(survey, () => { q.goToNextPanel(); q.renderedPanels; }), "Next moves to page 2").toBe(1);
    expect(q.currentPanel.getQuestionByName("t").value).toBe("r2");
    expect(findRecord(survey, "r2")).toEqual(renderedRecord("r2"));
    expect(countPasses(survey, () => { q.goToNextPanel(); q.renderedPanels; }), "the second tab of page 2").toBe(1);
    expect(findRecord(survey, "r3")).toEqual(renderedRecord("r3"));
  });

  test("carousel: the navigation buttons and currentIndex render a panel in one pass", () => {
    const survey = createSurvey({ mode: "carousel" });
    const q = enterPage(survey);
    expect(countPasses(survey, () => { q.goToNextPanel(); q.renderedPanels; })).toBe(1);
    expect(findRecord(survey, "r1")).toEqual(renderedRecord("r1"));
    expect(countPasses(survey, () => { q.currentIndex = 2; q.renderedPanels; })).toBe(1);
    expect(findRecord(survey, "r2")).toEqual(renderedRecord("r2"));
  });

  test("a tab that a hidden one hands the selection to renders in one write", () => {
    const survey = new SurveyModel({ pages: [{ elements: [
      { type: "text", name: "limit" },
      { type: "paneldynamic", name: "list", displayMode: "tab", templateVisibleIf: "{panel.t} <> {limit}", templateElements: [
        { type: "text", name: "t" },
        { type: "paneldynamic", name: "inner", panelCount: 1, templateElements: [{ type: "text", name: "b", defaultValue: 2 }] },
        { type: "paneldynamic", name: "inner2", panelCount: 1, templateElements: [{ type: "text", name: "c" }] }
      ] }] }] });
    survey.data = { list: [{ t: "r0" }, { t: "r1" }] };
    const q = getList(survey);
    q.renderedPanels;
    expect(q.currentPanel.getQuestionByName("t").value).toBe("r0");
    expect(countPasses(survey, () => { survey.setValue("limit", "r0"); q.renderedPanels; }), "the pass and one re-run for the write").toBe(2);
    expect(q.currentPanel.getQuestionByName("t").value).toBe("r1");
    expect(survey.data.list[1]).toEqual({ t: "r1", inner: [{ b: 2 }], inner2: [{}] });
  });

  test("events: one value change for the render, before the current index change", () => {
    const survey = createSurvey();
    const q = enterPage(survey);
    const log: Array<string> = [];
    survey.onValueChanged.add((_, options) => log.push("valueChanged:" + options.name));
    survey.onDynamicPanelCurrentIndexChanged.add((_, options) => log.push("currentIndex:" + options.visiblePanelIndex));
    select(q, 1);
    // Before: valueChanged:list once per nested dynamic panel (inner, inner2), then currentIndex:1.
    expect(log).toEqual(["valueChanged:list", "currentIndex:1"]);
    select(q, 0);
    expect(log, "a rendered tab: the current index change only").toEqual(["valueChanged:list", "currentIndex:1", "currentIndex:0"]);
  });

  test("checkErrorsMode onValueChanged: a first render shows no errors", () => {
    const survey = createSurvey({ checkErrorsMode: "onValueChanged" });
    const q = enterPage(survey);
    select(q, 1);
    expect(q.errors.length).toBe(0);
    q.currentPanel.questions.forEach(question => expect(question.errors.length, question.name).toBe(0));
  });

  test("a survey with handlers the render runs renders a tab as before, and a handler's write is kept", () => {
    ["onQuestionCreated", "onDynamicPanelAdded", "onDynamicPanelValueChanged"].forEach((event: string) => {
      ["question", "survey"].forEach((kind: string) => {
        const survey = createSurvey();
        const q = enterPage(survey);
        let isArmed = false;
        (<any>survey)[event].add(() => {
          if (!isArmed) return;
          isArmed = false;
          const value = JSON.parse(JSON.stringify(q.value));
          value[2].t = "changed";
          if (kind === "question") q.value = value; else survey.setValue("list", value);
        });
        isArmed = true;
        const passes = countPasses(survey, () => select(q, 1));
        const name = event + ", " + kind;
        expect(isArmed, name + ": the handler ran during the render").toBe(false);
        expect(passes, name + ": one pass per write, as before").toBeGreaterThan(1);
        expect(survey.data.list[2].t, name).toBe("changed");
        expect(survey.data.list[1], name).toEqual(renderedRecord("r1"));
      });
    });
    const survey = createSurvey();
    const q = enterPage(survey);
    survey.onMatrixRowAdded.add(() => {});
    // The tab's nested matrix builds its rows on this render: the handler runs for each of them.
    expect(countPasses(survey, () => select(q, 1)), "onMatrixRowAdded").toBe(4);
  });

  test("a throw during the first render keeps what was written and leaves the question usable", () => {
    const survey = createSurvey();
    const q = enterPage(survey);
    const inner2 = q.visiblePanels[1].getQuestionByName("inner2");
    vi.spyOn(inner2, "onFirstRendering").mockImplementationOnce(() => { throw new Error("render"); });
    expect(() => select(q, 1)).toThrow("render");
    expect(findRecord(survey, "r1").inner, "the nested panel rendered before the throw is stored").toEqual([{ b: 2 }]);
    expect(countPasses(survey, () => select(q, 2)), "the next selection writes in one pass again").toBe(1);
    expect(findRecord(survey, "r2")).toEqual(renderedRecord("r2"));
    q.currentPanel.getQuestionByName("t").value = "edited";
    expect(survey.data.list[2].t).toBe("edited");
  });
  test("paged: an assignment from outside during the render is stored, and the selected record is announced once", () => {
    const survey = createSurvey({ pageSize: 2, count: 4 });
    const q = enterPage(survey);
    const log: Array<string> = [];
    survey.onValueChanged.add((_, options) => log.push("valueChanged:" + options.name));
    survey.onDynamicPanelCurrentIndexChanged.add((_, options) => log.push("currentIndex:" + options.visiblePanelIndex));
    const inner2 = q.visiblePanels[1].getQuestionByName("inner2");
    vi.spyOn(inner2, "onFirstRendering").mockImplementationOnce(() => {
      const value = JSON.parse(JSON.stringify(q.value));
      value[0].t = "changed";
      q.value = value;
    });
    select(q, 1);
    expect(survey.data.list[0].t).toBe("changed");
    expect(survey.data.list[1].inner, "the nested panel the render wrote").toEqual([{ b: 2 }]);
    expect(q.currentPanel.isDisposed).toBe(false);
    expect(q.currentPanel.getQuestionByName("t").value).toBe("r1");
    expect(q.currentIndex).toBe(1);
    // Before: the render's write and the assignment's. Now one write; the current index change once, after it.
    expect(log).toEqual(["valueChanged:list", "currentIndex:1"]);
  });

  test("a tab-mode dynamic panel inside a tab renders its own tab in its own one write", () => {
    const survey = new SurveyModel({ pages: [{ elements: [{
      type: "paneldynamic", name: "list", displayMode: "tab", templateElements: [
        { type: "text", name: "t" },
        { type: "paneldynamic", name: "tabs", displayMode: "tab", panelCount: 2, templateElements: [
          { type: "paneldynamic", name: "inner", panelCount: 1, templateElements: [{ type: "text", name: "b", defaultValue: 2 }] },
          { type: "paneldynamic", name: "inner2", panelCount: 1, templateElements: [{ type: "text", name: "c", defaultValue: 3 }] }
        ] }] }] }] });
    survey.data = { list: [{ t: "r0" }, { t: "r1" }] };
    const q = getList(survey);
    q.renderedPanels;
    const nested = { inner: [{ b: 2 }], inner2: [{ c: 3 }] };
    expect(survey.data.list[1].tabs, "the nested tabs of a record not shown are not built at the load").toBeUndefined();
    expect(countPasses(survey, () => select(q, 1)), "the outer tab: its nested tabs write on their first render, in one write").toBe(1);
    expect(survey.data.list[1].tabs).toEqual([nested, {}]);
    const tabs = <QuestionPanelDynamicModel>q.currentPanel.getQuestionByName("tabs");
    tabs.renderedPanels;
    expect(countPasses(survey, () => select(tabs, 1)), "the inner tab").toBe(1);
    expect(survey.data.list[1].tabs).toEqual([nested, nested]);
    expect(survey.data.list[0].tabs).toEqual([nested, {}]);
  });

  test("a remote source gets no update for the values a first render computes; they go with the next one", async () => {
    const records = [1, 2, 3].map(id => ({ id, t: "r" + id }));
    const updates: Array<string> = [];
    const source: any = {
      keyField: "id",
      read: (request: IDynamicDataReadRequest) => Promise.resolve({
        records: records.slice(request.skip, request.skip + request.take).map(r => ({ ...r })), total: records.length }),
      update: (key: any, record: any, fields: Array<string>) => { updates.push(key + ":" + fields.sort().join(",")); return Promise.resolve(); },
      capabilities: { paging: true }
    };
    const survey = new SurveyModel({ pages: [{ name: "start", elements: [{ type: "text", name: "first" }] }, { name: "records", elements: [{
      type: "paneldynamic", name: "list", displayMode: "tab", pageSize: 3, templateElements: [
        { type: "text", name: "t" },
        { type: "paneldynamic", name: "inner", panelCount: 1, templateElements: [{ type: "text", name: "b", defaultValue: 2 }] },
        { type: "paneldynamic", name: "inner2", panelCount: 1, templateElements: [{ type: "text", name: "c" }] }
      ] }] }] });
    const q = getList(survey);
    q.dataSource = source;
    const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
    enterPage(survey);
    await flush();
    q.renderedPanels;
    await flush();
    updates.splice(0, updates.length);
    select(q, 1);
    await flush();
    expect(q.currentPanel.getQuestionByName("inner").value, "the panel shows what it computes").toEqual([{ b: 2 }]);
    expect(updates, "before: one update per nested write (2:inner, 2:inner2)").toEqual([]);
    q.currentPanel.getQuestionByName("t").value = "x";
    await flush();
    expect(updates).toEqual(["2:inner,inner2,t"]);
  });
});
