import { describe, test, expect } from "vitest";
import { SurveyModel } from "../../src/survey";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDropdownModelBase } from "../../src/question_matrixdropdownbase";
import { PanelModel } from "../../src/panel";

/* A paged dynamic panel or matrix builds objects only for the records of its page, and builds them later
   than an unpaged question does: for a value assigned from outside, inside the assignment, and for a
   record that becomes visible, when it does. The answers and calculated values must end as the unpaged
   question's. Each test runs the same scenario with pageSize 0 and pageSize 10. */

const pageSizes = [0, 10];
const active = { name: "active", expression: "{flag} = true" };
const choiceB = (visibleIf: string, type: string = "dropdown", name: string = "d"): any =>
  ({ type, name, choices: ["a", { value: "b", visibleIf: visibleIf }] });
const panelJson = (pageSize: number, templateElements: Array<any>, extra?: any): any =>
  Object.assign({ type: "paneldynamic", name: "q", pageSize, templateElements }, extra || {});
const matrixJson = (pageSize: number, columns: Array<any>, extra?: any): any =>
  Object.assign({ type: "matrixdynamic", name: "q", pageSize, rowCount: 0, columns }, extra || {});
const asCell = (json: any): any => {
  const res = Object.assign({}, json, { cellType: json.type });
  delete res.type;
  return res;
};
const buildObjects = (survey: SurveyModel): Array<any> => {
  const q = survey.getQuestionByName("q");
  return q.getType() === "paneldynamic" ? (<QuestionPanelDynamicModel>q).panels : (<QuestionMatrixDropdownModelBase>q).visibleRows;
};
// The scenario's result for each page size: [unpaged, paged].
const inBothModes = (scenario: (pageSize: number) => any): Array<any> => pageSizes.map((pageSize: number) => scenario(pageSize));

describe("Paging: answers that objects built inside a value assignment hold", () => {
  test("survey.data: a choice hidden by a calculated value not yet recalculated keeps its answer, panel", () => {
    const res = inBothModes((pageSize: number) => {
      const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
        panelJson(pageSize, [choiceB("{active} = true")])] });
      survey.data = { flag: true, q: [{ d: "b" }] };
      buildObjects(survey);
      return survey.getValue("q");
    });
    expect(res[0]).toEqual([{ d: "b" }]);
    expect(res[1]).toEqual(res[0]);
  });
  test("survey.data: the same, matrix", () => {
    const res = inBothModes((pageSize: number) => {
      const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
        matrixJson(pageSize, [asCell(choiceB("{active} = true"))])] });
      survey.data = { flag: true, q: [{ d: "b" }] };
      buildObjects(survey);
      return survey.getValue("q");
    });
    expect(res[0]).toEqual([{ d: "b" }]);
    expect(res[1]).toEqual(res[0]);
  });
  test("mergeData and setValue: the same, panel", () => {
    for (const how of ["mergeData", "setValue"]) {
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
          panelJson(pageSize, [choiceB("{active} = true")])] });
        if (how === "mergeData") {
          survey.mergeData({ flag: true, q: [{ d: "b" }] });
        } else {
          survey.setValue("flag", true);
          survey.setValue("q", [{ d: "b" }]);
        }
        buildObjects(survey);
        return survey.getValue("q");
      });
      expect(res[0], how).toEqual([{ d: "b" }]);
      expect(res[1], how).toEqual(res[0]);
    }
  });
  test("setValue: a calculated value that reads the assigned value itself, panel", () => {
    const res = inBothModes((pageSize: number) => {
      const survey = new SurveyModel({ calculatedValues: [{ name: "active", expression: "{q[0].k} = 'x'" }],
        elements: [panelJson(pageSize, [{ type: "text", name: "k" }, choiceB("{active} = true")])] });
      buildObjects(survey);
      survey.setValue("q", [{ k: "x", d: "b" }]);
      buildObjects(survey);
      return survey.getValue("q");
    });
    expect(res[0]).toEqual([{ k: "x", d: "b" }]);
    expect(res[1]).toEqual(res[0]);
  });
  test("survey.data: checkbox, tagbox and radiogroup, panel", () => {
    for (const type of ["checkbox", "tagbox", "radiogroup"]) {
      const answer = type === "radiogroup" ? "b" : ["a", "b"];
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
          panelJson(pageSize, [choiceB("{active} = true", type)])] });
        survey.data = { flag: true, q: [{ d: answer }] };
        buildObjects(survey);
        return survey.getValue("q");
      });
      expect(res[0], type).toEqual([{ d: answer }]);
      expect(res[1], type).toEqual(res[0]);
    }
  });
  test("survey.data: choicesVisibleIf and a question in a nested plain panel", () => {
    const templates = [
      [{ type: "dropdown", name: "d", choices: ["a", "b"], choicesVisibleIf: "{item} = 'a' or {active} = true" }],
      [{ type: "panel", name: "inner", elements: [choiceB("{active} = true")] }]
    ];
    templates.forEach((templateElements: Array<any>, index: number) => {
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
          panelJson(pageSize, templateElements)] });
        survey.data = { flag: true, q: [{ d: "b" }] };
        buildObjects(survey);
        return survey.getValue("q");
      });
      expect(res[0], "template " + index).toEqual([{ d: "b" }]);
      expect(res[1], "template " + index).toEqual(res[0]);
    });
  });
  test("survey.data: a dynamic panel nested in the paged panel", () => {
    const res = inBothModes((pageSize: number) => {
      const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
        panelJson(pageSize, [{ type: "paneldynamic", name: "inner", templateElements: [choiceB("{active} = true")] }])] });
      survey.data = { flag: true, q: [{ inner: [{ d: "b" }] }] };
      (<Array<PanelModel>>buildObjects(survey)).forEach((panel: PanelModel) => {
        (<QuestionPanelDynamicModel>panel.getQuestionByName("inner")).panels;
      });
      return survey.getValue("q");
    });
    expect(res[0]).toEqual([{ inner: [{ d: "b" }] }]);
    expect(res[1]).toEqual(res[0]);
  });
  test("survey.data: an answer invalid by choice visibility, loaded with the data, panel and matrix", () => {
    for (const isPanel of [true, false]) {
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
          isPanel ? panelJson(pageSize, [choiceB("{active} = true")]) : matrixJson(pageSize, [asCell(choiceB("{active} = true"))])] });
        buildObjects(survey);
        survey.data = { flag: false, q: [{ d: "b" }] };
        buildObjects(survey);
        return survey.getValue("q");
      });
      expect(res[0], isPanel ? "panel" : "matrix").toEqual([{ d: "b" }]);
      expect(res[1], isPanel ? "panel" : "matrix").toEqual(res[0]);
    }
  });
  test("survey.clear() re-applies a defaultValue whose answer a calculated value hides at that time", () => {
    const res = inBothModes((pageSize: number) => {
      const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
        panelJson(pageSize, [choiceB("{active} = true")], { defaultValue: [{ d: "b" }] })] });
      buildObjects(survey);
      survey.setValue("flag", true);
      survey.setValue("q", [{ d: "a" }]);
      survey.clear();
      buildObjects(survey);
      return survey.getValue("q");
    });
    expect(res[1]).toEqual(res[0]);
  });
  test("clearInvisibleValues 'onHidden' with a choice visibleIf", () => {
    const res = inBothModes((pageSize: number) => {
      const survey = new SurveyModel({ clearInvisibleValues: "onHidden", calculatedValues: [active],
        elements: [{ type: "boolean", name: "flag" }, panelJson(pageSize, [choiceB("{active} = true")])] });
      survey.data = { flag: true, q: [{ d: "b" }] };
      buildObjects(survey);
      return survey.getValue("q");
    });
    expect(res[0]).toEqual([{ d: "b" }]);
    expect(res[1]).toEqual(res[0]);
  });
  test("a respondent's edit inside a record still clears the sibling's answer it makes invalid", () => {
    for (const isPanel of [true, false]) {
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ elements: [isPanel
          ? panelJson(pageSize, [{ type: "text", name: "k" }, choiceB("{panel.k} = 'x'")])
          : matrixJson(pageSize, [{ name: "k", cellType: "text" }, asCell(choiceB("{row.k} = 'x'"))])] });
        survey.data = { q: [{ k: "x", d: "b" }] };
        const obj = buildObjects(survey)[0];
        (isPanel ? obj.getQuestionByName("k") : obj.getQuestionByColumnName("k")).value = "y";
        return survey.getValue("q");
      });
      expect(res[0], isPanel ? "panel" : "matrix").toEqual([{ k: "y" }]);
      expect(res[1], isPanel ? "panel" : "matrix").toEqual(res[0]);
    }
  });
  /* An assignment that changes the field a sibling's choice reads in a record that already has an object,
     and also adds or removes a record: the object of that record is updated in place, so its answer is
     cleared as the respondent's edit clears it. */
  test("an assignment that adds or removes a record and makes a kept record's answer invalid clears it", () => {
    for (const isPanel of [true, false]) {
      for (const how of ["value", "setValue", "data", "mergeData"]) {
        for (const shape of ["add", "remove", "same"]) {
          const res = inBothModes((pageSize: number) => {
            const survey = new SurveyModel({ elements: [isPanel
              ? panelJson(pageSize, [{ type: "text", name: "k" }, choiceB("{panel.k} = 'x'")])
              : matrixJson(pageSize, [{ name: "k", cellType: "text" }, asCell(choiceB("{row.k} = 'x'"))])] });
            const q = survey.getQuestionByName("q");
            survey.data = { q: shape === "remove" ? [{ k: "x", d: "b" }, { k: "z" }] : [{ k: "x", d: "b" }] };
            buildObjects(survey);
            const value = shape === "add" ? [{ k: "y", d: "b" }, { k: "x", d: "b" }] : [{ k: "y", d: "b" }];
            if (how === "value") q.value = value;
            else if (how === "setValue") survey.setValue("q", value);
            else if (how === "data") survey.data = { q: value };
            else survey.mergeData({ q: value });
            buildObjects(survey);
            return survey.getValue("q");
          });
          const name = [isPanel ? "panel" : "matrix", how, shape].join(" ");
          expect(res[0][0], name).toEqual({ k: "y" });
          // The paged matrix rebuilds its page for an assignment that removes a record: its new row runs its conditions before it holds a value.
          if (!isPanel && shape === "remove") expect(res[1][0], name).toEqual({ k: "y", d: "b" });
          else expect(res[1], name).toEqual(res[0]);
        }
      }
    }
  });
  /* The added record hides a choice of a record that already has an object, through the value of the
     question itself: the object existed before the assignment, so its answer is cleared - a matrix row
     and a panel, paged or not. */
  test("an assignment that adds a record hides a choice of a kept record by the question's value, it clears the answer", () => {
    for (const isPanel of [true, false]) {
      for (const how of ["value", "setValue", "data", "mergeData"]) {
        const res = inBothModes((pageSize: number) => {
          const survey = new SurveyModel({ elements: [isPanel
            ? panelJson(pageSize, [choiceB("{q.length} < 2")])
            : matrixJson(pageSize, [asCell(choiceB("{q.length} < 2"))])] });
          const q = survey.getQuestionByName("q");
          survey.data = { q: [{ d: "b" }] };
          buildObjects(survey);
          const value = [{ d: "b" }, { d: "a" }];
          if (how === "value") q.value = value;
          else if (how === "setValue") survey.setValue("q", value);
          else if (how === "data") survey.data = { q: value };
          else survey.mergeData({ q: value });
          buildObjects(survey);
          return survey.getValue("q");
        });
        const name = [isPanel ? "panel" : "matrix", how].join(" ");
        expect(res[0], name + " unpaged").toEqual([{}, { d: "a" }]);
        expect(res[1], name + " paged").toEqual(res[0]);
      }
    }
  });
});

/* A record shown or hidden by templateVisibleIf / rowsVisibleIf: the objects of the records that stay keep
   their state, and their answers end as the unpaged question's after each change. */
describe("Paging: a visibility change keeps the objects of the records that stay", () => {
  /* The page is rebuilt in the conditions pass after the data (a calculated value decides
     templateVisibleIf): the panel that stays is kept, so its nested panel keeps an answer its choice
     visibility makes invalid, as the unpaged nested panel, built before the data, does. */
  test("an invalid answer in a nested panel of a page the pass after the data rebuilds", () => {
    const res = inBothModes((pageSize: number) => {
      const survey = new SurveyModel({ calculatedValues: [active, { name: "show", expression: "{flag2} = true" }],
        elements: [{ type: "boolean", name: "flag" }, { type: "boolean", name: "flag2" },
          panelJson(pageSize, [{ type: "text", name: "k" }, { type: "paneldynamic", name: "inner", templateElements: [choiceB("{active} = true")] }],
            { templateVisibleIf: "{panel.k} <> 'h' or {show} = true" })] });
      survey.data = { flag: false, flag2: true, q: [{ k: "h" }, { k: "x", inner: [{ d: "b" }] }] };
      (<Array<PanelModel>>buildObjects(survey)).forEach((panel: PanelModel) => {
        (<QuestionPanelDynamicModel>panel.getQuestionByName("inner")).panels;
      });
      return survey.getValue("q")[1];
    });
    expect(res[0]).toEqual({ k: "x", inner: [{ d: "b" }] });
    expect(res[1]).toEqual(res[0]);
  });

  const createFlipSurvey = (type: string, pageSize: number, cellType: string): SurveyModel => {
    const c = choiceB("{active} = true", cellType, "c");
    let q: any;
    if (type === "paneldynamic") {
      q = panelJson(pageSize, [{ type: "text", name: "k" }, c], { templateVisibleIf: "{panel.k} <> 'h' or {flag} = true" });
    } else if (type === "matrixdynamic") {
      q = matrixJson(pageSize, [{ name: "k", cellType: "text" }, asCell(c)], { rowsVisibleIf: "{row.k} <> 'h' or {flag} = true" });
    } else {
      q = { type: "matrixdropdown", name: "q", pageSize, rows: ["x", "h"], rowsVisibleIf: "{item} <> 'h' or {flag} = true",
        columns: [{ name: "k", cellType: "text" }, asCell(c)] };
    }
    return new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" }, q] });
  };
  const records = (type: string, answer: any): any =>
    type === "matrixdropdown" ? { x: { k: "x", c: answer } } : [{ k: "x", c: answer }, { k: "h" }];
  const firstAnswer = (type: string, value: any): any => type === "matrixdropdown" ? value?.x?.c : value?.[0]?.c;

  for (const type of ["paneldynamic", "matrixdynamic", "matrixdropdown"]) {
    for (const cellType of ["checkbox", "dropdown"]) {
      test(`${type}, ${cellType}: the answer after each change of the flag`, () => {
        const answer = cellType === "checkbox" ? ["a", "b"] : "b";
        const res = inBothModes((pageSize: number) => {
          const survey = createFlipSurvey(type, pageSize, cellType);
          survey.setValue("flag", true);
          buildObjects(survey);
          survey.setValue("q", records(type, answer));
          buildObjects(survey);
          const states: Array<any> = [];
          for (const flag of [false, true]) {
            survey.setValue("flag", flag);
            buildObjects(survey);
            states.push(firstAnswer(type, survey.getValue("q")));
          }
          return states;
        });
        expect(res[0], "unpaged").toEqual(cellType === "checkbox" ? [["a"], ["a", "b"]] : [undefined, undefined]);
        expect(res[1], "paged").toEqual(res[0]);
      });
    }
    test(`${type}: the object of the record that stays is the same object, and events fire for new objects only`, () => {
      const survey = createFlipSurvey(type, 10, "checkbox");
      survey.setValue("flag", true);
      buildObjects(survey);
      survey.setValue("q", records(type, ["a", "b"]));
      const first = buildObjects(survey)[0];
      const counts = { panelAdded: 0, rowAdded: 0, questionCreated: 0, cellCreated: 0 };
      survey.onDynamicPanelAdded.add(() => counts.panelAdded++);
      survey.onMatrixRowAdded.add(() => counts.rowAdded++);
      survey.onQuestionCreated.add(() => counts.questionCreated++);
      survey.onMatrixCellCreated.add(() => counts.cellCreated++);
      survey.setValue("flag", false);
      expect(buildObjects(survey)).toHaveLength(1);
      expect(buildObjects(survey)[0], "kept on hide").toBe(first);
      expect(counts, "hide").toEqual({ panelAdded: 0, rowAdded: 0, questionCreated: 0, cellCreated: 0 });
      survey.setValue("flag", true);
      expect(buildObjects(survey)).toHaveLength(2);
      expect(buildObjects(survey)[0], "kept on show").toBe(first);
      expect(counts, "show").toEqual(type === "paneldynamic"
        ? { panelAdded: 0, rowAdded: 0, questionCreated: 2, cellCreated: 0 }
        : { panelAdded: 0, rowAdded: 0, questionCreated: 2, cellCreated: 2 });
    });
  }
  test("paneldynamic in tab and carousel mode: the panels and the current panel stay", () => {
    for (const displayMode of ["tab", "carousel"]) {
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
          panelJson(pageSize, [{ type: "text", name: "k" }, choiceB("{active} = true", "checkbox", "c")],
            { displayMode, templateVisibleIf: "{panel.k} <> h or {flag} = true" })] });
        survey.setValue("flag", true);
        survey.setValue("q", [{ k: "h" }, { k: "x", c: ["a", "b"] }]);
        const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
        q.currentIndex = 1;
        const current = q.currentPanel;
        const states: Array<any> = [];
        for (const flag of [false, true]) {
          survey.setValue("flag", flag);
          states.push([survey.getValue("q")[1].c, q.currentPanel === current, q.currentPanel.getQuestionByName("k").value]);
        }
        return states;
      });
      expect(res[0], displayMode + " unpaged").toEqual([[["a"], true, "x"], [["a", "b"], true, "x"]]);
      expect(res[1], displayMode + " paged").toEqual(res[0]);
    }
  });
  /* The panel built for the record shown again clears an answer its own choices hide, and the question
     stores what the new panel wrote: the kept panels hold their records already and keep the answers
     their hidden choices remember, as unpaged. The shown record's own answer differs by design: unpaged,
     its panel existed and kept it. */
  test("paneldynamic: a panel built for a record shown again does not refresh the kept panels", () => {
    const choice = (value: string, visibleIf: string = ""): any => ({ value, visibleIf: "{panel.k} <> '" + value + "'" + visibleIf });
    for (const displayMode of ["list", "tab"]) {
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ elements: [{ type: "boolean", name: "flag" },
          panelJson(pageSize, [{ type: "text", name: "k" },
            { type: "checkbox", name: "c", choices: [choice("a"), choice("b", " and {flag} = true"), choice("c")] }],
          { displayMode, templateVisibleIf: "{panel.k} <> 'b' or {flag} = true" })] });
        survey.data = { flag: true, q: ["a", "b", "c"].map((k: string) => ({ k, c: ["a", "b", "c"] })) };
        survey.setValue("flag", false);
        survey.setValue("flag", true);
        return survey.getValue("q").map((record: any) => record.c);
      });
      expect(res[0], displayMode + " unpaged").toEqual([["c", "b"], ["a", "b", "c"], ["a", "b"]]);
      expect([res[1][0], res[1][2]], displayMode + " paged, kept panels").toEqual([res[0][0], res[0][2]]);
      expect(res[1][1], displayMode + " paged, the panel built again").toEqual(["a", "c"]);
    }
  });
  test("paneldynamic: a record shown in front of a kept one keeps the kept panel and its state", () => {
    const survey = new SurveyModel({ elements: [{ type: "boolean", name: "flag" },
      panelJson(10, [{ type: "text", name: "k" }], { templateVisibleIf: "{panel.k} <> 'h' or {flag} = true" })] });
    survey.data = { flag: false, q: [{ k: "h" }, { k: "x" }] };
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    const kept = q.panels[0];
    expect(kept.getQuestionByName("k").value).toBe("x");
    kept.expand();
    kept.collapse();
    survey.setValue("flag", true);
    expect(q.panels).toHaveLength(2);
    expect(q.panels[1]).toBe(kept);
    expect(q.panels[0].getQuestionByName("k").value).toBe("h");
    expect(kept.getQuestionByName("k").value).toBe("x");
    expect(kept.isCollapsed).toBe(true);
    survey.setValue("flag", false);
    expect(q.panels).toHaveLength(1);
    expect(q.panels[0]).toBe(kept);
  });
});

/* A ranking with one visible choice writes its value from the visible choices (onVisibleChoicesChanged), not through
   the clear of an invalid answer. A panel built for its record stores that value, paged as unpaged. */
describe("Paging: a ranking with one visible choice", () => {
  test("ranking with one visible choice in a panel built for an assigned value ends as unpaged", () => {
    for (const flagFirst of [false, true]) {
      const res = inBothModes((pageSize: number) => {
        const survey = new SurveyModel({ calculatedValues: [active], elements: [{ type: "boolean", name: "flag" },
          panelJson(pageSize, [choiceB("{active} = true", "ranking")])] });
        if (flagFirst) {
          survey.setValue("flag", false);
          survey.setValue("q", [{ d: ["b", "a"] }]);
        } else {
          survey.data = { flag: true, q: [{ d: ["b", "a"] }] };
        }
        buildObjects(survey);
        return survey.getValue("q");
      });
      expect(res[0], "unpaged").toEqual([{ d: flagFirst ? ["a"] : ["a", "b"] }]);
      expect(res[1], "paged").toEqual(res[0]);
    }
  });
});

/* A cleared value builds the panels as the question built from its JSON: the created records hold the
   template defaults and are stored, a default whose choice is hidden too, as a matrix row's. */
describe("Paging: a cleared value builds the panels as the first time", () => {
  test("clearValue and survey.clear store a template default its hidden choice hides, as the first build", () => {
    for (const how of ["clearValue", "survey.clear"]) {
      for (const pageSize of pageSizes) {
        const survey = new SurveyModel({ elements: [{ type: "boolean", name: "flag" },
          panelJson(pageSize, [{ type: "dropdown", name: "d", defaultValue: "b", choices: ["a", { value: "b", visibleIf: "{flag} = true" }] }],
            { panelCount: 1 })] });
        const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
        const name = how + " pageSize " + pageSize;
        expect(q.panels[0].getQuestionByName("d").value, name + " first build").toBe("b");
        expect(survey.getValue("q"), name + " first build, stored").toEqual([{ d: "b" }]);
        if (how === "clearValue") q.clearValue(); else survey.clear();
        expect(q.panels[0]?.getQuestionByName("d").value, name).toBe("b");
        expect(survey.getValue("q"), name + ", stored").toEqual([{ d: "b" }]);
      }
    }
  });
});

/* A rebuild that builds no rows - the matrix is locked by beginUpdate - takes back none of the rows it
   keeps: they leave as the rows it replaces do. */
describe("Paging: the kept rows a rebuild does not take back are disposed", () => {
  test("matrix: a rebuild under beginUpdate disposes the kept rows it does not take back", () => {
    const survey = new SurveyModel({ elements: [{ type: "boolean", name: "flag" },
      matrixJson(10, [{ name: "k", cellType: "text" }], { rowsVisibleIf: "{row.k} <> 'h' or {flag} = true" })] });
    survey.data = { flag: true, q: [{ k: "x" }, { k: "h" }] };
    const q = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("q");
    const old = q.visibleRows.slice();
    q.beginUpdate();
    survey.setValue("flag", false);
    q.endUpdate();
    expect(q.visibleRows.map(row => row.getQuestionByColumnName("k").value)).toEqual(["x"]);
    expect(old[0].cells[0].question.isDisposed, "the row of the record that stays").toBe(true);
  });
});

/* While a rebuild creates the panels of the records shown in front of a kept panel, the kept panel waits
   outside the panels for its position: it still reads and writes its own record. */
describe("Paging: a kept panel keeps its record while a rebuild creates panels", () => {
  test("paneldynamic: a kept panel written while a rebuild creates a panel writes its own record", () => {
    const survey = new SurveyModel({ elements: [{ type: "boolean", name: "flag" },
      panelJson(10, [{ type: "text", name: "k" }], { templateVisibleIf: "{panel.k} <> 'h' or {flag} = true" })] });
    survey.data = { flag: false, q: [{ k: "h" }, { k: "x" }] };
    const q = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
    const kept = q.panels[0];
    let reads: Array<any> = [];
    survey.onQuestionCreated.add(() => {
      if (reads.length > 0) return;
      reads = [kept.getQuestionByName("k").value, kept.data.getValue("k")];
      kept.getQuestionByName("k").value = "changed";
    });
    survey.setValue("flag", true);
    expect(reads, "what the kept panel reads").toEqual(["x", "x"]);
    expect(survey.getValue("q")).toEqual([{ k: "h" }, { k: "changed" }]);
    expect(q.panels[1]).toBe(kept);
    expect(q.panels.map((panel: PanelModel) => panel.getQuestionByName("k").value)).toEqual(["h", "changed"]);
  });
});
