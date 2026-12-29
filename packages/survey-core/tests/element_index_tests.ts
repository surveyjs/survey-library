import { describe, test, expect } from "vitest";
import { SurveyModel } from "../src/survey";
import { JsonObject, Serializer } from "../src/jsonobject";
import { PageModel } from "../src/page";
import { ChoiceItem } from "../src/question_baseselect";
import { QuestionRadiogroupModel } from "../src/question_radiogroup";
import { ComponentCollection } from "../src/question_custom";

const choiceQuestion = {
  type: "radiogroup", name: "q1", choices: [
    { value: "a", elements: [
      { type: "panel", name: "np", elements: [
        { type: "text", name: "nq", valueName: "nv" },
        { type: "checkbox", name: "q2", choices: [
          { value: "x", elements: [{ type: "panel", name: "deepPanel", elements: [{ type: "text", name: "deepQ" }] }] }
        ] }
      ] }
    ] },
    "b"
  ]
};
function getFound(survey: SurveyModel): Array<string> {
  const res: Array<string> = [];
  ["np", "deepPanel"].forEach(name => { if (!!survey.getPanelByName(name)) res.push(name); });
  ["nq", "q2", "deepQ"].forEach(name => { if (!!survey.getQuestionByName(name)) res.push(name); });
  if (!!survey.getQuestionByValueName("nv")) res.push("nv");
  return res;
}
const all = ["np", "deepPanel", "nq", "q2", "deepQ", "nv"];

describe("Elements by name: the elements inside choices", () => {
  test("a panel in a choice is found at any depth, Bug#12624", () => {
    const survey = new SurveyModel({ elements: [choiceQuestion] });
    expect(getFound(survey)).toEqual(all);
    expect(survey.getPanelByName("np") === survey.getQuestionByName("nq").parent).toBe(true);
    expect(survey.getPanelByName("deepPanel") === survey.getQuestionByName("deepQ").parent).toBe(true);
    expect(survey.getPanelByName("DEEPPANEL", true)?.name, "case-insensitive").toBe("deepPanel");
    expect(survey.getPanelByName("DEEPPANEL"), "case-sensitive").toBeNull();
    expect(survey.getElementByName("np") === survey.getPanelByName("np"), "getElementByName").toBe(true);
    expect(survey.getAllPanels(), "getAllPanels() lists the panels of the pages, as before").toHaveLength(0);
  });
  test("they are not found after their question, its panel or its page is removed", () => {
    let survey = new SurveyModel({ elements: [choiceQuestion] });
    survey.getQuestionByName("q1").delete();
    expect(getFound(survey), "question").toEqual([]);
    survey = new SurveyModel({ elements: [{ type: "panel", name: "p", elements: [choiceQuestion] }] });
    survey.getPanelByName("p").delete();
    expect(getFound(survey), "panel").toEqual([]);
    survey = new SurveyModel({ elements: [choiceQuestion] });
    survey.pages[0].delete();
    expect(getFound(survey), "page").toEqual([]);
  });
  test("they are not found after their choice is removed or the choices are replaced", () => {
    let survey = new SurveyModel({ elements: [choiceQuestion] });
    let question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
    const item = question.choices[0];
    question.choices.splice(0, 1);
    expect(getFound(survey), "removed").toEqual([]);
    question.choices.push(item);
    expect(getFound(survey), "added back").toEqual(all);
    question.choices = ["c", "d"];
    expect(getFound(survey), "replaced").toEqual([]);
    question.fromJSON(choiceQuestion);
    expect(getFound(survey), "loaded").toEqual(all);
    question.fromJSON({ name: "q1", choices: ["c"] });
    expect(getFound(survey), "loaded without elements").toEqual([]);
  });
  test("they are found when the question is built before it is added to a page", () => {
    const question = new QuestionRadiogroupModel("q1");
    question.fromJSON(choiceQuestion);
    const survey = new SurveyModel({ elements: [{ type: "text", name: "t" }] });
    survey.pages[0].addElement(question);
    expect(getFound(survey)).toEqual(all);
  });
  test("they are found after their question moves to another page", () => {
    const survey = new SurveyModel({ pages: [{ name: "page1", elements: [choiceQuestion] }, { name: "page2" }] });
    survey.getQuestionByName("q1").page = survey.pages[1];
    expect(getFound(survey)).toEqual(all);
    survey.pages[1].delete();
    expect(getFound(survey)).toEqual([]);
  });
});

describe("getAllPanels: includeNested", () => {
  const getNames = (survey: SurveyModel, visibleOnly: boolean): Array<string> => survey.getAllPanels(visibleOnly, false, true).map(p => p.name);
  test("the panels in choices, Bug#12624", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", elements: [choiceQuestion] }] });
    expect(survey.getAllPanels().map(p => p.name), "not nested").toEqual(["p"]);
    expect(getNames(survey, false)).toEqual(["p", "np", "deepPanel"]);
    expect(getNames(survey, true), "no choice is selected").toEqual(["p"]);
    survey.setValue("q1", "a");
    expect(getNames(survey, true), "one choice is selected").toEqual(["p", "np"]);
    survey.setValue("q2", ["x"]);
    expect(getNames(survey, true), "both choices are selected").toEqual(["p", "np", "deepPanel"]);
    survey.getPanelByName("np").visible = false;
    expect(getNames(survey, true), "the panel is hidden").toEqual(["p"]);
  });
  test("the panels of records on any page, from the same places as getAllQuestions", () => {
    const elements = [{ type: "panel", name: "rp", elements: [{ type: "text", name: "rq" }] }];
    const survey = new SurveyModel({ pages: [{ elements: [{ type: "text", name: "t" }] }, { elements: [
      { type: "paneldynamic", name: "dp", panelCount: 2, templateElements: elements },
      { type: "matrixdynamic", name: "m", rowCount: 2, columns: [{ name: "c", cellType: "text" }], detailPanelMode: "underRow", detailElements: elements }
    ] }] });
    expect(survey.getAllPanels(), "not nested").toHaveLength(0);
    expect(getNames(survey, false), "two dynamic panel items").toEqual(["rp", "rp"]);
    (<any>survey.getQuestionByName("m")).visibleRows[0].showDetailPanel();
    expect(getNames(survey, false), "and one detail panel").toEqual(["rp", "rp", "rp"]);
    const parents = survey.getAllQuestions(false, false, true).filter(q => q.name === "rq").map(q => q.parent);
    expect(survey.getAllPanels(false, false, true).every((p, i) => p === <any>parents[i])).toBe(true);
    expect(parents).toHaveLength(3);
    survey.getQuestionByName("dp").visible = false;
    expect(getNames(survey, true), "the dynamic panel is hidden").toEqual(["rp"]);
  });
});

describe("Elements by name: names", () => {
  test("a renamed panel, page and question are found by the new name only", () => {
    const survey = new SurveyModel({ pages: [{ name: "page1", elements: [{ type: "panel", name: "p1", elements: [{ type: "text", name: "q1" }] }] }] });
    const [page, panel, question] = [survey.pages[0], survey.getPanelByName("p1"), survey.getQuestionByName("q1")];
    page.name = "page2";
    panel.name = "p2";
    question.name = "q2";
    expect([survey.getPageByName("page1"), survey.getPanelByName("p1"), survey.getQuestionByName("q1"), survey.getQuestionByValueName("q1")]).toEqual([null, null, null, null]);
    expect(survey.getPageByName("page2") === page).toBe(true);
    expect(survey.getPanelByName("p2") === panel).toBe(true);
    expect(survey.getQuestionByName("q2") === question).toBe(true);
    question.valueName = "v";
    expect(survey.getQuestionByValueName("q2")).toBeNull();
    expect(survey.getQuestionByValueName("v") === question).toBe(true);
    expect(survey.getQuestionByName("q2") === question).toBe(true);
  });
  test("an element renamed while the JSON loads is found by the new name", () => {
    const survey = new SurveyModel();
    survey.onPageAdded.add((_, options) => { options.page.name += "_n"; });
    survey.onPanelAdded.add((_, options) => { options.panel.name += "_n"; });
    survey.onQuestionAdded.add((_, options) => { options.question.name += "_n"; });
    survey.fromJSON({ pages: [{ elements: [{ type: "panel", name: "p", elements: [{ type: "text", name: "q" }] }] }] });
    const page = survey.pages[0];
    expect(survey.getPageByName(page.name) === page).toBe(true);
    const panel = <any>page.elements[0];
    expect(survey.getPanelByName(panel.name) === panel).toBe(true);
    const question = panel.elements[0];
    expect(survey.getQuestionByName(question.name) === question).toBe(true);
  });
  test("a loaded JSON repeats a name in a page, a panel and questions: each is found by its kind", () => {
    const survey = new SurveyModel({ pages: [{ name: "a", elements: [
      { type: "panel", name: "a", elements: [{ type: "text", name: "a" }, { type: "text", name: "b", valueName: "a" }] }
    ] }] });
    expect(survey.getPageByName("a").isPage).toBe(true);
    expect(survey.getPanelByName("a").isPanel).toBe(true);
    expect(survey.getQuestionByName("a").isQuestion).toBe(true);
    expect(survey.getQuestionsByValueName("a").map(q => q.name)).toEqual(["a", "b"]);
  });
  test("a name of an Object.prototype member is found only when an element has it", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "toString" }] });
    expect(survey.getPanelByName("toString").name).toBe("toString");
    expect(survey.getPanelByName("constructor")).toBeNull();
    expect(survey.getPageByName("constructor")).toBeNull();
  });
});

describe("Elements by name: pages and records", () => {
  test("the panels of a removed panel are not found, and are found when it is added back", () => {
    const survey = new SurveyModel({ elements: [{ type: "panel", name: "p", elements: [{ type: "panel", name: "inner" }] }] });
    const panel = survey.getPanelByName("p");
    survey.pages[0].removeElement(panel);
    expect([survey.getPanelByName("p"), survey.getPanelByName("inner")]).toEqual([null, null]);
    survey.pages[0].addElement(panel);
    expect(survey.getPanelByName("p") === panel).toBe(true);
    expect(survey.getPanelByName("inner")?.name).toBe("inner");
  });
  test("a page removed while it is rendered is not found at once", () => {
    const survey = new SurveyModel({ pages: [{ name: "page1", elements: [{ type: "text", name: "q" }] }, { name: "page2" }] });
    const page = survey.pages[0];
    page.enableOnElementRerenderedEvent();
    survey.removePage(page);
    expect(survey.getPageByName("page1")).toBeNull();
    page.disableOnElementRerenderedEvent();
    survey.addPage(page);
    expect(survey.getPageByName("page1") === page).toBe(true);
    expect(survey.getQuestionByName("q")?.name).toBe("q");
  });
  test("the single page and the preview: a page is found as a page, and an element added there is found", () => {
    const survey = new SurveyModel({ questionsOnPageMode: "singlePage", pages: [
      { name: "page1", elements: [{ type: "panel", name: "p", elements: [{ type: "text", name: "q" }] }] },
      { name: "page2", elements: [{ type: "text", name: "q2" }] }
    ] });
    const check = (label: string, added: string): void => {
      expect(survey.getPageByName("page2") === survey.pages[1], label + ": page").toBe(true);
      expect(survey.getPanelByName("page2"), label + ": the page is not a panel").toBeNull();
      survey.getPageByName("page2").addNewPanel(added).addNewQuestion("text", added + "Q");
      expect(survey.getPanelByName(added)?.name, label + ": added panel").toBe(added);
      expect(survey.getQuestionByName(added + "Q")?.name, label + ": added question").toBe(added + "Q");
      expect(survey.getPanelByName("p")?.name, label + ": panel").toBe("p");
    };
    check("single page", "s");
    survey.showPreview();
    check("preview", "v");
    survey.cancelPreview();
    survey.questionsOnPageMode = "standard";
    check("standard", "t");
  });
  test("a second fromJSON replaces the elements", () => {
    const survey = new SurveyModel({ pages: [{ name: "page1", elements: [choiceQuestion] }] });
    survey.fromJSON({ pages: [{ name: "page2", elements: [{ type: "panel", name: "p2" }] }] });
    expect(getFound(survey)).toEqual([]);
    expect(survey.getPageByName("page1")).toBeNull();
    expect(survey.getPageByName("page2").name).toBe("page2");
    expect(survey.getPanelByName("p2").name).toBe("p2");
  });
  test("fromJSON while the page is rendered: the new elements are found, not the replaced ones", () => {
    const getJSON = (text: string): any => ({ elements: [
      { type: "dropdown", name: "q1", choices: [{ value: 1, text: text }] },
      { type: "panel", name: "p", elements: [{ type: "text", name: text }] },
      { type: "text", name: "q2", title: "{q1}" }
    ] });
    const survey = new SurveyModel(getJSON("old"));
    survey.data = { q1: 1 };
    const oldPage = survey.pages[0];
    oldPage.enableOnElementRerenderedEvent();
    const check = (label: string): void => {
      const [question, panel, titled] = <Array<any>>survey.pages[0].elements;
      expect(survey.getQuestionByName("q1") === question, label + ": question").toBe(true);
      expect(survey.getQuestionsByValueName("q1"), label + ": value name").toHaveLength(1);
      expect(survey.getPanelByName("p") === panel, label + ": panel").toBe(true);
      expect(survey.getQuestionByName("old"), label + ": a question that is not in the new JSON").toBeNull();
      expect(survey.getQuestionByName("new")?.name, label + ": a new question").toBe("new");
      expect(titled.locTitle.textOrHtml, label + ": the title shows the new choice text").toBe("new");
    };
    survey.fromJSON(getJSON("new"));
    expect(survey.pages[0] === oldPage, "the page is replaced").toBe(false);
    check("the old page is rendered");
    oldPage.disableOnElementRerenderedEvent();
    check("the old page is not rendered");
  });
  test("fromJSON without pages keeps the elements, and they are found", () => {
    const survey = new SurveyModel({ pages: [{ name: "page1", elements: [choiceQuestion, { type: "panel", name: "p" }] }] });
    const [page, question, panel] = [survey.pages[0], survey.getQuestionByName("q1"), survey.getPanelByName("p")];
    survey.fromJSON({ title: "title" });
    expect(survey.pages[0] === page, "the page stays").toBe(true);
    expect(survey.getPageByName("page1") === page, "page").toBe(true);
    expect(survey.getQuestionByName("q1") === question, "question").toBe(true);
    expect(survey.getPanelByName("p") === panel, "panel").toBe(true);
    expect(getFound(survey), "the elements inside choices").toEqual(all);
  });
  test("a page of a custom type is found as a page", () => {
    class CustomPage extends PageModel {
      public getType(): string { return "custompage"; }
    }
    Serializer.addClass("custompage", [], () => new CustomPage(""), "page");
    try {
      const survey = new SurveyModel({ elements: [{ type: "text", name: "q1" }] });
      const page = new CustomPage("custom");
      page.addNewQuestion("text", "q2");
      survey.addPage(page);
      expect(survey.getPageByName("custom") === page, "page").toBe(true);
      expect(survey.getPanelByName("custom"), "not a panel").toBeNull();
      expect(survey.getQuestionByName("q2") === page.elements[0], "its question").toBe(true);
      survey.currentPage = "custom";
      expect(survey.currentPage === page, "the current page is set by name").toBe(true);
    } finally {
      Serializer.removeClass("custompage");
    }
  });
  test("the designer: an element added to a template or renamed there is found until it is deleted", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [{ type: "paneldynamic", name: "dp", templateElements: [{ type: "text", name: "q1" }, { type: "text", name: "q2" }] }] });
    const template = (<any>survey.getQuestionByName("dp")).template;
    expect(survey.getQuestionByName("q1"), "loaded: as before").toBeNull();
    const added = template.addNewQuestion("text", "added");
    expect(survey.getQuestionByName("added") === added, "added").toBe(true);
    template.addNewPanel("panel").addNewQuestion("text", "inner");
    expect(survey.getQuestionByName("inner")?.name, "added in a panel").toBe("inner");
    template.elements[0].name = "renamed";
    expect(survey.getQuestionByName("renamed") === template.elements[0], "renamed").toBe(true);
    template.elements[1].valueName = "v";
    expect(survey.getQuestionByValueName("v") === template.elements[1], "valueName").toBe(true);
    added.delete();
    expect(survey.getQuestionByName("added"), "deleted").toBeNull();
  });
  test("the elements of a dynamic panel, its template and a detail panel are not found, also after an edit", () => {
    const elements = [{ type: "panel", name: "rp", elements: [{ type: "text", name: "rq" }] }, choiceQuestion];
    const survey = new SurveyModel({ elements: [
      { type: "paneldynamic", name: "dp", panelCount: 1, templateElements: elements },
      { type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "c", cellType: "text" }], detailPanelMode: "underRow", detailElements: elements }
    ] });
    const dynamicPanel = <any>survey.getQuestionByName("dp");
    const row = (<any>survey.getQuestionByName("m")).visibleRows[0];
    row.showDetailPanel();
    [dynamicPanel.panels[0], dynamicPanel.template, row.detailPanel].forEach(panel => {
      panel.addNewPanel("added").addNewQuestion("text", "addedQ");
      const question = panel.getElementByName("rq");
      question.valueName = "rv";
      question.name = "rq2";
      const select = panel.getElementByName("q1");
      select.choices.push({ value: "z" });
      select.choices[0].panel.elements[0].name = "np2";
    });
    expect(getFound(survey)).toEqual([]);
    ["rq", "rq2", "addedQ", "q1"].forEach(name => expect(survey.getQuestionByName(name), name).toBeNull());
    ["rp", "added", "np2"].forEach(name => expect(survey.getPanelByName(name), name).toBeNull());
    expect(survey.getQuestionByValueName("rv")).toBeNull();
  });
});

describe("Elements by name: a dynamic panel template in Survey Creator", () => {
  // The calls of Creator: createNewElement(), copyQuestion() and its onQuestionAdded handler, which sets the name again
  const createDesigner = (json: any): SurveyModel => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON(json);
    survey.onQuestionAdded.add((_, options) => { const name = options.question.name; options.question.name = name; });
    return survey;
  };
  const createElement = (json: any, name: string): any => {
    const element = Serializer.createClass(json.type);
    new JsonObject().toObject(json, element);
    element.name = name;
    return element;
  };
  const copyElement = (element: any, name: string): any => {
    const json = new JsonObject().toJsonObject(element);
    json.type = element.getType();
    const res = createElement(json, name);
    element.parent.addElement(res, element.parent.elements.indexOf(element) + 1);
    return res;
  };
  const json = { logoPosition: "right", pages: [{ name: "page1", elements: [
    { type: "paneldynamic", name: "question1", templateElements: [{ type: "text", name: "question2" }] }
  ] }] };
  const getTemplate = (survey: SurveyModel): any => (<any>survey.getQuestionByName("question1")).template;
  test("fast copy from paneldynamic", () => {
    const survey = createDesigner(json);
    expect(getTemplate(survey).elements).toHaveLength(1);
    copyElement(getTemplate(survey).elements[0], "question3");
    expect(survey.pages[0].questions).toHaveLength(1);
    expect(survey.getQuestionByName("question3")).toBeTruthy();
    expect(getTemplate(survey).elements).toHaveLength(2);
    expect(getTemplate(survey).elements[1].name).toEqual("question3");
    expect(survey.getQuestionByName("question3") === getTemplate(survey).elements[1]).toBe(true);
  });
  test("a question added from the toolbox and then renamed, and a deleted one", () => {
    const survey = createDesigner(json);
    const question = createElement({ type: "text" }, "question3");
    getTemplate(survey).addElement(question, -1);
    expect(survey.getQuestionByName("question3") === question, "added").toBe(true);
    question.name = "question4";
    expect(survey.getQuestionByName("question3"), "the old name").toBeNull();
    expect(survey.getQuestionByName("question4") === question, "the new name").toBe(true);
    question.delete();
    expect(survey.getQuestionByName("question4"), "deleted").toBeNull();
  });
  const templateOwners = [
    { type: "paneldynamic", name: "owner", templateElements: [{ type: "text", name: "loaded" }, { type: "panel", name: "loadedPanel", elements: [{ type: "text", name: "q" }] }] },
    { type: "matrixdynamic", name: "owner", columns: [{ name: "c" }], detailPanelMode: "underRow",
      detailElements: [{ type: "text", name: "loaded" }, { type: "panel", name: "loadedPanel", elements: [{ type: "text", name: "q" }] }] }
  ];
  // A question and a panel are added to the template, and a question inside its loaded panel is renamed
  const editTemplate = (survey: SurveyModel): any => {
    const owner = <any>survey.getQuestionByName("owner");
    // The designer renders the row, and the row links the detail panel to the survey
    if (owner.getType() === "matrixdynamic") owner.visibleRows[0].showDetailPanel();
    const template = owner.getPanelInDesignMode();
    template.elements[1].elements[0].name = "renamed";
    template.addNewQuestion("text", "added");
    template.addNewPanel("addedPanel").addNewQuestion("text", "inner");
    return owner;
  };
  const getFoundInTemplate = (survey: SurveyModel): Array<string> => {
    const res = ["loaded", "renamed", "added", "inner"].filter(name => !!survey.getQuestionByName(name));
    return res.concat(["loadedPanel", "addedPanel"].filter(name => !!survey.getPanelByName(name)));
  };
  const edited = ["renamed", "added", "inner", "addedPanel"];
  templateOwners.forEach(ownerJson => {
    test("the template elements are not found after their owner is deleted: " + ownerJson.type, () => {
      let survey = createDesigner({ elements: [ownerJson] });
      let owner = editTemplate(survey);
      expect(getFoundInTemplate(survey), "edited").toEqual(edited);
      owner.delete();
      expect(getFoundInTemplate(survey), "the owner is deleted").toEqual([]);
      survey = createDesigner({ elements: [{ type: "panel", name: "p", elements: [ownerJson] }] });
      editTemplate(survey);
      survey.getPanelByName("p").delete();
      expect(getFoundInTemplate(survey), "the panel is deleted").toEqual([]);
      survey = createDesigner({ pages: [{ name: "page1", elements: [ownerJson] }, { name: "page2" }] });
      editTemplate(survey);
      survey.pages[0].delete();
      expect(getFoundInTemplate(survey), "the page is deleted").toEqual([]);
      survey = createDesigner({ elements: [{ type: "paneldynamic", name: "root", templateElements: [ownerJson] }] });
      const root = <any>survey.getQuestionByName("root");
      root.template.elements[0].name = "owner2";
      root.template.elements[0].name = "owner";
      editTemplate(survey);
      expect(getFoundInTemplate(survey), "edited in a nested template").toEqual(edited);
      root.delete();
      expect(getFoundInTemplate(survey), "the root owner is deleted").toEqual([]);
    });
    test("the template elements are found again after their owner is moved or its deletion is undone: " + ownerJson.type, () => {
      const survey = createDesigner({ pages: [{ name: "page1", elements: [ownerJson] }, { name: "page2" }] });
      const owner = editTemplate(survey);
      const added = survey.getQuestionByName("added");
      // The calls of Creator on a drop
      survey.startMovingQuestion();
      survey.pages[0].removeElement(owner);
      survey.pages[1].insertElement(owner);
      survey.stopMovingQuestion();
      expect(getFoundInTemplate(survey), "moved: the same elements, not the loaded ones").toEqual(edited);
      survey.pages[1].removeElement(owner);
      expect(getFoundInTemplate(survey), "removed").toEqual([]);
      survey.pages[1].addElement(owner);
      expect(getFoundInTemplate(survey), "added back").toEqual(edited);
      added.delete();
      survey.pages[1].removeElement(owner);
      survey.pages[1].addElement(owner);
      expect(getFoundInTemplate(survey), "a deleted template question does not come back").toEqual(["renamed", "inner", "addedPanel"]);
    });
  });
  test("a removed page, panel or question is not found after it is renamed", () => {
    const survey = createDesigner({ pages: [{ name: "page1", elements: [{ type: "text", name: "q" }] }, { name: "page2", elements: [
      { type: "panel", name: "panel1" }, { type: "text", name: "question1" }, { type: "text", name: "question2" }
    ] }] });
    const page = survey.pages[1];
    const [panel, question1, question2] = <Array<any>>page.elements;
    page.removeElement(panel);
    page.removeElement(question1);
    page.enableOnElementRerenderedEvent();
    survey.removePage(page);
    page.name = "page3";
    panel.name = "panel3";
    question1.name = "question3";
    expect(survey.getPageByName("page3"), "the page is still rendered").toBeNull();
    page.disableOnElementRerenderedEvent();
    page.name = "page4";
    question2.name = "question4";
    ["page2", "page3", "page4"].forEach(name => expect(survey.getPageByName(name), name).toBeNull());
    ["panel1", "panel3"].forEach(name => expect(survey.getPanelByName(name), name).toBeNull());
    ["question1", "question2", "question3", "question4"].forEach(name => expect(survey.getQuestionByName(name), name).toBeNull());
  });
  test("a copied panel with a question", () => {
    const survey = createDesigner({ elements: [{ type: "paneldynamic", name: "question1", templateElements: [
      { type: "panel", name: "panel1", elements: [{ type: "text", name: "question2" }] }
    ] }] });
    const template = getTemplate(survey);
    const panelJson = { type: "panel", elements: [{ type: "text", name: "question3" }] };
    template.addElement(createElement(panelJson, "panel2"), 1);
    expect(survey.getQuestionByName("question3") === template.elements[1].elements[0]).toBe(true);
  });
});

describe("Elements by name: only while the element is in the survey", () => {
  const modes = [true, false];
  const getMode = (isDesign: boolean): string => isDesign ? ", design mode" : ", runtime";
  const createSurvey = (isDesign: boolean, json: any): SurveyModel => {
    const survey = new SurveyModel();
    survey.setDesignMode(isDesign);
    survey.fromJSON(json);
    return survey;
  };
  const getNames = (survey: SurveyModel, names: Array<string>): Array<string> =>
    names.filter(name => !!survey.getQuestionByName(name) || !!survey.getPanelByName(name) || !!survey.getQuestionByValueName(name));
  const getTwoPages = (question: any): any => ({ pages: [
    { name: "page1", elements: [{ type: "panel", name: "P", elements: [question] }, { type: "text", name: "t1" }] },
    { name: "page2", elements: [{ type: "text", name: "t2" }] }
  ] });
  const templateElements = [{ type: "text", name: "q1" }, { type: "panel", name: "p1", elements: [{ type: "text", name: "q2" }] }];
  const templateOwners = [
    { type: "paneldynamic", name: "owner", templateElements: templateElements },
    { type: "matrixdynamic", name: "owner", columns: [{ name: "c" }], detailPanelMode: "underRow", detailElements: templateElements }
  ];
  const getTemplate = (owner: any): any => {
    // The row links the detail panel to the survey
    if (owner.getType() === "matrixdynamic") owner.visibleRows[0].showDetailPanel();
    return owner.getPanelInDesignMode();
  };
  modes.forEach(isDesign => {
    test("an element of a removed panel is not found after an edit, and is found when the panel is added back" + getMode(isDesign), () => {
      const survey = createSurvey(isDesign, { elements: [{ type: "panel", name: "p", elements: templateElements }] });
      const panel = survey.getPanelByName("p");
      const [question, inner] = <Array<any>>panel.elements;
      survey.pages[0].removeElement(panel);
      question.name = "q3";
      question.valueName = "v";
      inner.name = "p3";
      panel.addNewQuestion("text", "added");
      inner.addNewPanel("addedPanel").addNewQuestion("text", "inner");
      const names = ["p", "q1", "p1", "q2", "q3", "v", "p3", "added", "addedPanel", "inner"];
      expect(getNames(survey, names), "removed").toEqual([]);
      survey.pages[0].addElement(panel);
      expect(getNames(survey, names), "added back").toEqual(["p", "q2", "q3", "v", "p3", "added", "addedPanel", "inner"]);
    });
    test("an element added to a choice panel is found after its question moves and the old panel is deleted" + getMode(isDesign), () => {
      const survey = createSurvey(isDesign, getTwoPages(choiceQuestion));
      const question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
      survey.getPanelByName("P").removeElement(question);
      survey.pages[0].addElement(question);
      survey.getPanelByName("P").delete();
      question.choices[0].panel.addNewQuestion("text", "added");
      question.choices[0].panel.addNewPanel("addedPanel").addNewQuestion("text", "inner");
      expect(getNames(survey, ["added", "addedPanel", "inner"])).toEqual(["added", "addedPanel", "inner"]);
      expect(getFound(survey)).toEqual(all);
    });
    test("an element added to a choice panel is found after its question moves and the old page is deleted" + getMode(isDesign), () => {
      const survey = createSurvey(isDesign, getTwoPages(choiceQuestion));
      const question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
      question.page = survey.pages[1];
      survey.pages[0].delete();
      question.choices[0].panel.addNewQuestion("text", "added");
      expect(getNames(survey, ["added"])).toEqual(["added"]);
      expect(getFound(survey)).toEqual(all);
    });
    test("an element of a removed choice is not found after an edit, and is found when the choice is added back" + getMode(isDesign), () => {
      const survey = createSurvey(isDesign, { elements: [choiceQuestion] });
      const question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
      const item = question.choices[0];
      const nested = survey.getQuestionByName("nq");
      question.choices.splice(0, 1);
      item.panel.addNewQuestion("text", "added");
      nested.name = "renamed";
      expect(getNames(survey, ["added", "nq", "renamed"]), "removed").toEqual([]);
      question.choices.push(item);
      expect(getNames(survey, ["added", "nq", "renamed"]), "added back").toEqual(["added", "renamed"]);
    });
    test("an element added to a choice panel of a removed question is found when the question is added back" + getMode(isDesign), () => {
      const survey = createSurvey(isDesign, { elements: [choiceQuestion] });
      const question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
      survey.pages[0].removeElement(question);
      question.choices[0].panel.addNewQuestion("text", "added");
      expect(getNames(survey, ["added"]), "removed").toEqual([]);
      survey.pages[0].addElement(question);
      expect(getNames(survey, ["added"]), "added back").toEqual(["added"]);
    });
    test("a rename does not add the content of a custom question, an editor of a multiple text item, a template and a choice panel" + getMode(isDesign), () => {
      ComponentCollection.Instance.add({ name: "customselect", questionJSON: { type: "radiogroup", choices: [1, 2] } });
      try {
        const survey = createSurvey(isDesign, { elements: [
          { type: "customselect", name: "custom" },
          { type: "multipletext", name: "mt", items: [{ name: "item1" }] },
          choiceQuestion,
          ...templateOwners.map((owner, i) => ({ ...owner, name: "owner" + i, panelCount: 1, rowCount: 1 }))
        ] });
        const get = (name: string): any => survey.getQuestionByName(name);
        const content = get("custom").contentQuestion;
        content.name = "n1";
        content.choices.push({ value: 3 });
        get("mt").items[0].name = "n2";
        get("mt").items[0].editor.name = "n3";
        get("q1").choices[0].panel.name = "n4";
        getTemplate(get("owner0")).name = "n5";
        getTemplate(get("owner1")).name = "n6";
        expect(getNames(survey, ["n1", "n2", "n3", "n4", "n5", "n6", "p1"])).toEqual([]);
      } finally {
        ComponentCollection.Instance.clear();
      }
    });
  });
  ["radiogroup", "checkbox"].forEach(type => {
    test("choices without elements do not update the index: " + type, () => {
      const survey = new SurveyModel();
      const changed: Array<string> = [];
      const choiceElementsChanged = survey.choiceElementsChanged;
      survey.choiceElementsChanged = (question, removedElements) => {
        changed.push(question.name);
        choiceElementsChanged.call(survey, question, removedElements);
      };
      survey.fromJSON({ elements: [
        { type: type, name: "plain", choices: ["a", "b", { value: "c", text: "C" }] },
        { ...choiceQuestion, type: type }
      ] });
      const plain = <QuestionRadiogroupModel>survey.getQuestionByName("plain");
      plain.choices.push(new ChoiceItem("d"));
      plain.choices.splice(0, 1);
      plain.choices = ["e", "f"];
      expect(changed, "plain choices").toEqual([]);
      const question = <QuestionRadiogroupModel>survey.getQuestionByName("q1");
      const item = question.choices[0];
      question.choices.splice(0, 1);
      expect(changed, "a choice with elements is removed").toEqual(["q1"]);
      expect(getFound(survey), "removed").toEqual([]);
      question.choices.push(item);
      expect(changed, "a choice with elements is added").toEqual(["q1", "q1"]);
      expect(getFound(survey), "added back").toEqual(all);
    });
  });
  templateOwners.forEach(ownerJson => {
    test("a template element of a removed owner is not found after an edit: " + ownerJson.type, () => {
      const names = ["q1", "q3", "p1", "p3", "q2", "q4", "added"];
      [{ elements: [ownerJson] }, { elements: [{ type: "paneldynamic", name: "root", templateElements: [ownerJson] }] }].forEach((json, index) => {
        const survey = createSurvey(true, json);
        const root = <any>survey.pages[0].elements[0];
        const template = getTemplate(index === 0 ? root : root.template.elements[0]);
        const [question, panel] = template.elements;
        question.name = "q3";
        expect(getNames(survey, names), "edited in the survey").toEqual(["q3"]);
        survey.pages[0].removeElement(root);
        question.name = "q1";
        panel.elements[0].name = "q4";
        panel.name = "p3";
        template.addNewQuestion("text", "added");
        expect(getNames(survey, names), "removed").toEqual([]);
        survey.pages[0].addElement(root);
        expect(getNames(survey, names), "added back: what was found before, by its current name").toEqual(["q1"]);
        question.name = "q3";
        template.elements[2].name = "added2";
        expect(getNames(survey, ["q1", "q3", "added2"]), "edited after it is added back").toEqual(["q3", "added2"]);
      });
    });
  });
});
