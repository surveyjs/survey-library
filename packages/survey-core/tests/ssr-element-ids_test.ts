import { SurveyModel } from "../src/survey";
import { QuestionCheckboxModel } from "../src/question_checkbox";
import { QuestionMatrixDynamicModel } from "../src/question_matrixdynamic";
import { QuestionFileModel, QuestionFilePage } from "../src/question_file";
import { PanelModel } from "../src/panel";
import { ItemValue } from "../src/itemvalue";
import { Action } from "../src/actions/action";
import { ActionContainer } from "../src/actions/container";
import { AdaptiveActionContainer } from "../src/actions/adaptive-container";
import { Base } from "../src/base";
import { IElementIdOwner, SurveyIdGenerator } from "../src/survey-id-generator";
import { QuestionPanelDynamicModel } from "../src/question_paneldynamic";
import { QuestionRichTextModel } from "../src/question_richtext";
import { RichTextEditorModel } from "../src/rich-text/editor-model";

import { describe, test, expect, afterEach } from "vitest";

const json = {
  pages: [
    {
      name: "page1",
      elements: [
        { type: "text", name: "q1", validators: [{ type: "numeric" }, { type: "text", minLength: 2 }] },
        {
          type: "panel", name: "panel1", elements: [
            { type: "comment", name: "q2" },
            { type: "checkbox", name: "q3", hasOther: true, hasNone: true, choices: ["a", "b", "c"] },
          ]
        },
      ]
    },
    {
      name: "page2",
      elements: [
        { type: "radiogroup", name: "q4", choices: ["x", "y"] },
        {
          type: "matrixdynamic", name: "q5", rowCount: 2,
          columns: [{ name: "col1", cellType: "dropdown", choices: [1, 2] }]
        },
      ]
    },
  ]
};

// Walks the survey and collects every DOM-facing id we migrated, in a stable order, so two
// independent builds of the same JSON can be compared byte-for-byte. Uses renderedId (the value
// that actually reaches the DOM) rather than the raw id.
function collectIds(survey: SurveyModel): Array<string> {
  const res: Array<string> = [];
  survey.pages.forEach((page) => {
    res.push("page:" + page.renderedId);
    page.rows.forEach((row) => res.push("row:" + row.renderedId));
    page.questions.forEach((q: any) => {
      res.push("q:" + q.renderedId);
      res.push("input:" + q.inputId);
      res.push("ariaTitle:" + q.ariaTitleId);
      res.push("ariaDescr:" + q.ariaDescriptionId);
      q.validators?.forEach((v: any) => res.push("validator:" + v.renderedId));
      q.visibleChoices?.forEach((item: ItemValue) => res.push("itemId:" + q.getItemId(item)));
      if (q.getType() === "matrixdynamic") {
        q.visibleRows.forEach((r: any) => {
          res.push("mrow:" + r.renderedId);
          r.cells.forEach((c: any) => res.push("cellq:" + c.question.renderedId));
        });
      }
    });
  });
  return res;
}

describe("SSR-safe element ids", () => {
  describe("Cross-instance determinism", () => {
    test("Two independent models from the same JSON produce byte-identical id sets", () => {
      const ids1 = collectIds(new SurveyModel(json));
      const ids2 = collectIds(new SurveyModel(json));
      expect(ids2).toEqual(ids1);
      expect(ids1.length).toBeGreaterThan(20);
    });

    test("Building many surveys does not drift ids (no shared/module counter) - first question is always sq_0", () => {
      for (let i = 0; i < 5; i++) {
        const survey = new SurveyModel(json);
        expect(survey.getQuestionByName("q1").id).toBe("sq_0");
      }
    });

    test("uniqueId is a process-global per-instance number; cross-build determinism lives on renderedId", () => {
      const s1 = new SurveyModel(json);
      const s2 = new SurveyModel(json);
      const q1a = s1.getQuestionByName("q1");
      const q1b = s2.getQuestionByName("q1");
      // Distinct instances always get distinct uniqueIds - even the same question in an identical
      // build - because uniqueId is a global identity counter, not a DOM id.
      expect(q1b.uniqueId).not.toBe(q1a.uniqueId);
      expect(q1a.uniqueId).not.toBe(s1.getQuestionByName("q4").uniqueId);
      expect(typeof q1a.uniqueId).toBe("number");
      // The DOM id (renderedId) is what must be deterministic across identical builds, and is.
      expect(q1b.renderedId).toBe(q1a.renderedId);
    });
  });

  describe("renderedId === id when unwrapped", () => {
    test("With no elementIdPrefix, renderedId equals the raw id for every element kind", () => {
      const survey = new SurveyModel(json);
      const q1 = survey.getQuestionByName("q1");
      expect(q1.id).toBe("sq_0");
      expect(q1.renderedId).toBe(q1.id);
      expect(survey.pages[0].renderedId).toBe(survey.pages[0].id);
      expect((<PanelModel>survey.getPanelByName("panel1")).renderedId).toBe((<PanelModel>survey.getPanelByName("panel1")).id);
      expect((q1 as any).validators[0].renderedId).toBe((q1 as any).validators[0].id);
      expect(survey.pages[0].rows[0].renderedId).toBe(survey.pages[0].rows[0].id);
    });
  });

  describe("Prefixes and format", () => {
    test("Each element kind keeps its historical prefix and is index-like (starts at 0)", () => {
      const survey = new SurveyModel(json);
      const q1 = survey.getQuestionByName("q1");
      expect(q1.id).toBe("sq_0");
      expect(q1.inputId).toBe("sq_0i");
      expect(q1.ariaTitleId).toBe("sq_0_ariaTitle");
      expect(q1.ariaDescriptionId).toBe("sq_0_ariaDescription");
      expect(survey.pages[0].id).toBe("sp_0");
      expect((<PanelModel>survey.getPanelByName("panel1")).id.startsWith("sp_")).toBe(true);
      expect((q1 as any).validators[0].id).toBe("svd_0");
      expect((q1 as any).validators[1].id).toBe("svd_1");
      expect(survey.pages[0].rows[0].id.startsWith("pr_")).toBe(true);
    });

    test("Matrix rows use the srow prefix and are deterministic across two models", () => {
      const s1 = new SurveyModel(json);
      const s2 = new SurveyModel(json);
      const rows1 = (s1.getQuestionByName("q5") as QuestionMatrixDynamicModel).visibleRows;
      const rows2 = (s2.getQuestionByName("q5") as QuestionMatrixDynamicModel).visibleRows;
      expect(rows1[0].id.startsWith("srow_")).toBe(true);
      expect(rows2.map((r) => r.id)).toEqual(rows1.map((r) => r.id));
    });

    test("QuestionFilePage uses the sv_sfp prefix and routes through the survey generator", () => {
      const survey = new SurveyModel({ elements: [{ type: "file", name: "f1" }] });
      const fileQuestion = survey.getQuestionByName("f1") as QuestionFileModel;
      const page0 = new QuestionFilePage(fileQuestion, 0);
      const page1 = new QuestionFilePage(fileQuestion, 1);
      expect(page0.id).toBe("sv_sfp_0");
      expect(page1.id).toBe("sv_sfp_1");
    });

    test("Choice input ids are index-based and deterministic across two models", () => {
      const s1 = new SurveyModel(json);
      const s2 = new SurveyModel(json);
      const q3a = s1.getQuestionByName("q3") as QuestionCheckboxModel;
      const q3b = s2.getQuestionByName("q3") as QuestionCheckboxModel;
      const ids1 = q3a.visibleChoices.map((i) => q3a.getItemId(i));
      const ids2 = q3b.visibleChoices.map((i) => q3b.getItemId(i));
      expect(ids1[0]).toBe(q3a.inputId + "_0");
      expect(ids2).toEqual(ids1);
    });
  });

  describe("elementIdPrefix (multiple surveys on one page)", () => {
    test("Distinct elementIdPrefix namespaces every renderedId - no collision between two surveys", () => {
      const survey1 = new SurveyModel(json); survey1.elementIdPrefix = "a-";
      const survey2 = new SurveyModel(json); survey2.elementIdPrefix = "b-";
      const ids1 = collectIds(survey1);
      const ids2 = collectIds(survey2);
      expect(ids1[0]).toBe("page:a-sp_0");
      expect(ids2[0]).toBe("page:b-sp_0");
      const set1 = new Set(ids1);
      expect(ids2.some((id) => set1.has(id))).toBe(false);
    });

    test("elementIdPrefix wraps renderedId and derived ids but leaves the raw id unchanged", () => {
      const survey = new SurveyModel(json); survey.elementIdPrefix = "a-";
      const q1 = survey.getQuestionByName("q1");
      expect(q1.id).toBe("sq_0");
      expect(q1.renderedId).toBe("a-sq_0");
      expect(q1.inputId).toBe("a-sq_0i");
      expect(q1.ariaTitleId).toBe("a-sq_0_ariaTitle");
    });

    test("Without elementIdPrefix, two surveys reuse the same ids (documented limitation)", () => {
      // By design: every DOM id, element roots included, is renderedId, and without a prefix it is the
      // bare id. Two surveys on one page need distinct prefixes (see element-root-ids_test.ts).
      const ids1 = collectIds(new SurveyModel(json));
      const ids2 = collectIds(new SurveyModel(json));
      expect(ids2).toEqual(ids1);
    });

    test("elementIdPrefix set after construction still applies (no id is generated during load)", () => {
      const survey = new SurveyModel(json);
      survey.elementIdPrefix = "x-";
      expect(survey.getQuestionByName("q1").renderedId).toBe("x-sq_0");
      expect(survey.pages[0].renderedId).toBe("x-sp_0");
    });
  });

  describe("No id generated during load", () => {
    test("The generator's counters are empty right after construction", () => {
      const survey = new SurveyModel(json);
      const gen: any = survey.idGenerator;
      expect(gen.counters.sq).toBe(undefined);
      expect(gen.counters.sp).toBe(undefined);
      // touching an id populates the corresponding counter
      void survey.getQuestionByName("q1").id;
      expect(gen.counters.sq).toBe(1);
    });
  });

  describe("Invariant - no uniqueId in the DOM", () => {
    test("No derived DOM id contains the element's uniqueId", () => {
      const survey = new SurveyModel(json);
      survey.pages.forEach((page) => {
        page.questions.forEach((q: any) => {
          const uid = "" + q.uniqueId;
          expect(q.renderedId.indexOf(uid)).toBe(-1);
          expect(q.inputId.indexOf("_" + uid)).toBe(-1);
        });
      });
      const q3 = survey.getQuestionByName("q3") as QuestionCheckboxModel;
      // otherId is built from the item's generated renderedId, not its uniqueId
      expect(q3.otherId).toBe(q3.otherItem.renderedId + "_comment");
    });
  });

  describe("Explicit id", () => {
    test("An explicitly assigned id wins and propagates to renderedId and derived ids", () => {
      const survey = new SurveyModel(json);
      const q1 = survey.getQuestionByName("q1");
      q1.id = "my-custom-id";
      expect(q1.id).toBe("my-custom-id");
      expect(q1.renderedId).toBe("my-custom-id");
      expect(q1.inputId).toBe("my-custom-idi");
      expect(q1.ariaTitleId).toBe("my-custom-id_ariaTitle");
    });

    test("Explicit id still gets wrapped by elementIdPrefix in renderedId", () => {
      const survey = new SurveyModel(json); survey.elementIdPrefix = "a-";
      const q1 = survey.getQuestionByName("q1");
      q1.id = "custom";
      expect(q1.id).toBe("custom");
      expect(q1.renderedId).toBe("a-custom");
    });
  });

  describe("Choice 'other'/comment ids", () => {
    test("Other/none comment ids are deterministic across two models", () => {
      const q3a = new SurveyModel(json).getQuestionByName("q3") as QuestionCheckboxModel;
      const q3b = new SurveyModel(json).getQuestionByName("q3") as QuestionCheckboxModel;
      expect(q3b.otherId).toBe(q3a.otherId);
      expect(q3a.otherId.endsWith("_comment")).toBe(true);
      expect(q3a.otherId).toBe(q3a.otherItem.renderedId + "_comment");
    });
  });

  describe("Actions", () => {
    test("BaseAction.renderedId is generated, deterministic per survey, and namespaced by elementIdPrefix", () => {
      const s1 = new SurveyModel(json);
      const s2 = new SurveyModel(json);
      const a1 = new Action({ id: "act1" }); a1.owner = s1 as any;
      const a2 = new Action({ id: "act1" }); a2.owner = s2 as any;
      expect(a1.renderedId.startsWith("sv-action_")).toBe(true);
      expect(a2.renderedId).toBe(a1.renderedId);

      const s3 = new SurveyModel(json); s3.elementIdPrefix = "p3-";
      const a3 = new Action({ id: "act1" }); a3.owner = s3 as any;
      expect(a3.renderedId).toBe("p3-sv-action_0");
      // the semantic id is independent from the rendered DOM id
      expect(a3.id).toBe("act1");
    });

    test("uniqueId is the framework key (a number); renderedId is the generated DOM id", () => {
      const survey = new SurveyModel(json);
      const a = new Action({ id: "act" }); a.owner = survey as any;
      expect(typeof a.uniqueId).toBe("number");
      expect(a.renderedId.startsWith("sv-action_")).toBe(true);
      // the semantic id is independent from the rendered DOM id
      expect(a.id).toBe("act");
    });

    test("Actions hosted in a container resolve the survey generator, not the fallback", () => {
      const survey = new SurveyModel(json);
      survey.elementIdPrefix = "nav-";
      const container = new ActionContainer();
      container.locOwner = survey as any;
      container.setItems([{ id: "a1" }]);
      const action = container.actions[0];
      expect(action.renderedId).toBe("nav-sv-action_0");
    });

    test("Toolbars that elements build themselves resolve the survey generator, not the fallback", () => {
      const createSurvey = (): SurveyModel => {
        const survey = new SurveyModel({ elements: [
          { type: "matrixdynamic", name: "items", columns: [{ name: "col1" }] },
          { type: "paneldynamic", name: "panels", templateElements: [{ type: "text", name: "t1" }] }
        ] });
        survey.elementIdPrefix = "tb-";
        return survey;
      };
      // Advance the shared fallback generator, as earlier requests do on a long-running SSR server.
      Base.defaultIdGenerator.next("sv-action");
      const ids = (survey: SurveyModel): Array<string> => {
        const matrix = survey.getQuestionByName("items") as QuestionMatrixDynamicModel;
        const panel = survey.getQuestionByName("panels") as any;
        return [matrix.toolbar.getActionById("sv-md-add-btn").renderedId,
          panel.footerToolbar.getActionById("sv-pd-add-btn").renderedId];
      };
      const first = ids(createSurvey());
      first.forEach(id => expect(id.startsWith("tb-sv-action_")).toBe(true));
      expect(ids(createSurvey())).toEqual(first);
    });

    test("AdaptiveActionContainer dots item resolves the survey generator", () => {
      const survey = new SurveyModel(json);
      survey.elementIdPrefix = "dots-";
      const container = new AdaptiveActionContainer();
      container.locOwner = survey as any;
      expect(container.dotsItem.renderedId.startsWith("dots-sv-action_")).toBe(true);
    });
  });

  describe("Element id owner", () => {
    const createOwner = (prefix: string): IElementIdOwner => ({
      idGenerator: new SurveyIdGenerator(),
      getElementId: (id: string): string => prefix + id
    });
    const getIds = (container: ActionContainer): Array<string> => container.actions.map(a => a.renderedId);

    test("An owner without a survey gives the actions their numbers and prefix, the dots item included", () => {
      const container = new AdaptiveActionContainer();
      container.elementIdOwner = createOwner("c-");
      container.setItems([{ id: "a1" }, { id: "a2" }]);
      expect(container.dotsItem.renderedId).toBe("c-sv-action_0");
      expect(getIds(container)).toEqual(["c-sv-action_1", "c-sv-action_2"]);
      expect(container.getSurvey()).toBeFalsy();
    });

    test("Setting the owner assigns the ids at once: they do not depend on the render order", () => {
      const container = new ActionContainer();
      container.setItems([{ id: "a1" }, { id: "a2" }]);
      container.elementIdOwner = createOwner("c-");
      expect(container.actions[1].renderedId).toBe("c-sv-action_1");
      expect(container.actions[0].renderedId).toBe("c-sv-action_0");
    });

    test("Two owners used in turns give the same numbers and no equal ids", () => {
      const containers = ["a-", "b-"].map(prefix => {
        const container = new ActionContainer();
        container.elementIdOwner = createOwner(prefix);
        return container;
      });
      for (let i = 0; i < 3; i++) {
        containers.forEach(container => { void container.addAction({ id: "act" + i }).renderedId; });
      }
      expect(getIds(containers[0])).toEqual(["a-sv-action_0", "a-sv-action_1", "a-sv-action_2"]);
      expect(getIds(containers[1])).toEqual(["b-sv-action_0", "b-sv-action_1", "b-sv-action_2"]);
    });

    test("elementIdOwner wins over a locOwner that has a survey", () => {
      const survey = new SurveyModel(json);
      survey.elementIdPrefix = "s-";
      const container = new ActionContainer();
      container.elementIdOwner = createOwner("c-");
      container.locOwner = survey;
      container.setItems([{ id: "a1" }]);
      expect(container.actions[0].renderedId).toBe("c-sv-action_0");
      expect(container.actions[0].getSurvey()).toBe(survey);
      expect((<any>survey.idGenerator).counters["sv-action"]).toBe(undefined);
    });

    test("A locOwner can give the owner itself, and one with getSurvey() only still works", () => {
      const owner = createOwner("c-");
      const container = new ActionContainer();
      container.locOwner = <any>{ getElementIdOwner: () => owner, getLocale: () => "", getMarkdownHtml: () => undefined,
        getProcessedText: (text: string) => text, getRenderer: () => null, getRendererContext: (str: any) => str };
      container.setItems([{ id: "a1" }]);
      expect(container.actions[0].renderedId).toBe("c-sv-action_0");

      const survey = new SurveyModel(json);
      survey.elementIdPrefix = "s-";
      const action = new Action({ id: "a2" });
      action.owner = <any>{ getSurvey: () => survey, getLocale: () => "", getMarkdownHtml: () => undefined,
        getProcessedText: (text: string) => text, getRenderer: () => null, getRendererContext: (str: any) => str };
      expect(action.renderedId).toBe("s-sv-action_0");
    });

    test("A locOwner that has no survey yet does not give the actions their ids", () => {
      const question = new QuestionPanelDynamicModel("q");
      const container = new AdaptiveActionContainer();
      container.setItems([{ id: "a1" }]);
      container.locOwner = question;
      const survey = new SurveyModel({ pages: [{ name: "p1" }] });
      survey.elementIdPrefix = "s-";
      survey.pages[0].addElement(question);
      expect(getIds(container)).toEqual(["s-sv-action_0"]);
      expect(container.dotsItem.renderedId).toBe("s-sv-action_1");
    });

    test("A container without an owner uses the default generator", () => {
      const container = new ActionContainer();
      container.setItems([{ id: "a1" }]);
      const next = parseInt(Base.defaultIdGenerator.next("sv-action").split("_")[1]) + 1;
      expect(container.actions[0].renderedId).toBe("sv-action_" + next);
    });

    test("An owner that is set after the first read does not change the id: neither its number nor its prefix", () => {
      const container = new ActionContainer();
      container.setItems([{ id: "a1" }]);
      const id = container.actions[0].renderedId;
      const owner = createOwner("c-");
      container.elementIdOwner = owner;
      container.addAction({ id: "a2" });
      expect(container.actions[0].renderedId).toBe(id);
      expect(container.actions[1].renderedId).toBe("c-sv-action_0");

      const survey = new SurveyModel(json);
      survey.elementIdPrefix = "s-";
      const action = new Action({ id: "a3" });
      const actionId = action.renderedId;
      action.owner = survey;
      expect(action.renderedId).toBe(actionId);
    });

    test("An action keeps its id when it leaves its container", () => {
      const container = new ActionContainer();
      container.elementIdOwner = createOwner("c-");
      const action = container.addAction({ id: "a1" });
      expect(action.renderedId).toBe("c-sv-action_0");
      container.actions.splice(0, 1);
      expect(action.owner).toBe(null);
      expect(action.renderedId).toBe("c-sv-action_0");
    });
  });

  describe("Actions of questions take their ids from the survey", () => {
    // Builds the survey twice, as two requests to one server process do, with the shared generator moved in between.
    const checkIds = (question: any, getActions: (survey: SurveyModel) => Array<Action>, surveyJson?: any): Array<string> => {
      const getIds = (): Array<string> => {
        Base.defaultIdGenerator.next("sv-action");
        const survey = new SurveyModel(Object.assign({ elements: [question] }, surveyJson));
        survey.elementIdPrefix = "p-";
        return getActions(survey).map(a => a.renderedId);
      };
      const ids = getIds();
      expect(ids.length).toBeGreaterThan(0);
      ids.forEach(id => expect(id.startsWith("p-sv-action_")).toBe(true));
      expect(getIds()).toEqual(ids);
      return ids;
    };
    const tabsJson = { type: "paneldynamic", name: "q", displayMode: "tab", panelCount: 3, templateTabTitle: "T {panelIndex}",
      templateElements: [{ type: "text", name: "a" }] };

    test("Tabs of a dynamic panel", () => {
      const ids = checkIds(tabsJson, survey => (<QuestionPanelDynamicModel>survey.getQuestionByName("q")).tabbedMenu!.renderedActions);
      expect(ids.length).toBe(4);
      expect(new Set(ids).size).toBe(4);
    });

    test("Tabs of a dynamic panel keep their titles and css classes", () => {
      const survey = new SurveyModel({ elements: [Object.assign({}, tabsJson, { templateTabTitle: { default: "T {panelIndex}", de: "D {panelIndex}" } })] });
      const question = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
      const menu = question.tabbedMenu!;
      expect(menu.actions.map(a => a.locTitle.renderedHtml)).toEqual(["T 1", "T 2", "T 3"]);
      expect([menu.getRootCss(), menu.actions[1].getActionRootCss(), menu.actions[1].getActionBarItemCss()]).toEqual(
        ["sd-action-bar sd-action-bar--default-size", "sd-action-bar__item", "sd-action sd-action--neutral sd-action--tertiary sd-action--small"]);
      survey.locale = "de";
      expect(menu.actions.map(a => a.locTitle.renderedHtml)).toEqual(["D 1", "D 2", "D 3"]);
    });

    test("Tabs of a dynamic panel that creates its menu before it is added to a survey", () => {
      const actions: Array<(question: QuestionPanelDynamicModel) => void> = [
        question => { question.tabAlign = "left"; },
        question => { void question.cssClasses; },
        question => { question.locStrsChanged(); },
        question => { void question.tabbedMenu; }
      ];
      actions.forEach(action => {
        const survey = new SurveyModel({ pages: [{ name: "p1" }] });
        survey.elementIdPrefix = "p-";
        const question = new QuestionPanelDynamicModel("q");
        question.displayMode = "tab";
        question.panelCount = 2;
        action(question);
        survey.pages[0].addElement(question);
        expect(question.tabbedMenu!.renderedActions.map(a => a.renderedId)).toEqual(["p-sv-action_0", "p-sv-action_1", "p-sv-action_2"]);
      });
    });

    test("tabAlign that is set before the question is added to a survey", () => {
      const survey = new SurveyModel({ pages: [{ name: "p1" }] });
      const question = new QuestionPanelDynamicModel("q");
      question.displayMode = "tab";
      question.tabAlign = "left";
      question.panelCount = 2;
      survey.pages[0].addElement(question);
      // The classes of the menu are set when the classes of the question are requested, as a render does.
      expect(question.cssClasses.tabsRoot).toBe("sd-tabs-toolbar");
      expect(question.tabbedMenu!.containerCss).toBe("sd-tabs-toolbar sd-tabs-toolbar--left");
    });

    test("Remove button of a panel that is drawn outside of a toolbar", () => {
      checkIds({ type: "paneldynamic", name: "q", panelCount: 2, removePanelButtonLocation: "right", templateElements: [{ type: "text", name: "a" }] },
        survey => {
          const question = <QuestionPanelDynamicModel>survey.getQuestionByName("q");
          return question.panels.map(panel => question.getRemovePanelAction(panel));
        });
    });

    test("Character counter; a hidden one takes no number", () => {
      const getActions = (survey: SurveyModel): Array<Action> => (<any>survey.getQuestionByName("q")).inputActionsContainer.renderedActions;
      checkIds({ type: "text", name: "q", maxLength: 10 }, getActions);
      checkIds({ type: "comment", name: "q", maxLength: 10 }, getActions);
      const survey = new SurveyModel({ elements: [{ type: "text", name: "q" }] });
      expect(getActions(survey)).toEqual([]);
      expect((<any>survey.idGenerator).counters["sv-action"]).toBe(undefined);
    });

    test("Clear button of a signature pad", () => {
      checkIds({ type: "signaturepad", name: "q" }, survey => (<any>survey.getQuestionByName("q")).toolbar.actions);
    });

    test("The text of the clear button of a signature pad does not go through onTextMarkdown", () => {
      const survey = new SurveyModel({ elements: [{ type: "signaturepad", name: "q" }] });
      survey.onTextMarkdown.add((_, options) => { options.html = "<p>" + options.text + "</p>"; });
      expect((<any>survey.getQuestionByName("q")).toolbar.actions[0].title).toBe("Clear");
    });

    test("Remove button of a file", () => {
      checkIds({ type: "file", name: "q", defaultValue: [{ name: "a.txt", type: "text/plain", content: "data:text/plain;base64,YQ==" }] },
        survey => {
          const question = <QuestionFileModel>survey.getQuestionByName("q");
          return [question.getRemoveFileButton(question.value[0])];
        });
    });

    test("Breadcrumbs of the single input mode", () => {
      checkIds({ type: "paneldynamic", name: "q", panelCount: 1, templateElements: [
        { type: "matrixdynamic", name: "m", rowCount: 1, columns: [{ name: "c1", cellType: "text" }] }] },
      survey => {
        expect(survey.currentSingleQuestion.name).toBe("q");
        return (<any>survey.currentSingleQuestion).singleInputActions.actions;
      }, { questionsOnPageMode: "inputPerPage" });
    });

    test("Toolbar and link preview of a rich text question", () => {
      const ids = checkIds({ type: "richtext", name: "q" }, survey => {
        const editor = new RichTextEditorModel(<QuestionRichTextModel>survey.getQuestionByName("q"));
        return editor.toolbar.actions.concat(editor.linkPreview.actions);
      });
      expect(ids.length).toBe(12);
      expect(new Set(ids).size).toBe(12);
    });

    // React StrictMode creates the editor twice.
    test("A rich text editor takes no numbers until its buttons are drawn", () => {
      const survey = new SurveyModel({ elements: [{ type: "richtext", name: "q" }] });
      const question = <QuestionRichTextModel>survey.getQuestionByName("q");
      new RichTextEditorModel(question);
      expect(new RichTextEditorModel(question).toolbar.actions[0].renderedId).toBe("sv-action_0");
    });
  });

  describe("Detached objects (no survey)", () => {
    test("A standalone ItemValue keeps its value-based id and needs no survey", () => {
      const item = new ItemValue("red");
      expect(item.id).toBe("red");
      expect(typeof item.uniqueId).toBe("number");
    });

    test("A standalone Action generates a fallback id without throwing", () => {
      const a = new Action({ title: "Standalone" });
      expect(a.renderedId.startsWith("sv-action_")).toBe(true);
    });

    test("Base.getIdGeneratorBySurvey falls back to the shared generator when survey is null", () => {
      expect(Base.getIdGeneratorBySurvey(null)).toBe(Base.defaultIdGenerator);
      expect(Base.getIdGeneratorBySurvey(undefined)).toBe(Base.defaultIdGenerator);
      const fake: any = { idGenerator: {} };
      expect(Base.getIdGeneratorBySurvey(fake)).toBe(fake.idGenerator);
    });
  });

  describe("Robustness", () => {
    test("Prefixes that collide with Object.prototype keys do not corrupt id generation", () => {
      const gen = new SurveyIdGenerator();
      expect(gen.next("toString")).toBe("toString_0");
      expect(gen.next("toString")).toBe("toString_1");
      expect(gen.next("constructor")).toBe("constructor_0");
      expect(gen.next("__proto__")).toBe("__proto___0");
      expect(gen.next("hasOwnProperty")).toBe("hasOwnProperty_0");
    });
  });
});
