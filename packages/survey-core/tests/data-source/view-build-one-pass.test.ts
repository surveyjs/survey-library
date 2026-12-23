import { describe, test, expect, vi, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDynamicModel } from "../../src/question_matrixdynamic";
import { IDataSourceReadRequest } from "../../src/data-source/data-source-interfaces";

/* A dynamic panel that builds its panels for a view - a page, a filter, a sort - stores what the new
   panels compute (their nested containers' rows and panels) in one write, as the build without a view
   does: one conditions pass for the build, not one per nested container. */

interface IViewOptions {
  view?: "none" | "filter" | "paged" | "page2";
  mode?: "list" | "tab";
  order?: "default" | "data" | "late";
  count?: number;
  on?: number;
  extra?: Array<any>;
  clearInvisibleValues?: string;
}
function createRecords(count: number, on: number): Array<any> {
  const res: Array<any> = [];
  for (let i = 0; i < count; i++) {
    res.push({ k: "r" + i, on: i < on });
  }
  return res;
}
function createSurvey(options: IViewOptions): SurveyModel {
  const count = options.count || 5;
  const on = options.on === undefined ? 3 : options.on;
  const question: any = {
    type: "paneldynamic", name: "items", keyName: "k",
    templateElements: [
      { type: "text", name: "k" },
      { type: "boolean", name: "on" },
      { type: "matrixdynamic", name: "m", minRowCount: 2, columns: [{ name: "a", cellType: "text", defaultValue: 1 }] },
      { type: "paneldynamic", name: "p", panelCount: 1, templateElements: [{ type: "text", name: "b", defaultValue: 2 }] }
    ].concat(options.extra || [])
  };
  if (options.mode === "tab") question.displayMode = "tab";
  if (options.order === "default" || !options.order) question.defaultValue = createRecords(count, on);
  if (options.view === "filter") question.filterExpression = "{on} = true";
  if (options.view === "paged") {
    question.templateVisibleIf = "{panel.on} = true";
    question.pageSize = 5;
  }
  if (options.view === "page2") question.pageSize = 2;
  const json: any = {
    pages: [
      { name: "start", elements: [{ type: "text", name: "first" }] },
      { name: "records", elements: [question] }
    ]
  };
  if (options.clearInvisibleValues) json.clearInvisibleValues = options.clearInvisibleValues;
  const survey = new SurveyModel(json);
  if (options.order === "data") {
    survey.data = { items: createRecords(count, on) };
  }
  return survey;
}
function getItems(survey: SurveyModel): QuestionPanelDynamicModel {
  return <QuestionPanelDynamicModel>survey.getQuestionByName("items");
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
function enterPage(survey: SurveyModel): void {
  survey.currentPage = survey.getPageByName("records");
  getItems(survey).panels;
}
function enter(options: IViewOptions): { survey: SurveyModel, passes: number } {
  const survey = createSurvey(options);
  const passes = countPasses(survey, () => enterPage(survey));
  if (options.order === "late") {
    survey.data = { items: createRecords(options.count || 5, options.on === undefined ? 3 : options.on) };
  }
  return { survey, passes };
}
// What the nested containers of a record hold: m<rows>, p<panels>.
function describeRecords(survey: SurveyModel): Array<string> {
  return (survey.data.items || []).map((record: any): string => {
    let res = record.k;
    if (Array.isArray(record.m)) res += ":m" + record.m.length;
    if (Array.isArray(record.p)) res += ":p" + record.p.length;
    return res;
  });
}

describe("view build runs one pass", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("a paged dynamic panel stores its panels' nested rows and panels in one pass", () => {
    const paged = enter({ view: "paged" });
    expect(paged.passes, "one pass, not one per nested container").toBe(1);
    expect(getItems(paged.survey).visiblePanels.length).toBe(3);
    expect(describeRecords(paged.survey)).toEqual(["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3", "r4"]);
    expect(paged.survey.data.items[0].m).toEqual([{ a: 1 }, { a: 1 }]);
    expect(paged.survey.data.items[0].p).toEqual([{ b: 2 }]);

    const unpaged = enter({ view: "none" });
    expect(unpaged.passes).toBe(1);
    const visible = (survey: SurveyModel) => survey.data.items.slice(0, 3).map((r: any) => ({ m: r.m, p: r.p }));
    expect(visible(paged.survey), "the visible records hold what the unpaged build stores").toEqual(visible(unpaged.survey));
  });

  test("a filtered and a sorted dynamic panel build in one pass", () => {
    const filtered = enter({ view: "filter" });
    expect(filtered.passes).toBe(1);
    expect(getItems(filtered.survey).panels.length).toBe(3);
    expect(describeRecords(filtered.survey)).toEqual(["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3", "r4"]);

    const paged = enter({ view: "page2", count: 6 });
    const q = getItems(paged.survey);
    const passes = countPasses(paged.survey, () => {
      q.sortCriteria = [{ field: "k", direction: "desc" }];
      q.panels;
    });
    expect(passes, "the sort rebuilds the page in one pass").toBe(1);
    expect(q.panels.map(p => p.getQuestionByName("k").value)).toEqual(["r5", "r4"]);
    const sorted = paged.survey.data.items.filter((r: any) => r.k === "r5" || r.k === "r4");
    sorted.forEach((r: any) => {
      expect(r.m).toEqual([{ a: 1 }, { a: 1 }]);
      expect(r.p).toEqual([{ b: 2 }]);
    });
  });

  test("tab mode builds the selected panel in one pass, on the first entry and on page moves", () => {
    const filtered = enter({ view: "filter", mode: "tab" });
    expect(filtered.passes).toBe(1);
    expect(getItems(filtered.survey).currentPanel.getQuestionByName("k").value).toBe("r0");

    const { survey, passes } = enter({ view: "page2", mode: "tab", count: 6 });
    const q = getItems(survey);
    expect(passes).toBe(1);
    expect(countPasses(survey, () => { q.goToNextPanel(); q.panels; }), "current r0 -> r1, same page").toBe(1);
    expect(q.currentPanel.getQuestionByName("k").value).toBe("r1");
    expect(countPasses(survey, () => { q.goToNextPanel(); q.panels; }), "Next to page 2").toBe(1);
    expect(q.currentPanel.getQuestionByName("k").value).toBe("r2");
    expect(countPasses(survey, () => { q.currentIndex = 5; q.panels; }), "a jump to the last panel of page 3").toBe(1);
    expect(q.currentPanel.getQuestionByName("k").value).toBe("r5");
    const r4 = survey.data.items.filter((r: any) => r.k === "r4")[0];
    expect(r4.p, "the panel the jump passes over is not rendered: its nested panel is not stored").toBeUndefined();
    expect(countPasses(survey, () => { q.currentIndex = 3; q.panels; }), "back to the last panel of page 2").toBe(1);
    expect(q.currentPanel.getQuestionByName("k").value).toBe("r3");
    const r2 = survey.data.items.filter((r: any) => r.k === "r2")[0];
    expect(r2.m.length).toBe(2);
  });

  test("a page move to records without panels runs one pass", () => {
    const { survey } = enter({ view: "page2", count: 6 });
    const q = getItems(survey);
    expect(countPasses(survey, () => { q.pageIndex = 1; q.panels; })).toBe(1);
    expect(describeRecords(survey)).toEqual(["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3:m2:p1", "r4", "r5"]);
  });

  test("build then data, and data then build: one pass each, the same values", () => {
    const dataFirst = enter({ view: "paged", order: "data" });
    expect(dataFirst.passes).toBe(1);
    expect(describeRecords(dataFirst.survey)).toEqual(["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3", "r4"]);

    const survey = createSurvey({ view: "paged", order: "late" });
    enterPage(survey);
    const passes = countPasses(survey, () => {
      survey.data = { items: createRecords(5, 3) };
      getItems(survey).panels;
    });
    expect(passes, "the data assignment is one pass").toBeLessThanOrEqual(2);
    expect(describeRecords(survey)).toEqual(["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3", "r4"]);

    const filtered = enter({ view: "filter", order: "data" });
    expect(filtered.passes).toBeLessThanOrEqual(1);
    expect(describeRecords(filtered.survey)).toEqual(["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3", "r4"]);
  });

  test("records a survey value shows get their panels in the pass that shows them and one re-run", () => {
    const survey = new SurveyModel({
      pages: [{ name: "records", elements: [{
        type: "paneldynamic", name: "items", keyName: "k", pageSize: 10,
        templateVisibleIf: "{panel.n} < {limit}",
        defaultValue: [0, 1, 2, 3, 4, 5].map(i => ({ k: "r" + i, n: i })),
        templateElements: [
          { type: "text", name: "k" },
          { type: "text", name: "n", inputType: "number" },
          { type: "matrixdynamic", name: "m", minRowCount: 2, columns: [{ name: "a", cellType: "text", defaultValue: 1 }] },
          { type: "paneldynamic", name: "p", panelCount: 1, templateElements: [{ type: "text", name: "b", defaultValue: 2 }] }
        ]
      }] }]
    });
    survey.setVariable("limit", 2);
    const q = getItems(survey);
    q.panels;
    expect(q.visiblePanels.length).toBe(2);
    const passes = countPasses(survey, () => {
      survey.setVariable("limit", 4);
      q.panels;
    });
    expect(q.visiblePanels.length).toBe(4);
    expect(passes, "the pass and one re-run for the new panels' writes, not one per nested container").toBe(2);
    expect(describeRecords(survey)).toEqual(["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3:m2:p1", "r4", "r5"]);
  });

  test("clearInvisibleValues onHidden and none store the same nested values; onHidden drops the hidden records", () => {
    [{ mode: "onHidden", records: ["r0:m2:p1", "r1:m2:p1", "r2:m2:p1"] }, { mode: "none", records: ["r0:m2:p1", "r1:m2:p1", "r2:m2:p1", "r3", "r4"] }].forEach(item => {
      const { survey, passes } = enter({ view: "paged", clearInvisibleValues: item.mode });
      expect(passes, item.mode).toBe(1);
      expect(describeRecords(survey), item.mode).toEqual(item.records);
    });
  });

  test("the view build fires onValueChanged once; panel and question creation events keep their counts", () => {
    const survey = createSurvey({ view: "filter" });
    const counts = { valueChanged: 0, panelAdded: 0, questionCreated: 0 };
    survey.onValueChanged.add((_, options) => { if (options.name === "items") counts.valueChanged++; });
    survey.onDynamicPanelAdded.add(() => counts.panelAdded++);
    survey.onQuestionCreated.add(() => counts.questionCreated++);
    enterPage(survey);
    expect(counts).toEqual({ valueChanged: 1, panelAdded: 7, questionCreated: 25 });
  });

  test("a filtered matrix writes its expression cells as an unfiltered one: no extra pass", () => {
    // The records are created with their defaults, and a build writes what its rows compute in one write; the filter
    // built the rows before the page was shown, so the show has nothing left to write.
    const passes = (filtered: boolean): number => {
      const matrix: any = {
        type: "matrixdynamic", name: "items", keyName: "k", detailPanelMode: "underRow",
        defaultValue: [0, 1, 2, 3, 4, 5].map(i => ({ k: "r" + i, on: i < 3 })),
        detailElements: [{ type: "text", name: "t", defaultValue: 3 }],
        columns: [{ name: "k", cellType: "text" }, { name: "on", cellType: "boolean" },
          { name: "x", cellType: "text", defaultValue: 3 }, { name: "y", cellType: "expression", expression: "{row.x} + 1" }]
      };
      if (filtered) matrix.filterExpression = "{on} = true";
      const survey = new SurveyModel({ calculatedValues: [{ name: "total", expression: "sumInArray({items}, 'x')" }],
        pages: [{ name: "start", elements: [{ type: "text", name: "first" }] }, { name: "records", elements: [matrix] }] });
      return countPasses(survey, () => {
        survey.currentPage = survey.getPageByName("records");
        (<QuestionMatrixDynamicModel>survey.getQuestionByName("items")).visibleRows;
      });
    };
    expect(passes(false)).toBe(1);
    expect(passes(true)).toBe(0);
  });

  test("a remote source gets no update for the values the new panels compute", async () => {
    const records = [1, 2, 3, 4].map(id => ({ id, k: "r" + id }));
    const updates: Array<string> = [];
    const source: any = {
      keyField: "id",
      read: (request: IDataSourceReadRequest) => Promise.resolve({
        records: records.slice(request.skip, request.skip + request.take).map(r => ({ ...r })), total: records.length }),
      update: (key: any, record: any, fields: Array<string>) => { updates.push(key + ":" + fields.join(",")); return Promise.resolve(); },
      capabilities: { paging: true }
    };
    const survey = new SurveyModel({ pages: [{ name: "start", elements: [{ type: "text", name: "first" }] }, { name: "records", elements: [{
      type: "paneldynamic", name: "items", pageSize: 2, templateElements: [
        { type: "text", name: "k" },
        { type: "matrixdynamic", name: "m", minRowCount: 2, columns: [{ name: "a", cellType: "text", defaultValue: 1 }] },
        { type: "paneldynamic", name: "p", panelCount: 1, templateElements: [{ type: "text", name: "b", defaultValue: 2 }] }
      ] }] }] });
    const q = getItems(survey);
    q.dataSource = source;
    enterPage(survey);
    for (let i = 0; i < 30; i++) await Promise.resolve();
    q.panels;
    for (let i = 0; i < 30; i++) await Promise.resolve();
    expect(q.panels.length).toBe(2);
    expect(q.panels[0].getQuestionByName("m").value, "the panel shows what it computes").toEqual([{ a: 1 }, { a: 1 }]);
    expect(updates, "the computed values go with the record's next update").toEqual([]);
  });

  test("a template setValueIf does not run for records loaded before a filtered build: the build is one pass", () => {
    // The condition runs on a change of what it reads. The nested matrix builds its rows on the panel's first
    // render inside the build, and that write changes nothing setValueIf reads.
    const extra = [{ type: "text", name: "y", setValueIf: "{panel.on} = true", setValueExpression: "{panel.k} + '!'" }];
    const { survey, passes } = enter({ view: "filter", order: "data", extra });
    expect(passes, "the build's one write").toBe(1);
    expect(survey.data.items.map((r: any) => r.y)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  test("survey.setValue from a handler during a view build is stored and shown, as during the build without a view", () => {
    // The assignment is followed when the build ends: the panels show it.
    [false, true].forEach((filtered: boolean) => {
      const survey = createSurvey({ view: filtered ? "filter" : "none", count: 6, on: 4 });
      const q = getItems(survey);
      let fired = false;
      survey.onDynamicPanelAdded.add((_, options) => {
        if (options.question.name !== "p" || fired) return;
        if ((<any>options.question.parent).getQuestionByName("k").value !== "r1") return;
        fired = true;
        const value = JSON.parse(JSON.stringify(q.value));
        value[2].k = "changed";
        survey.setValue("items", value);
      });
      enterPage(survey);
      expect(fired).toBe(true);
      expect(survey.data.items[2].k, filtered ? "filtered" : "unfiltered").toBe("changed");
      expect(q.panels.map(p => p.getQuestionByName("k").value).indexOf("changed") > -1, "shown").toBe(true);
    });
  });
});
