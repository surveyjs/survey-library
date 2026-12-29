import { JsonObject, Serializer } from "../src/jsonobject";
import { QuestionDropdownModel } from "../src/question_dropdown";
import { QuestionMatrixDropdownModelBase } from "../src/question_matrixdropdownbase";
import { MatrixDropdownColumn } from "../src/question_matrixdropdowncolumn";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { QuestionTagboxModel } from "../src/question_tagbox";
import { SurveyModel } from "../src/survey";
import { Helpers } from "../src/helpers";
import { MatrixDropdownRowModel, QuestionMatrixDropdownModel } from "../src/question_matrixdropdown";
import { QuestionCheckboxModel } from "../src/question_checkbox";
import { ItemValue } from "../src/itemvalue";
import { settings } from "../src/settings";
import { setOldTheme } from "./oldTheme";
import { ProcessValue, ValueGetter } from "../src/conditions/conditionProcessValue";
import { describe, test, expect, afterEach, vi } from "vitest";
import { FunctionFactory } from "../src/functionsfactory";
import { germanSurveyStrings } from "../src/localization/german";
import { NumericValidator } from "../src/validator";
export * from "../src/localization/german";

describe("Survey_QuestionMatrixDropdownBase", () => {
  test(" 213 123sad d213 sadsd", () => {
    const matrix = new QuestionMatrixDropdownModelBase("q1");

    expect(matrix["generatedVisibleRows"], "generatedVisibleRows is null").toBeNull();
    expect(matrix.getAllErrors(), "getAllErrors method doesn't fall").toEqual([]);
  });
  test("allowAdaptiveActions", () => {
    const matrix = new QuestionMatrixDropdownModelBase("q1");
    matrix.detailPanelMode = "underRow";
    expect(matrix.allowAdaptiveActions, "matrix.allowAdaptiveActions").toBe(false);
    expect(matrix.getPanels()[0]["allowAdaptiveActions"], "matrix.panel.allowAdaptiveActions").toBe(true);

    matrix.allowAdaptiveActions = false;
    expect(matrix.allowAdaptiveActions, "matrix.allowAdaptiveActions").toBe(false);
    expect(matrix.getPanels()[0]["allowAdaptiveActions"], "matrix.panel.allowAdaptiveActions").toBe(false);
    matrix.detailPanelMode = "none";
    matrix.allowAdaptiveActions = true;
    expect(matrix.allowAdaptiveActions, "matrix.allowAdaptiveActions, #1").toBe(true);
    matrix.allowAdaptiveActions = false;
    expect(matrix.allowAdaptiveActions, "matrix.allowAdaptiveActions, #2").toBe(false);
  });

  test("verticalLayout when isMobile set 'true'", () => {
    var survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          rowCount: 2,
          transposeData: true,
          columns: [{ name: "col1" }, { name: "col2" }, { name: "col3" }],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    matrix.renderedTable;
    expect(!!matrix.getPropertyValue("renderedTable")).toBeTruthy();
    expect(matrix.isColumnLayoutHorizontal).toBeFalsy();
    matrix.isMobile = true;
    expect(matrix.isColumnLayoutHorizontal).toBeTruthy();
    expect(!!matrix.getPropertyValue("renderedTable")).toBeFalsy();
  });
  test("Change templateQuestion on changing cellType faster reacting onPropertyChanged", () => {
    const column = new MatrixDropdownColumn("col1");
    expect(column.cellType).toBe("default");
    expect(column.templateQuestion.getType()).toBe("dropdown");
    column.registerPropertyChangedHandlers(["cellType"], () => {
      expect(column.cellType).toBe("text");
      expect(column.templateQuestion.getType()).toBe("text");
    });
    column.cellType = "text";
  });
  test("visible attribute for min property  should return true for text question with inputType number/month", () => {
    const column = new MatrixDropdownColumn("col1");
    expect(column.cellType).toBe("default");
    const property = Serializer.findProperty("text", "min");
    expect(property.visibleIf(column), "cell type is default").toBe(false);
    column.cellType = "text";
    expect(property.visibleIf(column), "inputType is text").toBe(false);
    (<any>column).inputType = "number";
    expect(property.visibleIf(column), "inputType is number").toBe(true);
    (<any>column).inputType = "month";
    expect(property.visibleIf(column), "inputType is month").toBe(true);
    (<any>column).inputType = "text";
    expect(property.visibleIf(column), "inputType is text").toBe(false);
  });
  test("table vertical align and alternate rows", () => {
    var survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
        },
      ],
    });
    setOldTheme(survey);

    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");

    matrix.cssClasses.root = "rootClass";
    matrix.cssClasses.body = "bodyClass";
    matrix.cssClasses.bodyAlternativeRows = "bodyAlternativeRowsClass";
    matrix.cssClasses.rootAlternateRows = "rootAlternateRowsClass";
    matrix.cssClasses.rootVerticalAlignTop = "rootVerticalAlignTopClass";
    matrix.cssClasses.rootVerticalAlignMiddle = "rootVerticalAlignMiddleClass";

    expect(matrix.getTableCss(), "table css is rootVerticalAlignMiddleClass").toBe("rootClass rootVerticalAlignMiddleClass");
    expect(matrix.getTableBodyCss(), "table body css is bodyClass").toBe("bodyClass");
    matrix.verticalAlign = "top";
    expect(matrix.getTableCss(), "default table css is rootVerticalAlignTopClass").toBe("rootClass rootVerticalAlignTopClass");
    expect(matrix.getTableBodyCss(), "table body css is bodyClass").toBe("bodyClass");
    matrix.alternateRows = true;
    expect(matrix.getTableCss(), "table css is rootAlternateRowsClass rootVerticalAlignMiddleClass").toBe("rootClass rootVerticalAlignTopClass");
    expect(matrix.getTableBodyCss(), "table body css is bodyClass bodyAlternativeRowsClass").toBe("bodyClass bodyAlternativeRowsClass");
  });

  test("table autocolumn width", () => {
    var survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrixd",
          columns: ["c"]
        },
        {
          type: "matrix",
          name: "matrix",
        },
      ],
    });

    const matrixd = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrixd");
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");

    matrix.cssClasses.root = "rootClass";
    matrix.cssClasses.columnsAutoWidth = "rootColumnsAutoWidth";
    matrix.cssClasses.rootVerticalAlignMiddle = "";

    matrixd.cssClasses.root = "rootClass";
    matrixd.cssClasses.columnsAutoWidth = "rootColumnsAutoWidth";
    matrixd.cssClasses.rootVerticalAlignMiddle = "";

    expect(matrix.getTableCss(), "matrix").toBe("rootClass rootColumnsAutoWidth");
    expect(matrixd.getTableCss(), "matrixd").toBe("rootClass rootColumnsAutoWidth");

    matrixd.columns[0].width = "100px";
    expect(matrixd.getTableCss(), "matrixd").toBe("rootClass");

    matrixd.columns[0].width = "";
    survey.setIsMobile(true);
    expect(matrix.getTableCss(), "matrix mobile").toBe("rootClass");
    expect(matrixd.getTableCss(), "matrixd mobile").toBe("rootClass");
  });

  test("column.templateQuestion has set parentQuestion", () => {
    var survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }]
        },
      ],
    });

    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.columns[0].templateQuestion.parentQuestion.name, "question name is set").toBe("matrix");
    const matrix2 = new QuestionMatrixDropdownModelBase("q1");
    const col = matrix2.addColumn("col1");
    expect(col.templateQuestion.parentQuestion.name, "column created from code has parentQuestion").toBe("q1");
  });
  test("column cell css classes by column cellType test", () => {
    var survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdropdown",
          "name": "matrix",
          "title": "Please tells us your opinion about JavaScript MVVM frameworks",
          "horizontalScroll": true,
          "columnMinWidth": "130px",
          "choices": [
            "Excelent",
            "Good",
            "Average",
            "Fair",
            "Poor"
          ],
          "columns": [
            {
              "name": "using",
              "title": "Do you use it?",
              "choices": [
                "Yes", "No"
              ],
              "cellType": "radiogroup"
            },
            {
              "name": "experience",
              "title": "How long do you use it?",
              "cellType": "dropdown",
              "choices": [
                {
                  "value": 5,
                  "text": "3-5 years"
                }, {
                  "value": 2,
                  "text": "1-2 years"
                }, {
                  "value": 1,
                  "text": "less then a year"
                }
              ]
            },
            {
              "name": "strength",
              "title": "What is main strength?",
              "choices": [
                "Easy", "Compact", "Fast", "Powerfull"
              ],
              "cellType": "checkbox"
            },
            {
              "name": "knowledge",
              "title": "Please describe your experience",
              "cellType": "comment"
            }, {
              "name": "rate",
              "title": "Please rate the framework itself"
            }
          ],
          "rows": [
            {
              "value": "angularv1",
              "text": "angularjs v1.x"
            }, {
              "value": "angularv2",
              "text": "angularjs v2"
            }, {
              "value": "knockoutjs"
            }, {
              "value": "reactjs"
            }
          ]
        }
      ]
    });
    setOldTheme(survey);
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.renderedTable.headerRow.cells.length).toBe(6);
    expect(matrix.renderedTable.headerRow.cells[0].className, "empty column").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
    expect(matrix.renderedTable.headerRow.cells[1].className, "column 1").toBe("sv_matrix_cell_header sv_matrix_cell--radiogroup");
    expect(matrix.renderedTable.headerRow.cells[2].className, "column 2").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
    expect(matrix.renderedTable.headerRow.cells[3].className, "column 3").toBe("sv_matrix_cell_header sv_matrix_cell--checkbox");
    expect(matrix.renderedTable.headerRow.cells[4].className, "column 4").toBe("sv_matrix_cell_header sv_matrix_cell--comment");
    expect(matrix.renderedTable.headerRow.cells[5].className, "column 5").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");

  });

  test("column cell css classes for vertical layout", () => {
    var survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdropdown",
          "name": "question1",
          "columns": [
            {
              "name": "Column 1"
            },
            {
              "name": "Column 2"
            }
          ],
          "columnLayout": "vertical",
          "choices": [
            1,
            2,
            3,
            4,
            5
          ],
          "rows": [
            "Row 1",
            "Row 2"
          ]
        }
      ]
    });

    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("question1");
    expect(matrix.renderedTable.headerRow.cells.length).toBe(3);
    const cssHeader = survey.css.matrixdropdown.headerCell;
    expect(matrix.renderedTable.headerRow.cells[1].className, "column 1").toBe(cssHeader);
    expect(matrix.renderedTable.headerRow.cells[2].className, "column 2").toBe(cssHeader);
  });

  test("column cell css classes by matrix cellType test", () => {
    var survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdropdown",
          "name": "matrix",
          "title": "Please tells us your opinion about JavaScript MVVM frameworks",
          "horizontalScroll": true,
          "columnMinWidth": "130px",
          "cellType": "dropdown",
          "choices": [
            "Excelent",
            "Good",
            "Average",
            "Fair",
            "Poor"
          ],
          "columns": [
            {
              "name": "using",
              "title": "Do you use it?",
              "choices": [
                "Yes", "No"
              ],
            },
            {
              "name": "experience",
              "title": "How long do you use it?",
              "choices": [
                {
                  "value": 5,
                  "text": "3-5 years"
                }, {
                  "value": 2,
                  "text": "1-2 years"
                }, {
                  "value": 1,
                  "text": "less then a year"
                }
              ]
            },
            {
              "name": "strength",
              "title": "What is main strength?",
              "choices": [
                "Easy", "Compact", "Fast", "Powerfull"
              ],
            },
            {
              "name": "knowledge",
              "title": "Please describe your experience",
            }, {
              "name": "rate",
              "title": "Please rate the framework itself"
            }
          ],
          "rows": [
            {
              "value": "angularv1",
              "text": "angularjs v1.x"
            }, {
              "value": "angularv2",
              "text": "angularjs v2"
            }, {
              "value": "knockoutjs"
            }, {
              "value": "reactjs"
            }
          ]
        }
      ]
    });
    setOldTheme(survey);
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.renderedTable.headerRow.cells.length).toBe(6);
    expect(matrix.renderedTable.headerRow.cells[0].className, "empty column").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
    expect(matrix.renderedTable.headerRow.cells[1].className, "column 1").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
    expect(matrix.renderedTable.headerRow.cells[2].className, "column 2").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
    expect(matrix.renderedTable.headerRow.cells[3].className, "column 3").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
    expect(matrix.renderedTable.headerRow.cells[4].className, "column 4").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
    expect(matrix.renderedTable.headerRow.cells[5].className, "column 5").toBe("sv_matrix_cell_header sv_matrix_cell--dropdown");
  });
  test("Incorrect default value in matrix dropdown", () => {
    var survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          defaultValueExpression: "no",
          columns: [
            {
              name: "col1",
            },
          ],
          rows: [
            "row 1",
            "row 2",
          ]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    matrix.renderedTable;
    expect(!!matrix.getPropertyValue("renderedTable")).toBeTruthy();
  });
  test("Incorrect default value in matrix dynamic", () => {
    var survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          defaultValueExpression: "no",
          columns: [
            {
              name: "col1",
            },
          ],
          rowCount: 2
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    matrix.renderedTable;
    expect(!!matrix.getPropertyValue("renderedTable")).toBeTruthy();
  });
  test("matrix dropdown getElementsInDesign", () => {
    var survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }, { name: "col2" }]
        },
      ],
    });

    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    var elements = matrix.getElementsInDesign();
    expect(elements.length).toBe(2);
    expect(elements[0]).toBe(matrix.columns[0]);
    expect(elements[1]).toBe(matrix.columns[1]);
  });
  test("Check matrixdropdown cells cssClasses with showInMultipleColumns", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          rows: ["row1"],
          columns: [
            {
              "name": "col1",
              "cellType": "radiogroup",
              "showInMultipleColumns": true,
              "isRequired": true,
              "choices": [
                "Item 1",
                "Item 2",
              ]
            },
            {
              "name": "col2",
              "cellType": "checkbox",
              "showInMultipleColumns": true,
              "isRequired": true,
              "choices": [
                "Item 1",
                "Item 2",
              ]
            }
          ]
        },
      ],
    });
    setOldTheme(survey);
    survey.css = {
      matrixdropdown: {
        headerCell: "custom-header-cell",
        itemCell: "custom-item-cell",
        radioCell: "custom-radio-item-cell",
        checkboxCell: "custom-checkbox-item-cell"
      }
    };

    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const renderedTable = matrix.renderedTable;
    expect(renderedTable.headerRow.cells[1].className).toBe("custom-header-cell");
    expect(renderedTable.rows[1].cells[1].className).toBe("sv_matrix_cell custom-item-cell custom-radio-item-cell");
    expect(renderedTable.rows[1].cells[3].className).toBe("sv_matrix_cell custom-item-cell custom-checkbox-item-cell");
  });
  test("Choice cells of columns shown in multiple columns keep the item cell classes in the transposed layout, Bug#12485", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          transposeData: true,
          rows: ["row1", "row2"],
          columns: [
            { name: "col1", cellType: "radiogroup", showInMultipleColumns: true, choices: ["Item 1", "Item 2"] },
            { name: "col2", cellType: "checkbox", showInMultipleColumns: true, choices: ["Item 1", "Item 2"] }
          ]
        },
      ],
    });
    setOldTheme(survey);
    survey.css = {
      matrixdropdown: {
        itemCell: "custom-item-cell",
        radioCell: "custom-radio-item-cell",
        checkboxCell: "custom-checkbox-item-cell"
      }
    };

    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const choiceRows = matrix.renderedTable.rows.filter(row => !row.isErrorsRow);
    expect(choiceRows.length, "a row per choice of each column").toBe(4);
    const cellClasses = choiceRows.map(row => row.cells.slice(1).map(cell => cell.className));
    const radioCss = "sv_matrix_cell custom-item-cell custom-radio-item-cell";
    const checkboxCss = "sv_matrix_cell custom-item-cell custom-checkbox-item-cell";
    expect(cellClasses).toEqual([
      [radioCss, radioCss],
      [radioCss, radioCss],
      [checkboxCss, checkboxCss],
      [checkboxCss, checkboxCss]
    ]);
  });
  test("Check matrixdropdown cells cssClasses with showInMultipleColumns", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          rows: ["row1"]
        },
      ],
    });
    let columnName = "";
    survey.onMatrixColumnAdded.add((sender, options) => {
      columnName = options.column.name;
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    matrix.addColumn("col1");
    expect(columnName, "The event raised correctly").toBe("col1");
    matrix.columns.push(new MatrixDropdownColumn("col2"));
    expect(columnName, "The event raised correctly on adding into array").toBe("col2");
  });

  test("Check matrixdropdown default column min widths", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          rows: ["row1"],
          columns: [
            {
              "name": "file",
              "cellType": "file",
            },
            {
              "name": "description",
              "cellType": "comment",
            }]
        },
      ],
    });
    const question = <QuestionMatrixDropdownModelBase>survey.getAllQuestions()[0];
    expect(question.getColumnWidth(question.columns[0])).toBe("240px");
    expect(question.getColumnWidth(question.columns[1])).toBe("200px");

    question.columnMinWidth = "300px";
    expect(question.getColumnWidth(question.columns[0])).toBe("300px");
    expect(question.getColumnWidth(question.columns[1])).toBe("300px");

    question.columns[0].minWidth = "320px";
    question.columns[1].minWidth = "340px";

    expect(question.getColumnWidth(question.columns[0])).toBe("320px");
    expect(question.getColumnWidth(question.columns[1])).toBe("340px");

  });
  class TestElementWrapperSurveyModel extends SurveyModel {
    constructor(json: any) {
      super(json);
    }
    public getElementWrapperComponentName(element: any, reason?: string): string {
      this.reason = "name->" + reason;
      return super.getElementWrapperComponentName(element, reason);
    }
    public getElementWrapperComponentData(element: any, reason?: string): string {
      this.reason = "data->" + reason;
      return super.getElementWrapperComponentData(element, reason);
    }
    public reason?: string;
  }

  test("getCellWrapper name and data", () => {
    var json = {
      elements: [
        {
          type: "matrixdynamic",
          name: "q1",
          columns: [
            {
              name: "Column 1",
              totalType: "sum",
            },
          ],
          rows: ["First"]
        },
      ],
    };
    var survey = new TestElementWrapperSurveyModel(json);
    var matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");

    var totalRow = matrix.visibleTotalRow;
    var totalCell = totalRow.cells[0];
    matrix.getCellWrapperComponentName(totalCell);
    expect(survey.reason, "Total cell component name").toBe("name->row-footer");
    matrix.getCellWrapperComponentData(totalCell);
    expect(survey.reason, "Total cell component data").toBe("data->row-footer");

    var ordinaryRow = matrix.visibleRows[0];
    var ordinaryCell = ordinaryRow.cells[0];
    matrix.getCellWrapperComponentName(ordinaryCell);
    expect(survey.reason, "Ordinary cell component name").toBe("name->cell");
    matrix.getCellWrapperComponentData(ordinaryCell);
    expect(survey.reason, "Ordinary cell component data").toBe("data->cell");
  });
  test("Rows with value = 0, Bug#6370", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "q1",
          columns: [{ name: "col1", cellType: "text" }],
          rows: [0, 1, 2]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    expect(matrix.visibleRows.length, "Three rows has been created").toBe(3);
    expect(matrix.visibleRows[0].rowName, "The rowName is 0").toBe(0);
    matrix.visibleRows[0].cells[0].question.value = "val1";
    expect(survey.data, "Set row value correctly").toEqual({ q1: { 0: { col1: "val1" } } });
  });
  test("survey.onPropertyValueChangedCallback on column property changed", () => {
    var survey = new SurveyModel({
      elements: [
        { type: "matrixdynamic", name: "q", columns: [{ cellType: "expression", name: "col1" }] }]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q");
    const column = matrix.columns[0];
    let counter = 0;
    let propertyName;
    survey.onPropertyValueChangedCallback = (
      name: string,
      oldValue: any,
      newValue: any,
      sender: SurveyModel,
      arrayChanges: any
    ) => {
      counter++;
      propertyName = name;
    };
    expect(counter, "initial").toBe(0);
    column.title = "col title";
    expect(counter, "callback called, #1").toBe(1);
    expect(propertyName, "title is changed, #2").toBe("title");
    column["expression"] = "today()";
    expect(counter, "callback called, #3").toBe(2);
    expect(propertyName, "expression is changed, #4").toBe("expression");
  });
  test("Column width is not loaded, bug in Creator #4303", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "q1",
          columns: [{ name: "col1", width: "222px" }],
          rows: [0, 1, 2]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    expect(matrix.columns.length, "There is one column").toBe(1);
    expect(matrix.columns[0].width, "column width is loaded correctly").toBe("222px");
  });
  test("Error location from survey/matrix/properties", () => {
    const survey = new SurveyModel({
      questionErrorLocation: "bottom",
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: [0],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q1" }],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    row.showDetailPanel();
    const qCell = row.cells[0].question;
    const qDetail = row.detailPanel.getQuestionByName("q1");
    expect(qCell, "qCell").toBeTruthy();
    expect(qDetail, "qDetail").toBeTruthy();
    expect(qCell.getErrorLocation(), "cell, #1").toBe("bottom");
    expect(qDetail.getErrorLocation(), "question in detail panel, #1").toBe("bottom");
    matrix.errorLocation = "top";
    expect(qCell.getErrorLocation(), "cell, #2").toBe("top");
    expect(qDetail.getErrorLocation(), "question in detail panel, #2").toBe("top");
    matrix.cellErrorLocation = "bottom";
    expect(qCell.getErrorLocation(), "cell, #3").toBe("bottom");
    expect(qDetail.getErrorLocation(), "question in detail panel, #3").toBe("top");
    matrix.cellErrorLocation = "default";
    matrix.detailErrorLocation = "bottom";
    expect(qCell.getErrorLocation(), "cell, #4").toBe("top");
    expect(qDetail.getErrorLocation(), "question in detail panel, #4").toBe("bottom");
  });
  test("Set incorrect value into matrix dropdown", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1", cellType: "text" }],
          rows: ["row1"],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    matrix.value = "a string";
    matrix.value = 4;
    matrix.value = ["a string"];
    expect(matrix.isEmpty(), "Do not allow to set incorrect values").toBe(true);
    expect(matrix.value, "matrix value is empty, #1").toBeFalsy();
    survey.data = { matrix: "a string" };
    expect(matrix.isEmpty(), "Do not allow to set incorrect values from data").toBe(true);
    expect(matrix.value, "matrix value is empty, #2").toBeFalsy();
    survey.data = { matrix: { row1: 1 } };
    expect(matrix.isEmpty(), "Set correct value").toBe(false);
  });
  test("column.visible property", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [
            { name: "col1", cellType: "text" },
            { name: "col2", cellType: "text", visible: false },
            { name: "col3", cellType: "text" }
          ],
          rows: ["row1"],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.columns[0].visible, "The default column.visible is true").toBe(true);
    expect(matrix.columns[1].visible, "The second column.visible is false").toBe(false);
    let table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: One column is invisible, #1").toBe(1 + 2);
    expect(table.rows[1].cells.length, "Row: One column is invisible, #1").toBe(1 + 2);
    expect(table.headerRow.cells[2].headers, "The second column is col3, #1").toBe("col3");
    matrix.columns[1].visible = true;
    expect(table).not.toBe(matrix.renderedTable);
    table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: All columns are visible, #2").toBe(1 + 3);
    expect(table.rows[1].cells.length, "Row: All columns are visible, #2").toBe(1 + 3);
    expect(table.headerRow.cells[2].headers, "The second column is col2, #2").toBe("col2");
    matrix.columns[2].visible = false;
    table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: the last column is invisible, #3").toBe(1 + 2);
    expect(table.rows[1].cells.length, "Row: the last column is invisible, #3").toBe(1 + 2);
    expect(table.headerRow.cells[2].headers, "The last column is col2, #3").toBe("col2");
  });
  test("column.visible property and design time", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [
            { name: "col1", cellType: "text" },
            { name: "col2", cellType: "text", visible: false },
            { name: "col3", cellType: "text" }
          ],
          rows: ["row1"],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.columns[0].visible, "Column is visible by default").toBe(true);
    expect(matrix.columns[1].visible, "visible property is false").toBe(false);
    expect(matrix.columns[1].hasVisibleCell, "It is visible").toBe(true);
    let table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: One column is invisible, but it is visible in design-time, #1").toBe(1 + 3);
    expect(table.rows[1].cells.length, "Row: One column is invisible, but it is visible in design-time, #1").toBe(1 + 3);
    expect(table.headerRow.cells[3].headers, "The last column is col3, #1").toBe("col3");
    matrix.columns[2].visible = false;
    table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: Two columns are invisible, but it is visible in design-time, #2").toBe(1 + 3);
    expect(table.rows[1].cells.length, "Row: Two columns are invisible, but it is visible in design-time, #2").toBe(1 + 3);
    expect(table.headerRow.cells[3].headers, "The last column is col3, #2").toBe("col3");
  });
  test("question.resetValueIf, basic functionality", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            { name: "q1", cellType: "text" },
            { name: "q2", cellType: "text", resetValueIf: "{row.q1} = 1" },
            { name: "q3", cellType: "text" },
          ]
        }
      ]
    });
    const matrix = survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    const q1 = row.getQuestionByName("q1");
    const q2 = row.getQuestionByName("q2");
    const q3 = row.getQuestionByName("q3");
    const col2 = matrix.getColumnByName("q2");
    expect(col2.resetValueIf, "Load from JSON, column").toBe("{row.q1} = 1");
    expect(q2.resetValueIf, "Load from JSON, question").toBe("{row.q1} = 1");
    q2.value = "abc";
    q1.value = 2;
    expect(q2.value, "value is set").toBe("abc");
    q1.value = 1;
    expect(q2.isEmpty(), "value is cleared").toBe(true);
    q2.value = "edf";
    expect(q2.value, "value is set, #2").toBe("edf");
    q3.value = 3;
    expect(q2.value, "value is set, #3").toBe("edf");
  });
  test("question.resetValueIf & quesiton.defaultValueExpression", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [{
            name: "q1",
            cellType: "text"
          },
          {
            name: "q2",
            cellType: "text",
            resetValueIf: "{row.q1} = 1",
            defaultValueExpression: "iif({row.q3} > 2, {row.q3}, '')"
          },
          {
            name: "q3", cellType: "text"
          }]
        }
      ]
    });
    const matrix = survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    const q1 = row.getQuestionByName("q1");
    const q2 = row.getQuestionByName("q2");
    const q3 = row.getQuestionByName("q3");
    q2.value = "abc";
    q3.value = 3;
    expect(q2.value, "value is set directly").toBe("abc");
    q1.value = 1;
    expect(q2.value, "value is set from defaultValueExpression").toBe(3);
    q2.value = "edf";
    expect(q2.value, "value is set directly, #2").toBe("edf");
    q3.value = 4;
    expect(q2.value, "value is set directly, #3").toBe("edf");
  });
  test("question.resetValueIf based on root and row questions", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            { name: "q1", cellType: "text" },
            { name: "q2", cellType: "text", resetValueIf: "{row.q1} = 1 and {q4}=4" },
            { name: "q3", cellType: "text" },
          ]
        },
        { type: "text", name: "q4" }
      ]
    });
    const matrix = survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    const q1 = row.getQuestionByName("q1");
    const q2 = row.getQuestionByName("q2");
    const q3 = row.getQuestionByName("q3");
    const q4 = survey.getQuestionByName("q4");
    q2.value = "abc";
    expect(q2.value, "q2.value #1").toBe("abc");
    q1.value = 1;
    expect(q2.value, "q2.value #2").toBe("abc");
    q4.value = 4;
    expect(q2.isEmpty(), "q2.value #3").toBe(true);
    q2.value = "abc";
    q1.value = 2;
    expect(q2.value, "q2.value #4").toBe("abc");
    q1.value = 1;
    expect(q2.isEmpty(), "q2.value #5").toBe(true);
  });
  test("question.resetValueIf, cycle calls", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 1,
          "columns": [
            {
              "name": "dog",
              "cellType": "checkbox",
              "resetValueIf": "{row.none} notempty",
              "choices": ["dog"]
            },
            {
              "name": "cat",
              "cellType": "checkbox",
              "resetValueIf": "{row.none} notempty",
              "choices": ["cat"]
            },
            {
              "name": "none",
              "cellType": "checkbox",
              "resetValueIf": "{row.dog} notempty or {row.cat} notempty",
              "choices": ["none"]
            }]
        }
      ]
    });
    const row = survey.getQuestionByName("matrix").visibleRows[0];
    const q1 = row.getQuestionByName("dog");
    const q2 = row.getQuestionByName("cat");
    const q3 = row.getQuestionByName("none");
    q1.value = ["dog"];
    q2.value = ["cat"];
    expect([...(q1.value)], "q1.value #1").toEqual(["dog"]);
    expect([...(q2.value)], "q2.value #1").toEqual(["cat"]);
    expect(q3.isEmpty(), "q3.value #1").toBe(true);
    q3.value = ["none"];
    expect(q1.isEmpty(), "q1.value #2").toBe(true);
    expect(q2.isEmpty(), "q2.value #2").toBe(true);
    expect([...(q3.value)], "q3.value #2").toEqual(["none"]);
    q1.value = ["dog"];
    expect([...(q1.value)], "q1.value #3").toEqual(["dog"]);
    expect(q3.isEmpty(), "q2.value #3").toBe(true);
    expect(q3.isEmpty(), "q3.value #3").toBe(true);
  });
  test("question.setValueIf, basic functionality", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            { name: "q1", cellType: "text" },
            { name: "q2", cellType: "text", setValueIf: "{row.q1} = 1", setValueExpression: "{row.q1} + {row.q3}" },
            { name: "q3", cellType: "text" },
          ]
        }
      ]
    });
    const matrix = survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    const q1 = row.getQuestionByName("q1");
    const q2 = row.getQuestionByName("q2");
    const q3 = row.getQuestionByName("q3");
    const col2 = matrix.getColumnByName("q2");
    expect(col2.setValueIf, "Load from JSON, column.setValueIf").toBe("{row.q1} = 1");
    expect(q2.setValueIf, "Load from JSON, question.setValueIf").toBe("{row.q1} = 1");
    expect(col2.setValueExpression, "Load from JSON, column.setValueExpression").toBe("{row.q1} + {row.q3}");
    expect(q2.setValueExpression, "Load from JSON, question.setValueExpression").toBe("{row.q1} + {row.q3}");
    q2.value = "abc";
    q1.value = 2;
    q3.value = 3;
    expect(q2.value, "value is set").toBe("abc");
    q1.value = 1;
    expect(q2.value, "value is set correctly").toBe(4);
    q2.value = "edf";
    expect(q2.value, "value is set, #2").toBe("edf");
    q3.value = 5;
    expect(q2.value, "value is set, #3").toBe(1 + 5);
    q2.value = "klm";
    expect(q2.value, "value is set, #4").toBe("klm");
    q1.value = 2;
    expect(q2.value, "value is set, #5").toBe("klm");
    q3.value = 5;
    expect(q2.value, "value is set, #6").toBe("klm");
  });
  test("cell.setValueExpression for matrix on the second page, Bug#9942", () => {
    const survey = new SurveyModel({
      pages: [{
        elements: [
          {
            type: "matrixdynamic",
            name: "matrix1",
            valueName: "matrix",
            rowCount: 1,
            columns: [{ name: "q1", cellType: "text" }],
          }
        ]
      },
      {
        elements: [
          {
            type: "matrixdynamic",
            name: "matrix2",
            valueName: "matrix",
            columns: [
              { name: "q2", cellType: "text", setValueExpression: "{row.q1} + {row.q3}" },
              { name: "q3", cellType: "text" },
            ]
          },
        ]
      }
      ]
    });
    const matrix1 = survey.getQuestionByName("matrix1");
    const matrix2 = survey.getQuestionByName("matrix2");
    matrix1.visibleRows[0].cells[0].question.value = 10;
    matrix1.addRow();
    matrix1.visibleRows[1].cells[0].question.value = 20;
    survey.nextPage();
    const rows = matrix2.visibleRows;
    expect(rows.length, "rows count").toBe(2);
    expect(rows[0].getQuestionByName("q2").value, "q2 value, row 1").toBe(10);
    expect(rows[1].getQuestionByName("q2").value, "q2 value, row 2").toBe(20);
    rows[0].getQuestionByName("q3").value = 5;
    expect(rows[0].getQuestionByName("q2").value, "q2 value, row 1").toBe(15);
  });
  test("question.onHidingContent", () => {
    const survey = new SurveyModel({
      questionErrorLocation: "bottom",
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: ["item1"],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q1" }],
        },
      ],
    });
    let counter1 = 0;
    let counter2 = 0;
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    row.getQuestionByName("col1").onHidingContent = (): void => { counter1++; };
    row.showDetailPanel();
    row.detailPanel.getQuestionByName("q1").onHidingContent = (): void => { counter2++; };
    row.hideDetailPanel();
    expect(counter2, "Close detail").toBe(1);
    row.showDetailPanel();
    row.detailPanel.getQuestionByName("q1").onHidingContent = (): void => { counter2++; };
    survey.doComplete();
    expect(counter1, "cell on complete").toBe(1);
    expect(counter2, "detail questions").toBe(2);
  });
  test("checkIfValueInRowDuplicated has only one duplicated error", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          columns: [{ name: "col1", isUnique: true }]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    matrix.value = [{ col1: "a" }, { col1: "a" }];
    const row = matrix.visibleRows[0];
    const q = row.getQuestionByColumnName("col1");
    matrix.checkIfValueInRowDuplicated(row, q);
    matrix.checkIfValueInRowDuplicated(row, q);
    matrix.checkIfValueInRowDuplicated(row, q);
    expect(q.errors.length, "One error only").toBe(1);
    expect(q.errors[0].getErrorType(), "Correct error is added").toBe("keyduplicationerror");
  });
  test("Cell question title and question.locTitle.renderedHtml & localization for matrixdropdown", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: ["item1"]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const cellQuestion = matrix.visibleRows[0].cells[0].question;
    expect(cellQuestion.title, "Question title is column title").toBe("col1");
    expect(cellQuestion.locTitle.renderedHtml, "Question rendered title is prepared for accessibility").toBe("row item1, column col1");
    survey.locale = "de";
    expect(cellQuestion.title, "Question title is column title, #de").toBe("col1");
    expect(cellQuestion.locTitle.renderedHtml, "Question rendered title is prepared for accessibility, #de").toBe("zeile item1, spalte col1");
  });
  test("Cell question title and question.locTitle.renderedHtml & localizationfor matrixdynamic", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          columns: [{ name: "col1" }],
          rowCount: 1
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const cellQuestion = matrix.visibleRows[0].cells[0].question;
    expect(cellQuestion.title, "Question title is column title").toBe("col1");
    expect(cellQuestion.locTitle.renderedHtml, "Question rendered title is prepared for accessibility").toBe("row 1, column col1");
    survey.locale = "de";
    expect(cellQuestion.title, "Question title is column title, #de").toBe("col1");
    expect(cellQuestion.locTitle.renderedHtml, "Question rendered title is prepared for accessibility, #de").toBe("zeile 1, spalte col1");
  });
  test("checkIfValueInRowDuplicated has only one duplicated error", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "state": "collapsed",
          "columns": [

            {
              "name": "col1",
              "cellType": "dropdown",
              "choices": ["a", "b"],
              "showOtherItem": true,
              "storeOthersAsComment": true
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.columns.length, "There is one column, it is loaded correctly").toBe(1);
  });
  test("checkIfValueInRowDuplicated has only one duplicated error", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 1,
          "columns": [
            {
              "name": "col1",
              "cellType": "dropdown",
              "choices": ["a", "b"],
              "choicesMin": 1,
              "choicesMax": 10
            }
          ],
          detailPanelMode: "underRow",
          detailElements: [{
            "name": "q1",
            "type": "dropdown",
            "choices": ["a", "b"],
            "choicesMin": 1,
            "choicesMax": 10
          }],
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    const cellQuestion = <QuestionDropdownModel>row.cells[0].question;
    row.showDetailPanel();
    const panelQuestion = <QuestionDropdownModel>row.detailPanel.questions[0];
    expect(panelQuestion.choicesMin, "choicesMin is here").toBe(1);
    expect(panelQuestion.choicesMax, "choicesMax is here").toBe(10);
    expect(panelQuestion.visibleChoices.length, "cell question visibleChoices").toBe(12);
  });
  test("checkIfValueInRowDuplicated has only one duplicated error", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdropdown",
          "name": "matrix1",
          "columns": [{ "name": "col1" }],
          "choices": [1, 2, 3],
          "cellType": "tagbox",
          "rows": ["Row 1"]
        },
        {
          "type": "matrixdynamic",
          "name": "matrix2",
          "columns": [{ "name": "col1", "cellType": "tagbox" }],
          "choices": [1, 2, 3, 4],
        }
      ]
    });
    const matrix1 = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix1");
    const matrix2 = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix2");
    const row1 = matrix1.visibleRows[0];
    const row2 = matrix2.visibleRows[0];
    const cellQuestion1 = <QuestionTagboxModel>row1.cells[0].question;
    const cellQuestion2 = <QuestionTagboxModel>row2.cells[0].question;
    expect(cellQuestion1.getType(), "type #1").toBe("tagbox");
    expect(cellQuestion2.getType(), "type #2").toBe("tagbox");
    expect(cellQuestion1.choices.length, "choices #1").toBe(3);
    expect(cellQuestion2.choices.length, "choices #2").toBe(4);
  });
  test("Do not resetTable for always invisible column", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 1,
          "columns": [
            {
              "name": "col1",
              "cellType": "text"
            },
            {
              "name": "col2",
              "cellType": "text",
              "visibleIf": "false"
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const cellQuestion = matrix.visibleRows[0].cells[0].question;
    const table = matrix.renderedTable;
    table["$ref"] = "ref1";
    cellQuestion.value = "test";
    expect(matrix.renderedTable["$ref"], "Do not recreate the rendered table").toBe("ref1");
  });
  test("survey.onMatrixDetailPanelVisibleChanged event", () => {
    const survey = new SurveyModel({
      questionErrorLocation: "bottom",
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: [0],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q1" }],
        },
      ],
    });
    const actions = new Array<string>();
    survey.onMatrixDetailPanelVisibleChanged.add((sender, options) => {
      const action = (options.visible ? "show" : "hide") + ":" + options.rowIndex;
      actions.push(action);
      if (options.visible) {
        options.detailPanel.getQuestionByName("q1").title = "Question 1";
      }
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    row.showDetailPanel();
    const qDetail = row.detailPanel.getQuestionByName("q1");
    expect(qDetail.title, "set title").toBe("Question 1");
    row.hideDetailPanel();
    expect(actions, "check actions").toEqual(["show:0", "hide:0"]);
  });
  test("row.ensureDetailPanel creates the panel without expanding the row or firing onMatrixDetailPanelVisibleChanged", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [{ name: "col1", cellType: "text" }],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q1" }],
        },
      ],
    });
    survey.data = { matrix: [{ col1: "a", q1: "b" }] };
    const actions = new Array<string>();
    survey.onMatrixDetailPanelVisibleChanged.add((_, options) => {
      actions.push((options.visible ? "show" : "hide") + ":" + options.rowIndex);
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    row.ensureDetailPanel();
    const panel = row.detailPanel;
    expect(!!panel, "the panel is created, #1").toBe(true);
    expect(panel.getQuestionByName("q1").value, "the panel holds the row value, #1").toBe("b");
    expect(row.isDetailPanelShowing, "the row is not expanded, #1").toBe(false);
    expect(actions, "no event, #1").toEqual([]);
    row.ensureDetailPanel();
    expect(row.detailPanel === panel, "a second call keeps the panel, #2").toBe(true);
    row.showDetailPanel();
    expect(row.detailPanel === panel, "showing the row reuses the panel, #3").toBe(true);
    expect(row.isDetailPanelShowing, "the row is expanded, #3").toBe(true);
    expect(actions, "the event fires on show only, #3").toEqual(["show:0"]);
  });
  test("column.visibleIf", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 3,
          "columns": [
            {
              "name": "col1",
              "cellType": "text"
            },
            {
              "name": "col2",
              "cellType": "text",
              "visibleIf": "{row.col1} = 1"
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const column: MatrixDropdownColumn = matrix.columns[1];
    const rows = matrix.visibleRows;
    const row0Cell1 = rows[0].cells[0].question;
    const row1Cell1 = rows[1].cells[0].question;
    const row2Cell1 = rows[2].cells[0].question;
    const row0Cell2 = rows[0].cells[1].question;
    const row1Cell2 = rows[1].cells[1].question;
    const row2Cell2 = rows[2].cells[1].question;
    expect(column.isColumnVisible, "column is invisible #1").toBe(false);
    expect(column.hasVisibleCell, "column cells are invisible, #1").toBe(false);
    row0Cell1.value = 1;
    expect(column.isColumnVisible, "column is visible #1").toBe(true);
    expect(row0Cell2.isVisible, "row0Cell2.isVisible #1").toBe(true);
    expect(row1Cell2.isVisible, "row1Cell2.isVisible #1").toBe(false);
    expect(row2Cell2.isVisible, "row2Cell2.isVisible #1").toBe(false);
    row0Cell1.value = 2;
    expect(column.isColumnVisible, "column is invisible #2").toBe(false);
    row1Cell1.value = 1;
    expect(column.isColumnVisible, "column is visible #2").toBe(true);
    expect(row0Cell2.isVisible, "row0Cell2.isVisible #2").toBe(false);
    expect(row1Cell2.isVisible, "row1Cell2.isVisible #2").toBe(true);
    expect(row2Cell2.isVisible, "row2Cell2.isVisible #2").toBe(false);
    row2Cell1.value = 1;
    expect(row0Cell2.isVisible, "row0Cell2.isVisible #2").toBe(false);
    expect(row1Cell2.isVisible, "row1Cell2.isVisible #3").toBe(true);
    expect(row2Cell2.isVisible, "row2Cell2.isVisible #3").toBe(true);
    row0Cell1.value = 1;
    expect(row0Cell2.isVisible, "row0Cell2.isVisible #4").toBe(true);
    expect(row1Cell2.isVisible, "row1Cell2.isVisible #3").toBe(true);
    expect(row2Cell2.isVisible, "row2Cell2.isVisible #3").toBe(true);
  });
  test("defaultValueExpression & regeneration of rows", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "text",
          name: "q1",
          defaultValue: 5
        },
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            {
              name: "col1",
              cellType: "text",
              defaultValueExpression: "{q1}"
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const question = survey.getQuestionByName("q1");
    expect(matrix.visibleRows[0].cells[0].question.value, "question value #1").toBe(5);
    question.value = 10;
    const id = matrix.visibleRows[0].id;
    expect(matrix.visibleRows[0].cells[0].question.value, "question value #2").toBe(10);
    matrix.addColumn("col2");
    expect(matrix.visibleRows[0].id, "It is a new row").not.toBe(id);
    question.value = 15;
    expect(matrix.visibleRows[0].cells[0].question.value, "question value #3").toBe(15);
  });
  test("defaultValueExpression & using rowvalue in it, #1", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "text",
          name: "q1",
          defaultValue: 5
        },
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            {
              name: "col1",
              cellType: "text",
              defaultValueExpression: "{q1}"
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const question = survey.getQuestionByName("q1");
    expect(matrix.visibleRows[0].cells[0].question.value, "question value #1").toBe(5);
    question.value = 10;
    const id = matrix.visibleRows[0].id;
    expect(matrix.visibleRows[0].cells[0].question.value, "question value #2").toBe(10);
    matrix.addColumn("col2");
    expect(matrix.visibleRows[0].id, "It is a new row").not.toBe(id);
    question.value = 15;
    expect(matrix.visibleRows[0].cells[0].question.value, "question value #3").toBe(15);
  });
  test("defaultValueExpression & using rowvalue in it, #2", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "text",
          name: "q1",
          defaultValue: 5
        },
        {
          type: "text",
          name: "q2",
          defaultValue: 10
        },
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [
            {
              name: "col1",
              cellType: "text",
              defaultValueExpression: "iif({rowvalue} = 'row1', {q1}, iif({rowvalue} = 'row2', {q2}))"
            },
            { name: "col2", cellType: "text" }
          ],
          rows: [
            { value: "row1", visibleIf: "{q1} > 1" },
            { value: "row2", visibleIf: "{q2} > 1" }]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    expect(matrix.visibleRows[0].cells[0].question.value, "cell1 value #1").toBe(5);
    expect(matrix.visibleRows[1].cells[0].question.value, "cell1 value #1").toBe(10);
    matrix.visibleRows[0].cells[1].question.value = 12;
    q1.value = 15;
    q2.value = 20;
    expect(matrix.visibleRows[0].cells[0].question.value, "cell1 value #2").toBe(15);
    expect(matrix.visibleRows[1].cells[0].question.value, "cell1 value #2").toBe(20);
    q1.value = 0;
    expect(matrix.visibleRows.length, "visible rows count #1").toBe(1);
    const id = matrix.visibleRows[0].id;
    q1.value = 30;
    q2.value = 50;
    expect(matrix.visibleRows[0].id, "It is a new row").not.toBe(id);
    expect(matrix.visibleRows.length, "visible rows count #2").toBe(2);
    expect(matrix.visibleRows[0].cells[1].question.value, "Keep value in the standard cell").toBe(12);
    expect(matrix.visibleRows[0].cells[0].question.value, "cell1 value #3").toBe(30);
    expect(matrix.visibleRows[1].cells[0].question.value, "cell1 value #3").toBe(50);
  });
  test("rows enableIf property, #8461", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "text",
          name: "q1"
        },
        {
          type: "text",
          name: "q2"
        },
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [
            { name: "col1", cellType: "text" },
            { name: "col2", cellType: "text", enableIf: "{row.col1} > 10" }
          ],
          rows: [
            { value: "row1", enableIf: "{q1} > 10" },
            { value: "row2", enableIf: "{q2} > 10" }],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q4" }]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    const q1 = survey.getQuestionByName("q1");
    const q2 = survey.getQuestionByName("q2");
    const rows = matrix.visibleRows;
    expect(rows[0].isRowEnabled(), "row1 enabled #1").toBe(false);
    expect(rows[1].isRowEnabled(), "row2 enabled #1").toBe(false);
    const row1Col1Cell = rows[0].getQuestionByName("col1");
    const row1Col2Cell = rows[0].getQuestionByName("col2");
    const row2Col1Cell = rows[1].getQuestionByName("col1");
    const row2Col2Cell = rows[1].getQuestionByName("col2");

    rows[0].showDetailPanel();
    rows[1].showDetailPanel();
    const panel1 = rows[0].detailPanel;
    const panel2 = rows[1].detailPanel;

    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #1").toBe(true);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #1").toBe(true);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #1").toBe(true);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #1").toBe(true);
    expect(panel1.isReadOnly, "panel1 #1").toBe(true);
    expect(panel2.isReadOnly, "panel2 #1").toBe(true);
    q1.value = 11;
    expect(rows[0].isRowEnabled(), "row1 enabled #2").toBe(true);
    expect(rows[1].isRowEnabled(), "row2 enabled #2").toBe(false);
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #2").toBe(false);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #2").toBe(true);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #2").toBe(true);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #2").toBe(true);
    expect(panel1.isReadOnly, "panel1 #2").toBe(false);
    expect(panel2.isReadOnly, "panel2 #2").toBe(true);
    q2.value = 11;
    expect(rows[0].isRowEnabled(), "row1 enabled #3").toBe(true);
    expect(rows[1].isRowEnabled(), "row2 enabled #3").toBe(true);
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #3").toBe(false);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #3").toBe(true);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #3").toBe(false);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #3").toBe(true);
    expect(panel1.isReadOnly, "panel1 #3").toBe(false);
    expect(panel2.isReadOnly, "panel2 #3").toBe(false);
    row1Col1Cell.value = 11;
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #4").toBe(false);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #4").toBe(false);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #4").toBe(false);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #4").toBe(true);
    expect(panel1.isReadOnly, "panel1 #4").toBe(false);
    expect(panel2.isReadOnly, "panel2 #4").toBe(false);
    row2Col1Cell.value = 11;
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #5").toBe(false);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #5").toBe(false);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #5").toBe(false);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #5").toBe(false);
    expect(panel1.isReadOnly, "panel1 #5").toBe(false);
    expect(panel2.isReadOnly, "panel2 #5").toBe(false);
    q1.value = 1;
    expect(rows[0].isRowEnabled(), "row1 enabled #6").toBe(false);
    expect(rows[1].isRowEnabled(), "row2 enabled #6").toBe(true);
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #6").toBe(true);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #6").toBe(true);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #6").toBe(false);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #6").toBe(false);
    expect(panel1.isReadOnly, "panel1 #6").toBe(true);
    expect(panel2.isReadOnly, "panel2 #6").toBe(false);
    row2Col1Cell.value = 1;
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #7").toBe(true);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #7").toBe(true);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #7").toBe(false);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #7").toBe(true);
    expect(panel1.isReadOnly, "panel1 #7").toBe(true);
    expect(panel2.isReadOnly, "panel2 #7").toBe(false);
    matrix.readOnly = true;
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #8").toBe(true);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #8").toBe(true);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #8").toBe(true);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #8").toBe(true);
    expect(panel1.isReadOnly, "panel1 #8").toBe(true);
    expect(panel2.isReadOnly, "panel2 #8").toBe(true);
    matrix.readOnly = false;
    expect(row1Col1Cell.isReadOnly, "row1Col1Cell #9").toBe(true);
    expect(row1Col2Cell.isReadOnly, "row1Col2Cell #9").toBe(true);
    expect(row2Col1Cell.isReadOnly, "row2Col1Cell #9").toBe(false);
    expect(row2Col2Cell.isReadOnly, "row2Col2Cell #9").toBe(true);
    expect(panel1.isReadOnly, "panel1 #9").toBe(true);
    expect(panel2.isReadOnly, "panel2 #9").toBe(false);
  });
  test("rows enableIf property: disabled attr, #8850", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "text",
          name: "q1"
        },
        {
          type: "text",
          name: "q2"
        },
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [
            { name: "col1", cellType: "text" },
            { name: "col2", cellType: "text" }
          ],
          rows: [
            { value: "row1", enableIf: "{q1} > 10" },
            { value: "row2", enableIf: "{q2} > 10" }],
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    const q1 = survey.getQuestionByName("q1");
    const rows = matrix.visibleRows;

    q1.value = 11;
    expect(rows[0].cells[0].question.isDisabledAttr).toBe(false);
    q1.value = 9;
    expect(rows[0].cells[0].question.isDisabledAttr).toBe(true);
  });
  test("showInMultipleColumns & random choices, Bug#8348", () => {
    class HelpTest {
      public static randomizeArray<T>(array: Array<T>): Array<T> {
        return ([].concat(array as any)).reverse();
      }
    }
    const oldFunc = Helpers.randomizeArray;
    Helpers.randomizeArray = HelpTest.randomizeArray;
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdropdown",
          "name": "matrix",
          "columns": [
            {
              "name": "column",
              "cellType": "radiogroup",
              "showInMultipleColumns": true,
              "choices": ["col1", "col2", "col3", "col4", "col5"],
              "choicesOrder": "random"
            }
          ],
          "rows": ["row1", "row2"]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const rows = matrix.renderedTable.rows;
    expect(matrix.columns[0].templateQuestion.visibleChoices[0].value, "column tempate").toBe("col5");
    expect(rows[0].cells[1].question.visibleChoices[0].value, "row1 question").toBe("col5");
    expect(rows[1].cells[1].question.visibleChoices[0].value, "row2 question").toBe("col5");
    Helpers.randomizeArray = oldFunc;
  });
  test("Check if errors disappered in the cells in the current row on changing cell value, Bug#8539", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            {
              name: "col1", cellType: "text",
              validators: [{ type: "expression", expression: "{row.col1} + {row.col2} <= 10" }]
            },
            { name: "col3", cellType: "text" },
            {
              name: "col2", cellType: "text",
              validators: [{ type: "expression", expression: "{row.col1} + {row.col2} <= 10" }]
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    const q1 = row.cells[0].question;
    const q2 = row.cells[2].question;
    q1.value = 7;
    q2.value = 7;
    matrix.validate(true);
    expect(q1.errors.length, "q1 errors #1").toBe(1);
    expect(q2.errors.length, "q2 errors #1").toBe(1);
    q2.value = 1;
    expect(q1.errors.length, "q1 errors #2").toBe(0);
    expect(q2.errors.length, "q2 errors #2").toBe(0);
  });
  test("choices property visibility, Bug#8560", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix"
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const prop = Serializer.findProperty("matrixdynamic", "choices");
    expect(prop.isVisible("", matrix), "#1").toBe(true);
    matrix.cellType = "text";
    expect(prop.isVisible("", matrix), "#2").toBe(false);
    matrix.cellType = "checkbox";
    expect(prop.isVisible("", matrix), "#3").toBe(true);
    matrix.cellType = "comment";
    expect(prop.isVisible("", matrix), "#4").toBe(false);
  });
  test("Column total properties visibility, Bug#8581", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          columns: [
            { cellType: "checkbox", name: "col1" }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const column = <MatrixDropdownColumn>matrix.columns[0];
    const isPropVisible = (name: string): boolean => {
      const prop = Serializer.findProperty("matrixdropdowncolumn", name);
      return prop.isVisible("", column);
    };
    const checkPropsVisibility = (names: Array<string>, val: boolean, num: number): void => {
      names.forEach(name => {
        expect(isPropVisible(name), name + " #" + num.toString()).toBe(val);
      });
    };
    const totalsNames = ["totalType", "totalExpression"];
    const totalsDispNames = ["totalFormat", "totalDisplayStyle", "totalAlignment", "totalCurrency",
      "totalMaximumFractionDigits", "totalMinimumFractionDigits"];
    checkPropsVisibility(totalsNames, true, 1);
    checkPropsVisibility(totalsDispNames, false, 1);
    column.totalExpression = "countInArray({matrix}, 'col1')";
    checkPropsVisibility(totalsNames, true, 2);
    checkPropsVisibility(totalsDispNames, true, 2);
    column.totalExpression = "";
    checkPropsVisibility(totalsNames, true, 3);
    checkPropsVisibility(totalsDispNames, false, 3);
    column.totalType = "count";
    checkPropsVisibility(totalsNames, true, 4);
    checkPropsVisibility(totalsDispNames, true, 4);
    column.totalType = "none";
    checkPropsVisibility(totalsNames, true, 5);
    checkPropsVisibility(totalsDispNames, false, 5);
    column.showInMultipleColumns = true;
    checkPropsVisibility(totalsNames, false, 6);
    checkPropsVisibility(totalsDispNames, false, 6);
    column.showInMultipleColumns = false;
    checkPropsVisibility(totalsNames, true, 7);
    checkPropsVisibility(totalsDispNames, false, 7);
  });
  test("Column choices from colum and from matrix properties, Bug#8691", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            { cellType: "checkbox", name: "col1" }
          ],
          choices: [1, 2, 3, 4]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const column = <MatrixDropdownColumn>matrix.columns[0];
    const cellQuestion = <QuestionCheckboxModel>matrix.visibleRows[0].cells[0].question;
    expect(cellQuestion.choices.length, "choices from matrix, #1").toBe(4);
    (<any>column).choices = [5, 6];
    expect(cellQuestion.choices.length, "choices from colum, #1").toBe(2);
    (<any>column).choices = [];
    expect(cellQuestion.choices.length, "choices from matrix, #2").toBe(4);
    (<any>column).choices = [5, 6, 7];
    expect(cellQuestion.choices.length, "choices from colum, #2").toBe(3);
  });
  test("showInMultipleColumns - add choice item", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdropdown",
          "name": "matrix",
          "columns": [
            {
              "name": "column",
              "cellType": "checkbox",
              "showInMultipleColumns": true,
              "choices": ["col1", "col2", "col3"],
            }
          ],
          "choices": [
            1,
            2,
            3,
            4,
            5
          ],
          "rows": ["row1", "row2"]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    let rows = matrix.renderedTable.rows;
    expect(matrix.columns[0].templateQuestion.visibleChoices.length, "3 items").toBe(3);
    expect(matrix.columns[0].templateQuestion.visibleChoices[2].value, "column tempate").toBe("col3");
    expect(rows[0].cells.length, "3 cells").toBe(4);
    expect(rows[0].cells[1].question.visibleChoices[0].value, "row1 question 1").toBe("col1");
    expect(rows[0].cells[1].question.visibleChoices[2].value, "row1 question 3").toBe("col3");
    expect(rows[1].cells[1].question.visibleChoices[0].value, "row2 question 1").toBe("col1");
    expect(rows[1].cells[1].question.visibleChoices[2].value, "row2 question 3").toBe("col3");

    matrix.columns[0].choices.push(new ItemValue("col4"));
    rows = matrix.renderedTable.rows;
    expect(matrix.columns[0].templateQuestion.visibleChoices.length, "4 items - item should be added").toBe(4);
    expect(matrix.columns[0].templateQuestion.visibleChoices[3].value, "column tempate").toBe("col4");
    expect(rows[0].cells.length, "4 cells - item should be added").toBe(5);
    expect(rows[0].cells[1].question.visibleChoices[0].value, "row1 question 1").toBe("col1");
    expect(rows[0].cells[1].question.visibleChoices[3].value, "row1 question 3").toBe("col4");
    expect(rows[1].cells[1].question.visibleChoices[0].value, "row2 question 1").toBe("col1");
    expect(rows[1].cells[1].question.visibleChoices[3].value, "row2 question 3").toBe("col4");
  });
  test("The Undo operation doesn't work for matrix dropdown column 'choices' property, Bug#8791", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdropdown",
          "name": "matrix",
          "columns": [
            {
              "name": "column1",
              "cellType": "checkbox",
              "choices": ["col1", "col2", "col3"],
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    let propName;
    let arrayChangesTest;
    let counter = 0;
    let senderName;
    survey.onPropertyValueChangedCallback = (
      name: string,
      oldValue: any,
      newValue: any,
      sender: any,
      arrayChanges: any
    ) => {
      if (name === "choices") {
        counter ++;
        propName = name;
        senderName = sender.name;
        arrayChangesTest = arrayChanges;
      }
    };
    matrix.columns[0].choices.push(new ItemValue("col4"));
    expect(counter, "counter").toBe(1);
    expect(propName, "propName").toBe("choices");
    expect(senderName, "senderName").toBe("column1");
    expect(arrayChangesTest, "arrayChanges").toBeTruthy();
  });
  test("Support columnsVisibleIf property, Bug#8796", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "checkbox",
          name: "q1",
          choices: ["col1", "col2", "col3"]
        },
        {
          type: "matrixdropdown",
          columnsVisibleIf: "{q1} contains {item}",
          name: "matrix",
          columns: [
            { name: "col1", cellType: "text" },
            { name: "col2", cellType: "text" },
            { name: "col3", cellType: "text" }
          ],
          rows: ["row1"],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    survey.setValue("q1", ["col1", "col3"]);
    expect(matrix.columns[0].isColumnVisible, "The default column.visible is true").toBe(true);
    expect(matrix.columns[1].isColumnVisible, "The second column.visible is false").toBe(false);
    expect(matrix.columns[2].isColumnVisible, "The third column.visible is true").toBe(true);
    let table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: One column is invisible, #1").toBe(1 + 2);
    expect(table.rows[1].cells.length, "Row: One column is invisible, #1").toBe(1 + 2);
    expect(table.headerRow.cells[2].headers, "The second column is col3, #1").toBe("col3");

    survey.setValue("q1", ["col1", "col2", "col3"]);
    expect(matrix.columns[1].isColumnVisible, "The second column.visible is true, #2").toBe(true);
    expect(table.uniqueId, "The table is re-rendered").not.toBe(matrix.renderedTable.uniqueId);
    table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: All columns are visible, #2").toBe(1 + 3);
    expect(table.rows[1].cells.length, "Row: All columns are visible, #2").toBe(1 + 3);
    expect(table.headerRow.cells[2].headers, "The second column is col2, #2").toBe("col2");

    survey.setValue("q1", ["col1", "col2"]);
    expect(matrix.columns[2].isColumnVisible, "The third column.visible is false, #3").toBe(false);
    table = matrix.renderedTable;
    expect(table.headerRow.cells.length, "Header: the last column is invisible, #3").toBe(1 + 2);
    expect(table.rows[1].cells.length, "Row: the last column is invisible, #3").toBe(1 + 2);
    expect(table.headerRow.cells[2].headers, "The last column is col2, #3").toBe("col2");
  });
  test("rowVisibleIf & rowIndex, Bug#8796", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowsVisibleIf": "{row.no} = 1 or {row.no} empty",
          "columns": [
            {
              "name": "no",
              "cellType": "text",
              "defaultValueExpression": "{rowIndex}"
            },
            {
              "name": "column1"
            },
            {
              "name": "column2",
              "cellType": "expression",
              "expression": "{rowIndex}"
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.visibleRows.length, "The first row is visible only").toBe(1);
    matrix.addRow();
    matrix.addRow();
    expect(matrix.visibleRows.length, "The first row is visible only, #2").toBe(1);
    expect(matrix.value, "matrix.data").toEqual([{ no: 1, column2: 1 }, { no: 2, column2: 2 }, { no: 3, column2: 3 }, { no: 4, column2: 4 }]);
  });
  test("isQuestion answered & design time", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        {
          titleLocation: "hidden",
          cellType: "text",
          "type": "matrixdropdown",
          "name": "m",
          "columns": ["Col 1", "Col 2"],
          "rows": [
            "Row 1",
            "Row 2"
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("m");
    expect(matrix.renderedTable, "create rendered table").toBeTruthy();
    expect(matrix.isAnswered, "Matrix is not answered").toBe(false);
    const rows = matrix.visibleRows;
    expect(rows[0].cells[0].question.isAnswered, "[0, 0]").toBe(false);
    expect(rows[0].cells[1].question.isAnswered, "[0, 1]").toBe(false);
    expect(rows[1].cells[0].question.isAnswered, "[1, 0]").toBe(false);
    expect(rows[1].cells[1].question.isAnswered, "[1, 1]").toBe(false);
  });
  test("Serialize empty column title, #9007", () => {
    settings.serialization.matrixDropdownColumnSerializeTitle = true;

    const matrix = new QuestionMatrixDropdownModel("q1");
    matrix.addColumn("col1");
    matrix.addColumn("col2", "Column2");
    expect(matrix.toJSON(), "Serialize empty title").toEqual({
      name: "q1",
      columns: [{ name: "col1", title: "col1" }, { name: "col2", title: "Column2" }]
    });

    settings.serialization.matrixDropdownColumnSerializeTitle = false;
  });
  test("column.defaultDisplayValue", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({
      elements: [
        {
          cellType: "text",
          type: "matrixdropdown",
          name: "q1",
          "columns": [{ name: "col1", defaultDisplayValue: { default: "col1-default", de: "col1-de" } }],
          rows: ["Row 1", "Row 2"]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    const rows = matrix.visibleRows;
    const qCell1 = rows[0].cells[0].question;
    const qCell2 = rows[1].cells[0].question;
    expect(qCell1.displayValue, "displayValue, #1").toBe("col1-default");
    expect(qCell2.displayValue, "displayValue, #2").toBe("col1-default");
    qCell1.value = "col1-value";
    survey.locale = "de";
    expect(qCell1.displayValue, "displayValue, #3").toBe("col1-value");
    expect(qCell2.displayValue, "displayValue, #4").toBe("col1-de");
  });
  test("scroll on error", () => {
    const survey = new SurveyModel({
      elements: [
        {
          cellType: "text",
          type: "matrixdropdown",
          name: "q1",
          "columns": [{ name: "col1" }, { name: "col2", isRequired: true }],
          rows: ["Row 1", "Row 2"]
        }
      ]
    });
    let errorName = "";
    survey.onScrollToTop.add((sender, options) => {
      errorName = options.element.name;
    });
    expect(survey.tryComplete(), "can't complete").toBe(false);
    expect(errorName, "focus on question").toBe("col2");
  });
  test("survey.onAfterRenderMatrixCell event", () => {
    const survey = new SurveyModel({
      elements: [
        {
          cellType: "text",
          type: "matrixdropdown",
          name: "q1",
          "columns": [{ name: "col1" }],
          rows: ["Row 1", "Row 2"]
        }
      ]
    });
    let questionName: string = "";
    survey.onAfterRenderMatrixCell.add((survey: SurveyModel, options: any) => {
      questionName = options.question.name;
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    const rows = matrix.visibleRows;
    const qCell1 = rows[0].cells[0].question;
    survey.matrixAfterCellRender({ cellQuestion: qCell1 });
    expect(questionName, "question name is correct").toBe("q1");
  });
  test("update cells questions patterns, Bug#9767", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "q1",
          columns: [{ name: "col1", cellType: "text" }],
          rows: ["Row 1", "Row 2"]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    const col1 = matrix.columns[0];
    const rows = matrix.visibleRows;
    const qCell1 = rows[0].cells[0].question;
    col1.maskType = "pattern";
    col1.maskSettings.pattern = "99999";
    expect(qCell1.maskType, "cell Question maskType is pattern").toBe("pattern");
    expect(qCell1.maskSettings.pattern, "cell Question maskSettings.pattern is 99999").toBe("99999");
  });
  test("detail panel & nested question wasRendered", () => {
    const survey = new SurveyModel({
      questionErrorLocation: "bottom",
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: [0],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q1" }],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    row.showDetailPanel();
    const question = row.getQuestionByName("q1");
    expect(row.detailPanel.wasRendered, "panel was rendered").toBe(true);
    expect(question.wasRendered, "panel question was rendered").toBe(true);
  });
  test("Value expressions not working for member with the same name as root name. Bug#9967", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdropdown",
          "name": "same_name",
          "cellType": "text",
          "columns": [{ "name": "value" }],
          "rows": ["same_name"]
        },
        {
          "type": "expression",
          "name": "exp",
          "expression": "{same_name.same_name.value}"
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("same_name");
    const row = matrix.visibleRows[0];
    row.getQuestionByName("value").value = "test";
    expect(survey.getQuestionByName("exp").value, "Expression works with the same name as root name").toBe("test");
  });
  test("survey.onValidateQuestion, Bug#10011", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          isRequired: true,
          columns: [{ name: "col1", cellType: "text" }, { name: "col2", cellType: "text", isRequired: true }],
          rowCount: 3
        }
      ]
    });
    const questionNames: Array<string> = [];
    survey.onValidateQuestion.add(function(survey, options) {
      questionNames.push(options.question.name);
    });
    survey.tryComplete();
    expect(questionNames, "We should validate matrix and all its cells").toEqual(["col1", "col2", "col1", "col2", "col1", "col2", "matrix"]);
  });
  test("Incorrect encoding of number mask in the error of a marix cell, Bug#10034", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "text",
          "name": "q1",
          "defaultValueExpression": "30001.99",
          "maskType": "numeric"
        },
        {
          "type": "matrixdropdown",
          "name": "matrix",
          "columns": [
            {
              "name": "q2",
              "cellType": "text",
              "isRequired": true,
              "validators": [
                {
                  "type": "expression",
                  "text": "{q1}",
                  "expression": "{q2} > {q1}"
                }
              ],
              "maskType": "numeric"
            }
          ],
          "rows": [
            "row1"
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const row = matrix.visibleRows[0];
    const qCell1 = row.cells[0].question;
    qCell1.value = 1;
    matrix.validate(true);
    expect(qCell1.errors.length, "There is an error").toBe(1);
    expect(qCell1.errors[0].locText.calculatedText, "Error calculatedText is correct").toBe("30,001.99");
  });
  test("Update rowValue on changing cellType, Bug#10038", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 1,
          "defaultRowValue": { col1: 1, col2: 2 },
          "columns": [
            {
              "name": "col1"
            },
            {
              "name": "col2",
              "cellType": "text",
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    matrix.columns[0].cellType = "file";
    expect(matrix.defaultRowValue, "defaultRowValue, #1").toEqual({ col2: 2 });
    matrix.columns[1].cellType = "file";
    expect(matrix.defaultRowValue, "defaultRowValue, #2").toBeUndefined();
  });
  test("matrixdropdown.getValueGetterContext()", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [
            { cellType: "dropdown", name: "col1", defaultValue: 1, choices: [{ value: 1, text: "item1" }] }
          ],
          rows: ["row1", "row2"]
        }]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    expect(matrix.visibleRows.length, "There are two rows: header and data row").toBe(2);
    const getter = new ValueGetter();
    const context = survey.getValueGetterContext();
    expect(getter.getValue("matrix.row2.col1", context), "#1").toBe(1);
    expect(getter.getDisplayValue("matrix.row2.col1", context), "text #1").toBe("item1");
  });
  test("Expression vs saveMaskedValue, Bug#10095, related to Bug#10056 ", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 2,
          "columns": [
            {
              "name": "col1",
              "cellType": "text",
              "maskType": "numeric",
              "maskSettings": {
                "saveMaskedValue": true,
                "decimalSeparator": ",",
                "thousandsSeparator": "."
              },
              "totalType": "sum",
            },
            {
              "name": "col2",
              "cellType": "text",
              "maskType": "numeric",
              "maskSettings": {
                "saveMaskedValue": true,
                "decimalSeparator": ",",
                "thousandsSeparator": "."
              },
              "totalType": "sum",
            },
            {
              "name": "col3",
              "cellType": "expression",
              "expression": "{row.col1} + {row.col2}",
              "totalType": "sum",
            },
          ],
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const row1 = matrix.visibleRows[0];
    const row2 = matrix.visibleRows[1];
    row1.cells[0].question.value = "1.000,4";
    row1.cells[1].question.value = "2.000,6";
    expect(row1.cells[2].question.value, "row1 col3 value").toBe(3001);
    row2.cells[0].question.value = "3.000,4";
    row2.cells[1].question.value = "4.000,6";
    expect(row2.cells[2].question.value, "row2 col3 value").toBe(7001);
    const totalRow = matrix.visibleTotalRow;
    expect(totalRow.cells[0].question.value, "col1 total value").toBe(4000.8);
    expect(totalRow.cells[1].question.value, "col2 total value").toBe(6001.2);
    expect(totalRow.cells[2].question.value, "col3 total value").toBe(10002);
    expect(survey.data, "matrix value").toEqual({ matrix: [
      { col1: "1.000,4", col2: "2.000,6", col3: 3001 },
      { col1: "3.000,4", col2: "4.000,6", col3: 7001 }],
    "matrix-total": {
      "col1": 4000.8,
      "col2": 6001.2,
      "col3": 10002
    } });
  });
  test("defaultValueExpression vs saveMaskedValue, Bug#10095, related to Bug#10056 ", () => {
    const survey = new SurveyModel({
      elements: [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 2,
          "columns": [
            {
              "name": "col1",
              "cellType": "text",
              "maskType": "numeric",
              "maskSettings": {
                "saveMaskedValue": true,
                "decimalSeparator": ",",
                "thousandsSeparator": "."
              },
              "totalType": "sum",
            },
            {
              "name": "col2",
              "cellType": "text",
              "maskType": "numeric",
              "maskSettings": {
                "saveMaskedValue": true,
                "decimalSeparator": ",",
                "thousandsSeparator": "."
              },
              "totalType": "sum",
            },
            {
              "name": "col3",
              "cellType": "text",
              "defaultValueExpression": "{row.col1} + {row.col2}",
              "maskType": "numeric",
              "maskSettings": {
                "saveMaskedValue": true,
                "decimalSeparator": ",",
                "thousandsSeparator": "."
              },
              "totalType": "sum",
            },
          ],
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const row1 = matrix.visibleRows[0];
    const row2 = matrix.visibleRows[1];
    row1.cells[0].question.value = "1.000,4";
    row1.cells[1].question.value = "2.000,6";
    expect(row1.cells[2].question.value, "row1 col3 value").toBe("3.001");
    row2.cells[0].question.value = "3.000,4";
    row2.cells[1].question.value = "4.000,6";
    expect(row2.cells[2].question.value, "row2 col3 value").toBe("7.001");
    const totalRow = matrix.visibleTotalRow;
    expect(totalRow.cells[0].question.value, "col1 total value").toBe(4000.8);
    expect(totalRow.cells[1].question.value, "col2 total value").toBe(6001.2);
    expect(totalRow.cells[2].question.value, "col3 total value").toBe(10002);
    expect(survey.data, "matrix value").toEqual({ matrix: [
      { col1: "1.000,4", col2: "2.000,6", col3: "3.001" },
      { col1: "3.000,4", col2: "4.000,6", col3: "7.001" }],
    "matrix-total": {
      "col1": 4000.8,
      "col2": 6001.2,
      "col3": 10002
    } });
  });
  test("Process text for question with value, no value and non existing for question in detail matrix", () => {
    const survey = new SurveyModel({
      elements: [{ type: "text", name: "q1", defaultValue: "val" }, { type: "text", name: "q2" },
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1", cellType: "text" }],
          rows: ["row1"],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q4", title: "{q1}+{q2}+{q3}" }]
        }
      ]
    });
    const row = <MatrixDropdownRowModel>survey.getQuestionByName("matrix").visibleRows[0];
    row.showDetailPanel();
    const q4 = row.detailPanel.getQuestionByName("q4");
    expect(q4.locTitle.textOrHtml, "show value, show empty string, show as it is").toBe("val++{q3}");
  });
  test("question valueName vs two matrices & question triggers", () => {
    const survey = new SurveyModel({
      "elements": [
        { type: "matrixdropdown",
          name: "matrix1",
          valueName: "matrixA",
          rows: ["row1", "row2"],
          columns: [
            { name: "col1", cellType: "text", resetValueIf: "{row.col2} = 'a'" },
            { name: "col2", cellType: "radiogroup", choices: ["a", "b"] }
          ]
        },
        { type: "matrixdropdown",
          name: "matrix2",
          valueName: "matrixA",
          rows: ["row1", "row2"],
          columns: [
            { name: "col2", cellType: "radiogroup", choices: ["a", "b"] },
            { name: "col3", cellType: "text", resetValueIf: "{row.col2} = 'a'" },
            { name: "col4", cellType: "text" }
          ]
        },
        { type: "matrixdropdown",
          name: "matrix3",
          valueName: "matrixA",
          rows: ["row1", "row2"],
          columns: [
            { name: "col5", cellType: "text", resetValueIf: "{row.col2} = 'a'" }
          ]
        }
      ]
    });
    const matrix1 = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix1");
    const matrix2 = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix2");
    const matrix3 = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix3");
    const rows1 = matrix1.visibleRows;
    const rows2 = matrix2.visibleRows;
    const rows3 = matrix3.visibleRows;
    rows1[0].getQuestionByName("col1").value = "m1_r1_col1";
    rows1[1].getQuestionByName("col1").value = "m1_r2_col1";
    rows2[0].getQuestionByName("col3").value = "m2_r1_col2";
    rows2[1].getQuestionByName("col3").value = "m2_r2_col2";
    rows3[0].getQuestionByName("col5").value = "m3_r1_col5";
    rows3[1].getQuestionByName("col5").value = "m3_r2_col5";
    rows1[0].getQuestionByName("col2").value = "a";
    rows2[1].getQuestionByName("col2").value = "a";
    expect(rows1[0].getQuestionByName("col1").isEmpty(), "Check value for matrix1, row1, col1").toBe(true);
    expect(rows1[1].getQuestionByName("col1").isEmpty(), "Check value for matrix1, row2, col1").toBe(true);
    expect(rows2[0].getQuestionByName("col3").isEmpty(), "Check value for matrix2, row1, col3").toBe(true);
    expect(rows2[1].getQuestionByName("col3").isEmpty(), "Check value for matrix2, row2, col3").toBe(true);
    expect(rows3[0].getQuestionByName("col5").isEmpty(), "Check value for matrix3, row1, col5").toBe(true);
    expect(rows3[1].getQuestionByName("col5").isEmpty(), "Check value for matrix3, row2, col5").toBe(true);
  });
  test("Do not send data notification on creating detail panel, Bug#10253", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "columns": [
            {
              "name": "col1",
              "cellType": "text"
            }
          ],
          "detailElements": [
            {
              "type": "text",
              "name": "q1",
              "isRequired": true
            },
            {
              "type": "text",
              "name": "q2",
              "isRequired": true
            }
          ],
          "detailPanelMode": "underRowSingle"
        }
      ],
      "checkErrorsMode": "onValueChanged"
    });
    let counter = 0;
    survey.onValueChanged.add((sender, options) => { counter ++; });
    survey.data = {
      "matrix": [
        { "col1": "val1", "q1": "q1-val1", "q2": "q2-val1" },
        { "col1": "val2", "q1": "q1-val2", "q2": "q2-val2" }
      ]
    };
    const row = <MatrixDropdownRowModel>survey.getQuestionByName("matrix").visibleRows[0];
    row.showDetailPanel();
    expect(counter, "#1").toBe(0);
    survey.tryComplete();
    expect(survey.state, "survey.state").toBe("completed");
    expect(counter, "#2").toBe(0);
  });
  test("Close previous panels before showing the current panel, detailPanelMode is 'underRowSingle'", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdynamic",
          "name": "matrix",
          "rowCount": 3,
          "columns": [
            {
              "name": "col1",
              "cellType": "text"
            }
          ],
          "detailElements": [
            {
              "type": "text",
              "name": "q1",
              "isRequired": true
            }
          ],
          "detailPanelMode": "underRowSingle"
        }
      ]
    });
    const logs = new Array<any>();
    survey.onMatrixDetailPanelVisibleChanged.add((survey, options) => {
      logs.push({ rowIndex: options.rowIndex, isVisible: options.visible });
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const rows = matrix.visibleRows;
    rows[0].showDetailPanel();
    rows[1].showDetailPanel();
    rows[2].showDetailPanel();
    rows[0].showDetailPanel();
    rows[0].hideDetailPanel();
    expect(logs, "The detail panel visibility log is correct").toEqual([
      { rowIndex: 0, isVisible: true },
      { rowIndex: 0, isVisible: false },
      { rowIndex: 1, isVisible: true },
      { rowIndex: 1, isVisible: false },
      { rowIndex: 2, isVisible: true },
      { rowIndex: 2, isVisible: false },
      { rowIndex: 0, isVisible: true },
      { rowIndex: 0, isVisible: false }
    ]);
  });
  test("matrices getPanelInDesignMode", () => {
    const q1 = new QuestionMatrixDropdownModel("q1");
    expect(q1.getPanelInDesignMode(), "#1").toBeFalsy();
    q1.detailPanelMode = "underRow";
    expect(q1.getPanelInDesignMode(), "#2").toBeTruthy();
    expect(q1.getPanelInDesignMode(), "#3").toBe(q1.detailPanel);
    q1.detailPanelMode = "none";
    expect(q1.getPanelInDesignMode(), "#4").toBeFalsy();
    q1.detailPanelMode = "underRowSingle";
    expect(q1.getPanelInDesignMode(), "#5").toBeTruthy();
    expect(q1.getPanelInDesignMode(), "#6").toBe(q1.detailPanel);
  });
  test("survey.showInvisibleElements property, do not hide columns when true, Bug#10631", () => {
    const survey = new SurveyModel({
      "elements": [
        {
          "type": "matrixdropdown",
          "name": "q1",
          "columns": [
            {
              "name": "col1"
            },
            {
              "name": "col2",
              "visibleIf": "{row.col1} = 1"
            },
            {
              "name": "col3",
              "visibleIf": "{row.col2} = 1"
            }
          ],
          "cellType": "text",
          "rows": [
            "row1",
            {
              "value": "row2",
              "visibleIf": "{q1.row1.col1} = 1"
            }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    expect(matrix.visibleColumns.length, "There is one visible column, #1").toBe(1);
    expect(matrix.visibleRows.length, "There is one visible row, #1").toBe(1);
    survey.showInvisibleElements = true;
    expect(matrix.visibleColumns.length, "There are three visible columns").toBe(3);
    const rows = matrix.visibleRows;
    expect(rows[0].cells[1].question.isVisible, "row 1, cell 2 is visible").toBe(true);
    expect(rows[0].cells[2].question.isVisible, "row 1, cell 3 is visible").toBe(true);
    expect(rows.length, "There are two visible rows").toBe(2);
    survey.showInvisibleElements = false;
    expect(matrix.visibleColumns.length, "There is one visible column, #2").toBe(1);
    expect(matrix.visibleRows.length, "There is one visible row, #2").toBe(1);
  });
  test("Access column properties, #10532", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "q1",
          columns: [
            { name: "col1", title: "Item 1: {$self.name}", score: 10 },
            { name: "col2", title: "Item 2: {$self.name}", score: 20 }
          ],
          rows: ["row1", "row2"]
        }
      ]
    });
    const q1 = survey.getQuestionByName("q1");
    const col1 = q1.columns[0];
    const col2 = q1.columns[1];
    expect(col1.locTitle.renderedHtml, "process {$self.name} for col1").toBe("Item 1: col1");
    expect(col2.locTitle.renderedHtml, "process {$self.name} for col2").toBe("Item 2: col2");
  });
  test("Clear value on hidden questions in cell, Bug#10603", () => {
    const survey = new SurveyModel({
      clearInvisibleValues: "onHiddenContainer",
      "elements": [
        {
          "type": "matrixdropdown",
          "name": "q1",
          "columns": [
            {
              "name": "col1"
            },
            {
              "name": "col2",
              "visibleIf": "{row.col1} = 1"
            },
            {
              "name": "col3",
              "visibleIf": "{row.col2} = 2"
            }
          ],
          "cellType": "text",
          "rows": ["row1", "row2"]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    const rows = matrix.visibleRows;
    expect(rows[0].cells[1].question.isVisible, "row 1, cell 2 is invisible, #1").toBe(false);
    rows[0].cells[0].question.value = 1;
    rows[0].cells[1].question.value = 2;
    rows[0].cells[2].question.value = 3;
    expect(rows[0].cells[1].question.isVisible, "row 1, cell 2 is visible, #2").toBe(true);
    expect(matrix.value, "matrix.value #2").toEqual({ row1: { col1: 1, col2: 2, col3: 3 } });
    rows[0].cells[0].question.value = 2;
    expect(rows[0].cells[1].question.isVisible, "row 1, cell 2 is invisible, #3").toBe(false);
    expect(rows[0].cells[2].question.isVisible, "row 1, cell 3 is invisible, #3").toBe(false);
    expect(rows[0].cells[1].question.isEmpty(), "cell 2 value is cleared, #3").toBe(true);
    expect(rows[0].cells[2].question.isEmpty(), "cell 3 value is cleared, #3").toBe(true);
    expect(matrix.value, "matrix.value #3").toEqual({ row1: { col1: 2 } });
  });
  test("Clear value on hidden questions in cell, Bug#10603", () => {
    const survey = new SurveyModel({
      clearInvisibleValues: "onHiddenContainer",
      "elements": [
        {
          "type": "matrixdropdown",
          "name": "q1",
          "columns": [
            {
              "name": "col1"
            },
            {
              "name": "col2",
              "visibleIf": "{row.col1} = 1"
            },
            {
              "name": "col3",
              "visibleIf": "{row.col2} = 2"
            }
          ],
          "cellType": "text",
          "rows": ["row1", {
            "value": "row2",
            "visibleIf": "{q1.row1.col1} = 1"
          }]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q1");
    matrix.value = { row1: { col1: 1, col2: 2, col3: 3 }, row2: { col1: 1, col2: 2, col3: 4 } };
    const rows = matrix.visibleRows;
    rows[0].cells[0].question.value = 2;
    expect(matrix.value, "matrix.value #2").toEqual({ row1: { col1: 2 } });
  });
  test("Detail elements serialization", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: [0],
          detailPanelMode: "underRow",
          detailElements: [{ type: "text", name: "q1" }],
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.toJSON().detailElements, "detailElements serialization").toEqual([{ type: "text", name: "q1" }]);
  });
  test("Create detailPanel on demand", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: [0]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    const obj = matrix as any;
    expect(obj.detailPanelValue, "detail panel is not created").toBeUndefined();
    matrix.toJSON();
    expect(obj.detailPanelValue, "detail panel is not created after toJSON").toBeUndefined();
    matrix.validate();
    expect(obj.detailPanelValue, "detail panel is not created after validation").toBeUndefined();
    expect(matrix.detailPanel.elements.length, "detail panel elements length is 0").toBe(0);
    expect(obj.detailPanelValue, "detail panel is not created after toJSON").not.toBeUndefined();
  });
  test("Create root choices on demand", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }],
          rows: [0]
        },
      ],
    });
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
    expect(matrix.getPropertyValue("choices"), "choices are empty initially").toBeUndefined();
    matrix.toJSON();
    expect(matrix.getPropertyValue("choices"), "choices are empty after toJSON").toBeUndefined();
    matrix.choices = [1, 2, 3];
    expect(matrix.getPropertyValue("choices"), "choices are set").not.toBeUndefined();
  });
  test("ProcessValue.hasValue to access matrix rows & columns in design mode", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "q1",
          columns: [
            {
              name: "a",
            },
            {
              name: "b",
            }
          ],
          rows: ["row1", "row2"]
        },
        { type: "text", name: "q2" }
      ]
    });
    survey.setDesignMode(true);
    const q2 = survey.getQuestionByName("q2");
    const q2Context = q2.getValueGetterContext();
    const processValue = new ProcessValue(q2Context);
    expect(processValue.hasValue("q1.row1.a"), "#1").toBe(true);
    expect(processValue.hasValue("q1.row1.c"), "#2").toBe(false);
    expect(processValue.hasValue("q1.row2.b"), "#3").toBe(true);
    expect(processValue.hasValue("q1.row3.b"), "#4").toBe(false);
  });

  test("generate column names", () => {
    const survey = new SurveyModel({
      elements: [{
        type: "matrixdropdown",
        name: "q1",
        columns: [{ title: "col1" }, { name: "question1", title: "col2" }, { title: "col3" }],
        rows: ["row1", "row2"]
      }],
    });
    const result = survey.toJSON();
    expect(result.pages[0].elements[0].columns[0].name, "name is generated for column 1").toBe("question2");
    expect(result.pages[0].elements[0].columns[1].name, "name is generated for column 2").toBe("question1");
    expect(result.pages[0].elements[0].columns[2].name, "name is generated for column 3").toBe("question3");
  });
  test("matrixdropdown: a splice whose deleteCount runs past the end removes the last row incrementally", () => {
    const matrix = new QuestionMatrixDropdownModel("q1");
    matrix.addColumn("col1");
    matrix.rows = ["row1", "row2", "row3"];
    const firstRow = matrix.visibleRows[0];
    const renderedTable = matrix.renderedTable;

    const removed = matrix.rows.splice(2, 5);

    expect(removed.map((item: ItemValue) => item.value), "#1: one row is removed").toEqual(["row3"]);
    expect(matrix.visibleRows.map(row => row.rowName), "#2: visible rows").toEqual(["row1", "row2"]);
    expect(matrix.visibleRows[0] === firstRow, "#3: the other rows are kept").toBe(true);
    expect(matrix.renderedTable === renderedTable, "#4: the rendered table is kept").toBe(true);
    // Data rows are at odd indices (each data row is preceded by an error row).
    const renderedRows = matrix.renderedTable.rows.filter((_, index: number) => index % 2 === 1);
    expect(renderedRows.map(row => row.row.rowName), "#5: rendered rows match visible rows").toEqual(["row1", "row2"]);
  });
  test("matrixdropdown: removing or adding a single row updates renderedTable incrementally, Bug#11212", () => {
    const matrix = new QuestionMatrixDropdownModel("q1");
    matrix.addColumn("col1");
    matrix.rows = ["row1", "row2", "row3"];

    expect(matrix.visibleRows.length, "There are 3 rows initially").toBe(3);

    const renderedTable: any = matrix.renderedTable;
    const originalCreateRenderedRow = renderedTable.createRenderedRow;
    let createRenderedRowCallCount = 0;
    renderedTable.createRenderedRow = function (cssClasses: any, isDetailRow: boolean = false) {
      createRenderedRowCallCount++;
      return originalCreateRenderedRow.call(this, cssClasses, isDetailRow);
    };

    // Data rows are at odd indices (each data row is preceded by an error row).
    const getRowText = (dataIdx: number): string => {
      const r = matrix.renderedTable.rows[dataIdx * 2 + 1];
      return r && r.cells[0] && r.cells[0].locTitle ? r.cells[0].locTitle.renderedHtml : "";
    };
    const getRenderedRowName = (dataIdx: number): string => matrix.renderedTable.rows[dataIdx * 2 + 1].row?.rowName;

    expect(getRowText(0), "initial: rendered data row 0 text is row1").toBe("row1");
    expect(getRowText(1), "initial: rendered data row 1 text is row2").toBe("row2");
    expect(getRowText(2), "initial: rendered data row 2 text is row3").toBe("row3");

    matrix.rows.splice(1, 1);

    expect(matrix.rows.length, "matrix dropdown row is removed").toBe(2);
    expect(matrix.visibleRows.length, "There are 2 visible rows after remove").toBe(2);
    expect(matrix.renderedTable, "rendered table is not recreated after removing a row").toBe(renderedTable);
    expect(matrix.renderedTable.uniqueId, "renderedTable.uniqueId is the same after removing a row").toBe(renderedTable.uniqueId);
    expect(matrix.renderedTable.rows.length, "There are 2 rendered rows (with errors) after remove").toBe(2 * 2);
    expect(createRenderedRowCallCount, "createRenderedRow is not called on removing a row").toBe(0);
    expect(getRowText(0), "after remove: rendered data row 0 text is row1").toBe("row1");
    expect(getRowText(1), "after remove: rendered data row 1 text is row3").toBe("row3");
    expect(getRenderedRowName(0), "after remove: rendered data row 0 maps to row1").toBe("row1");
    expect(getRenderedRowName(1), "after remove: rendered data row 1 maps to row3").toBe("row3");

    matrix.rows.push(new ItemValue("row4"));
    expect(matrix.rows.length, "matrix dropdown row is added").toBe(3);
    expect(matrix.visibleRows.length, "There are 3 visible rows after add").toBe(3);
    expect(matrix.renderedTable, "rendered table is not recreated after adding a row").toBe(renderedTable);
    expect(matrix.renderedTable.uniqueId, "renderedTable.uniqueId is the same after adding a row").toBe(renderedTable.uniqueId);
    expect(matrix.renderedTable.rows.length, "There are 3 rendered rows (with errors) after add").toBe(3 * 2);
    expect(createRenderedRowCallCount, "createRenderedRow is called only for the new data row").toBe(1);
    expect(getRowText(0), "after add: rendered data row 0 text is row1").toBe("row1");
    expect(getRowText(1), "after add: rendered data row 1 text is row3").toBe("row3");
    expect(getRowText(2), "after add: rendered data row 2 text is row4").toBe("row4");
    expect(getRenderedRowName(2), "after add: rendered data row 2 maps to row4").toBe("row4");

    matrix.rows.splice(1, 0, new ItemValue("row5"));
    expect(matrix.rows.length, "matrix dropdown row is inserted after first row").toBe(4);
    expect(matrix.rows[1].value, "inserted row is at index 1").toBe("row5");
    expect(matrix.visibleRows.length, "There are 4 visible rows after insert").toBe(4);
    expect(matrix.visibleRows[1].rowName, "second visible row is row5").toBe("row5");
    expect(matrix.renderedTable, "rendered table is not recreated after inserting a row").toBe(renderedTable);
    expect(matrix.renderedTable.uniqueId, "renderedTable.uniqueId is the same after inserting a row").toBe(renderedTable.uniqueId);
    expect(matrix.renderedTable.rows.length, "There are 4 rendered rows (with errors) after insert").toBe(4 * 2);
    expect(createRenderedRowCallCount, "createRenderedRow is called only for the new data row on insert").toBe(2);
    expect(getRowText(0), "after insert: rendered data row 0 text is row1").toBe("row1");
    expect(getRowText(1), "after insert: rendered data row 1 text is row5").toBe("row5");
    expect(getRowText(2), "after insert: rendered data row 2 text is row3").toBe("row3");
    expect(getRowText(3), "after insert: rendered data row 3 text is row4").toBe("row4");
    expect(getRenderedRowName(0), "after insert: data row 0 maps to row1").toBe("row1");
    expect(getRenderedRowName(1), "after insert: data row 1 maps to row5").toBe("row5");
    expect(getRenderedRowName(2), "after insert: data row 2 maps to row3").toBe("row3");
    expect(getRenderedRowName(3), "after insert: data row 3 maps to row4").toBe("row4");
  });
  test("matrixdropdown: a row valued with spaces is no row, and a row added after it takes its record index", () => {
    const matrix = new QuestionMatrixDropdownModel("q1");
    matrix.addColumn("col1");
    matrix.rows = ["row1", "   ", "row2"];
    expect(matrix.rows.length, "#1: the item stays").toBe(3);
    expect(matrix.visibleRows.map(row => row.rowName), "#2: no row for the spaces").toEqual(["row1", "row2"]);

    const renderedTable = matrix.renderedTable;
    matrix.rows.splice(2, 0, new ItemValue("row3"));
    expect(matrix.renderedTable, "#3: the row is added incrementally").toBe(renderedTable);
    expect(matrix.visibleRows.map(row => row.rowName), "#4: second record, after the item of spaces").toEqual(["row1", "row3", "row2"]);
    matrix.visibleRows[1].cells[0].question.value = 1;
    expect(matrix.value, "#5: the new row writes its own record").toEqual({ row3: { col1: 1 } });
  });
  test("matrixdropdown: a single added or removed row is spliced into the rendered table, the other rendered rows stay, and each row shows its own item and record", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "q1", rows: ["a", "b", "c"], columns: [{ name: "col1", cellType: "text" }] }]
    });
    survey.data = { q1: { a: { col1: "1" }, b: { col1: "2" }, c: { col1: "3" }, d: { col1: "4" } } };
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("q1");
    const renderedRows = () => matrix.renderedTable.rows.filter(row => !!row.row && !row.isDetailRow);
    const shown = () => renderedRows().map(row => row.cells[0].locTitle.renderedHtml + ":" + row.row.cells[0].question.value);
    const renderedTable = matrix.renderedTable;
    const [ra, rb, rc] = renderedRows();
    matrix.rows.push(new ItemValue("d", "D"));
    expect(matrix.renderedTable, "#1: added at the end").toBe(renderedTable);
    expect(renderedRows().slice(0, 3), "#1: the other rendered rows").toEqual([ra, rb, rc]);
    expect(shown(), "#1").toEqual(["a:1", "b:2", "c:3", "D:4"]);
    const rd = renderedRows()[3];
    // A key that is no row goes with the clean-up of a rows change: e's record is written just before its row comes.
    survey.setValue("q1", Object.assign({}, matrix.value, { e: { col1: "5" } }));
    matrix.rows.splice(1, 0, new ItemValue("e", "E"));
    expect(matrix.renderedTable, "#2: added in the middle").toBe(renderedTable);
    expect([0, 2, 3, 4].map(i => renderedRows()[i]), "#2: the other rendered rows").toEqual([ra, rb, rc, rd]);
    expect(shown(), "#2").toEqual(["a:1", "E:5", "b:2", "c:3", "D:4"]);
    const re = renderedRows()[1];
    matrix.rows.splice(2, 1);
    expect(matrix.renderedTable, "#3: removed from the middle").toBe(renderedTable);
    expect(renderedRows(), "#3: the other rendered rows").toEqual([ra, re, rc, rd]);
    expect(shown(), "#3").toEqual(["a:1", "E:5", "c:3", "D:4"]);
  });
  test("matrixdropdown: a row without a value added builds no row", () => {
    const matrix = new QuestionMatrixDropdownModel("q1");
    matrix.addColumn("col1");
    matrix.rows = ["a", "b"];
    expect(matrix.visibleRows.length, "#1").toBe(2);
    matrix.rows.splice(1, 0, new ItemValue(""));
    expect(matrix.rows.length, "#2: the item is added").toBe(3);
    expect(matrix.visibleRows.map(row => row.rowName), "#2: no row is built for it").toEqual(["a", "b"]);
  });
  test("matrixdropdown: a removed row is found by its place, also when a paged question in a detail panel renumbered the rows' records first", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "m", rows: ["a", "b", "c"], columns: [{ name: "x" }], detailPanelMode: "underRow",
        detailElements: [{ type: "matrixdynamic", name: "inner", rowCount: 3, pageSize: 1, columns: [{ name: "c", cellType: "text" }] }] }]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    const renderedTable = matrix.renderedTable;
    const rowC = matrix.visibleRows[2];
    rowC.showDetailPanel();
    const nested = <QuestionMatrixDynamicModel>rowC.detailPanel.getQuestionByName("inner");
    nested.visibleRows;
    nested.pageIndex = 2;
    matrix.rows.splice(1, 1);
    expect(matrix.renderedTable, "#1: updated in place").toBe(renderedTable);
    expect(matrix.visibleRows.map(row => row.rowName), "#2: b is the removed row").toEqual(["a", "c"]);
    expect(matrix.visibleRows[1], "#3: c is the same row").toBe(rowC);
    expect((<QuestionMatrixDynamicModel>matrix.visibleRows[1].detailPanel.getQuestionByName("inner")).pageIndex, "#4: c keeps its nested page").toBe(2);
  });
  test("Do not generate rows on running matrix visibleIf expression, bug#11567", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "q1" },
        {
          type: "matrixdropdown",
          name: "matrix",
          visibleIf: "{q1} = 'a'",
          columns: [{ name: "col1" }, { name: "col2" }],
          choices: [1, 2, 3],
          rows: ["row1", "row2"]
        }
      ]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    expect(matrix.isVisible, "matrix is invisible").toBe(false);
    expect(matrix["generatedVisibleRows"], "rows are not generated on loading").toBeFalsy();
    survey.setValue("q1", "a");
    expect(matrix.isVisible, "matrix becomes visible").toBe(true);
    expect(matrix["generatedVisibleRows"], "rows are not generated on running condition").toBeFalsy();
    expect(matrix.visibleRows.length, "rows are generated on demand").toBe(2);
  });
  test("Resolve a row in expression by its name, bug#11567", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdropdown",
          name: "matrix",
          columns: [{ name: "col1" }, { name: "col2" }],
          choices: [1, 2, 3],
          rows: ["row1", "row2"]
        },
        { type: "text", name: "q1", visibleIf: "{matrix.row1.col1} = 1" }
      ]
    });
    const q1 = survey.getQuestionByName("q1");
    expect(q1.isVisible, "q1 is invisible").toBe(false);
    survey.setValue("matrix", { row1: { col1: 1 } });
    expect(q1.isVisible, "q1 becomes visible on setting the cell value").toBe(true);
  });
  test("A custom dropdown item template is not applied to a matrix column, Bug#11728", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [
            {
              name: "col1",
              cellType: "dropdown",
              itemComponent: "custom-dropdown-item",
              choices: [1, 2, 3]
            },
            { name: "col2", cellType: "dropdown", choices: [1, 2, 3] }
          ]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const column = matrix.columns[0];
    expect(column.templateQuestion["itemComponent"], "column template question").toBe("custom-dropdown-item");
    const rows = matrix.visibleRows;
    const cellQuestion = <QuestionDropdownModel>rows[0].cells[0].question;
    expect(cellQuestion.itemComponent, "cell question in the first column").toBe("custom-dropdown-item");
    expect(cellQuestion.inputFieldComponentName, "inputFieldComponentName in the first column").toBe("custom-dropdown-item");
    const cellQuestion2 = <QuestionDropdownModel>rows[0].cells[1].question;
    expect(cellQuestion2.itemComponent, "cell question in the second column").toBe("");
  });
  test("Set a custom dropdown item template into a matrix column in run-time, Bug#11728", () => {
    const survey = new SurveyModel({
      elements: [
        {
          type: "matrixdynamic",
          name: "matrix",
          rowCount: 1,
          columns: [{ name: "col1", cellType: "dropdown", choices: [1, 2, 3] }]
        }
      ]
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const column = matrix.columns[0];
    const cellQuestion = <QuestionDropdownModel>matrix.visibleRows[0].cells[0].question;
    expect(cellQuestion.itemComponent, "cell question itemComponent, #1").toBe("");
    column["itemComponent"] = "custom-dropdown-item";
    expect(cellQuestion.itemComponent, "cell question itemComponent, #2").toBe("custom-dropdown-item");
    matrix.addRow();
    const cellQuestion2 = <QuestionDropdownModel>matrix.visibleRows[1].cells[0].question;
    expect(cellQuestion2.itemComponent, "cell question itemComponent in a new row").toBe("custom-dropdown-item");
  });
  test("visibleRowsChangedCallback does not fire in a matrixdropdown when rows change", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "a" },
        { type: "matrixdropdown", name: "q1", columns: [{ name: "col1" }], rows: ["row1", "row2"], rowsVisibleIf: "{item} != {a}" }
      ]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("q1");
    expect(matrix.visibleRows.length, "two visible rows").toBe(2);
    let counter = 0;
    matrix.visibleRowsChangedCallback = () => { counter++; };
    // The dropdown base never calls onRowsChanged from its condition path or from an incremental rows edit
    matrix.rows = ["row1", "row2", "row3"];
    expect(counter, "rows are assigned").toBe(0);
    expect(matrix.visibleRows.length, "three visible rows").toBe(3);
    survey.setValue("a", "row1");
    expect(counter, "a row becomes hidden").toBe(0);
    expect(matrix.visibleRows.length, "two visible rows").toBe(2);
  });
});

describe("Matrix row getType", () => {
  test("A row of a matrixdropdown and of a matrixdynamic identifies itself as a matrix row", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdropdown", name: "md", rows: ["row1"], columns: [{ name: "col1" }] },
        { type: "matrixdynamic", name: "mdyn", rowCount: 1, columns: [{ name: "col1" }] },
      ],
    });
    const dropdownRow = (<QuestionMatrixDropdownModel>survey.getQuestionByName("md")).visibleRows[0];
    const dynamicRow = (<QuestionMatrixDynamicModel>survey.getQuestionByName("mdyn")).visibleRows[0];
    expect(dropdownRow.getType()).toBe("matrixrow");
    expect(dynamicRow.getType()).toBe("matrixrow");
  });
});

describe("Fixed matrix: duplicate row keys share one answer", () => {
  const textColumns = [{ name: "c1", cellType: "text" }, { name: "c2", cellType: "text" }];
  const cellValue = (matrix: QuestionMatrixDropdownModel, rowIndex: number, colIndex: number): any =>
    matrix.visibleRows[rowIndex].cells[colIndex].question.value;
  const setCell = (matrix: QuestionMatrixDropdownModel, rowIndex: number, colIndex: number, val: any): void => {
    matrix.visibleRows[rowIndex].cells[colIndex].question.value = val;
  };
  const createMatrix = (): QuestionMatrixDropdownModel => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "matrix", rows: ["a", "a", "b"], columns: textColumns }]
    });
    return <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
  };
  test("an edit of one occurrence shows in the other one, and the answer holds the last edit", () => {
    const matrix = createMatrix();
    expect(matrix.renderedTable.rows.filter(row => row.row && !row.isDetailRow).length, "#0: two rows are rendered for one key").toBe(3);
    setCell(matrix, 0, 0, "1");
    expect(matrix.value, "#1: the answer").toEqual({ a: { c1: "1" } });
    expect(cellValue(matrix, 1, 0), "#1: the other occurrence shows the edit").toBe("1");
    setCell(matrix, 1, 1, "2");
    expect(matrix.value, "#2: the second edit is added to the first one").toEqual({ a: { c1: "1", c2: "2" } });
    expect(cellValue(matrix, 0, 0), "#2: the first occurrence keeps its own edit").toBe("1");
    expect(cellValue(matrix, 0, 1), "#2: and shows the second one").toBe("2");
    setCell(matrix, 0, 1, "3");
    expect(matrix.value, "#3: a third edit does not revert the first two").toEqual({ a: { c1: "1", c2: "3" } });
    expect(cellValue(matrix, 1, 1), "#3: the other occurrence shows it").toBe("3");
    expect(matrix.renderedTable.rows.filter(row => row.row && !row.isDetailRow).length, "#3: still two rows for one key").toBe(3);
  });
  test("the second occurrence edited first: both rows show the last edit", () => {
    const matrix = createMatrix();
    setCell(matrix, 1, 0, "1");
    expect(cellValue(matrix, 0, 0), "#1: the first occurrence shows the edit").toBe("1");
    setCell(matrix, 0, 1, "2");
    expect(matrix.value, "#2").toEqual({ a: { c1: "1", c2: "2" } });
    expect(cellValue(matrix, 1, 1), "#2: the second occurrence shows the edit").toBe("2");
    setCell(matrix, 1, 0, "3");
    expect(matrix.value, "#3: nothing reverts").toEqual({ a: { c1: "3", c2: "2" } });
    expect([cellValue(matrix, 0, 0), cellValue(matrix, 0, 1)], "#3: the first occurrence").toEqual(["3", "2"]);
    expect(cellValue(matrix, 2, 0), "#3: the row of another key is not touched").toBeUndefined();
  });
  test("clearIncorrectValues: a visible occurrence keeps the key", () => {
    const createMatrix = (rows: Array<any>): QuestionMatrixDropdownModel => {
      const survey = new SurveyModel({
        elements: [{ type: "matrixdropdown", name: "matrix", rows: rows, columns: textColumns }]
      });
      survey.data = { matrix: { a: { c1: 1 } } };
      return <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    };
    const firstHidden = createMatrix([{ value: "a", visibleIf: "{show} = true" }, "a"]);
    firstHidden.clearIncorrectValues();
    expect(firstHidden.value, "#1: the first occurrence is hidden").toEqual({ a: { c1: 1 } });
    const secondHidden = createMatrix(["a", { value: "a", visibleIf: "{show} = true" }]);
    secondHidden.clearIncorrectValues();
    expect(secondHidden.value, "#2: the second occurrence is hidden").toEqual({ a: { c1: 1 } });
    const bothHidden = createMatrix([{ value: "a", visibleIf: "{show} = true" }, { value: "a", visibleIf: "{show} = true" }]);
    bothHidden.clearIncorrectValues();
    expect(bothHidden.value, "#3: every occurrence is hidden").toEqual({});
  });
  test("a key three rows share: an edit in one row reaches both others", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "matrix", rows: ["a", "b", "a", "a"], columns: textColumns }]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    setCell(matrix, 2, 0, "1");
    expect([cellValue(matrix, 0, 0), cellValue(matrix, 3, 0)], "#1: both other rows").toEqual(["1", "1"]);
    expect(cellValue(matrix, 1, 0), "#1: the row of another key").toBeUndefined();
    setCell(matrix, 0, 1, "2");
    expect([2, 3].map(i => [cellValue(matrix, i, 0), cellValue(matrix, i, 1)]), "#2").toEqual([["1", "2"], ["1", "2"]]);
    expect(matrix.value, "#3").toEqual({ a: { c1: "1", c2: "2" } });
  });
  // Each rendered data row: its item's text and the record it shows.
  const createRowsMatrix = (rows: Array<any>): QuestionMatrixDropdownModel => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "matrix", rows: rows, columns: textColumns }]
    });
    survey.data = { matrix: { a: { c1: "A" }, b: { c1: "B" }, c: { c1: "C" } } };
    return <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
  };
  const renderedRows = (matrix: QuestionMatrixDropdownModel) => matrix.renderedTable.rows.filter(row => !!row.row && !row.isDetailRow);
  const shown = (matrix: QuestionMatrixDropdownModel): Array<string> =>
    renderedRows(matrix).map(row => row.cells[0].locTitle.renderedHtml + ":" + row.row.cells[0].question.value);
  const twoRowsOfA = [{ value: "a", text: "a1" }, { value: "a", text: "a2" }];
  test("a row on a value no other row has, added or removed beside a shared key, updates in place", () => {
    const check = (rows: Array<any>, change: (matrix: QuestionMatrixDropdownModel) => void, kept: Array<number>, expected: Array<string>, name: string): void => {
      const matrix = createRowsMatrix(rows);
      const renderedTable = matrix.renderedTable;
      const oldRows = matrix.visibleRows.slice();
      const oldRendered = renderedRows(matrix);
      change(matrix);
      expect(matrix.renderedTable, name + ": the same rendered table").toBe(renderedTable);
      const keptRows = kept.map(i => oldRows[i]);
      const keptRendered = kept.map(i => oldRendered[i]);
      expect(matrix.visibleRows.filter(row => keptRows.indexOf(<any>row) > -1), name + ": the remaining rows").toEqual(keptRows);
      expect(renderedRows(matrix).filter(row => keptRendered.indexOf(row) > -1), name + ": the remaining rendered rows").toEqual(keptRendered);
      expect(shown(matrix), name).toEqual(expected);
    };
    check(twoRowsOfA.concat(<any>"b"), matrix => matrix.rows.push(new ItemValue("c")), [0, 1, 2], ["a1:A", "a2:A", "b:B", "c:C"], "#1: c added at the end");
    check(twoRowsOfA.concat(<any>"b"), matrix => matrix.rows.splice(1, 0, new ItemValue("c")), [0, 1, 2], ["a1:A", "c:C", "a2:A", "b:B"], "#2: c added between the two a rows");
    check(twoRowsOfA.concat(<any>"b"), matrix => matrix.rows.splice(2, 1), [0, 1], ["a1:A", "a2:A"], "#3: b removed");
    check([twoRowsOfA[0], "b", twoRowsOfA[1]], matrix => matrix.rows.splice(1, 1), [0, 2], ["a1:A", "a2:A"], "#4: b removed from between the two a rows");
  });
  test("a row on a value another row has, added or removed, rebuilds the matrix", () => {
    const check = (rows: Array<any>, change: (matrix: QuestionMatrixDropdownModel) => void, expected: Array<string>, name: string): void => {
      const matrix = createRowsMatrix(rows);
      const renderedTable = matrix.renderedTable;
      const oldRows = matrix.visibleRows.slice();
      change(matrix);
      expect(matrix.renderedTable === renderedTable, name + ": a new rendered table").toBe(false);
      expect(matrix.visibleRows.some(row => oldRows.indexOf(<any>row) > -1), name + ": new rows").toBe(false);
      expect(shown(matrix), name).toEqual(expected);
    };
    check(["a", "b"], matrix => matrix.rows.splice(0, 0, new ItemValue("a", "a0")), ["a0:A", "a:A", "b:B"], "#1: added before the other row");
    check(["a", "b"], matrix => matrix.rows.push(new ItemValue("a", "a2")), ["a:A", "b:B", "a2:A"], "#2: added after the other row");
    check([twoRowsOfA[0], "b", twoRowsOfA[1]], matrix => matrix.rows.splice(0, 1), ["b:B", "a2:A"], "#3: the first of two rows removed");
    check([twoRowsOfA[0], "b", twoRowsOfA[1]], matrix => matrix.rows.splice(2, 1), ["a1:A", "b:B"], "#4: the last of two rows removed");
  });
});

describe("Fixed matrix: the shape of the keyed answer", () => {
  const textColumns = [{ name: "c1", cellType: "text" }, { name: "c2", cellType: "text" }];
  test("an emptied row deletes its key and the last emptied row empties the answer", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "matrix", rows: ["r1", "r2"], columns: textColumns }]
    });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    matrix.visibleRows[0].cells[0].question.value = "a";
    matrix.visibleRows[1].cells[1].question.value = "b";
    expect(matrix.value, "#1").toEqual({ r1: { c1: "a" }, r2: { c2: "b" } });
    matrix.visibleRows[0].cells[0].question.value = undefined;
    expect(matrix.value, "#2: the emptied row's key is deleted").toEqual({ r2: { c2: "b" } });
    matrix.visibleRows[1].cells[1].question.value = undefined;
    expect(matrix.value, "#3: nothing is left").toBeNull();
    expect(survey.data, "#3: the survey holds no answer").toEqual({});
  });
  test("an unknown key and a key of a question sharing the valueName survive a cell edit", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "matrixdropdown", name: "q1", valueName: "shared", rows: ["r1", "r2"], columns: textColumns },
        { type: "matrixdropdown", name: "q2", valueName: "shared", rows: ["r3"], columns: textColumns }
      ]
    });
    survey.data = { shared: { r1: { c1: "a" }, r3: { c1: "c" }, zz: { c1: "z" } } };
    const q1 = <QuestionMatrixDropdownModel>survey.getQuestionByName("q1");
    q1.visibleRows[1].cells[1].question.value = "b";
    expect(q1.value, "#1: the other question's row and the unknown key are kept").toEqual({ r1: { c1: "a" }, r2: { c2: "b" }, r3: { c1: "c" }, zz: { c1: "z" } });
    expect(survey.data, "#1: the survey data").toEqual({ shared: { r1: { c1: "a" }, r2: { c2: "b" }, r3: { c1: "c" }, zz: { c1: "z" } } });
  });
});

describe("The pager of a matrix that pages its rows", () => {
  const fiveRows = ["r1", "r2", "r3", "r4", "r5"];
  const createMatrix = (type: string, json: any, surveyJson?: any): QuestionMatrixDropdownModelBase => {
    const survey = new SurveyModel(Object.assign({
      elements: [Object.assign(type === "matrixdropdown" ? { rows: fiveRows } : { rowCount: 5 },
        { type: type, name: "matrix", columns: [{ name: "a", cellType: "text" }] }, json)]
    }, surveyJson));
    return <QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix");
  };
  ["matrixdropdown", "matrixdynamic"].forEach(type => {
    test("showPager: only while the matrix has more than one page, " + type, () => {
      expect(createMatrix(type, {}).showPager, "#1: no paging").toBe(false);
      expect(createMatrix(type, { pageSize: 5 }).showPager, "#2: one page").toBe(false);
      const paged = createMatrix(type, { pageSize: 2 });
      expect(paged.showPager, "#3: three pages").toBe(true);
      expect(paged.pageCount, "#3").toBe(3);
      expect(createMatrix(type, { pageSize: 2 }, { questionsOnPageMode: "inputPerPage" }).showPager, "#4: single-input mode").toBe(false);
      const survey = new SurveyModel();
      survey.setDesignMode(true);
      survey.fromJSON({ elements: [Object.assign(type === "matrixdropdown" ? { rows: fiveRows } : { rowCount: 5 }, { type: type, name: "matrix", pageSize: 2, columns: [{ name: "a" }] })] });
      expect((<QuestionMatrixDropdownModelBase>survey.getQuestionByName("matrix")).showPager, "#5: design mode").toBe(false);
    });
  });
  test("the page buttons are icons with localized titles, the total is text without a tab stop", () => {
    const matrix = createMatrix("matrixdropdown", { pageSize: 2 });
    const prev = matrix.recordsBar.pagerActions.getActionById("sv-pager-prev");
    const next = matrix.recordsBar.pagerActions.getActionById("sv-pager-next");
    const page = matrix.recordsBar.pagerActions.getActionById("sv-pager-page");
    const total = matrix.recordsBar.pagerActions.getActionById("sv-pager-total");
    expect([prev.title, next.title, page.title, total.title], "#1").toEqual(["Previous", "Next", "1", "of 3"]);
    expect([prev.iconName, next.iconName], "#2").toEqual(["icon-chevronleft-16x16", "icon-chevronright-16x16"]);
    expect([prev.hasTitle, next.hasTitle], "#3: the title is the tooltip and the accessible name").toEqual([false, false]);
    expect([prev.getTooltip(), next.getTooltip()], "#3").toEqual(["Previous", "Next"]);
    expect([total.enabled, total.disableTabStop], "#4: the total is not a button").toEqual([false, true]);
    (<SurveyModel>matrix.survey).locale = "de";
    expect([prev.title, next.title, page.ariaLabel], "#5: the titles follow the locale").toEqual([germanSurveyStrings.pagePrevText, germanSurveyStrings.pageNextText, "Seite 1 von 3"]);
    (<SurveyModel>matrix.survey).locale = "";
    expect(prev.title, "#6").toBe("Previous");
  });
  test("the page buttons are disabled on the edges and while a page waits for an asynchronous validator", () => {
    const results: Array<(res: any) => void> = [];
    FunctionFactory.Instance.register("pagerAsyncFunc", function (this: any) { results.push(this.returnResult); return false; }, true);
    try {
      const matrix = createMatrix("matrixdropdown", {
        pageSize: 2,
        columns: [{ name: "a", cellType: "text", validators: [{ type: "expression", expression: "pagerAsyncFunc({row.a}) = 1" }] }]
      });
      matrix.value = { r1: { a: "x" }, r2: { a: "y" } };
      expect(matrix.visibleRows.length, "#0: the page is shown").toBe(2);
      const prev = matrix.recordsBar.pagerActions.getActionById("sv-pager-prev");
      const next = matrix.recordsBar.pagerActions.getActionById("sv-pager-next");
      expect([prev.enabled, next.enabled], "#1: page 0").toEqual([false, true]);
      next.action();
      expect(matrix.isPageMovePending, "#2: the move waits").toBe(true);
      expect([prev.enabled, next.enabled], "#2: nothing can be clicked meanwhile").toEqual([false, false]);
      results.forEach(setResult => setResult(1));
      expect(matrix.pageIndex, "#3: moved").toBe(1);
      expect([prev.enabled, next.enabled], "#3").toEqual([true, true]);
      matrix.pageIndex = 2;
      expect([prev.enabled, next.enabled], "#4: the last page").toEqual([true, false]);
    } finally {
      FunctionFactory.Instance.unregister("pagerAsyncFunc");
    }
  });
});

describe("Fixed matrix: the records are the rows' answers", () => {
  const textColumns = [{ name: "c1", cellType: "text" }, { name: "c2", cellType: "text" }];
  const createSurvey = (json: any, data?: any): SurveyModel => {
    const survey = new SurveyModel({ elements: [Object.assign({ type: "matrixdropdown", name: "matrix", columns: textColumns }, json)] });
    if (!!data) {
      survey.data = { matrix: data };
    }
    return survey;
  };
  const getMatrix = (survey: SurveyModel): QuestionMatrixDropdownModel => <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
  // No record index and no field of the list ever reaches the answer: only row keys and cell names.
  const expectOnlyRowKeysAndCells = (value: any, rowKeys: Array<string>, message: string): void => {
    const keys = Object.keys(value || {});
    expect(keys.filter(key => rowKeys.indexOf(key) < 0), message + ": row keys only").toEqual([]);
    keys.forEach(key => {
      expect(Object.keys(value[key]).filter(name => ["c1", "c2"].indexOf(name) < 0), message + ": cell names only in " + key).toEqual([]);
    });
  };
  test("a record is the row's object in the answer, and a row without an answer has none", () => {
    const survey = createSurvey({ rows: ["r1", { value: "", text: "no value" }, "r2", "r3"] }, { r1: { c1: "a" }, r3: { c2: "b" } });
    const matrix = getMatrix(survey);
    const list = matrix["dataList"];
    expect(list.loadedCount, "#1: one record per row with a value").toBe(3);
    expect(list.getRecord(0) === matrix.value.r1, "#2: the record is the answer's own row object").toBe(true);
    expect(list.getRecord(1), "#3: a row without an answer").toBeUndefined();
    expect(list.getRecord(2) === matrix.value.r3, "#4").toBe(true);
    expect(matrix.value, "#5: reading writes nothing").toEqual({ r1: { c1: "a" }, r3: { c2: "b" } });
    expect(matrix.visibleRows.map(row => row.getIndex()), "#6: every row knows its record").toEqual([0, 1, 2]);
  });
  test("a cell edit is one write: one value change, one cell event, and the old value is the previous answer", () => {
    const survey = createSurvey({ rows: ["r1", "r2"] }, { r1: { c1: "a" }, r2: { c2: "b" } });
    const matrix = getMatrix(survey);
    const valueChanged: Array<any> = [];
    const oldValues: Array<any> = [];
    const cellChanged: Array<any> = [];
    survey.onValueChanged.add((_, options) => { valueChanged.push(options.value); });
    survey.onValueChanging.add((_, options) => { oldValues.push(options.oldValue); });
    survey.onMatrixCellValueChanged.add((_, options) => {
      cellChanged.push({ row: options.row === matrix.visibleRows[1], columnName: options.columnName, value: options.value, oldValue: options.oldValue, rowValue: options.rowValue });
    });
    matrix.visibleRows[1].cells[0].question.value = "x";
    expect(matrix.value, "#1: the answer").toEqual({ r1: { c1: "a" }, r2: { c1: "x", c2: "b" } });
    expect(valueChanged, "#2: one value change").toEqual([{ r1: { c1: "a" }, r2: { c1: "x", c2: "b" } }]);
    expect(cellChanged, "#3: one cell event").toEqual([{ row: true, columnName: "c1", value: "x", oldValue: undefined, rowValue: { c1: "x", c2: "b" } }]);
    expect(oldValues, "#4: the previous answer").toEqual([{ r1: { c1: "a" }, r2: { c2: "b" } }]);
    matrix.visibleRows[1].cells[1].question.value = "y";
    expect(oldValues[0], "#5: a later edit does not change the old value that was handed out").toEqual({ r1: { c1: "a" }, r2: { c2: "b" } });
    expect(cellChanged[1].oldValue, "#6: the old cell value").toBe("b");
    expectOnlyRowKeysAndCells(matrix.value, ["r1", "r2"], "#7");
    expect(Array.isArray(matrix.value), "#8: never an array").toBe(false);
  });
  test("an assignment from outside reaches the rows and the list at once", () => {
    const survey = new SurveyModel({
      elements: [{ type: "matrixdropdown", name: "matrix", rows: ["r1", "r2"], columns: textColumns }],
      triggers: [{ type: "setvalue", expression: "{go} = 1", setToName: "matrix", setValue: { r2: { c1: "t" } } }]
    });
    const matrix = getMatrix(survey);
    const list = matrix["dataList"];
    const shown = (): Array<any> => matrix.visibleRows.map(row => row.cells[0].question.value);
    survey.setValue("matrix", { r1: { c1: "s" } });
    expect(shown(), "#1: survey.setValue").toEqual(["s", undefined]);
    expect(list.getRecord(0), "#1: the list reads it").toEqual({ c1: "s" });
    survey.data = { matrix: { r2: { c1: "d" } } };
    expect(shown(), "#2: survey.data").toEqual([undefined, "d"]);
    expect([list.getRecord(0), list.getRecord(1)], "#2").toEqual([undefined, { c1: "d" }]);
    matrix.clearValue();
    expect(shown(), "#3: clearValue").toEqual([undefined, undefined]);
    expect([list.getRecord(0), list.getRecord(1)], "#3").toEqual([undefined, undefined]);
    survey.setValue("go", 1);
    expect(shown(), "#4: a setvalue trigger").toEqual([undefined, "t"]);
    expect(list.getRecord(1), "#4").toEqual({ c1: "t" });
    expect(list.loadedCount, "#5: the record count is the rows'").toBe(2);
  });
  describe("rows edits with the record list created", () => {
    const createShared = (): { survey: SurveyModel, matrix: QuestionMatrixDropdownModel } => {
      const survey = new SurveyModel({
        elements: [
          { type: "matrixdropdown", name: "matrix", valueName: "shared", rows: ["r1", "r2", "r3", "r4"], columns: textColumns },
          { type: "matrixdropdown", name: "other", valueName: "shared", rows: ["s1"], columns: textColumns }
        ]
      });
      survey.data = { shared: { r1: { c1: "1" }, r3: { c1: "3" }, s1: { c1: "s" } } };
      const matrix = getMatrix(survey);
      matrix["dataList"];
      expect(matrix.visibleRows.length, "rows are built").toBe(4);
      return { survey: survey, matrix: matrix };
    };
    const getState = (matrix: QuestionMatrixDropdownModel): any => ({
      rows: matrix.visibleRows.map(row => row.rowName),
      built: matrix.visibleRows.map(row => row.getIndex()),
      count: matrix["dataList"].loadedCount
    });
    test("a pushed row is a new record at the end", () => {
      const { matrix } = createShared();
      matrix.rows.push(new ItemValue("r5"));
      expect(getState(matrix), "#1").toEqual({ rows: ["r1", "r2", "r3", "r4", "r5"], built: [0, 1, 2, 3, 4], count: 5 });
      expect(matrix["dataList"].getRecord(4), "#2: no answer for it").toBeUndefined();
      expect(matrix.value, "#3: the answer and the shared key").toEqual({ r1: { c1: "1" }, r3: { c1: "3" }, s1: { c1: "s" } });
    });
    test("a row spliced in and a row spliced out in the middle renumber the records after them", () => {
      const { matrix } = createShared();
      matrix.rows.splice(1, 0, new ItemValue("rx"));
      expect(getState(matrix), "#1: inserted").toEqual({ rows: ["r1", "rx", "r2", "r3", "r4"], built: [0, 1, 2, 3, 4], count: 5 });
      expect(matrix["dataList"].getRecord(3), "#1: r3 is record 3 now").toEqual({ c1: "3" });
      matrix.rows.splice(0, 1);
      expect(getState(matrix), "#2: removed").toEqual({ rows: ["rx", "r2", "r3", "r4"], built: [0, 1, 2, 3], count: 4 });
      expect(matrix.value, "#3: the removed row's answer is cleared, the shared key stays").toEqual({ r3: { c1: "3" }, s1: { c1: "s" } });
      matrix.visibleRows[2].cells[1].question.value = "w";
      expect(matrix.value, "#4: a later edit writes the row's own key").toEqual({ r3: { c1: "3", c2: "w" }, s1: { c1: "s" } });
    });
    test("a new rows array is a new set of records", () => {
      const { matrix } = createShared();
      matrix.rows = ["r3", "r1", "r9"];
      expect(getState(matrix), "#1").toEqual({ rows: ["r3", "r1", "r9"], built: [0, 1, 2], count: 3 });
      expect([0, 1, 2].map(i => matrix["dataList"].getRecord(i)), "#2: the records follow the keys").toEqual([{ c1: "3" }, { c1: "1" }, undefined]);
      expect(matrix.value, "#3: the shared key stays").toEqual({ r1: { c1: "1" }, r3: { c1: "3" }, s1: { c1: "s" } });
    });
    test("a renamed row value names another record", () => {
      const { matrix } = createShared();
      matrix.rows[0].value = "r1x";
      expect(getState(matrix), "#1").toEqual({ rows: ["r1x", "r2", "r3", "r4"], built: [0, 1, 2, 3], count: 4 });
      expect(matrix["dataList"].getRecord(0), "#2: the renamed row has no answer").toBeUndefined();
      expect(matrix.visibleRows[0].cells[0].question.value, "#3: and its row shows none").toBeUndefined();
      expect(matrix.value, "#4: the answer is not changed").toEqual({ r1: { c1: "1" }, r3: { c1: "3" }, s1: { c1: "s" } });
      matrix.visibleRows[0].cells[0].question.value = "n";
      expect(matrix.value.r1x, "#5: the row writes its new key").toEqual({ c1: "n" });
    });
    test("rowOrder random: the records follow the randomized rows", () => {
      const survey = createSurvey({ rows: ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9"], rowOrder: "random" }, { r2: { c1: "2" } });
      const matrix = getMatrix(survey);
      const list = matrix["dataList"];
      survey.randomSeed = 12345;
      expect(matrix.visibleRows.map(row => row.rowName), "#1: the randomized order").toEqual(["r9", "r8", "r1", "r3", "r4", "r7", "r6", "r2", "r5"]);
      expect(matrix.visibleRows.map(row => row.getIndex()), "#2: the record each row names").toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      expect(list.getRecord(7), "#3: r2 is record 7").toEqual({ c1: "2" });
      expect(list.loadedCount, "#4").toBe(9);
      expect(matrix.value, "#5").toEqual({ r2: { c1: "2" } });
    });
  });
  test("insert, remove and move are refused through the list, leave no trace, and the source has none of them", () => {
    const survey = createSurvey({ rows: ["r1", "r2", "r3"] }, { r1: { c1: "1" }, r3: { c1: "3" } });
    const matrix = getMatrix(survey);
    const events: Array<string> = [];
    survey.onValueChanged.add(() => events.push("valueChanged"));
    survey.onMatrixRowAdded.add(() => events.push("rowAdded"));
    survey.onMatrixRowRemoved.add(() => events.push("rowRemoved"));
    const list = matrix["dataList"];
    list.onChanged = (change) => events.push("list:" + change.type);
    const rowsBefore = matrix.visibleRows;
    const renderedBefore = matrix.renderedTable.rows.length;
    expect(list.add({ c1: "x" }), "#1: add").toBe(-1);
    list.remove(0);
    list.move(0, 2);
    list.ensureCount(5);
    list.truncate(1);
    expect(["insert", "remove", "move"].filter(name => name in list.source), "#1: the source").toEqual([]);
    expect(matrix.value, "#2: the answer").toEqual({ r1: { c1: "1" }, r3: { c1: "3" } });
    expect(matrix.visibleRows === rowsBefore, "#3: the rows").toBe(true);
    expect(matrix.renderedTable.rows.length, "#4: the rendered rows").toBe(renderedBefore);
    expect(list.loadedCount, "#5: the record count").toBe(3);
    expect(events, "#6: no event").toEqual([]);
    const q = <any>matrix;
    expect(["insert", "remove", "move", "update"].map(op => q.canWriteRecords(op)), "#7: canWriteRecords").toEqual([false, false, false, true]);
  });
});

describe("Fixed matrix sorts and filters its rows", () => {
  const sixRows = [{ value: "r1", text: "Delta" }, { value: "r2", text: "Alpha" }, { value: "r3", text: "Foxtrot" },
    { value: "r4", text: "Bravo" }, { value: "r5", text: "Echo" }, { value: "r6", text: "Charlie" }];
  const data = (): any => ({ r1: { a: 3 }, r2: { a: 1 }, r3: { a: 2 }, r4: { a: 5 }, r5: { a: 1 }, r6: { a: 4 } });
  const numberColumn = [{ name: "a", cellType: "text", inputType: "number" }];
  const createFixed = (json?: any, values?: any, surveyJson?: any): { survey: SurveyModel, matrix: QuestionMatrixDropdownModel } => {
    const survey = new SurveyModel(Object.assign({
      elements: [Object.assign({ type: "matrixdropdown", name: "matrix", rows: sixRows, columns: numberColumn }, json)]
    }, surveyJson));
    survey.data = { matrix: values !== undefined ? values : data() };
    return { survey: survey, matrix: <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix") };
  };
  const names = (matrix: QuestionMatrixDropdownModel): Array<string> => matrix.visibleRows.map(row => row.rowName);
  // The current sort, as plain { field, direction } criteria.
  const getSort = (matrix: QuestionMatrixDropdownModel): Array<any> => matrix.sortCriteria.map(c => ({ field: c.field, direction: c.direction }));
  test("sort by the row title, descending, and by a column; the answer does not change", () => {
    const { matrix } = createFixed();
    const before = JSON.stringify(matrix.value);
    matrix.sort([{ field: "rowTitle", direction: "asc" }]);
    expect(names(matrix), "#1: Alpha, Bravo, Charlie, Delta, Echo, Foxtrot").toEqual(["r2", "r4", "r6", "r1", "r5", "r3"]);
    expect(matrix.toJSON().sortCriteria, "#1: written back").toEqual([{ field: "rowTitle" }]);
    matrix.sort([{ field: "rowTitle", direction: "desc" }]);
    expect(names(matrix), "#2").toEqual(["r3", "r5", "r1", "r6", "r4", "r2"]);
    matrix.sort([{ field: "a", direction: "desc" }]);
    expect(names(matrix), "#3: ties keep the record order").toEqual(["r4", "r6", "r1", "r3", "r2", "r5"]);
    expect(JSON.stringify(matrix.value), "#4: not a byte of the answer").toBe(before);
  });
  test("filterExpression over a virtual field and a column; the filtered-out answers stay", () => {
    const { matrix } = createFixed();
    const before = JSON.stringify(matrix.value);
    matrix.filterExpression = "{rowName} != 'r2' and {a} > 1";
    expect(names(matrix), "#1").toEqual(["r1", "r3", "r4", "r6"]);
    expect(JSON.stringify(matrix.value), "#2: the answer is unchanged").toBe(before);
    expect(matrix.value.r5, "#3: a filtered-out answer stays").toEqual({ a: 1 });
    matrix.filterExpression = "{rowTitle} contains 'ha'";
    expect(names(matrix), "#4: Alpha, Charlie").toEqual(["r2", "r6"]);
  });
  test("an authored sortCriteria and filterExpression load, apply once, and are saved back unchanged", () => {
    const json = { type: "matrixdropdown", name: "matrix", rows: sixRows, columns: numberColumn, sortCriteria: [{ field: "rowTitle", direction: "desc" }], filterExpression: "{a} > 1" };
    const survey = new SurveyModel({ elements: [json] });
    survey.data = { matrix: data() };
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
    expect(names(matrix), "#1").toEqual(["r3", "r1", "r6", "r4"]);
    const saved = matrix.toJSON();
    expect([saved.sortCriteria, saved.filterExpression], "#2").toEqual([[{ field: "rowTitle", direction: "desc" }], "{a} > 1"]);
    matrix.sort([{ field: "a", direction: "asc" }]);
    expect(matrix.toJSON().sortCriteria, "#3: a sort set at runtime is serialized").toEqual([{ field: "a" }]);
  });
  test("an edit that makes a row fail the filter keeps the row until refreshView", () => {
    const { matrix } = createFixed();
    matrix.filterExpression = "{a} > 1";
    expect(names(matrix), "#1").toEqual(["r1", "r3", "r4", "r6"]);
    matrix.visibleRows[1].cells[0].question.value = 0;
    expect(names(matrix), "#2: the membership is frozen").toEqual(["r1", "r3", "r4", "r6"]);
    expect(matrix.value.r3, "#3: the row's own key").toEqual({ a: 0 });
    matrix.refreshView();
    expect(names(matrix), "#4").toEqual(["r1", "r4", "r6"]);
  });
  test("a column named rowTitle: the virtual field wins", () => {
    const { matrix } = createFixed({ columns: [{ name: "rowTitle", cellType: "text" }] },
      { r1: { rowTitle: "z" }, r2: { rowTitle: "y" }, r3: { rowTitle: "x" } });
    matrix.sort([{ field: "rowTitle", direction: "asc" }]);
    expect(names(matrix), "#1: by the row titles, not the column").toEqual(["r2", "r4", "r6", "r1", "r5", "r3"]);
    matrix.filterExpression = "{rowTitle} = 'x'";
    expect(names(matrix), "#2: the column is not a filter variable either").toEqual([]);
  });
  test("rowOrder random and a sort with ties: tied rows keep the randomized order", () => {
    const { survey, matrix } = createFixed({ rowOrder: "random", columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text" }] });
    survey.randomSeed = 12345;
    const randomized = names(matrix);
    matrix.sort([{ field: "b", direction: "asc" }]);
    expect(names(matrix), "#1: every b is empty, the order is the randomized one").toEqual(randomized);
    matrix.visibleRows[2].cells[1].question.value = "first";
    matrix.refreshView();
    expect(names(matrix), "#2: the one row with a b leads").toEqual([randomized[2]].concat(randomized.filter((n, i) => i !== 2)));
  });
  test("any field sorts and filters: an invisible column, a key no column registers, a field no record holds", () => {
    const { matrix } = createFixed({
      columnsVisibleIf: "{item} != 'hiddenByCondition'",
      columns: [{ name: "a", cellType: "text" }, { name: "invisible", cellType: "text", visible: false }, { name: "hiddenByCondition", cellType: "text" }]
    }, { r1: { invisible: 2, hiddenByCondition: 6, extra: "b" }, r2: { invisible: 1, hiddenByCondition: 5, extra: "a" }, r3: { invisible: 3, hiddenByCondition: 4 } });
    matrix.sort([{ field: "invisible", direction: "asc" }]);
    expect(names(matrix).slice(0, 3), "#1: an invisible column").toEqual(["r2", "r1", "r3"]);
    matrix.sort([{ field: "hiddenByCondition", direction: "asc" }]);
    expect(names(matrix).slice(0, 3), "#2: a column hidden by columnsVisibleIf").toEqual(["r3", "r2", "r1"]);
    matrix.sort([{ field: "extra", direction: "asc" }]);
    expect(names(matrix).slice(0, 2), "#3: a key no column registers").toEqual(["r2", "r1"]);
    matrix.sort([{ field: "nothing", direction: "asc" }]);
    expect(names(matrix), "#4: a field no record holds keeps the record order").toEqual(["r1", "r2", "r3", "r4", "r5", "r6"]);
    matrix.sort([]);
    matrix.filterExpression = "{invisible} > 1";
    expect(names(matrix), "#5: a filter on an invisible column's key").toEqual(["r1", "r3"]);
  });
  test("toggleSort cycles ascending, descending and none", () => {
    const { matrix } = createFixed();
    matrix.toggleSort("rowTitle");
    expect([getSort(matrix), names(matrix)[0]], "#1").toEqual([[{ field: "rowTitle", direction: "asc" }], "r2"]);
    matrix.toggleSort("rowTitle");
    expect([getSort(matrix), names(matrix)[0]], "#2").toEqual([[{ field: "rowTitle", direction: "desc" }], "r3"]);
    matrix.toggleSort("rowTitle");
    expect([getSort(matrix), names(matrix)[0]], "#3").toEqual([[], "r1"]);
  });
  test("the fixed matrix sorts by its headers once a developer sets allowSort, which the property grid hides", () => {
    const { matrix } = createFixed({ columns: [{ name: "a", cellType: "text" }, { name: "b", cellType: "text", allowSort: false }] });
    expect(Serializer.findProperty("matrixdropdown", "allowSort").visible, "#1: hidden in the property grid").toBe(false);
    expect(matrix.columns.map(column => column.isSortable), "#2: not allowed by default").toEqual([false, false]);
    matrix.allowSort = true;
    expect(matrix.columns.map(column => column.isSortable), "#3: the column that opted out stays unsortable").toEqual([true, false]);
    expect(matrix.isSortBarVisible, "#4: no sort bar next to the sortable headers by default").toBe(false);
    matrix.showSortBar = "always";
    expect(matrix.isSortBarVisible, "#5: the sort bar shows next to them with showSortBar \"always\"").toBe(true);
  });
  describe("filtered-out rows", () => {
    test("their answers are kept by clearIncorrectValues", () => {
      const { matrix } = createFixed();
      matrix.filterExpression = "{a} > 1";
      matrix.clearIncorrectValues();
      expect(matrix.value, "#1").toEqual(data());
    });
    (<Array<"onHidden" | "onComplete">>["onHidden", "onComplete"]).forEach(mode => {
      test("their answers are kept when invisible values are cleared, " + mode, () => {
        const { survey, matrix } = createFixed({ rowsVisibleIf: "{hide} notcontains {item}" }, undefined, { clearInvisibleValues: mode });
        matrix.filterExpression = "{a} > 1";
        expect(names(matrix), "#0: the rows of the view are shown").toEqual(["r1", "r3", "r4", "r6"]);
        survey.setValue("hide", ["r4"]);
        if (mode === "onComplete") survey.doComplete();
        const expected = data();
        delete expected.r4;
        expect(matrix.value, "#1: the hidden row goes, the filtered-out rows stay").toEqual(expected);
      });
    });
    test("they are not in getFilteredData, the totals or the progress", () => {
      const { survey, matrix } = createFixed({ columns: [{ name: "a", cellType: "text", inputType: "number", totalType: "sum" }] });
      matrix.filterExpression = "{a} > 1";
      expect(matrix.getFilteredData(), "#1").toEqual({ r1: { a: 3 }, r3: { a: 2 }, r4: { a: 5 }, r6: { a: 4 } });
      expect(matrix.totalValue.a, "#2: the total of the rows in the view").toBe(14);
      expect(matrix.getProgressInfo().questionCount, "#3").toBe(4);
      expect(survey.getFilteredValues().matrix, "#4: the survey's filtered values hold the stored answer").toEqual(data());
    });
    test("their progress is left out before any row is built", () => {
      const { matrix } = createFixed();
      matrix.filterExpression = "{a} > 1";
      expect((<any>matrix).generatedVisibleRows, "#0: no row is built").toBeFalsy();
      expect(matrix.getProgressInfo().questionCount, "#1").toBe(4);
    });
    test("hideIfRowsEmpty hides the question when the filter excludes every row", () => {
      const { matrix } = createFixed({ hideIfRowsEmpty: true });
      expect(matrix.isVisible, "#1").toBe(true);
      matrix.filterExpression = "{a} > 100";
      expect(matrix.isVisible, "#2").toBe(false);
      matrix.filterExpression = "";
      expect(matrix.isVisible, "#3").toBe(true);
    });
    test("an empty required cell in a filtered-out row does not block completion", () => {
      const { survey, matrix } = createFixed({ columns: [{ name: "a", cellType: "text", isRequired: true }] }, { r1: { a: 1 }, r2: { a: 2 }, r3: { a: 3 } });
      matrix.filterExpression = "{a} notempty";
      expect(names(matrix), "#1").toEqual(["r1", "r2", "r3"]);
      expect(survey.tryComplete(), "#2").toBe(true);
    });
    test("a visible row that repeats a filtered-out row's unique value is no duplicate", () => {
      const { survey, matrix } = createFixed({ columns: [{ name: "a", cellType: "text", isUnique: true }] }, { r1: { a: "x" }, r2: { a: "x" } });
      matrix.filterExpression = "{rowName} != 'r2'";
      expect(survey.validate(), "#1").toBe(true);
      expect(matrix.visibleRows[0].cells[0].question.errors.length, "#2").toBe(0);
    });
    test("a paged row that repeats an owner-hidden row's unique value is no duplicate, a visible one off the page is", () => {
      const columns = [{ name: "a", cellType: "text", isUnique: true }, { name: "b", cellType: "text" }];
      const { survey, matrix } = createFixed({ columns: columns, pageSize: 2, rowsVisibleIf: "{row.b} != 'hide'" },
        { r1: { a: "x", b: "hide" }, r2: { a: "y" }, r3: { a: "z" }, r4: { a: "w" } });
      expect(names(matrix), "#1").toEqual(["r2", "r3"]);
      matrix.visibleRows[0].cells[0].question.value = "x";
      expect(matrix.validate(false), "#2: the hidden row does not take part").toBe(true);
      expect(survey.validate(), "#3").toBe(true);
      matrix.visibleRows[0].cells[0].question.value = "w";
      expect(matrix.validate(false), "#4: the row of the next page does").toBe(false);
    });
  });
  test("duplicate row keys apart under a sort: both edit orders, the answer holds the last edit and both rows show it", () => {
    const rows = [{ value: "a", text: "Alpha" }, { value: "b", text: "Bravo" }, { value: "a", text: "Charlie" }];
    [0, 2].forEach(first => {
      const { matrix } = createFixed({ rows: rows, sortCriteria: [{ field: "rowTitle", direction: "desc" }], columns: [{ name: "c1", cellType: "text" }, { name: "c2", cellType: "text" }] }, null);
      expect(matrix.visibleRows.map(row => row.rowName), "#0: the two a rows are apart").toEqual(["a", "b", "a"]);
      const second = 2 - first;
      matrix.visibleRows[first].cells[0].question.value = "1";
      expect(matrix.visibleRows[second].cells[0].question.value, "#1 from " + first).toBe("1");
      matrix.visibleRows[second].cells[1].question.value = "2";
      expect(matrix.value, "#2 from " + first).toEqual({ a: { c1: "1", c2: "2" } });
      expect(matrix.visibleRows[first].cells[1].question.value, "#3 from " + first).toBe("2");
    });
  });
  [{ sortCriteria: [{ field: "rowTitle" }] }, { filterExpression: "{a} > 1" }].forEach(view => {
    test("insert, remove and move are refused under a view, leave no trace, and the source has no insert, " + Object.keys(view)[0], () => {
      const { survey, matrix } = createFixed(view);
      const rowsBefore = names(matrix);
      let changes = 0;
      survey.onValueChanged.add(() => changes++);
      const list = matrix["dataList"];
      const before = JSON.stringify({ created: list.getCreatedIndexes(), visible: list.getVisibleIndexes(), count: list.loadedCount });
      expect(list.add({ a: 9 }), "#1").toBe(-1);
      list.remove(0);
      list.move(0, 2);
      expect("insert" in list.source, "#1: the source").toBe(false);
      expect(JSON.stringify({ created: list.getCreatedIndexes(), visible: list.getVisibleIndexes(), count: list.loadedCount }), "#2").toBe(before);
      expect(names(matrix), "#3").toEqual(rowsBefore);
      expect(matrix.value, "#4").toEqual(data());
      expect(changes, "#5").toBe(0);
    });
  });
  test("the fixed matrix has no data source", () => {
    const { matrix } = createFixed({ sortCriteria: [{ field: "a" }] });
    expect((<any>matrix).getDataSource(), "#1").toBeUndefined();
    expect((<any>matrix).dataSource, "#2").toBeUndefined();
  });
  test("an invalid filter raises onDataSourceError with read, and the rows stay unfiltered", () => {
    const { survey, matrix } = createFixed();
    const errors: Array<string> = [];
    survey.onDataSourceError.add((_, options) => { errors.push(options.operation); });
    matrix.filterExpression = "{a} >";
    expect(errors, "#1").toEqual(["read"]);
    expect(names(matrix).length, "#2: every row").toBe(6);
  });
  describe("a change of the row metadata re-decides the view", () => {
    test("a renamed row title moves its row under a sort", () => {
      const { survey, matrix } = createFixed({ sortCriteria: [{ field: "rowTitle" }] });
      let changes = 0;
      survey.onValueChanged.add(() => changes++);
      matrix.rows[2].text = "Aardvark";
      expect(names(matrix)[0], "#1: Aardvark leads").toBe("r3");
      expect(changes, "#2: no value change").toBe(0);
      expect(matrix.value, "#3").toEqual(data());
    });
    test("a rename into and out of a filter", () => {
      const { matrix } = createFixed({ filterExpression: "{rowTitle} contains 'x'" });
      expect(names(matrix), "#1: Foxtrot").toEqual(["r3"]);
      matrix.rows[0].text = "Xray";
      expect(names(matrix), "#2: into the filter").toEqual(["r1", "r3"]);
      matrix.rows[2].text = "Golf";
      expect(names(matrix), "#3: out of it").toEqual(["r1"]);
    });
    test("switching the survey locale re-sorts by the localized titles", () => {
      const { survey, matrix } = createFixed({
        sortCriteria: [{ field: "rowTitle" }],
        rows: [{ value: "r1", text: { default: "Apple", de: "Zebra" } }, { value: "r2", text: { default: "Banana", de: "Affe" } }]
      }, {});
      expect(names(matrix), "#1").toEqual(["r1", "r2"]);
      survey.locale = "de";
      expect(names(matrix), "#2").toEqual(["r2", "r1"]);
      survey.locale = "";
      expect(names(matrix), "#3").toEqual(["r1", "r2"]);
    });
    test("a piped title is not followed until refreshView", () => {
      const { survey, matrix } = createFixed({ sortCriteria: [{ field: "rowTitle" }], rows: [{ value: "r1", text: "M {name}" }, { value: "r2", text: "N" }] }, {});
      survey.setValue("name", "z");
      expect(names(matrix), "#1: M z, N").toEqual(["r1", "r2"]);
      survey.setValue("name", "");
      survey.setValue("name", "0");
      expect(names(matrix), "#2: the order holds").toEqual(["r1", "r2"]);
      matrix.rows[0].text = "O {name}";
      expect(names(matrix), "#3: an edit of the title is followed").toEqual(["r2", "r1"]);
      matrix.refreshView();
      expect(names(matrix), "#4").toEqual(["r2", "r1"]);
    });
  });
});

describe("Fixed matrix: display values leave the value they format unchanged", () => {
  const columns = [{ name: "c1", title: "Col 1", cellType: "dropdown", choices: [{ value: 1, text: "One" }] }];
  [false, true].forEach((isPaged: boolean) => {
    const name = isPaged ? "paged" : "not paged";
    test(name + ": getDisplayValue with a value formats a copy of it", () => {
      const survey = new SurveyModel({
        elements: [Object.assign({ type: "matrixdropdown", name: "m", rows: ["r1", "r2"], columns: columns }, isPaged ? { pageSize: 1 } : {})]
      });
      const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
      expect(matrix.visibleRows.length, "#1: rows").toBe(isPaged ? 1 : 2);
      // Paged, r1 has a row on the page and r2 has none.
      const input = { r1: { c1: 1 }, r2: { c1: 1 } };
      expect(matrix.getDisplayValue(true, input), "#2: the display values").toEqual({ r1: { "Col 1": "One" }, r2: { "Col 1": "One" } });
      expect(input, "#3: the value given is unchanged").toEqual({ r1: { c1: 1 }, r2: { c1: 1 } });
    });
    test(name + ": displayValue() over the matrix's own value leaves the survey data unchanged", () => {
      const survey = new SurveyModel({
        elements: [
          Object.assign({ type: "matrixdropdown", name: "m", rows: ["r1", "r2"], columns: columns }, isPaged ? { pageSize: 1 } : {}),
          { type: "expression", name: "e", expression: "displayValue('m', {m})" }
        ]
      });
      survey.setValue("m", { r1: { c1: 1 }, r2: { c1: 1 } });
      const matrix = survey.getQuestionByName("m");
      expect(survey.getValue("e"), "#1: the expression shows the display values").toEqual({ r1: { "Col 1": "One" }, r2: { "Col 1": "One" } });
      expect(survey.data.m, "#2: the survey data keeps the answer").toEqual({ r1: { c1: 1 }, r2: { c1: 1 } });
      expect(matrix.value, "#3: and so does the matrix").toEqual({ r1: { c1: 1 }, r2: { c1: 1 } });
    });
  });
});

describe("a shared valueName with a matrix whose rows were never built", () => {
  const siblingJson = { type: "matrixdynamic", name: "b", valueName: "v", columns: [{ name: "c", cellType: "text" }, { name: "d", cellType: "text" }] };
  test("clearIncorrectValues keeps the columns of the sibling matrix", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "a", valueName: "v", columns: [{ name: "c", cellType: "text" }] }, siblingJson] });
    survey.data = { v: [{ c: 1, d: "keep" }, { c: 2, d: "keep2" }] };
    (<QuestionMatrixDynamicModel>survey.getQuestionByName("a")).visibleRows;
    survey.clearIncorrectValues();
    expect(survey.data).toEqual({ v: [{ c: 1, d: "keep" }, { c: 2, d: "keep2" }] });
  });
  test("isValueCorrect is true when the sibling matrix owns the other column", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "a", valueName: "v", columns: [{ name: "c", cellType: "text" }] }, siblingJson] });
    survey.data = { v: [{ c: 1, d: "keep" }] };
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("a");
    matrix.visibleRows;
    expect(matrix.isValueCorrect()).toBe(true);
  });
  test("a Dynamic Panel keeps the column of a sibling matrix", () => {
    const survey = new SurveyModel({ elements: [
      { type: "paneldynamic", name: "p", valueName: "v", templateElements: [{ type: "text", name: "c" }] }, siblingJson] });
    survey.data = { v: [{ c: 1, d: "keep" }, { c: 2, d: "keep2" }] };
    (<any>survey.getQuestionByName("p")).panels;
    survey.clearIncorrectValues();
    expect(survey.data).toEqual({ v: [{ c: 1, d: "keep" }, { c: 2, d: "keep2" }] });
  });
  test("the lookup creates no record list for the sibling matrix", () => {
    const survey = new SurveyModel({ elements: [
      { type: "matrixdynamic", name: "a", valueName: "v", columns: [{ name: "c", cellType: "text" }] }, siblingJson] });
    survey.data = { v: [{ c: 1, d: "keep" }] };
    (<QuestionMatrixDynamicModel>survey.getQuestionByName("a")).visibleRows;
    survey.clearIncorrectValues();
    expect((<any>survey.getQuestionByName("b"))._dataList).toBeUndefined();
  });
});
describe("the Multi-Select Matrix rows and their answers", () => {
  test("a cell of a row that rows = [...] removed writes nothing", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"], columns: [{ name: "c1" }] }] });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.value = { r1: { c1: 1 }, r2: { c1: 2 } };
    const cell = matrix.visibleRows[1].cells[0].question;
    matrix.rows = <any>["r1"];
    let events = 0;
    survey.onValueChanged.add(() => { events++; });
    cell.value = "late";
    expect(survey.data, "#1: the cell of the removed row does not bring its record back").toEqual({});
    expect(events, "#2").toBe(0);
  });
  test("clearIncorrectValues keeps the answers of numeric row values", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: [1, 2], columns: [{ name: "a", cellType: "text" }] }] });
    survey.data = { m: { 1: { a: "x" }, 2: { a: "y" }, 3: { a: "z" } } };
    survey.clearIncorrectValues();
    expect(survey.data).toEqual({ m: { 1: { a: "x" }, 2: { a: "y" } } });
  });
  test("renaming a row value builds the rows again and closes the detail panel", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"], detailPanelMode: "underRow",
      detailElements: [{ type: "text", name: "d" }], columns: [{ name: "a", cellType: "text" }] }] });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    const row = matrix.visibleRows[1];
    row.showDetailPanel();
    matrix.rows[0].value = "r1x";
    expect(matrix.visibleRows[1] === row, "#1").toBe(false);
    expect(matrix.visibleRows[1].isDetailPanelShowing, "#2").toBe(false);
  });
  test("editing one row keeps the empty record of another row", () => {
    const edit = (pageSize: number, r3: any): any => {
      const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", pageSize: pageSize, rows: ["r1", "r2", "r3"], columns: [{ name: "a", cellType: "text" }] }] });
      survey.data = { m: { r1: { a: 1 }, r2: { a: 2 }, r3: r3 } };
      (<QuestionMatrixDropdownModel>survey.getQuestionByName("m")).visibleRows[0].cells[0].question.value = 5;
      return survey.data.m;
    };
    [0, 1].forEach(pageSize => {
      const name = "pageSize " + pageSize + ": ";
      expect(edit(pageSize, {}), name + "an empty record").toEqual({ r1: { a: 5 }, r2: { a: 2 }, r3: {} });
      expect(edit(pageSize, 7), name + "a record that is not an object").toEqual({ r1: { a: 5 }, r2: { a: 2 }, r3: 7 });
      expect(edit(pageSize, { b: null }), name + "an empty key that is not a column").toEqual({ r1: { a: 5 }, r2: { a: 2 }, r3: { b: null } });
      expect(edit(pageSize, { a: null, b: null }), name + "an empty column key stays").toEqual({ r1: { a: 5 }, r2: { a: 2 }, r3: { a: null, b: null } });
      [null, 0, false, ""].forEach(falsy => {
        expect(edit(pageSize, falsy), name + "a falsy record stays: " + JSON.stringify(falsy)).toEqual({ r1: { a: 5 }, r2: { a: 2 }, r3: falsy });
      });
    });
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r2"], columns: [{ name: "c1", cellType: "text" }] }] });
    survey.setValue("m", { r1: {}, r2: { c1: "a" } });
    (<QuestionMatrixDropdownModel>survey.getQuestionByName("m")).visibleRows[1].cells[0].question.value = "b";
    expect(survey.getValue("m"), "the edited row is the second one").toEqual({ r1: {}, r2: { c1: "b" } });
  });
  /* Generating the rows writes no record: a falsy record and a column key with an empty value stay as they are
     stored, as survey.data stores them. A write keeps the records of the other rows as they are stored. */
  const createTwoColumns = (json?: any): { survey: SurveyModel, matrix: QuestionMatrixDropdownModel, events: () => number } => {
    const survey = new SurveyModel({ elements: [Object.assign({ type: "matrixdropdown", name: "m", rows: ["r1", "r2"],
      columns: [{ name: "c1", cellType: "text" }, { name: "c2", cellType: "text" }] }, json)] });
    let events = 0;
    survey.onValueChanged.add((): void => { events++; });
    return { survey: survey, matrix: <QuestionMatrixDropdownModel>survey.getQuestionByName("m"), events: (): number => events };
  };
  const falsyRecords = [null, 0, false, ""];
  test("building the rows keeps a falsy row record without a value change, also at completion", () => {
    falsyRecords.forEach(falsy => {
      const build = (how: (survey: SurveyModel, matrix: QuestionMatrixDropdownModel) => void): { data: any, events: number } => {
        const { survey, matrix, events } = createTwoColumns();
        survey.data = { m: { r1: falsy, r2: { c1: "b" } } };
        how(survey, matrix);
        return { data: survey.data, events: events() };
      };
      const name = JSON.stringify(falsy) + ": ";
      const expected = { data: { m: { r1: falsy, r2: { c1: "b" } } }, events: 0 };
      expect(build((survey, matrix): void => { matrix.visibleRows; }), name + "visibleRows").toEqual(expected);
      expect(build((survey, matrix): void => { matrix.renderedTable; }), name + "renderedTable").toEqual(expected);
      let completed: any;
      expect(build((survey): void => {
        survey.onComplete.add((sender: SurveyModel): void => { completed = sender.data; });
        survey.doComplete();
      }), name + "doComplete").toEqual(expected);
      expect(completed, name + "the completion data").toEqual(expected.data);
    });
  });
  test("a value holding only a falsy row record is kept when the rows are built and by a completion that builds none", () => {
    const built = createTwoColumns();
    built.survey.data = { m: { r1: null } };
    built.matrix.visibleRows;
    expect(built.survey.data, "#1").toEqual({ m: { r1: null } });
    expect(built.events(), "#2").toBe(0);
    const completed = createTwoColumns();
    completed.survey.data = { m: { r1: null } };
    completed.survey.doComplete();
    expect(completed.survey.data, "#3").toEqual({ m: { r1: null } });
  });
  test("rows built before the data: an edit of one row keeps the record of the other row as it is stored", () => {
    [null, { c1: "" }, { c1: null, c2: "z" }, { c1: [] }, 0, false, ""].forEach(r1 => {
      const { survey, matrix, events } = createTwoColumns();
      matrix.visibleRows;
      survey.data = { m: { r1: r1, r2: { c1: "b" } } };
      const before = events();
      matrix.visibleRows[1].cells[0].question.value = "x";
      expect(survey.data, JSON.stringify(r1)).toEqual({ m: { r1: r1, r2: { c1: "x" } } });
      expect(events() - before, JSON.stringify(r1) + ": one change").toBe(1);
    });
  });
  test("addColumn generates the rows again and keeps a falsy row record without a value change event", () => {
    [null, ""].forEach(r1 => {
      const { survey, matrix, events } = createTwoColumns();
      survey.data = { m: { r1: r1, r2: { c1: "b" } } };
      matrix.visibleRows;
      const before = events();
      matrix.addColumn("c3");
      expect(survey.data, JSON.stringify(r1)).toEqual({ m: { r1: r1, r2: { c1: "b" } } });
      expect(events() - before, JSON.stringify(r1) + ": no event").toBe(0);
    });
    const { survey, matrix } = createTwoColumns();
    survey.data = { m: { r1: null, r2: { c1: "b" } } };
    matrix.addColumn("c3");
    expect(survey.data, "rows not built: nothing is generated").toEqual({ m: { r1: null, r2: { c1: "b" } } });
  });
  test("a rows change: generating the rows writes no record; a write drops a removed row and a falsy record", () => {
    const notBuilt = createTwoColumns();
    notBuilt.survey.data = { m: { r1: null, r2: { c1: "b" } } };
    notBuilt.matrix.rows = <any>["r1"];
    expect(notBuilt.survey.data, "#1").toEqual({ m: { r1: null, r2: { c1: "b" } } });
    expect(notBuilt.events(), "#2: nothing is generated yet").toBe(0);
    notBuilt.matrix.visibleRows;
    expect(notBuilt.survey.data, "#3").toEqual({ m: { r1: null, r2: { c1: "b" } } });
    expect(notBuilt.events(), "#4").toBe(0);
    const built = createTwoColumns();
    built.survey.data = { m: { r1: null, r2: 0 } };
    built.matrix.visibleRows;
    const before = built.events();
    built.matrix.rows = <any>["r2"];
    expect(built.survey.data, "#5").toEqual({});
    expect(built.events() - before, "#6: the rows change writes the value").toBe(1);
  });
  test("a cell write into a row whose record is not an object stores the cell alone", () => {
    ["x", 5, [1]].forEach(r1 => {
      [true, false].forEach(isBuiltFirst => {
        const { survey, matrix } = createTwoColumns();
        if (isBuiltFirst) matrix.visibleRows;
        survey.data = { m: { r1: r1, r2: { c1: "b" } } };
        matrix.visibleRows[0].cells[1].question.value = "w";
        expect(survey.data, JSON.stringify(r1) + (isBuiltFirst ? ", rows built first" : "")).toEqual({ m: { r1: { c2: "w" }, r2: { c1: "b" } } });
      });
    });
  });
  test("paging: building the page keeps the records of the other pages as stored, as without paging", () => {
    [null, { c1: "" }].forEach(r3 => {
      const run = (pageSize: number): { built: any, completed: any } => {
        const { survey, matrix } = createTwoColumns({ rows: ["r1", "r2", "r3"], pageSize: pageSize });
        survey.data = { m: { r1: { c1: "a" }, r2: { c1: "b" }, r3: r3 } };
        matrix.visibleRows;
        const built = survey.data;
        survey.doComplete();
        return { built: built, completed: survey.data };
      };
      const unpaged = run(0);
      expect(unpaged.built, JSON.stringify(r3) + ": #1").toEqual({ m: { r1: { c1: "a" }, r2: { c1: "b" }, r3: r3 } });
      expect(run(1), JSON.stringify(r3) + ": #2").toEqual(unpaged);
    });
  });
});

describe("the shared record rules of the matrices, on the released path", () => {
  test("a matrix keeps a comment key and drops an unknown key and a key with the totals suffix in the middle", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "m", rowCount: 0, columns: [{ name: "a", cellType: "text" }] }] });
    survey.data = { m: [{ a: 1, "a-Comment": "c", "x-total-y": 2, zz: 3, "b-Comment": 4 }] };
    (<QuestionMatrixDynamicModel>survey.getQuestionByName("m")).visibleRows;
    survey.clearIncorrectValues();
    expect(survey.data).toEqual({ m: [{ "a-Comment": "c", a: 1 }] });
  });
  test("a cleared cell removes the row's key, and a write keeps a record holding only null, on and off the page", () => {
    [0, 1].forEach(pageSize => {
      const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", pageSize: pageSize, rows: ["r1", "r2", "r3"], columns: [{ name: "a", cellType: "text" }] }] });
      survey.data = { m: { r1: { a: 1 }, r2: { a: 2 }, r3: { a: null } } };
      const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
      matrix.visibleRows[0].cells[0].question.value = null;
      expect(survey.data, "pageSize " + pageSize).toEqual({ m: { r2: { a: 2 }, r3: { a: null } } });
    });
  });
  test("the display value and the filtered data of two rows with one key, as released", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r1", "r1"], columns: [{ name: "a", cellType: "dropdown", choices: [{ value: 1, text: "one" }] }] }] });
    survey.data = { m: { r1: { a: 1 } } };
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    matrix.visibleRows;
    expect(matrix.getDisplayValue(true), "#1").toEqual({ r1: { a: "one" } });
    expect(matrix.getFilteredValue(), "#2").toEqual({ r1: { a: 1 } });
  });
});
describe("Fixed matrix: a row's record in a value", () => {
  test("the record under the row name is read by truthiness: a falsy one is null, and create puts {} under the name", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdropdown", name: "m", rows: ["r0", "r1", "r2", "r3", "r4"], columns: [{ name: "a" }] }] });
    const matrix = <QuestionMatrixDropdownModel>survey.getQuestionByName("m");
    const rows = matrix.visibleRows;
    const record = { a: 1 };
    const value: any = { r0: 0, r1: "", r2: null, r3: record };
    const read = (index: number, create: boolean): any => (<any>matrix).getRowValueCore(rows[index], value, create);
    expect([read(0, false), read(1, false), read(2, false), read(4, false)], "#1: without create").toEqual([null, null, null, null]);
    expect(read(3, false) === record, "#2: the stored record").toBe(true);
    expect(value, "#3: nothing written").toEqual({ r0: 0, r1: "", r2: null, r3: record });
    expect([read(0, true), read(1, true), read(2, true), read(4, true)], "#4: with create").toEqual([{}, {}, {}, {}]);
    expect(read(3, true) === record, "#5").toBe(true);
    expect(value, "#6: create writes {} under the name").toEqual({ r0: {}, r1: {}, r2: {}, r3: record, r4: {} });
  });
});

describe("The bare matrix base has no rows", () => {
  const create = (inSurvey: boolean, value?: any): QuestionMatrixDropdownModelBase => {
    const matrix = new QuestionMatrixDropdownModelBase("q1");
    matrix.addColumn("col1");
    if (inSurvey) {
      const survey = new SurveyModel();
      survey.addNewPage("p1").addQuestion(matrix);
    }
    if (value !== undefined) matrix.value = value;
    return matrix;
  };
  const check = (read: (matrix: QuestionMatrixDropdownModelBase) => any, expected: (value: any) => any): void => {
    for (const inSurvey of [false, true]) {
      for (const value of [undefined, { r1: { col1: 1 } }]) {
        const name = (inSurvey ? "in a survey" : "standalone") + (value ? ", with a value" : ", without a value");
        expect(read(create(inSurvey, value)), name).toEqual(expected(value));
      }
    }
  };
  test("visibleRows is empty", () => {
    check(matrix => matrix.visibleRows, () => []);
  });
  test("allRows is empty", () => {
    check(matrix => matrix.allRows, () => []);
  });
  test("getPlainData() has no rows' data", () => {
    check(matrix => matrix.getPlainData().data, () => []);
  });
  test("renderedTable has no data rows", () => {
    check(matrix => matrix.renderedTable.rows.filter(row => !!row.row).length, () => 0);
  });
  test("hasErrors() finds none", () => {
    check(matrix => matrix.hasErrors(), () => false);
  });
});

/* The plain data and the display value of a checkbox cell answered with a value its choices do not have
   are the stored answer, also when an expression built the rows before the data was assigned: the cell
   shows the other item, and the answer stays what was assigned. The expected values are the released ones. */
describe("Multi-Select Matrix: the plain data of an other answer is the stored answer", () => {
  const create = (withExpression: boolean): { survey: SurveyModel, matrix: any } => {
    const elements: Array<any> = [{ type: "matrixdropdown", name: "m", rows: ["r1"], columns: [{ name: "c", cellType: "checkbox", choices: ["x", "y"], showOtherItem: true }] }];
    if (withExpression) elements.push({ type: "expression", name: "e", expression: "{m.r1.c}" });
    const survey = new SurveyModel({ elements: elements });
    survey.data = { m: { r1: { c: ["x", "zz"] } } };
    return { survey: survey, matrix: survey.getQuestionByName("m") };
  };
  test("an expression built the rows before the data", () => {
    const { survey, matrix } = create(true);
    const plainData = matrix.getPlainData();
    // The built row stores the comment its other value derives, as the survey does for a question.
    expect(plainData.value, "#1: the stored answer").toEqual({ r1: { c: ["x", "zz"], "c-Comment": "zz" } });
    expect(plainData.displayValue, "#2").toEqual({ r1: { c: "x, zz", "c-Comment": "zz" } });
    expect(matrix.getDisplayValue(false), "#3").toEqual({ r1: { c: "x, zz", "c-Comment": "zz" } });
    expect(matrix.getDisplayValue(true), "#4").toEqual({ r1: { c: "x, zz", "c-Comment": "zz" } });
    expect(matrix.value, "#5: the question keeps the stored answer").toEqual(survey.data.m);
  });
  test("without the expression the plain value is the same once the rows are built", () => {
    // The rows store the comment the other value derives when they are built (build timing).
    const matrix = create(false).matrix;
    expect(matrix.getPlainData().value, "#1: not built").toEqual({ r1: { c: ["x", "zz"] } });
    matrix.visibleRows;
    expect(matrix.getPlainData().value, "#2").toEqual(create(true).matrix.getPlainData().value);
  });
});
describe("Matrix dropdown: row lookup by name", () => {
  const columns = [{ name: "c1", cellType: "text" }];
  const createSurvey = (matrixJson: any, elements: Array<any> = []): { survey: SurveyModel, m: QuestionMatrixDropdownModel } => {
    const survey = new SurveyModel({ elements: [...elements, { type: "matrixdropdown", name: "m", columns: columns, ...matrixJson }] });
    return { survey, m: <QuestionMatrixDropdownModel>survey.getQuestionByName("m") };
  };
  // {m.<row>.rowIndex} and {m.<row>.rowName} are answered by a row only: the matrix value has no such keys.
  const rowIndexOf = (survey: SurveyModel, name: string): any => survey.runExpression("{m." + name + ".rowIndex}");
  const rowNameOf = (survey: SurveyModel, name: string): any => survey.runExpression("{m." + name + ".rowName}");

  test("a row is found from outside in any letter case", () => {
    const { survey } = createSurvey({ rows: ["Row1", "row2"] });
    survey.setValue("m", { Row1: { c1: 1 }, row2: { c1: 2 } });
    expect(survey.runExpression("{m.row1.c1}"), "#1").toBe(1);
    expect(survey.runExpression("{m.ROW2.c1}"), "#2").toBe(2);
    expect(rowIndexOf(survey, "ROW1"), "#3").toBe(1);
    expect(rowNameOf(survey, "row2"), "#4").toBe("row2");
  });
  test("a name that is no row does not build the rows", () => {
    const { survey, m } = createSurvey({ rows: ["row1", "row2"] });
    const generateRows = vi.spyOn(<any>m, "generateRows");
    try {
      expect(m["generatedVisibleRows"], "#1: not built after the survey is created").toBeNull();
      expect(survey.runExpression("{m.zzz}"), "#2").toBeNull();
      expect(survey.runExpression("{m.zzz.c1}"), "#3").toBeNull();
      expect(m["generatedVisibleRows"], "#4: still not built").toBeNull();
      expect(generateRows.mock.calls.length, "#5").toBe(0);
      expect(rowIndexOf(survey, "row1"), "#6").toBe(1);
      expect(survey.runExpression("{m.row1.c1}"), "#7: the row, no value").toBeUndefined();
      expect(survey.runExpression("{m.zzz}"), "#8").toBeNull();
      expect(generateRows.mock.calls.length, "#9: built once").toBe(1);
    } finally {
      generateRows.mockRestore();
    }
  });
  test("the lookup follows rows pushed, spliced, replaced, renamed in place and reloaded", () => {
    const { survey, m } = createSurvey({ rows: ["a", "b"] });
    m.value = { a: { c1: 1 }, b: { c1: 2 }, z: { c1: 5 }, y: { c1: 6 } };
    expect(rowIndexOf(survey, "a"), "#1").toBe(1);
    expect(rowIndexOf(survey, "z"), "#2: no row z").toBeNull();
    expect(survey.runExpression("{m.z.c1}"), "#3: the value key").toBe(5);

    m.rows.push(new ItemValue("z"));
    expect(rowIndexOf(survey, "Z"), "#4: pushed").toBe(3);
    expect(rowNameOf(survey, "z"), "#5").toBe("z");
    expect(survey.runExpression("{m.z.c1}"), "#6").toBe(5);

    m.rows.splice(0, 1);
    expect(rowIndexOf(survey, "a"), "#7: spliced").toBeNull();
    expect(rowIndexOf(survey, "z"), "#8").toBe(2);

    m.rows = ["y", "b"];
    expect(rowIndexOf(survey, "y"), "#9: replaced").toBe(1);
    expect(rowIndexOf(survey, "z"), "#10").toBeNull();

    m.rows[0].value = "x";
    expect(rowIndexOf(survey, "X"), "#11: renamed in place").toBe(1);
    expect(rowNameOf(survey, "x"), "#12").toBe("x");
    expect(rowIndexOf(survey, "y"), "#13").toBeNull();

    m.rows[1].value = "w|W text";
    expect(rowIndexOf(survey, "w"), "#14: renamed in place, value|text").toBe(2);
    expect(rowIndexOf(survey, "b"), "#15").toBeNull();

    m.fromJSON({ name: "m", rows: ["z"], columns: columns });
    m.value = { z: { c1: 7 } };
    expect(rowIndexOf(survey, "z"), "#16: reloaded").toBe(1);
    expect(survey.runExpression("{m.z.c1}"), "#17").toBe(7);
    expect(rowIndexOf(survey, "x"), "#18: a row of the old JSON").toBeNull();
    expect(rowIndexOf(survey, "w"), "#19").toBeNull();
  });
  test("an item listener looks up a row renamed in place", () => {
    const { survey, m } = createSurvey({ rows: ["a", "b"] });
    m.value = { a: { c1: 1 }, b: { c1: 2 } };
    expect(rowIndexOf(survey, "a"), "#1: a lookup before the rename").toBe(1);
    const seen: Array<any> = [];
    m.onItemValuePropertyChanged.add((_, options) => {
      if (options.propertyName === "rows" && options.name === "value") {
        seen.push([rowIndexOf(survey, "renamed"), survey.runExpression("{m.renamed.c1}"),
          rowIndexOf(survey, "a"), survey.runExpression("{m.a.c1}")]);
      }
    });
    m.rows[0].value = "renamed";
    expect(seen, "#2: the old rows are still built inside the listener").toEqual([[null, null, null, 1]]);
    expect(rowIndexOf(survey, "renamed"), "#3: after the rename").toBe(1);
    expect(rowIndexOf(survey, "a"), "#4").toBeNull();
  });
  test("random row order: every row is found, the first of the same name in visibleRows order answers", () => {
    const { survey, m } = createSurvey({ rows: ["a", "b", "A", "c"], rowOrder: "random" });
    m.value = { a: { c1: 1 }, A: { c1: 2 } };
    const firstNames = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      survey.randomSeed = seed;
      ["a", "b", "c"].forEach(name => expect(rowIndexOf(survey, name) > 0, "#1: seed " + seed + ", " + name).toBe(true));
      const first = m.visibleRows.filter(row => row.rowName.toLowerCase() === "a")[0];
      firstNames.add(first.rowName);
      expect(rowNameOf(survey, "A"), "#2: seed " + seed).toBe(first.rowName);
      expect(survey.runExpression("{m.a.c1}"), "#3: seed " + seed).toBe(first.rowName === "a" ? 1 : 2);
    }
    expect(Array.from(firstNames).sort(), "#4: both orders were seen").toEqual(["A", "a"]);
  });
  test("two rows that differ only in letter case answer with the first one", () => {
    const { survey } = createSurvey({ rows: ["a", "A"] });
    survey.setValue("m", { a: { c1: 1 }, A: { c1: 2 } });
    expect(survey.runExpression("{m.a.c1}"), "#1").toBe(1);
    expect(survey.runExpression("{m.A.c1}"), "#2").toBe(1);
    expect(rowNameOf(survey, "A"), "#3").toBe("a");
  });
  test("a lookup reads the row names only when an index is rebuilt", () => {
    const rows: Array<string> = [];
    for (let i = 1; i <= 100; i++) rows.push("r" + i);
    const { survey, m } = createSurvey({ rows: rows });
    m.value = { r50: { c1: 1 } };
    expect(survey.runExpression("{m.r50.c1}"), "#1").toBe(1);
    const itemValueGetter = vi.spyOn(ItemValue.prototype, "value", "get");
    const rowNameGetter = vi.spyOn(MatrixDropdownRowModel.prototype, "rowName", "get");
    const reads = (): string => "item values: " + itemValueGetter.mock.calls.length + ", row names: " + rowNameGetter.mock.calls.length;
    const clearReads = (): void => { itemValueGetter.mockClear(); rowNameGetter.mockClear(); };
    const lookUpMany = (count: number, present: string): void => {
      for (let i = 0; i < count; i++) {
        expect(survey.runExpression("{m." + present + ".c1}")).toBe(1);
        expect(survey.runExpression("{m.zzz.c1}")).toBeNull();
      }
    };
    // After a change the rows are built before the first lookup, so the counts are the lookup's own.
    const expectRebuildOnce = (present: string, count: number, label: string): void => {
      m.visibleRows;
      clearReads();
      expect(survey.runExpression("{m." + present + ".c1}"), label).toBe(1);
      expect(itemValueGetter.mock.calls.length, label + ": rows items, each once; " + reads()).toBe(count);
      expect(rowNameGetter.mock.calls.length, label + ": rows, each once; " + reads()).toBe(count);
      clearReads();
      lookUpMany(50, present);
      expect(itemValueGetter.mock.calls.length + rowNameGetter.mock.calls.length, label + ": no reads after; " + reads()).toBe(0);
    };
    try {
      clearReads();
      lookUpMany(500, "R50");
      expect(itemValueGetter.mock.calls.length + rowNameGetter.mock.calls.length <= 100, "#2: 1,000 lookups; " + reads()).toBe(true);

      m.rows.push(new ItemValue("r101"));
      m.value = { r50: { c1: 1 }, r101: { c1: 1 } };
      expectRebuildOnce("r101", 101, "#3: pushed");

      m.rows[49].value = "renamed";
      m.value = { renamed: { c1: 1 } };
      expectRebuildOnce("renamed", 101, "#4: renamed in place");

      m.rows = rows.map(name => name + "x");
      m.value = { r7x: { c1: 1 } };
      expectRebuildOnce("r7x", 100, "#5: replaced");
    } finally {
      itemValueGetter.mockRestore();
      rowNameGetter.mockRestore();
    }
  });
  test("an answer change changes no row name", () => {
    const rows: Array<string> = [];
    for (let i = 1; i <= 100; i++) rows.push("r" + i);
    const { survey, m } = createSurvey({ rows: rows });
    m.value = { r50: { c1: 1 } };
    expect(survey.runExpression("{m.r50.c1}"), "#1").toBe(1);
    const visibleRows = m.visibleRows;
    const itemValueGetter = vi.spyOn(ItemValue.prototype, "value", "get");
    const rowNameGetter = vi.spyOn(MatrixDropdownRowModel.prototype, "rowName", "get");
    try {
      m.value = { r50: { c1: 2 }, r7: { c1: 3 } };
      const visibleRowsAfterValue = m.visibleRows;
      m.visibleRows[9].getQuestionByColumnName("c1").value = 4;
      const visibleRowsAfterCell = m.visibleRows;
      itemValueGetter.mockClear();
      rowNameGetter.mockClear();
      expect(survey.runExpression("{m.R50.c1}"), "#2").toBe(2);
      expect(survey.runExpression("{m.r7.c1}"), "#3").toBe(3);
      expect(survey.runExpression("{m.r10.c1}"), "#4: the cell").toBe(4);
      expect(rowIndexOf(survey, "r10"), "#5").toBe(10);
      expect(survey.runExpression("{m.zzz.c1}"), "#6").toBeNull();
      expect(visibleRowsAfterValue === visibleRows, "#8: m.value keeps the visibleRows array").toBe(true);
      expect(visibleRowsAfterCell === visibleRows, "#9: a cell keeps the visibleRows array").toBe(true);
      expect(itemValueGetter.mock.calls.length, "#7: the rows items index is not rebuilt").toBe(0);
      expect(rowNameGetter.mock.calls.length, "#10: the rows index is not rebuilt").toBe(0);
    } finally {
      itemValueGetter.mockRestore();
      rowNameGetter.mockRestore();
    }
  });
});

describe("Matrix cells copy the template question of their column", () => {
  const createMatrix = (columns: Array<any>, rowCount: number = 1): QuestionMatrixDynamicModel => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "matrix", rowCount: rowCount, columns: columns }] });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    matrix.visibleRows;
    return matrix;
  };
  const addRowAndGetCell = (matrix: QuestionMatrixDynamicModel, columnName: string): any => {
    matrix.addRow();
    const rows = matrix.visibleRows;
    return rows[rows.length - 1].getQuestionByColumnName(columnName);
  };

  test("A column serializes its template question once for all the cells of that type", () => {
    const toJsonObject = vi.spyOn(JsonObject.prototype, "toJsonObject");
    try {
      const matrix = createMatrix([{ name: "col1", cellType: "text" }, { name: "col2", cellType: "dropdown", choices: [1, 2] }], 10);
      const [col1, col2] = matrix.columns;
      const countFor = (column: MatrixDropdownColumn): number => toJsonObject.mock.calls.filter(call => call[0] === column.templateQuestion).length;
      expect(matrix.visibleRows.length, "rows").toBe(10);
      expect(countFor(col1), "col1, 10 rows").toBe(1);
      expect(countFor(col2), "col2, 10 rows").toBe(1);
      matrix.addRow();
      matrix.visibleRows;
      expect(countFor(col1), "col1, a row added").toBe(1);
      col1.isRequired = true;
      expect(addRowAndGetCell(matrix, "col1").isRequired, "the new cell is required").toBe(true);
      expect(countFor(col1), "col1, after a change of the column").toBe(2);
      expect(countFor(col2), "col2 is not serialized again").toBe(1);
    } finally {
      toJsonObject.mockRestore();
    }
  });
  test("A new row gets every change of the column's template question", () => {
    const matrix = createMatrix([
      { name: "text", cellType: "text", validators: [{ type: "numeric", minValue: 1 }], maskType: "pattern", maskSettings: { pattern: "999" } },
      { name: "dropdown", cellType: "dropdown", choices: [{ value: 1, text: "one" }], choicesByUrl: { url: "http://localhost/choices" } },
      { name: "rating", cellType: "rating", rateValues: [1, 2] }
    ]);
    const [textCol, dropdownCol, ratingCol] = matrix.columns;
    const template = (column: MatrixDropdownColumn): any => column.templateQuestion;

    textCol.validators[0]["minValue"] = 5;
    expect(addRowAndGetCell(matrix, "text").validators[0].minValue, "a property of a validator").toBe(5);
    (<NumericValidator>textCol.validators[0]).text = "Enter a number";
    expect(addRowAndGetCell(matrix, "text").validators[0].text, "the text of a validator").toBe("Enter a number");
    textCol.validators.push(new NumericValidator());
    expect(addRowAndGetCell(matrix, "text").validators.length, "a validator added").toBe(2);
    template(textCol).maskSettings.pattern = "9999";
    expect(addRowAndGetCell(matrix, "text").maskSettings.pattern, "a mask setting").toBe("9999");
    textCol.locTitle.setLocaleText("de", "Text");
    expect(addRowAndGetCell(matrix, "text").locTitle.getLocaleText("de"), "a title in another locale").toBe("Text");

    dropdownCol.choices[0].text = "uno";
    expect(addRowAndGetCell(matrix, "dropdown").choices[0].text, "the text of a choice").toBe("uno");
    template(dropdownCol).choicesByUrl.path = "items";
    expect(addRowAndGetCell(matrix, "dropdown").choicesByUrl.path, "a property of choicesByUrl").toBe("items");

    template(ratingCol).rateValues[0].text = "low";
    expect(addRowAndGetCell(matrix, "rating").rateValues[0].text, "the text of a rate value").toBe("low");
  });
  test("A column loaded from JSON again gives the new properties to a new row", () => {
    const matrix = createMatrix([{ name: "col1", cellType: "text", placeholder: "old", validators: [{ type: "numeric", minValue: 1 }] }]);
    const column = matrix.columns[0];
    expect(addRowAndGetCell(matrix, "col1").placeholder, "before loading").toBe("old");
    column.fromJSON({ name: "col1", cellType: "text", placeholder: "new", validators: [{ type: "numeric", minValue: 3 }] });
    const cell = addRowAndGetCell(matrix, "col1");
    expect(cell.placeholder, "placeholder after loading").toBe("new");
    expect(cell.validators[0].minValue, "a validator after loading").toBe(3);
  });
  test("Cells do not share objects with each other or with the template question", () => {
    const matrix = createMatrix([{ name: "col1", cellType: "dropdown", choices: [1, 2], validators: [{ type: "expression", expression: "{row.col1} > 0" }] }], 2);
    const column = matrix.columns[0];
    const cell1 = <QuestionDropdownModel>matrix.visibleRows[0].getQuestionByColumnName("col1");
    const cell2 = <QuestionDropdownModel>matrix.visibleRows[1].getQuestionByColumnName("col1");
    expect(cell1.choices[0] === cell2.choices[0], "choices").toBe(false);
    expect(cell1.validators[0] === cell2.validators[0], "validators").toBe(false);
    cell1.choices[0].text = "changed";
    expect(cell2.choices[0].text, "the other cell").toBe("1");
    expect(column.templateQuestion.choices[0].text, "the template question").toBe("1");
  });
  test("A cell of another type than the column copies the column's properties", () => {
    const survey = new SurveyModel({ elements: [{ type: "matrixdynamic", name: "matrix", rowCount: 2,
      columns: [{ name: "col1", cellType: "text", title: "Column", isRequired: true }] }] });
    // The cells of the first row are created first.
    let created = 0;
    survey.onMatrixCellCreating.add((_, options) => {
      if (++created === 2) options.cellType = "dropdown";
    });
    const matrix = <QuestionMatrixDynamicModel>survey.getQuestionByName("matrix");
    const rows = matrix.visibleRows;
    const textCell = rows[0].getQuestionByColumnName("col1");
    const dropdownCell = rows[1].getQuestionByColumnName("col1");
    expect(textCell.getType(), "row 1").toBe("text");
    expect(dropdownCell.getType(), "row 2").toBe("dropdown");
    expect(dropdownCell.isRequired, "isRequired of the dropdown cell").toBe(true);
    expect(dropdownCell.title, "title of the dropdown cell").toBe("Column");
  });
  test("Matrix totals are not stored while the matrix has no value, Bug#12583", () => {
    const json = {
      pages: [
        { elements: [{ type: "radiogroup", name: "skip", choices: ["yes", "no"] }] },
        { visibleIf: "{skip} <> 'yes'", elements: [{
          type: "matrixdropdown", name: "m", rows: ["a", "b"],
          columns: [{ name: "p", cellType: "text", inputType: "number", totalType: "sum" }]
        }] }
      ]
    };
    let survey = new SurveyModel(json);
    expect(survey.data, "#1: right after loading").toEqual({});
    survey.setValue("skip", "yes");
    survey.doComplete();
    expect(survey.data, "#2: the matrix page is skipped").toEqual({ skip: "yes" });

    survey = new SurveyModel(json);
    const matrix = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("m");
    expect(matrix.visibleRows.length, "#3: rows are created").toBe(2);
    expect(matrix.visibleTotalRow.cells[0].question.value, "#4: the total row shows 0").toBe(0);
    expect(survey.data, "#5: rows and total row are created").toEqual({});
    matrix.visibleRows[0].cells[0].question.value = 3;
    expect(survey.data, "#6: the matrix has a value").toEqual({ m: { a: { p: 3 } }, "m-total": { p: 3 } });
    matrix.visibleRows[0].cells[0].question.clearValue();
    expect(survey.data, "#7: the cell is cleared").toEqual({});
    matrix.visibleRows[1].cells[0].question.value = 5;
    expect(survey.data, "#8: the matrix has a value again").toEqual({ m: { b: { p: 5 } }, "m-total": { p: 5 } });
    matrix.clearValue();
    expect(survey.data, "#9: the matrix value is cleared").toEqual({});
    matrix.visibleRows[1].cells[0].question.value = 7;
    expect(survey.data, "#10").toEqual({ m: { b: { p: 7 } }, "m-total": { p: 7 } });
    survey.setValue("skip", "yes");
    survey.doComplete();
    expect(survey.data, "#11: the hidden matrix is cleared on complete with its totals").toEqual({ skip: "yes" });

    survey = new SurveyModel(json);
    const matrix2 = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("m");
    matrix2.visibleRows[0].cells[0].question.value = 0;
    expect(survey.data, "#12: a real 0 is kept").toEqual({ m: { a: { p: 0 } }, "m-total": { p: 0 } });
    matrix2.visibleRows[0].cells[0].question.clearValue();
    expect(survey.data, "#13: the total does not change, but the matrix has no value").toEqual({});
    matrix2.visibleRows[0].cells[0].question.value = 0;
    survey.clearValue("m");
    expect(survey.data, "#14: survey.clearValue").toEqual({});
    survey.data = { m: { b: { p: 0 } } };
    expect(survey.getValue("m-total"), "#15: survey.data is set").toEqual({ p: 0 });
    survey.data = {};
    expect(survey.data, "#16: survey.data is cleared").toEqual({});
  });
});
describe("QuestionMatrixDropdown: rows named after Object.prototype members", () => {
  const createSurvey = (row: string): SurveyModel => new SurveyModel({
    elements: [{
      type: "matrixdropdown", name: "matrix", rows: [row, "row1"],
      columns: [{ name: "polluted", cellType: "text", defaultValue: "yes" }]
    }]
  });
  const getMatrix = (survey: SurveyModel): QuestionMatrixDropdownModel => <QuestionMatrixDropdownModel>survey.getQuestionByName("matrix");
  // A failed test must not leave the global objects changed for the tests that run after it.
  const cleanGlobals = (): void => {
    delete (<any>Object.prototype)["polluted"];
    delete (<any>Object)["polluted"];
  };
  afterEach(() => { cleanGlobals(); });

  test("a row named __proto__ does not change Object.prototype", () => {
    const survey = createSurvey("__proto__");
    const rows = getMatrix(survey).visibleRows;
    expect((<any>{}).polluted, "default value").toBeUndefined();
    expect(rows, "rows are created").toHaveLength(2);
    rows[0].cells[0].question.value = "abc";
    expect((<any>{}).polluted, "cell value").toBeUndefined();
    expect(Object.keys(survey.data.matrix), "the row is not stored").toEqual(["row1"]);
    expect(survey.data.matrix.polluted, "the answer inherits nothing").toBeUndefined();
    expect(survey.data.matrix.row1).toEqual({ polluted: "yes" });
    survey.validate();
    survey.doComplete();
    expect((<any>{}).polluted, "complete").toBeUndefined();
  });
  test("a stored __proto__ record does not change Object.prototype", () => {
    const survey = createSurvey("__proto__");
    survey.data = JSON.parse("{ \"matrix\": { \"__proto__\": { \"polluted\": \"abc\" } } }");
    const matrix = getMatrix(survey);
    matrix.visibleRows[0].cells[0].question.value = "def";
    matrix.rows = [new ItemValue("__proto__")];
    expect(matrix.visibleRows).toHaveLength(1);
    expect((<any>{}).polluted).toBeUndefined();
  });
  test("rows named after other members keep their answers and do not change the members", () => {
    ["constructor", "toString", "valueOf", "hasOwnProperty"].forEach(name => {
      const member = (<any>Object.prototype)[name];
      const survey = createSurvey(name);
      const rows = getMatrix(survey).visibleRows;
      expect(Object.prototype.hasOwnProperty.call(member, "polluted"), name + ": default value").toBe(false);
      expect(Object.keys(survey.data.matrix).sort(), name + ": keys").toEqual([name, "row1"].sort());
      expect(survey.data.matrix[name], name + ": stored default value").toEqual({ polluted: "yes" });
      rows[0].cells[0].question.value = "abc";
      expect(survey.data.matrix[name], name + ": stored cell value").toEqual({ polluted: "abc" });
      rows[0].cells[0].question.clearValue();
      expect(Object.prototype.hasOwnProperty.call(member, "polluted"), name + ": clear").toBe(false);
      expect((<any>Object.prototype)[name], name + ": the member is the same").toBe(member);
    });
  });
  test("a row without an answer has no display value", () => {
    ["constructor", "toString", "valueOf", "hasOwnProperty", "__proto__"].forEach(name => {
      const survey = new SurveyModel({
        elements: [{ type: "matrixdropdown", name: "matrix", rows: [name, "row1"], columns: [{ name: "col1", cellType: "text" }] }]
      });
      survey.data = { matrix: { row1: { col1: "abc" } } };
      const matrix = getMatrix(survey);
      expect(matrix.getDisplayValue(false), name + ": values as keys").toEqual({ row1: { col1: "abc" } });
      expect(matrix.getDisplayValue(true), name + ": texts as keys").toEqual({ row1: { col1: "abc" } });
      expect(survey.getPlainData()[0].displayValue, name + ": plain data").toEqual({ row1: { col1: "abc" } });
    });
  });
});
