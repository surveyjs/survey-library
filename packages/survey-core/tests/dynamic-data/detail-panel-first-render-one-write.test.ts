import { describe, test, expect, vi, afterEach } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionMatrixDropdownModelBase } from "../../src/question_matrixdropdownbase";
import { IDynamicDataReadRequest } from "../../src/dynamic-data/dynamic-data-interfaces";

/* A row's detail panel shown for the first time renders outside a build: the values its questions and nested
   matrices write on that render go to the survey as one write of the matrix, one conditions pass. */

const detailElements = [
  { type: "text", name: "d", defaultValue: 5 },
  { type: "matrixdynamic", name: "mm1", rowCount: 2, columns: [{ name: "a", cellType: "text", defaultValue: 1 }] },
  { type: "matrixdynamic", name: "mm2", rowCount: 1, columns: [{ name: "c", cellType: "text", defaultValue: 3 }] }
];
interface IDetailOptions {
  type?: "matrixdynamic" | "matrixdropdown";
  pageSize?: number;
  mode?: string;
  checkErrorsMode?: string;
}
function createSurvey(options: IDetailOptions = {}): SurveyModel {
  const matrix: any = { type: options.type || "matrixdynamic", name: "m", detailPanelMode: options.mode || "underRow",
    columns: [{ name: "t", cellType: "text" }], detailElements };
  if (matrix.type === "matrixdropdown") matrix.rows = ["r0", "r1", "r2"];
  if (options.pageSize) matrix.pageSize = options.pageSize;
  const json: any = { pages: [
    { name: "start", elements: [{ type: "text", name: "first" }] },
    { name: "records", elements: [matrix] }
  ] };
  if (options.checkErrorsMode) json.checkErrorsMode = options.checkErrorsMode;
  const survey = new SurveyModel(json);
  survey.data = { m: matrix.type === "matrixdropdown" ? { r0: { t: "r0" }, r1: { t: "r1" }, r2: { t: "r2" } } : [{ t: "r0" }, { t: "r1" }, { t: "r2" }] };
  return survey;
}
function enterPage(survey: SurveyModel): QuestionMatrixDropdownModelBase {
  survey.currentPage = survey.getPageByName("records");
  const q = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("m");
  q.visibleRows;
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
// The row's detail panel shown, and its nested matrices read as the UI renders them.
function expand(q: QuestionMatrixDropdownModelBase, rowIndex: number): void {
  const row = q.visibleRows[rowIndex];
  row.showDetailPanel();
  row.detailPanel.questions.forEach((question: any) => { question.visibleRows; });
}
// A stored row's detail question takes no default (RD2): d stays unset. The nested matrices create their own records.
const shownRecord = (t: string): any => ({ t, mm1: [{ a: 1 }, { a: 1 }], mm2: [{ c: 3 }] });

describe("a row's detail panel first shown writes its values in one write", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("the first show of a detail panel runs one conditions pass and stores the detail values", () => {
    const survey = createSurvey();
    const q = enterPage(survey);
    let valueChanged = 0;
    survey.onValueChanged.add((_, options) => { if (options.name === "m") valueChanged++; });
    expect(countPasses(survey, () => expand(q, 1)), "one pass, not one per detail question").toBe(1);
    // Before: one value change per question that wrote (d, mm1, mm2).
    expect(valueChanged).toBe(1);
    expect(survey.data.m[1]).toEqual(shownRecord("r1"));
    expect(survey.data.m[2], "a row whose detail panel is not shown").toEqual({ t: "r2" });
  });

  test("showing the panel again runs no pass", () => {
    const survey = createSurvey();
    const q = enterPage(survey);
    expand(q, 1);
    q.visibleRows[1].hideDetailPanel();
    const before = JSON.stringify(survey.data);
    expect(countPasses(survey, () => expand(q, 1))).toBe(0);
    expect(JSON.stringify(survey.data)).toBe(before);
  });

  test("paged, underRowSingle and a matrix dropdown show a detail panel in one pass", () => {
    const paged = createSurvey({ pageSize: 2 });
    const q = enterPage(paged);
    expect(countPasses(paged, () => expand(q, 1)), "paged").toBe(1);
    expect(paged.data.m[1]).toEqual(shownRecord("r1"));

    const single = createSurvey({ mode: "underRowSingle" });
    const qs = enterPage(single);
    expand(qs, 0);
    expect(countPasses(single, () => expand(qs, 1)), "underRowSingle hides row 0 and shows row 1").toBe(1);
    expect(qs.visibleRows[0].isDetailPanelShowing).toBe(false);
    expect(single.data.m[1]).toEqual(shownRecord("r1"));

    const dropdown = createSurvey({ type: "matrixdropdown" });
    const qd = enterPage(dropdown);
    expect(countPasses(dropdown, () => expand(qd, 1)), "matrix dropdown").toBe(1);
    expect(dropdown.data.m.r1).toEqual(shownRecord("r1"));
  });

  test("checkErrorsMode onValueChanged: a first show is not an answer and shows no errors", () => {
    const survey = createSurvey({ checkErrorsMode: "onValueChanged" });
    const q = enterPage(survey);
    expand(q, 1);
    expect(q.errors.length).toBe(0);
    q.visibleRows[1].detailPanel.questions.forEach(question => expect(question.errors.length, question.name).toBe(0));
  });

  test("a survey with handlers the show runs shows the panel as before, and a handler's write is kept", () => {
    ["onMatrixDetailPanelVisibleChanged", "onMatrixCellValueChanged", "onQuestionCreated"].forEach((event: string) => {
      ["question", "survey"].forEach((kind: string) => {
        const survey = createSurvey();
        const q = enterPage(survey);
        let isArmed = false;
        (<any>survey)[event].add(() => {
          if (!isArmed) return;
          isArmed = false;
          const value = JSON.parse(JSON.stringify(survey.getValue("m")));
          value[2].t = "changed";
          if (kind === "question") q.value = value; else survey.setValue("m", value);
        });
        isArmed = true;
        const passes = countPasses(survey, () => expand(q, 1));
        const name = event + ", " + kind;
        expect(isArmed, name + ": the handler ran during the show").toBe(false);
        expect(passes, name + ": one pass per write, as before").toBeGreaterThan(1);
        expect(survey.data.m[2].t, name).toBe("changed");
        expect(survey.data.m[1], name).toEqual(shownRecord("r1"));
      });
    });
  });

  test("a throw during the first show keeps what was written and leaves the matrix usable", () => {
    const survey = createSurvey();
    const q = enterPage(survey);
    const panel = q.visibleRows[1];
    panel.ensureDetailPanel();
    vi.spyOn(panel.detailPanel.getQuestionByName("mm2"), "onFirstRendering").mockImplementationOnce(() => { throw new Error("render"); });
    expect(() => panel.showDetailPanel()).toThrow("render");
    expect(survey.data.m[1].mm1, "the value written before the throw is stored").toEqual([{ a: 1 }, { a: 1 }]);
    expect(countPasses(survey, () => expand(q, 2)), "the next show writes in one pass again").toBe(1);
    expect(survey.data.m[2]).toEqual(shownRecord("r2"));
  });

  test("a remote source gets no update for the values a first show computes; they go with the next one", async () => {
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
      type: "matrixdynamic", name: "m", pageSize: 3, detailPanelMode: "underRow", columns: [{ name: "t", cellType: "text" }], detailElements }] }] });
    const q = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("m");
    q.dataSource = source;
    const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
    enterPage(survey);
    await flush();
    q.visibleRows;
    await flush();
    updates.splice(0, updates.length);
    expand(q, 1);
    await flush();
    expect(q.visibleRows[1].detailPanel.getQuestionByName("d").value, "the panel shows what it computes").toBe(5);
    expect(updates, "before: one update per detail write").toEqual([]);
    q.visibleRows[1].getQuestionByColumnName("t").value = "x";
    await flush();
    expect(updates).toEqual(["2:d,mm1,mm2,t"]);
  });
});
