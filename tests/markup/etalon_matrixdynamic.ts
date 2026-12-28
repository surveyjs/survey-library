import { registerMarkupTests } from "./helper";

registerMarkupTests(
  [
    {
      name: "Test matrixdynamic question (default) markup",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "titleLocation": "hidden",
            "name": "question1",
            "columns": [
              {
                "name": "Column 1"
              },
              {
                "name": "Column 2"
              },
              {
                "name": "Column 3"
              }
            ],
            "choices": [
              1,
              2,
              3,
              4,
              5
            ]
          }
        ]
      },
      snapshot: "matrixdynamic-default"
    },
    {
      name: "Test matrixdynamic question with allowRowReorder markup",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "titleLocation": "hidden",
            "name": "question1",
            "allowRowReorder": true,
            "rowCount": 2,
            "columns": [
              {
                "name": "Column 1",
                "cellType": "text"
              }
            ]
          }
        ]
      },
      removeIds: true,
      snapshot: "matrixdynamic-allow-row-reorder"
    },
    {
      name: "Test matrixdynamic question (default) markup with pageSize and one page",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "titleLocation": "hidden",
            "name": "question1",
            "pageSize": 10,
            "columns": [
              {
                "name": "Column 1"
              },
              {
                "name": "Column 2"
              },
              {
                "name": "Column 3"
              }
            ],
            "choices": [
              1,
              2,
              3,
              4,
              5
            ]
          }
        ]
      },
      snapshot: "matrixdynamic-default"
    },
    {
      name: "Test matrixdynamic question (defaultV2) markup",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "titleLocation": "hidden",
            "name": "question1",
            "columns": [
              {
                "name": "Column 1"
              },
              {
                "name": "Column 2"
              },
              {
                "name": "Column 3"
              }
            ],
            "choices": [
              1,
              2,
              3,
              4,
              5
            ]
          }
        ]
      },

      snapshot: "matrixdynamic-defaultV2"
    },
    {
      name: "Test matrixdynamic question (defaultV2) markup with totals",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "titleLocation": "hidden",
            "name": "question1",
            "columns": [
              {
                "name": "Column 1",
                "totalType": "count",
                "totalFormat": "Count: {0}",
              }
            ]
          }
        ]
      },
      removeIds: true,
      snapshot: "matrixdynamic-totals"
    },
    {
      name: "Test matrixdynamic addRow icon",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "titleLocation": "hidden",
            "name": "matrix",
            "cellType": "text",
            "columns": [
              {
                "name": "Column 1"
              }
            ]
          }
        ]
      },
      snapshot: "matrixdynamic-add-row-icon",
      isCorrectEvent: (options) => {
        return options.question.name == "matrix";
      },
      initSurvey: (survey) => {
        survey.css.matrixdynamic.iconAddId = "#icon-test";
      }
    },
    {
      name: "Test matrixdynamic question without rows and hideColumnsIfEmpty markup",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "titleLocation": "hidden",
            "name": "matrix",
            "rowCount": 0,
            "hideColumnsIfEmpty": true,
            "columns": [
              {
                "name": "Column 1"
              }
            ]
          }
        ]
      },
      snapshot: "matrixdynamic-no-rows"
    },
    {
      name: "Test matrixdynamic question with detail panel",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "name": "matrix",
            "titleLocation": "hidden",
            "columns": [
              {
                "name": "q1",
                "html": "test",
                "cellType": "html",
              },
            ],
            "detailElements": [
              {
                "type": "html",
                "html": "test",
                "name": "detail-question",
              },
            ],
            "detailPanelMode": "underRowSingle",
            "rowCount": 2,
          }
        ],
      },
      snapshot: "matrixdynamic-detail",
      isCorrectEvent: (options) => {
        return options.question.name == "matrix";
      },
      initSurvey: (survey) => {
        survey.getQuestionByName("matrix").visibleRows[0].showHideDetailPanelClick();
      },
      initSurveyAfterIdSetup: (survey) => {
        survey.getQuestionByName("matrix").visibleRows[0].showHideDetailPanelClick();
      }
    },
    {
      name: "Test matrixdynamic question with detail panel with pageSize and one page",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "name": "matrix",
            "titleLocation": "hidden",
            "columns": [
              {
                "name": "q1",
                "html": "test",
                "cellType": "html",
              },
            ],
            "detailElements": [
              {
                "type": "html",
                "html": "test",
                "name": "detail-question",
              },
            ],
            "detailPanelMode": "underRowSingle",
            "rowCount": 2,
            "pageSize": 10,
          }
        ],
      },
      snapshot: "matrixdynamic-detail",
      isCorrectEvent: (options) => {
        return options.question.name == "matrix";
      },
      initSurvey: (survey) => {
        survey.getQuestionByName("matrix").visibleRows[0].showHideDetailPanelClick();
      },
      initSurveyAfterIdSetup: (survey) => {
        survey.getQuestionByName("matrix").visibleRows[0].showHideDetailPanelClick();
      }
    },
    {
      name: "matrixdynamic with visible pager",
      json: {
        "elements": [
          {
            "type": "matrixdynamic",
            "name": "matrix",
            "titleLocation": "hidden",
            "columns": [
              {
                "name": "q1",
                "cellType": "text",
              },
            ],
            "rowCount": 5,
            "pageSize": 2,
          }
        ],
      },
      snapshot: "matrixdynamic-pager",
      isCorrectEvent: (options) => {
        return options.question.name == "matrix";
      }
    },
    {
      name: "Test matrixdynamic markup while its data source reads the first page",
      json: { elements: [{ type: "matrixdynamic", name: "m", titleLocation: "hidden", rowCount: 0, columns: [{ name: "col1", cellType: "text" }] }] },
      initSurvey: survey => {
        (<any>survey.getQuestionByName("m")).dataSource = { read: () => new Promise(() => { }) };
      },
      snapshot: "matrixdynamic-data-loading",
      isCorrectEvent: (options) => {
        return options.question.name == "m";
      }
    },
    {
      name: "Test matrixdynamic markup with a data source that has answered",
      json: { elements: [{ type: "matrixdynamic", name: "m", titleLocation: "hidden", rowCount: 0, columns: [{ name: "col1", cellType: "text" }] }] },
      initSurvey: survey => {
        (<any>survey.getQuestionByName("m")).dataSource = { read: () => [{ col1: "a" }] };
      },
      snapshot: "matrixdynamic-data-loaded",
      isCorrectEvent: (options) => {
        return options.question.name == "m";
      }
    },
    {
      name: "Test matrixdynamic markup in view mode",
      json: {
        readOnly: true,
        readOnlyMode: "view",
        elements: [{
          type: "matrixdynamic", name: "m", titleLocation: "hidden", rowCount: 0,
          columns: [
            { name: "col1", cellType: "text", minWidth: "100px" },
            { name: "col2", cellType: "dropdown", isRequired: true, choices: [{ value: 1, text: "Item 1" }] }
          ]
        }]
      },
      initSurvey: survey => {
        survey.data = { m: [{ col1: "a", col2: 1 }, { col1: "b" }] };
      },
      snapshot: "matrixdynamic-view-mode",
      isCorrectEvent: (options) => {
        return options.question.name == "m";
      }
    },
    {
      name: "Test matrixdynamic markup in view mode on a mobile",
      json: {
        readOnly: true,
        readOnlyMode: "view",
        elements: [{
          type: "matrixdynamic", name: "m", titleLocation: "hidden", rowCount: 0,
          columns: [
            { name: "col1", cellType: "text", minWidth: "100px" },
            { name: "col2", cellType: "dropdown", isRequired: true, choices: [{ value: 1, text: "Item 1" }] }
          ]
        }]
      },
      initSurvey: survey => {
        survey.data = { m: [{ col1: "a", col2: 1 }, { col1: "b" }] };
        survey.setIsMobile(true);
      },
      snapshot: "matrixdynamic-view-mode-mobile",
      isCorrectEvent: (options) => {
        return options.question.name == "m";
      }
    }
  ]
);

