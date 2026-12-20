import { QuestionRankingModel } from "../src/question_ranking";
import { SurveyModel } from "../src/survey";
import { Serializer } from "../src/jsonobject";

import { describe, test, expect } from "vitest";

function createSurvey(questionJson: any = {}): { survey: SurveyModel, q: QuestionRankingModel } {
  const survey = new SurveyModel({
    elements: [{ type: "ranking", name: "q", choices: ["a", "b", "c", "d"], rankDropdownEnabled: true, ...questionJson }],
  });
  return { survey, q: <QuestionRankingModel>survey.getQuestionByName("q") };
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

  test("empty value: placeholder option and empty dropdown value", () => {
    const { q } = createSurvey();
    expect(q.getRankDropdownOptions().map(o => o.value)).toEqual(["", "1", "2", "3", "4"]);
    expect(q.getRankDropdownOptions()[0].text).toBe("\u2013");
    expect(q.getRankDropdownValue(q.rankingChoices[0])).toBe("");
  });

  test("setItemRank moves the item to the selected position and commits the whole order", () => {
    const { q } = createSurvey();
    q.setItemRank(q.rankingChoices[3], "2");
    expect(q.value).toEqual(["a", "d", "b", "c"]);
    expect(q.getRankDropdownOptions().map(o => o.value)).toEqual(["1", "2", "3", "4"]);
    expect(q.getRankDropdownValue(q.rankingChoices[1])).toBe("2");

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

  test("items with a visible dropdown leave the tab order", () => {
    const { q } = createSurvey();
    expect(q.getItemTabIndex(q.rankingChoices[0])).toBeUndefined();
    q.rankDropdownEnabled = false;
    expect(q.getItemTabIndex(q.rankingChoices[0])).toBe(0);
  });

  test("selectToRank: dropdown only for ranked items", () => {
    const { q } = createSurvey({ selectToRankEnabled: true, defaultValue: ["c", "a"] });
    expect(q.rankingChoices.map(i => i.value)).toEqual(["c", "a"]);
    expect(q.isRankDropdownVisible(q.rankingChoices[0])).toBe(true);
    expect(q.isRankDropdownVisible(q.unRankingChoices[0])).toBe(false);
    expect(q.getItemTabIndex(q.unRankingChoices[0])).toBe(0);
    expect(q.getRankDropdownOptions().map(o => o.value)).toEqual(["1", "2"]);

    q.setItemRank(q.rankingChoices[1], 1);
    expect(q.value).toEqual(["a", "c"]);
  });

  test("aria-label contains the item text", () => {
    const { q } = createSurvey();
    expect(q.getRankDropdownAriaLabel(q.rankingChoices[1])).toBe("Rank for b");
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
