import { describe, test, expect, afterEach, vi } from "vitest";
import { SurveyModel } from "../src/survey";
import { MatrixDropdownColumn } from "../src/question_matrixdropdowncolumn";
import { QuestionMatrixDropdownModel } from "../src/question_matrixdropdown";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { QuestionMatrixDropdownModelBase } from "../src/question_matrixdropdownbase";
import { QuestionMatrixDropdownRenderedCell, QuestionMatrixDropdownRenderedRow } from "../src/question_matrixdropdownrendered";
import { readOnlyViewEmptyText } from "../src/question";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { ChoicesRestful } from "../src/choicesRestful";
import { RendererFactory } from "../src/rendererFactory";
export * from "../src/localization/german";

// Issue #12672: a read-only cell in view mode shows its text without a question object.
describe("matrix cells without a question in view mode", () => {
  afterEach(() => { vi.restoreAllMocks(); });

  const spyCellQuestions = () => {
    const spy = vi.spyOn(MatrixDropdownColumn.prototype, "createCellQuestion");
    // A question created for a row; the ones that format a column's values have none.
    return () => spy.mock.calls.filter(args => !!args[0]).length;
  };
  const createColumns = (count: number): Array<any> => {
    const res: Array<any> = [];
    for (let i = 0; i < count; i++) res.push({ name: "c" + i, cellType: "text" });
    return res;
  };
  const createRecords = (rows: number, cols: number): Array<any> => {
    const res: Array<any> = [];
    for (let r = 0; r < rows; r++) {
      const record: any = {};
      for (let c = 0; c < cols; c++) record["c" + c] = "v" + r + "-" + c;
      res.push(record);
    }
    return res;
  };
  const createSurvey = (matrixJson: any, surveyJson: any = {}, setup?: (survey: SurveyModel) => void): SurveyModel => {
    const survey = new SurveyModel({
      readOnly: true, readOnlyMode: "view", ...surveyJson,
      elements: [{ type: "matrixdynamic", name: "matrix", ...matrixJson }].concat(surveyJson.elements || [])
    });
    if (!!setup) setup(survey);
    return survey;
  };
  const getMatrix = (survey: SurveyModel): QuestionMatrixDynamicModel => <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
  const getDataRows = (matrix: QuestionMatrixDropdownModelBase): Array<QuestionMatrixDropdownRenderedRow> =>
    matrix.renderedTable.rows.filter(row => !row.isErrorsRow && !row.isDetailRow);
  const getDataCells = (row: QuestionMatrixDropdownRenderedRow): Array<QuestionMatrixDropdownRenderedCell> => row.cells.filter(cell => !!cell.cell);
  const getTexts = (matrix: QuestionMatrixDropdownModelBase): Array<Array<string | undefined>> =>
    getDataRows(matrix).map(row => getDataCells(row).map(cell => cell.viewText));

  test("Issue#12672: a page of a data source builds no cell questions", async () => {
    const getCount = spyCellQuestions();
    const survey = createSurvey({ columns: createColumns(4), pageSize: 3 });
    const matrix = getMatrix(survey);
    const records = createRecords(8, 4);
    matrix.dataSource = {
      capabilities: { paging: true },
      read: ({ skip, take }: any) => Promise.resolve({ records: records.slice(skip, skip + take), total: records.length })
    } as any;
    await vi.waitFor(() => expect(matrix.visibleRows).toHaveLength(3));
    expect(getTexts(matrix)[2]).toEqual(["v2-0", "v2-1", "v2-2", "v2-3"]);
    matrix.pageIndex = 1;
    await vi.waitFor(() => expect(getTexts(matrix)[0][0]).toBe("v3-0"));
    expect(getTexts(matrix)).toHaveLength(3);
    expect(getCount()).toBe(0);
  });

  test("Issue#12672: rows from survey data build no cell questions, in both matrix types and layouts", () => {
    const getCount = spyCellQuestions();
    const survey = createSurvey({ columns: createColumns(3) }, {
      elements: [
        { type: "matrixdynamic", name: "vertical", columns: createColumns(3), transposeData: true },
        { type: "matrixdropdown", name: "fixed", columns: createColumns(2), rows: ["r1", "r2"] }
      ]
    });
    survey.data = {
      matrix: createRecords(2, 3), vertical: createRecords(2, 3), fixed: { r1: { c0: "A" }, r2: { c1: "B" } }
    };
    expect(getTexts(getMatrix(survey))).toEqual([["v0-0", "v0-1", "v0-2"], ["v1-0", "v1-1", "v1-2"]]);
    expect(getTexts(<any>survey.getQuestionByName("vertical"))).toEqual([["v0-0", "v1-0"], ["v0-1", "v1-1"], ["v0-2", "v1-2"]]);
    expect(getTexts(<any>survey.getQuestionByName("fixed"))).toEqual([["A", readOnlyViewEmptyText], [readOnlyViewEmptyText, "B"]]);
    expect(getMatrix(survey).isAnswered).toBe(true);
    expect((<QuestionMatrixDropdownModel>survey.getQuestionByName("fixed")).isAnswered).toBe(false);
    expect(getCount()).toBe(0);
  });

  test("a source that only reads makes the cells text without readOnly", async () => {
    const getCount = spyCellQuestions();
    const survey = createSurvey({ columns: createColumns(2), readOnlyMode: "view" }, { readOnly: false, readOnlyMode: "readonly" });
    const matrix = getMatrix(survey);
    matrix.dataSource = { read: () => Promise.resolve(createRecords(2, 2)) } as any;
    await vi.waitFor(() => expect(matrix.visibleRows).toHaveLength(2));
    expect(getTexts(matrix)).toEqual([["v0-0", "v0-1"], ["v1-0", "v1-1"]]);
    expect(getCount()).toBe(0);
  });

  test("the text, the classes and the title are the ones a cell with a question has", () => {
    const choices = [{ value: 1, text: "One" }, { value: 2, text: "Two" }, "three"];
    const json = {
      choices: [{ value: 1, text: "Shared one" }, 2],
      columns: [
        { name: "text", title: "Text title", cellType: "text" },
        { name: "number", cellType: "text", inputType: "number" },
        { name: "date", cellType: "text", inputType: "date" },
        { name: "mask", cellType: "text", maskType: "currency", maskSettings: { prefix: "$" } },
        { name: "comment", cellType: "comment", cellHint: "Hint" },
        { name: "dropdown", cellType: "dropdown", choices },
        { name: "shared", cellType: "dropdown" },
        { name: "radio", cellType: "radiogroup", choices },
        { name: "checkbox", cellType: "checkbox", choices },
        { name: "tagbox", cellType: "tagbox", choices, showNoneItem: true },
        { name: "boolean", cellType: "boolean", labelTrue: "Yeah", labelFalse: "Nope" },
        { name: "rating", cellType: "rating", rateValues: [{ value: 1, text: "Bad" }, { value: 2, text: "Good" }] },
        { name: "empty", cellType: "text", defaultDisplayValue: "n/a" }
      ]
    };
    const data = {
      matrix: [
        { text: "abc", number: 1234.5, date: "2026-12-28", mask: 1234.5, comment: "a\nb", dropdown: 1, shared: 1, radio: "three",
          checkbox: [1, 2], tagbox: ["none"], boolean: true, rating: 2, empty: "x" },
        { text: 5, number: 0, mask: 0, dropdown: "unknown", shared: 2, checkbox: [], tagbox: [2, "unknown"], boolean: false, rating: 5 },
        {}
      ]
    };
    const getCount = spyCellQuestions();
    const survey = createSurvey(json);
    survey.data = data;
    const cells = getDataRows(getMatrix(survey)).map(getDataCells);
    const actual = cells.map(row => row.map(cell => [cell.viewText, cell.className, cell.getTitle(), cell.cellQuestionWrapperClassName]));
    expect(getCount()).toBe(0);

    // A handler of a cell event: every cell has its question.
    const fullSurvey = createSurvey(json, {}, s => s.onMatrixCellCreated.add(() => { }));
    fullSurvey.data = data;
    const expected = getDataRows(getMatrix(fullSurvey)).map(row => getDataCells(row).map(cell => {
      expect(cell.viewText).toBeUndefined();
      return [cell.question.viewDisplayText, cell.className, cell.getTitle(), cell.cellQuestionWrapperClassName];
    }));
    expect(getCount()).toBe(3 * 13);
    expect(actual).toEqual(expected);
  });

  test("cell.question creates the question on demand, with its value, and the cell renders it", () => {
    const getCount = spyCellQuestions();
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(2, 2) };
    const matrix = getMatrix(survey);
    const renderedCell = getDataCells(getDataRows(matrix)[1])[0];
    const cell = matrix.visibleRows[1].cells[0];
    expect(cell.hasQuestion).toBe(false);
    expect(renderedCell.hasQuestion).toBe(false);
    const question = cell.question;
    expect(getCount()).toBe(1);
    expect(question.value).toBe("v1-0");
    expect(question.isViewMode).toBe(true);
    expect(question.parentQuestion).toBe(matrix);
    expect(cell.question).toBe(question);
    expect(cell.hasQuestion).toBe(true);
    expect(renderedCell.question).toBe(question);
    expect(renderedCell.hasQuestion).toBe(true);
    expect(renderedCell.viewText).toBeUndefined();
    expect(getTexts(matrix)).toEqual([["v0-0", "v0-1"], [undefined, "v1-1"]]);
    expect(survey.data).toEqual({ matrix: createRecords(2, 2) });
    // An error of the created question is shown in the error row, as before.
    const errorRow = getDataRows(matrix)[1].pairedErrorRow;
    expect(errorRow.visible).toBe(false);
    question.addError("Error");
    expect(errorRow.visible).toBe(true);
    // The public lists hold every question.
    expect(matrix.visibleRows[0].questions.map(q => q.value)).toEqual(["v0-0", "v0-1"]);
    expect(getCount()).toBe(3);
    expect(matrix.getNestedQuestions()).toHaveLength(4);
  });

  test("an expression may read the cell whose question is being created", () => {
    const createMatrix = (): QuestionMatrixDynamicModel => {
      const survey = createSurvey({ columns: createColumns(2) });
      survey.data = { matrix: createRecords(2, 2) };
      expect(getTexts(getMatrix(survey))).toEqual([["v0-0", "v0-1"], ["v1-0", "v1-1"]]);
      return getMatrix(survey);
    };
    const matrix = createMatrix();
    matrix.columns[0].visibleIf = "{row.c0} = 'v1-0'";
    expect(matrix.visibleRows.map(row => row.cells[0].question.isVisible)).toEqual([false, true]);

    const matrix2 = createMatrix();
    (<SurveyModel>matrix2.survey).onQuestionCreated.add((_, options) => { options.question.visibleIf = "{row.c0} = 'v1-0'"; });
    expect(matrix2.visibleRows.map(row => row.cells[0].question.value)).toEqual(["v0-0", "v1-0"]);
    // The question is found once it exists.
    expect(matrix2.visibleRows[0].getQuestionsByValueName("c0")).toEqual([matrix2.visibleRows[0].cells[0].question]);
  });

  test("row.questions has no empty item while the question of a cell is being created", () => {
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(1, 2) };
    const row = getMatrix(survey).visibleRows[0];
    const log: Array<string> = [];
    survey.onQuestionCreated.add((_, options) => {
      const names = row.questions.map(q => q.name);
      log.push(options.question.name + ": " + names.join(","));
    });
    expect(row.cells[0].question.value).toBe("v0-0");
    // Reading the list for c0 creates c1: neither has its question yet.
    expect(log).toEqual(["c1: ", "c0: c1"]);
    expect(row.questions.map(q => q.value)).toEqual(["v0-0", "v0-1"]);
  });

  test("cell.value is the stored value while the question of the cell is being created", () => {
    const survey = createSurvey({ columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", valueName: "shared" }] });
    survey.data = { matrix: [{ a: 1, shared: 2 }, {}] };
    const rows = getMatrix(survey).visibleRows;
    const log: Array<any> = [];
    let current: any;
    survey.onQuestionCreated.add(() => { log.push(current.value); });
    rows.forEach(row => row.cells.forEach(cell => {
      current = cell;
      expect(cell.hasQuestion).toBe(false);
      log.push(cell.question.value);
    }));
    expect(log).toEqual([1, 1, 2, 2, undefined, undefined, undefined, undefined]);
    expect(survey.data).toEqual({ matrix: [{ a: 1, shared: 2 }, {}] });
  });

  test("a cell creates its question again after a handler has thrown", () => {
    const survey = createSurvey({ columns: createColumns(1) });
    survey.data = { matrix: createRecords(1, 1) };
    const cell = getMatrix(survey).visibleRows[0].cells[0];
    const handler = () => { throw new Error("handler error"); };
    survey.onQuestionCreated.add(handler);
    expect(() => cell.question).toThrow("handler error");
    survey.onQuestionCreated.remove(handler);
    expect(cell.question?.value).toBe("v0-0");
  });

  test("the cells of a rendered row can be assigned, as Survey Creator does", () => {
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(1, 2) };
    const row = getDataRows(getMatrix(survey))[0];
    [row, row.pairedErrorRow].forEach(renderedRow => {
      const cell = renderedRow.cells[1];
      renderedRow.cells = [cell];
      expect(renderedRow.cells).toEqual([cell]);
    });
  });

  test("a row expression creates only the question it reads", () => {
    const getCount = spyCellQuestions();
    const survey = createSurvey({ columns: createColumns(3), rowsVisibleIf: "{row.c1} <> 'v1-1'" });
    survey.data = { matrix: createRecords(3, 3) };
    expect(getTexts(getMatrix(survey)).map(row => row[0])).toEqual(["v0-0", "v2-0"]);
    expect(getCount()).toBeLessThanOrEqual(3);
  });

  test("the texts follow the data, a sort and the locale", () => {
    const getCount = spyCellQuestions();
    const survey = createSurvey({
      allowSort: true,
      columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "dropdown", choices: [{ value: 1, text: { default: "One", de: "Eins" } }] }]
    });
    survey.data = { matrix: [{ a: "x", b: 1 }, { a: "y" }] };
    const matrix = getMatrix(survey);
    expect(getTexts(matrix)).toEqual([["x", "One"], ["y", readOnlyViewEmptyText]]);
    survey.setValue("matrix", [{ a: "x2" }, { a: "y", b: 1 }]);
    expect(getTexts(matrix)).toEqual([["x2", readOnlyViewEmptyText], ["y", "One"]]);
    matrix.sortByColumn ? matrix.sortByColumn("a", "desc") : (matrix.sortCriteria = <any>[{ field: "a", direction: "desc" }]);
    expect(getTexts(matrix)).toEqual([["y", "One"], ["x2", readOnlyViewEmptyText]]);
    survey.locale = "de";
    expect(getTexts(matrix)).toEqual([["y", "Eins"], ["x2", readOnlyViewEmptyText]]);
    expect(getCount()).toBe(0);
    survey.locale = "";
  });

  test("a column changed at runtime changes its cells", () => {
    const survey = createSurvey({ columns: [{ name: "a", cellType: "dropdown", choices: [{ value: 1, text: "One" }] }, { name: "b", cellType: "text" }] });
    survey.data = { matrix: [{ a: 1, b: "x" }] };
    const matrix = getMatrix(survey);
    const getShown = () => getDataCells(getDataRows(matrix)[0]).map(cell => cell.viewText ?? cell.question.viewDisplayText);
    expect(getShown()).toEqual(["One", "x"]);
    matrix.columns[0].choices[0].text = "First";
    expect(getShown()).toEqual(["First", "x"]);
    matrix.columns[0].visibleIf = "{hide} <> 1";
    survey.setVariable("hide", 1);
    expect(getDataCells(getDataRows(matrix)[0]).map(cell => cell.column.name)).toEqual(["b"]);
  });

  describe("a change of a setting creates no cell questions", () => {
    const changes: Array<[string, (survey: SurveyModel, matrix: QuestionMatrixDynamicModel) => void, Array<string>]> = [
      ["showInvisibleElements", survey => { survey.showInvisibleElements = true; }, ["$5", "One"]],
      ["questionsOnPageMode", survey => { survey.questionsOnPageMode = "singlePage"; }, ["$5", "One"]],
      ["randomSeed", survey => { survey.randomSeed = 5; }, ["$5", "One"]],
      ["a column title", (_, matrix) => { matrix.columns[0].title = "New title"; }, ["$5", "One"]],
      ["a column property that changes the text", (_, matrix) => { matrix.columns[1]["choices"] = [{ value: 1, text: "First" }]; }, ["$5", "First"]],
      ["a choice text", (_, matrix) => { matrix.columns[1]["choices"][0].text = "First"; }, ["$5", "First"]],
      ["a mask setting", (_, matrix) => { matrix.columns[0]["maskSettings"].prefix = "US$"; }, ["US$5", "One"]]
    ];
    changes.forEach(([name, change, texts]) => test(name, () => {
      const survey = createSurvey({
        columns: [{ name: "a", cellType: "text", maskType: "currency", maskSettings: { prefix: "$" } },
          { name: "b", cellType: "dropdown", choices: [{ value: 1, text: "One" }] }]
      });
      survey.data = { matrix: [{ a: 5, b: 1 }, { a: 5, b: 1 }] };
      const matrix = getMatrix(survey);
      expect(getTexts(matrix)).toEqual([["$5", "One"], ["$5", "One"]]);
      const getCount = spyCellQuestions();
      change(survey, matrix);
      expect(getTexts(matrix)).toEqual([texts, texts]);
      expect(getCount()).toBe(0);
    }));
  });

  describe("a matrix inside a container", () => {
    const createNested = (template: Array<any>, data: any): { survey: SurveyModel, getNested: (name: string) => QuestionMatrixDropdownModelBase } => {
      const survey = new SurveyModel({ readOnly: true, readOnlyMode: "view", elements: [{ type: "paneldynamic", name: "panel", templateElements: template }] });
      survey.data = { panel: [data, data] };
      const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
      return { survey, getNested: name => <QuestionMatrixDropdownModelBase>panel.panels[1].getQuestionByName(name) };
    };
    const template = [
      { type: "matrixdynamic", name: "dynamic", rowCount: 0, columns: createColumns(2) },
      { type: "matrixdropdown", name: "fixed", rows: ["r1"], columns: createColumns(2) }
    ];
    const data = { dynamic: createRecords(2, 2), fixed: { r1: { c0: "A", c1: "B" } } };
    const expectTexts = (getNested: (name: string) => QuestionMatrixDropdownModelBase): void => {
      expect(getTexts(getNested("dynamic"))).toEqual([["v0-0", "v0-1"], ["v1-0", "v1-1"]]);
      expect(getTexts(getNested("fixed"))).toEqual([["A", "B"]]);
    };

    test("a dynamic panel creates no cell questions when it gets its data", () => {
      const getCount = spyCellQuestions();
      const { getNested } = createNested(template, data);
      expectTexts(getNested);
      expect(getCount()).toBe(0);
    });
    test("a dynamic panel creates no cell questions when the theme changes", () => {
      const { survey, getNested } = createNested(template, data);
      expectTexts(getNested);
      const getCount = spyCellQuestions();
      survey.applyTheme({ cssVariables: {} });
      expect(getCount()).toBe(0);
    });
    test("a detail panel creates no cell questions when its content is hidden", () => {
      const survey = new SurveyModel({ readOnly: true, readOnlyMode: "view", elements: [
        { type: "matrixdynamic", name: "matrix", rowCount: 0, columns: createColumns(1), detailPanelMode: "underRow", detailElements: template }] });
      survey.data = { matrix: [data] };
      const row = getMatrix(survey).visibleRows[0];
      row.showDetailPanel();
      expectTexts(name => <QuestionMatrixDropdownModelBase>row.detailPanel.getQuestionByName(name));
      const getCount = spyCellQuestions();
      survey.currentPage.onHidingContent();
      expect(getCount()).toBe(0);
    });
    test("a dynamic panel waits for the cells that have a question", () => {
      const { survey, getNested } = createNested([{ type: "matrixdynamic", name: "dynamic", rowCount: 0,
        columns: [{ name: "c0", cellType: "text" }, { name: "c1", cellType: "dropdown", choices: [1], showOtherItem: true }] }], { dynamic: [{ c0: 1, c1: 1 }] });
      const panel = <QuestionPanelDynamicModel>survey.getQuestionByName("panel");
      expect(panel["getIsReadyNestedQuestions"]().filter(q => q.name === "c1")).toHaveLength(2);
      expect(panel.isReady).toBe(true);
      const question = getNested("dynamic").visibleRows[0].cells[1].question;
      vi.spyOn(question, "isReady", "get").mockReturnValue(false);
      panel["updateIsReady"]();
      expect(panel.isReady).toBe(false);
    });
  });

  test("the cells get their questions in the input-per-page mode", () => {
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(1, 2) };
    const matrix = getMatrix(survey);
    expect(getTexts(matrix)).toEqual([["v0-0", "v0-1"]]);
    survey.questionsOnPageMode = "inputPerPage";
    expect(matrix.visibleRows[0].cells.map(cell => cell.hasQuestion)).toEqual([true, true]);
  });

  test("the cells get their questions when the matrix leaves view mode", () => {
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(1, 2) };
    const matrix = getMatrix(survey);
    expect(getTexts(matrix)).toEqual([["v0-0", "v0-1"]]);
    survey.readOnlyMode = "readonly";
    expect(getTexts(matrix)).toEqual([[undefined, undefined]]);
    expect(matrix.visibleRows[0].cells.map(cell => cell.hasQuestion)).toEqual([true, true]);

    const survey2 = createSurvey({ columns: createColumns(2) });
    survey2.data = { matrix: createRecords(1, 2) };
    const matrix2 = getMatrix(survey2);
    expect(getTexts(matrix2)).toEqual([["v0-0", "v0-1"]]);
    survey2.readOnly = false;
    expect(getTexts(matrix2)).toEqual([[undefined, undefined]]);
    matrix2.visibleRows[0].cells[0].value = "new";
    expect(survey2.data).toEqual({ matrix: [{ c0: "new", c1: "v0-1" }] });
  });

  test("a survey event that receives a cell question gets it", () => {
    ["onMatrixCellCreating", "onMatrixCellCreated", "onQuestionCreated", "onAfterRenderMatrixCell", "onAfterRenderQuestionInput",
      "onUpdateQuestionCssClasses", "onUpdateMatrixCellCss", "onGetQuestionDisplayValue", "onGetExpressionDisplayValue", "onElementWrapperComponentName",
      "onElementWrapperComponentData"].forEach(name => {
      const survey = createSurvey({ columns: createColumns(2) }, {}, s => (<any>s)[name].add(() => { }));
      survey.data = { matrix: createRecords(1, 2) };
      expect(getTexts(getMatrix(survey)), name).toEqual([[undefined, undefined]]);
    });
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(1, 2) };
    const matrix = getMatrix(survey);
    expect(matrix.visibleRows[0].cells[0].hasQuestion).toBe(false);
    // Added after the rows were built, before the table is rendered.
    survey.onGetQuestionDisplayValue.add((_, options) => { options.displayValue = options.question.name + ":" + options.question.value; });
    expect(getDataCells(getDataRows(matrix)[0]).map(cell => [cell.viewText, cell.question.viewDisplayText]))
      .toEqual([[undefined, "c0:v0-0"], [undefined, "c1:v0-1"]]);
  });

  test("a column that needs its question keeps it, the others do not", () => {
    const columns = [
      { name: "plain", cellType: "text" },
      { name: "simple", cellType: "text" },
      { name: "expression", cellType: "expression", expression: "{row.simple} + '!'" },
      { name: "visibleIf", cellType: "text", visibleIf: "{row.simple} = 'a'" },
      { name: "defaultValue", cellType: "text", defaultValue: "def" },
      { name: "defaultValueExpression", cellType: "text", defaultValueExpression: "1 + 1" },
      { name: "other", cellType: "dropdown", choices: [1], showOtherItem: true },
      { name: "rowText", cellType: "dropdown", choices: [{ value: 1, text: "{row.simple}" }] },
      { name: "choiceVisibleIf", cellType: "dropdown", choices: [{ value: 1, visibleIf: "{row.simple} = 'a'" }] },
      { name: "multiple", cellType: "checkbox", choices: [1, 2], showInMultipleColumns: true },
      { name: "check", cellType: "boolean", renderAs: "checkbox" },
      { name: "readonly", cellType: "text", readOnlyMode: "readonly" },
      { name: "file", cellType: "file" }
    ];
    const survey = createSurvey({ columns });
    survey.data = { matrix: [{ simple: "a", expression: "a!", rowText: 1, other: "other", "other-Comment": "typed" }] };
    const row = getMatrix(survey).visibleRows[0];
    getMatrix(survey).renderedTable;
    expect(row.cells.filter(cell => !cell.hasQuestion).map(cell => cell.column.name)).toEqual(["plain"]);
    // The expressions of the other columns read "simple".
    const getText = (name: string) => row.getQuestionByName(name).viewDisplayText;
    expect(getText("expression")).toBe("a!");
    expect(getText("rowText")).toBe("a");
    expect(getText("other")).toBe("typed");
  });

  test("a column with choices loaded from a URL keeps its questions", () => {
    const sendRequest = vi.spyOn(<any>ChoicesRestful.prototype, "sendRequest").mockImplementation(() => { });
    ["dropdown", "checkbox", "radiogroup", "tagbox"].forEach(cellType => {
      const survey = createSurvey({ columns: [{ name: "a", cellType, choicesByUrl: { url: "url-" + cellType } }, { name: "b", cellType: "text" }] });
      survey.data = { matrix: [{ a: 1, b: 2 }] };
      const matrix = getMatrix(survey);
      expect(getDataCells(getDataRows(matrix)[0]).map(cell => cell.hasQuestion), cellType).toEqual([true, false]);
      expect(matrix.getConditionJson("equals", "a").choicesByUrl, cellType).toEqual({ url: "url-" + cellType });
    });
    // The cells load the choices.
    expect(sendRequest).toHaveBeenCalledTimes(4);
  });

  test("a default value a column gets at runtime is stored, as with questions in the cells", () => {
    const changes: Array<[string, any, any]> = [["defaultValueExpression", "{row.a} + 1", 3], ["defaultValue", 7, 7]];
    changes.forEach(([name, value, expected]) => {
      [false, true].forEach(withQuestions => {
        const survey = createSurvey({ columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] }, {},
          s => { if (withQuestions) s.onMatrixCellCreated.add(() => { }); });
        survey.data = { matrix: [{ a: 1, b: 2 }, { a: 2 }] };
        const matrix = getMatrix(survey);
        matrix.renderedTable;
        expect(matrix.visibleRows[1].cells[1].hasQuestion).toBe(withQuestions);
        (<any>matrix.columns[1].templateQuestion)[name] = value;
        expect(matrix.visibleRows[1].cells[1].question.value, name).toBe(expected);
        expect(survey.data, name + ", questions: " + withQuestions).toEqual({ matrix: [{ a: 1, b: 2 }, { a: 2, b: expected }] });
      });
    });
  });

  test("the errors row shows an error of a question an onUpdateMatrixRowCss handler created", () => {
    const getErrorRows = (rowOffset: number): Array<boolean> => {
      const survey = createSurvey({ columns: createColumns(2) });
      const matrix = getMatrix(survey);
      survey.onUpdateMatrixRowCss.add((_, options) => {
        const rows = matrix.visibleRows;
        rows[rows.indexOf(<any>options.row) + rowOffset]?.cells[0].question;
      });
      survey.data = { matrix: createRecords(2, 2) };
      const errorRows = getDataRows(matrix).map(row => row.pairedErrorRow);
      expect(errorRows.map(row => row.visible)).toEqual([false, false]);
      expect(matrix.visibleRows[0].cells[0].hasQuestion).toBe(true);
      matrix.visibleRows[0].cells[0].question.addError("Error");
      return errorRows.map(row => row.visible);
    };
    expect(getErrorRows(0), "its own row").toEqual([true, false]);
    expect(getErrorRows(-1), "the previous row").toEqual([true, false]);
  });

  describe("a renderer registered for the view mode", () => {
    const hasQuestions = (questionType: string, renderer: string): Array<boolean> => {
      RendererFactory.Instance.registerRenderer(questionType, "view", renderer);
      try {
        const survey = createSurvey({ columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "comment" }] });
        survey.data = { matrix: [{ a: 1, b: 2 }] };
        const cells = getDataCells(getDataRows(getMatrix(survey))[0]);
        cells.filter(cell => cell.hasQuestion).forEach(cell => expect(cell.question.getComponentName()).toBe(renderer));
        return cells.map(cell => cell.hasQuestion);
      } finally {
        RendererFactory.Instance.unregisterRenderer(questionType, "view");
      }
    };
    test("the cells are text with the renderer of a UI package", () => {
      ["sv-question-view", "question-view-question", "survey-question-view"].forEach(name => expect(hasQuestions("question", name), name).toEqual([false, false]));
    });
    test("the cells get their questions, which a custom renderer shows", () => {
      expect(hasQuestions("question", "my-view")).toEqual([true, true]);
      expect(hasQuestions("text", "my-text-view")).toEqual([true, false]);
    });
  });

  describe("the questions that format the values of a column", () => {
    const spyFormatQuestions = () => {
      const spy = vi.spyOn(MatrixDropdownColumn.prototype, "createCellQuestion");
      return () => spy.mock.results.filter((_, index) => !spy.mock.calls[index][0]).map(res => res.value);
    };

    test("are disposed with the matrix", () => {
      const getQuestions = spyFormatQuestions();
      const survey = createSurvey({ columns: createColumns(2) });
      survey.data = { matrix: createRecords(2, 2) };
      expect(getTexts(getMatrix(survey))).toEqual([["v0-0", "v0-1"], ["v1-0", "v1-1"]]);
      expect(getQuestions().filter(q => !q.isDisposed)).toHaveLength(2);
      survey.dispose();
      expect(getQuestions().filter(q => !q.isDisposed)).toHaveLength(0);
    });
    test("are disposed at once when the column needs a question in every cell", () => {
      const getQuestions = spyFormatQuestions();
      const survey = createSurvey({ columns: [{ name: "c0", cellType: "text" }, { name: "c1", cellType: "expression", expression: "{row.c0}" }] });
      survey.data = { matrix: createRecords(1, 1) };
      expect(getMatrix(survey).visibleRows[0].cells.map(cell => cell.hasQuestion)).toEqual([false, true]);
      expect(getQuestions().filter(q => !q.isDisposed).map(q => q.name)).toEqual(["c0"]);
    });
  });

  test("editable, read-only and design matrices, and default row values keep the questions", () => {
    const hasQuestions = (survey: SurveyModel): boolean => getMatrix(survey).visibleRows[0].cells.every(cell => cell.hasQuestion);
    expect(hasQuestions(createSurvey({ columns: createColumns(2), rowCount: 1 }, { readOnly: false }))).toBe(true);
    expect(hasQuestions(createSurvey({ columns: createColumns(2), rowCount: 1 }, { readOnlyMode: "readonly" }))).toBe(true);
    const survey = createSurvey({ columns: createColumns(2), rowCount: 1, defaultRowValue: { c0: "def" } });
    expect(hasQuestions(survey)).toBe(true);
    expect(survey.data).toEqual({ matrix: [{ c0: "def" }] });
    const designSurvey = new SurveyModel();
    designSurvey.setDesignMode(true);
    designSurvey.fromJSON({ readOnly: true, readOnlyMode: "view", elements: [{ type: "matrixdynamic", name: "matrix", columns: createColumns(2), rowCount: 1 }] });
    expect(hasQuestions(designSurvey)).toBe(true);
  });

  test("a validation creates the questions", () => {
    const createWithData = (columns: Array<any>): SurveyModel => {
      const survey = createSurvey({ columns: columns });
      survey.data = { matrix: [{ a: 1 }, { a: 5 }] };
      getMatrix(survey).renderedTable;
      return survey;
    };
    const survey = createWithData([{ name: "a", cellType: "text", isRequired: true }, { name: "b", cellType: "text", isRequired: true }]);
    expect(survey.validate()).toBe(true);
    const names: Array<string> = [];
    survey.onValidateQuestion.add((_, options) => { names.push(options.name); });
    survey.validate();
    expect(names).toEqual(["a", "b", "a", "b", "matrix"]);
    // A select question drops an unknown choice, as it did.
    const selectSurvey = createWithData([{ name: "a", cellType: "dropdown", choices: [1, 2] }]);
    selectSurvey.validate();
    expect(selectSurvey.data).toEqual({ matrix: [{ a: 1 }, {}] });
    expect(getMatrix(selectSurvey).visibleRows[1].cells[0].question.viewDisplayText).toBe(readOnlyViewEmptyText);
  });

  test("a row written from code and another row count keep the table up to date", () => {
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(3, 2) };
    const matrix = getMatrix(survey);
    expect(getTexts(matrix)).toHaveLength(3);
    // The renderers read the text when the row reports a change.
    let texts: Array<string | undefined> = [];
    const row = getDataRows(matrix)[1];
    row.onPropertyChanged.add(() => { texts = getDataCells(row).map(cell => cell.viewText); });
    matrix.setRowValue(1, { c0: "new" });
    expect(texts).toEqual(["new", readOnlyViewEmptyText]);
    matrix.rowCount = 4;
    expect(getTexts(matrix)[3]).toEqual([readOnlyViewEmptyText, readOnlyViewEmptyText]);
    matrix.rowCount = 3;
    expect(getTexts(matrix).map(row => row[0])).toEqual(["v0-0", "new", "v2-0"]);
    matrix.visibleRows[2].cells[1].question.value = "typed";
    expect(getTexts(matrix)[2]).toEqual(["v2-0", undefined]);
    expect(survey.data.matrix[2]).toEqual({ c0: "v2-0", c1: "typed" });
  });

  test("a mobile matrix shows the column titles of the text cells", () => {
    const survey = createSurvey({ columns: createColumns(2) });
    survey.data = { matrix: createRecords(1, 2) };
    const matrix = getMatrix(survey);
    matrix.isMobile = true;
    const cells = getDataCells(getDataRows(matrix)[0]);
    expect(cells.map(cell => [cell.viewText, cell.showResponsiveTitle, cell.isVisible])).toEqual([["v0-0", true, true], ["v0-1", true, true]]);
  });

  test("the value checks and the plain data see every cell", () => {
    const json = { columns: [{ name: "a", cellType: "dropdown", choices: [1, 2] }] };
    const data = { matrix: [{ a: 1 }, { a: 5 }] };
    const run = (setup?: (survey: SurveyModel) => void) => {
      const survey = createSurvey(json, {}, setup);
      survey.data = data;
      getMatrix(survey).renderedTable;
      const plain = survey.getPlainData().map((item: any) => item.data.map((row: any) => row.data.map((cell: any) => cell.displayValue)));
      const displayValue = getMatrix(survey).displayValue;
      survey.clearIncorrectValues();
      return { plain, displayValue, data: survey.data };
    };
    expect(run()).toEqual(run(survey => survey.onMatrixCellCreated.add(() => { })));
  });
});
