import { QuestionRankingModel } from "../src/question_ranking";
import { SurveyModel } from "../src/survey";
import { Serializer } from "../src/jsonobject";
import { ItemValue } from "../src/itemvalue";
import { ListModel } from "../src/list";

import { describe, test, expect } from "vitest";

function createSurvey(questionJson: any = {}): { survey: SurveyModel, q: QuestionRankingModel } {
  const survey = new SurveyModel({
    elements: [{ type: "ranking", name: "q", choices: ["a", "b", "c", "d"], rankDropdownEnabled: true, ...questionJson }],
  });
  return { survey, q: <QuestionRankingModel>survey.getQuestionByName("q") };
}

function getListIds(q: QuestionRankingModel, item: ItemValue): Array<string> {
  const action = q.getRankDropdownAction(item);
  action.action(action, false);
  return (<ListModel>action.popupModel.contentComponentData.model).actions.map(listItem => listItem.id);
}

describe("question ranking: rank dropdown", () => {
  test("rankDropdownEnabled is serializable, false by default and adds a root class", () => {
    const prop = Serializer.findProperty("ranking", "rankDropdownEnabled");
    expect(prop.type).toBe("switch");
    expect(new QuestionRankingModel("q1").rankDropdownEnabled).toBe(false);

    const { q } = createSurvey();
    expect(q.toJSON().rankDropdownEnabled).toBe(true);
    expect(q.rootClass).toContain("sv-ranking--rank-dropdown");
    q.rankDropdownEnabled = false;
    expect(q.rootClass).not.toContain("sv-ranking--rank-dropdown");
  });

  test("unanswered question: the rank button shows a dash, the list has a rank per item", () => {
    const { q } = createSurvey();
    expect(q.getRankDropdownAction(q.rankingChoices[0]).title).toBe("\u2013");
    expect(getListIds(q, q.rankingChoices[0])).toEqual(["1", "2", "3", "4"]);
  });

  test("reordering during drag updates the rank button titles before the value is committed", () => {
    const { q } = createSurvey({ defaultValue: ["a", "b", "c", "d"] });
    const item = q.rankingChoices[0];
    const action = q.getRankDropdownAction(item);
    expect(action.title).toBe("1");

    q.dragDropRankingChoices.reorderRankedItem(q, 0, 2);
    expect(q.rankingChoices.map(choice => choice.value)).toEqual(["b", "c", "a", "d"]);
    expect(action.title).toBe("3");
    expect(q.getRankDropdownAction(q.rankingChoices[0]).title).toBe("1");
    expect(q.value).toEqual(["a", "b", "c", "d"]);
  });

  test("setItemRank moves the item to the selected position and commits the whole order", () => {
    const { q } = createSurvey();
    q.setItemRank(q.rankingChoices[3], "2");
    expect(q.value).toEqual(["a", "d", "b", "c"]);
    expect(q.getRankDropdownAction(q.rankingChoices[1]).title).toBe("2");

    q.setItemRank(q.rankingChoices[0], 4);
    expect(q.value).toEqual(["d", "b", "c", "a"]);
  });

  test("setItemRank on an unanswered question with the same position commits the current order", () => {
    const { q } = createSurvey();
    q.setItemRank(q.rankingChoices[0], "1");
    expect(q.value).toEqual(["a", "b", "c", "d"]);
  });

  test("setItemRank ignores invalid ranks and read-only mode", () => {
    const { q } = createSurvey({ defaultValue: ["a", "b", "c", "d"] });
    q.setItemRank(q.rankingChoices[0], "");
    q.setItemRank(q.rankingChoices[0], 5);
    expect(q.value).toEqual(["a", "b", "c", "d"]);

    q.readOnly = true;
    expect(q.isRankDropdownDisabled(q.rankingChoices[0])).toBe(true);
    q.setItemRank(q.rankingChoices[0], 2);
    expect(q.value).toEqual(["a", "b", "c", "d"]);
  });

  test("items stay in the tab order; the rank button does not", () => {
    const { q } = createSurvey();
    expect(q.getItemTabIndex(q.rankingChoices[0])).toBe(0);
    expect(q.getRankDropdownAction(q.rankingChoices[0]).disableTabStop).toBe(true);
  });

  test("Enter on an item opens its rank list; arrows still move the item", () => {
    const { q } = createSurvey({ defaultValue: ["a", "b", "c", "d"] });
    const item = q.rankingChoices[1];
    const action = q.getRankDropdownAction(item);
    let prevented = false;
    q.handleKeydown(<any>{ key: "Enter", target: document.createElement("div"), preventDefault: () => { prevented = true; } }, item);
    expect(prevented).toBe(true);
    expect(action.popupModel.isVisible).toBe(true);
    const list = action.popupModel.contentComponentData.model;
    expect(list.actions.map((a: any) => a.id)).toEqual(["1", "2", "3", "4"]);
    expect(list.selectedItem.id).toBe("2");
    expect(action.popupModel.focusFirstInputSelector).toBe(".sd-menu-item--selected");
    action.popupModel.hide();

    q.handleKeydown(<any>{ key: "ArrowDown", target: document.createElement("div"), preventDefault: () => {} }, q.rankingChoices[0]);
    expect(q.value).toEqual(["b", "a", "c", "d"]);
  });

  test("Enter does not open the rank list in read-only mode", () => {
    const { q } = createSurvey({ readOnly: true, defaultValue: ["a", "b", "c", "d"] });
    q.handleKeydown(<any>{ key: "Enter", target: document.createElement("div"), preventDefault: () => {} }, q.rankingChoices[0]);
    expect(q.getRankDropdownAction(q.rankingChoices[0]).popupModel.isVisible).toBe(false);
  });

  test("read-only and disabled are different states of the rank button", () => {
    const { q } = createSurvey({ choices: ["a", { value: "b", enableIf: "false" }, "c"], defaultValue: ["a", "b", "c"] });
    const readOnlyClass = "sv-ranking-item__rank-dropdown-control--readonly";
    const enabledAction = q.getRankDropdownAction(q.rankingChoices[0]);
    const disabledItemAction = q.getRankDropdownAction(q.rankingChoices[1]);
    expect(enabledAction.enabled).toBe(true);
    expect(enabledAction.getActionBarItemCss()).not.toContain(readOnlyClass);
    expect(disabledItemAction.enabled).toBe(false);
    expect(disabledItemAction.getActionBarItemCss()).not.toContain(readOnlyClass);

    q.readOnly = true;
    expect(enabledAction.enabled).toBe(false);
    expect(enabledAction.getActionBarItemCss()).toContain(readOnlyClass);
  });

  test("the rank button title follows rank changes of a question that was unanswered when the button was created", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "x" },
        { type: "ranking", name: "q", rankDropdownEnabled: true, choices: [{ value: "a", visibleIf: "{x} empty" }, "b", "c"] }
      ]
    });
    const q = <QuestionRankingModel>survey.getQuestionByName("q");
    const b = q.visibleChoices[1];
    const action = q.getRankDropdownAction(b);
    expect(action.title).toBe("\u2013");
    q.setItemRank(b, 2);
    expect(action.title).toBe("2");

    survey.setValue("x", "1");
    expect(q.rankingChoices.indexOf(b)).toBe(0);
    expect(action.title).toBe("1");
  });

  test("the rank button enabled state follows the item of a question that was read-only when the button was created", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "x" },
        { type: "ranking", name: "q", readOnly: true, rankDropdownEnabled: true, choices: ["a", { value: "b", enableIf: "{x} = 1" }] }
      ]
    });
    const q = <QuestionRankingModel>survey.getQuestionByName("q");
    const b = q.visibleChoices[1];
    const action = q.getRankDropdownAction(b);
    expect(action.enabled).toBe(false);

    q.readOnly = false;
    expect(action.enabled).toBe(false);
    expect(action.getActionBarItemCss()).not.toContain("sv-ranking-item__rank-dropdown-control--readonly");

    survey.setValue("x", 1);
    expect(b.isEnabled).toBe(true);
    expect(action.enabled).toBe(true);

    survey.setValue("x", 2);
    expect(action.enabled).toBe(false);
  });

  test("keyboard hints in rank dropdown mode", () => {
    const { survey, q } = createSurvey();
    survey.showKeyboardHints = true;
    const texts = () => q.getKeyboardHintModel().items.map(item => item.parts.map(part => part.text).join(" "));
    expect(texts()).toEqual(["Tab to next option", "\u2191\u2193 to move", "Enter to open"]);
    q.selectToRankEnabled = true;
    expect(texts()).toEqual(["Tab to next option", "\u2191\u2193 to move", "Enter to open", "Space to toggle"]);
  });

  test("selectToRank: only ranked items open the rank list", () => {
    const { q } = createSurvey({ selectToRankEnabled: true, defaultValue: ["c", "a"] });
    expect(q.rankingChoices.map(i => i.value)).toEqual(["c", "a"]);
    const isListOpened = (item: any) => q.getRankDropdownAction(item).popupModel.isVisible;
    q.openRankDropdown(q.unRankingChoices[0]);
    expect(isListOpened(q.unRankingChoices[0])).toBe(false);
    q.openRankDropdown(q.rankingChoices[0]);
    expect(isListOpened(q.rankingChoices[0])).toBe(true);
    q.getRankDropdownAction(q.rankingChoices[0]).popupModel.hide();
    expect(q.getItemTabIndex(q.unRankingChoices[0])).toBe(0);
    expect(getListIds(q, q.rankingChoices[0])).toEqual(["1", "2"]);

    q.setItemRank(q.rankingChoices[1], 1);
    expect(q.value).toEqual(["a", "c"]);
  });

  test("selectToRank: an item still rendered in the unranked area keeps the \"+\" instead of the dropdown", () => {
    const { q } = createSurvey({ selectToRankEnabled: true });
    const item = q.unRankingChoices[0];
    const emptyClass = q.cssClasses.itemIndexEmptyMode;
    q.value = [item.value];
    expect(q.rankingChoices.indexOf(item)).toBe(0);

    expect(q.isRankDropdownVisible(true)).toBe(false);
    expect(q.getNumberByIndex(0, true)).toBe("");
    expect(q.getItemIndexClasses(item, true)).toContain(emptyClass);
    expect(q.isRankDropdownVisible(false)).toBe(true);
    expect(q.isRankDropdownVisible()).toBe(true);
    expect(q.getItemIndexClasses(item)).not.toContain(emptyClass);
  });

  test("selectToRank without the rank dropdown: the index is empty in the unranked area and a number in the ranked one", () => {
    const { q } = createSurvey({ rankDropdownEnabled: false, selectToRankEnabled: true });
    const item = q.unRankingChoices[0];
    const emptyClass = q.cssClasses.itemIndexEmptyMode;
    q.value = [item.value];

    expect(q.isRankDropdownVisible(false)).toBe(false);
    expect(q.getNumberByIndex(0, true)).toBe("");
    expect(q.getItemIndexClasses(item, true)).toContain(emptyClass);
    expect(q.getNumberByIndex(0)).toBe("1");
    expect(q.getItemIndexClasses(item)).not.toContain(emptyClass);
  });

  test("selectToRank: an item still rendered in the ranked area keeps its dropdown and rank", () => {
    const { q } = createSurvey({ selectToRankEnabled: true, defaultValue: ["a", "b"] });
    const item = q.rankingChoices[1];
    const action = q.getRankDropdownAction(item);
    expect(action.title).toBe("2");

    q.value = ["a"];
    expect(q.unRankingChoices.indexOf(item)).toBeGreaterThan(-1);
    expect(action.title).toBe("2");

    q.value = [item.value, "a"];
    expect(action.title).toBe("1");

    q.value = [];
    expect(action.title).toBe("1");
  });

  test("aria-label contains the item text", () => {
    const { q } = createSurvey();
    expect(q.getRankDropdownAction(q.rankingChoices[1]).ariaLabel).toBe("Rank for b");
  });

  test("actions of removed choices are disposed, the others are kept", () => {
    const { q } = createSurvey();
    const keptAction = q.getRankDropdownAction(q.rankingChoices[0]);
    const removedAction = q.getRankDropdownAction(q.rankingChoices[3]);
    q.choices.splice(3, 1);
    expect(removedAction.isDisposed).toBe(true);
    expect(keptAction.isDisposed).toBe(false);
    expect(q.getRankDropdownAction(q.rankingChoices[0])).toBe(keptAction);
  });

  test("keydown from the dropdown does not reorder items", () => {
    const { q } = createSurvey({ defaultValue: ["a", "b", "c", "d"] });
    const select = document.createElement("select");
    const wrapper = document.createElement("div");
    wrapper.className = "sv-ranking-item__rank-dropdown";
    wrapper.appendChild(select);
    q.handleKeydown(<any>{ key: "ArrowDown", target: select, preventDefault: () => {} }, q.rankingChoices[0]);
    expect(q.value).toEqual(["a", "b", "c", "d"]);
  });

  test("selectToRank: a click on the dropdown of a ranked item does not unrank it", () => {
    const { q } = createSurvey({ selectToRankEnabled: true, defaultValue: ["c", "a"] });
    const select = document.createElement("select");
    const wrapper = document.createElement("div");
    wrapper.className = "sv-ranking-item__rank-dropdown";
    wrapper.appendChild(select);
    q.handlePointerUp(<any>{ target: select, preventDefault: () => {} }, q.rankingChoices[0], <any>undefined);
    expect(q.value).toEqual(["c", "a"]);

    // a click elsewhere on a ranked item still unranks it
    const text = document.createElement("span");
    q.handlePointerUp(<any>{ target: text, preventDefault: () => {} }, q.rankingChoices[0], <any>undefined);
    expect(q.value).toEqual(["a"]);
  });
});
