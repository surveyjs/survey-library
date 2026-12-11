import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { describe, expect, test } from "vitest";

// Probes of places where a record may answer differently from every other container. A test.fails holds the right
// behaviour, which fails today: the fix turns it back into a test.

describe("nested data: a dynamic panel's built panel nests where its template does not", () => {
  const createSurvey = (templateValueName: string): SurveyModel => new SurveyModel({ dataNesting: "auto", elements: [
    { type: "paneldynamic", name: "items", panelCount: 1, templateElements: [
      { type: "panel", name: "p1", valueName: templateValueName, elements: [{ type: "text", name: "street" }] }
    ] }
  ] });
  const getPanel = (survey: SurveyModel): PanelModel => (<QuestionPanelDynamicModel>survey.getQuestionByName("items")).panels[0];
  // The expectation is the right behaviour, and it fails today: the clean-up reads the nested paths from the template,
  // which has no nesting panel, so the unknown key inside the built panel's object stays.
  test.fails("clearIncorrectValues removes an unknown key inside the built panel's object and keeps a known one", () => {
    const survey = createSurvey(undefined);
    (<PanelModel>getPanel(survey).getElementByName("p1")).valueName = "address";
    survey.setValue("items", [{ address: { street: "s", junk: 1 } }]);
    expect((<Question>getPanel(survey).getQuestionByName("street")).value, "#1").toBe("s");
    survey.clearIncorrectValues(true);
    expect(survey.data, "#2").toStrictEqual({ items: [{ address: { street: "s" } }] });
  });
  test("the reverse: the template nests and the built panel does not, so its object is an unknown key", () => {
    const survey = createSurvey("address");
    (<PanelModel>getPanel(survey).getElementByName("p1")).valueName = "";
    survey.setValue("items", [{ street: "s", address: { street: "x", junk: 1 } }]);
    survey.clearIncorrectValues(true);
    expect(survey.data).toStrictEqual({ items: [{ street: "s" }] });
  });
});

describe("nested data: a matrix row's nesting object with detailPanelMode \"none\"", () => {
  const clearRow = (detailPanelMode: string): any => {
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: detailPanelMode, columns: [{ name: "col1", cellType: "text" }],
        detailElements: [{ type: "panel", name: "p1", valueName: "addr", elements: [{ type: "text", name: "street" }] }] }
    ] });
    survey.data = { m: [{ addr: { street: "x", junk: 1 } }] };
    survey.clearIncorrectValues(true);
    return survey.data;
  };
  test("with \"underRow\" clearIncorrectValues removes the unknown key and keeps the known one", () => {
    expect(clearRow("underRow")).toStrictEqual({ m: [{ addr: { street: "x" } }] });
  });
  // The expectation is the right behaviour, and it fails today: with "none" the whole object goes, street included.
  // A detail question outside a nesting panel goes the same way with "none", on master too.
  test.fails("clearIncorrectValues removes the unknown key and keeps the known one, as with \"underRow\"", () => {
    expect(clearRow("underRow"), "underRow").toStrictEqual({ m: [{ addr: { street: "x" } }] });
    expect(clearRow("none"), "none").toStrictEqual({ m: [{ addr: { street: "x" } }] });
  });
});

describe("nested data: a nesting key in display values with keysAsText", () => {
  // The expectation is the right behaviour, and it fails today: a record keeps the nesting panel's key.
  test.fails("a record shows a nesting panel under its title, as the survey does", () => {
    const address = { type: "panel", name: "p1", valueName: "addr", title: "Address", elements: [{ type: "text", name: "street", title: "Street" }] };
    const survey = new SurveyModel({ dataNesting: "auto", elements: [
      { type: "panel", name: "outer", elements: [address] },
      { type: "paneldynamic", name: "pd", panelCount: 1, templateElements: [address] },
      { type: "matrixdynamic", name: "m", rowCount: 1, detailPanelMode: "underRow", columns: [{ name: "col1", cellType: "text", title: "Col" }],
        detailElements: [address] }
    ] });
    survey.data = { addr: { street: "x" }, pd: [{ addr: { street: "y" } }], m: [{ col1: "c", addr: { street: "z" } }] };
    expect((<PanelModel>survey.getPanelByName("outer")).getDisplayValue(true), "the survey").toStrictEqual({ Address: { Street: "x" } });
    expect(survey.getQuestionByName("pd").getDisplayValue(true), "a dynamic panel record").toStrictEqual([{ Address: { Street: "y" } }]);
    expect(survey.getQuestionByName("m").getDisplayValue(true), "a matrix row").toStrictEqual([{ Col: "c", Address: { Street: "z" } }]);
  });
});
