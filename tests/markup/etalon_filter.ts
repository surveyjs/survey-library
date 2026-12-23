import { registerMarkupTests } from "./helper";

registerMarkupTests(
  [
    {
      // The Filter Control (#11890): the presets' chip showing the active preset, with its cross,
      // then the quick-filter chips of two choice fields. No target question, so the chips are measured against
      // nothing: the runners stub ResizeObserver and load no styles, every width is 0 and no chip is cut.
      name: "Test Filter question markup: quick-filter chips and an active preset",
      json: {
        elements: [
          {
            type: "filter",
            name: "name",
            titleLocation: "hidden",
            fields: [
              { name: "country", title: "Country", fieldType: "dropdown",
                choices: [{ value: "de", text: "Germany" }, { value: "fr", text: "France" }] },
              { name: "status", title: "Status", fieldType: "dropdown", choices: ["open", "closed"] }
            ],
            presets: [
              { name: "german", title: "German", expression: "{country} = 'de'" },
              { name: "open", title: "Open", expression: "{status} = 'open'" }
            ],
            defaultPreset: "german"
          }
        ]
      },
      // The search box: React writes value="" on its input, Vue and Angular do not.
      removeValues: true,
      removeIds: true,
      snapshot: "filter-chips-active-preset"
    },
    {
      // "Nothing found" (spec H): a search that finds no record keeps the headers, shows the message under them and
      // puts its text into the status region of the records container - a target without a data source too.
      name: "Test Filter question markup: Nothing found in a matrixdynamic target",
      json: {
        elements: [
          { type: "filter", name: "f1", titleLocation: "hidden", targetQuestion: "m", searchFields: ["name"] },
          { type: "matrixdynamic", name: "m", titleLocation: "hidden", rowCount: 0,
            columns: [{ name: "name", title: "Name", cellType: "text" }], defaultValue: [{ name: "Ann" }] }
        ]
      },
      initSurvey: survey => {
        (<any>survey.getQuestionByName("f1")).searchString = "zzz";
      },
      isCorrectEvent: (options) => {
        return options.question.name == "m";
      },
      removeIds: true,
      snapshot: "filter-nothing-found-matrixdynamic"
    },
    {
      name: "Test Filter question markup: Nothing found in a matrixdropdown target",
      json: {
        elements: [
          { type: "filter", name: "f1", titleLocation: "hidden", targetQuestion: "m", searchFields: ["name"] },
          { type: "matrixdropdown", name: "m", titleLocation: "hidden", rows: ["r1"],
            columns: [{ name: "name", title: "Name", cellType: "text" }], defaultValue: { r1: { name: "Ann" } } }
        ]
      },
      initSurvey: survey => {
        (<any>survey.getQuestionByName("f1")).searchString = "zzz";
      },
      isCorrectEvent: (options) => {
        return options.question.name == "m";
      },
      removeIds: true,
      snapshot: "filter-nothing-found-matrixdropdown"
    },
    {
      name: "Test Filter question markup: Nothing found in a paneldynamic target",
      json: {
        elements: [
          { type: "filter", name: "f1", titleLocation: "hidden", targetQuestion: "p", searchFields: ["name"] },
          { type: "paneldynamic", name: "p", titleLocation: "hidden",
            templateElements: [{ type: "text", name: "name", title: "Name" }], defaultValue: [{ name: "Ann" }] }
        ]
      },
      initSurvey: survey => {
        (<any>survey.getQuestionByName("f1")).searchString = "zzz";
      },
      isCorrectEvent: (options) => {
        return options.question.name == "p";
      },
      removeIds: true,
      snapshot: "filter-nothing-found-paneldynamic"
    },
  ]
);
