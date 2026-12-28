import { describe, test, expect } from "vitest";
import { createFilter, createSurvey, createBound } from "./filter-test-helpers";
import { SurveyModel } from "../../src/survey";
import { QuestionFilterModel } from "../../src/question_filter";
import { FilterConditionsEditor } from "../../src/filter/filter-conditions-editor";
import { getFilterFieldDefaultOperator } from "../../src/filter/filter-conditions";
import { Question } from "../../src/question";
import { PanelModel } from "../../src/panel";
import { settings } from "../../src/settings";

function createControl(over: any = {}): QuestionFilterModel {
  return <QuestionFilterModel>createSurvey(over).getQuestionByName("f1");
}
function operatorQ(editor: FilterConditionsEditor, index: number = 0): Question {
  return editor.survey.getQuestionByName("f" + index + "_operator");
}
function valueQ(editor: FilterConditionsEditor, index: number = 0): Question {
  return editor.survey.getQuestionByName("f" + index + "_value");
}

describe("FilterConditionsEditor: the editor survey", () => {
  test("one page, no navigation, no numbers, the control's locale; an untitled panel per field", () => {
    const survey = createSurvey();
    survey.locale = "de";
    const q = <QuestionFilterModel>survey.getQuestionByName("f1");
    const editor = q.createQuickFilterEditor("country");
    const s = editor.survey;
    expect(s.pages.length, "#1").toBe(1);
    expect(s.showNavigationButtons, "#2").toBe(false);
    expect(s.showQuestionNumbers, "#3").toBe("off");
    expect(s.locale, "#4").toBe("de");
    const panel = <PanelModel>s.getPanelByName("f0");
    expect(!!panel, "#5").toBe(true);
    expect(panel.hasTitle, "#6: the editor does not title its fields").toBe(false);
    expect(panel.elements.map((e) => e.name), "#7").toEqual(["f0_operator", "f0_value"]);
    expect(operatorQ(editor).getType(), "#8").toBe("dropdown");
    expect(editor.isRawExpression, "#9").toBe(false);
    editor.dispose();
    survey.locale = "";
  });
  test("an unknown field name gives no editor", () => {
    const q = createControl();
    expect(q.createQuickFilterEditor("unknown") === undefined, "#1").toBe(true);
    expect(q.createQuickFilterEditor("") === undefined, "#2").toBe(true);
  });
  test("a field hidden from the quick filters gives no quick filter editor", () => {
    const q = createFilter({ fields: [{ name: "name" }, { name: "country", showInQuickFilters: false }] });
    expect(q.createQuickFilterEditor("country") === undefined, "#1").toBe(true);
    const editor = q.createQuickFilterEditor("name");
    expect(!!editor, "#2: a shown field still gets one").toBe(true);
    editor.dispose();
  });
  test("the second field of a duplicate valueName gives no quick filter editor", () => {
    const q = createFilter({ fields: [{ name: "country" }, { name: "country2", valueName: "country" }] });
    expect(q.createQuickFilterEditor("country2") === undefined, "#1").toBe(true);
    const editor = q.createQuickFilterEditor("country");
    expect(!!editor, "#2: the first one does").toBe(true);
    editor.dispose();
  });
  test("operator titles are the English labels in the operators' order", () => {
    const q = createControl();
    const editor = q.createQuickFilterEditor("country");
    const choices = (<any>operatorQ(editor)).choices;
    expect(choices.map((c) => c.value), "#1").toEqual(q.getFieldOperators("country"));
    const titles: { [op: string]: string } = {};
    choices.forEach((c) => { titles[c.value] = c.text; });
    expect(titles["empty"], "#2").toBe("Empty");
    expect(titles["notempty"], "#3").toBe("Not empty");
    expect(titles["equal"], "#4").toBe("Equals");
    expect(titles["notequal"], "#5").toBe("Does not equal");
    expect(titles["anyof"], "#6").toBe("Any of");
    expect(titles["noneof"], "#7").toBe("None of");
    const ageEditor = q.createQuickFilterEditor("age");
    const ageTitles: { [op: string]: string } = {};
    (<any>operatorQ(ageEditor)).choices.forEach((c) => { ageTitles[c.value] = c.text; });
    expect(ageTitles["greater"], "#8").toBe("Greater than");
    expect(ageTitles["lessorequal"], "#9").toBe("Less than or equal to");
    editor.dispose();
    ageEditor.dispose();
  });
});

describe("FilterConditionsEditor: prefill", () => {
  test("from the active preset's conditions", () => {
    const q = createControl({ presets: [{ name: "adults", expression: "{age} > 18 and {country} = 'de'" }] });
    const age = q.createQuickFilterEditor("age");
    expect(operatorQ(age).value, "#1").toBe("greater");
    expect(valueQ(age).value, "#2").toBe(18);
    const country = q.createQuickFilterEditor("country");
    expect(operatorQ(country).value, "#3").toBe("equal");
    expect(valueQ(country).value, "#4").toBe("de");
    expect(valueQ(country).getType(), "#5").toBe("dropdown");
    expect(q.ownConditions, "#6: opening an editor is not an edit").toBe(undefined);
    age.dispose();
    country.dispose();
  });
  test("a field with no condition starts with its default operator and no value", () => {
    const q = createControl();
    const editor = q.createQuickFilterEditor("country");
    expect(operatorQ(editor).value, "#1").toBe(getFilterFieldDefaultOperator(q.getFieldByName("country")));
    expect(valueQ(editor).isEmpty(), "#2").toBe(true);
    editor.dispose();
  });
  test("a preset that does not decompose opens empty and reports isRawExpression", () => {
    const q = createControl({ presets: [{ name: "edges", expression: "{age} < 18 or {age} > 35" }], defaultPreset: "edges" });
    const editor = q.createQuickFilterEditor("age");
    expect(editor.isRawExpression, "#1").toBe(true);
    expect(operatorQ(editor).value, "#2").toBe(getFilterFieldDefaultOperator(q.getFieldByName("age")));
    expect(valueQ(editor).isEmpty(), "#3").toBe(true);
    expect(q.combinedExpression, "#4: nothing written").toBe("{age} < 18 or {age} > 35");
    editor.dispose();
  });
});

describe("FilterConditionsEditor: a quick filter writes on apply()", () => {
  test("nothing is written until apply(); apply() writes the field's condition", () => {
    const q = createFilter();
    const editor = q.createQuickFilterEditor("age");
    operatorQ(editor).value = "greater";
    valueQ(editor).value = 21;
    expect(q.combinedExpression, "#1: not applied yet").toBe("");
    editor.apply();
    expect(q.combinedExpression, "#2").toBe("{age} > 21");
    expect(q.getFieldCondition("age"), "#3").toEqual({ field: "age", operator: "greater", value: 21 });
    operatorQ(editor).value = "less";
    expect(valueQ(editor).value, "#4: same editor type - the value is kept").toBe(21);
    editor.apply();
    expect(q.combinedExpression, "#5").toBe("{age} < 21");
    editor.dispose();
  });
  test("anyof on a dropdown field edits with a checkbox; changing the editor type drops the value", () => {
    const q = createFilter();
    const editor = q.createQuickFilterEditor("country");
    operatorQ(editor).value = "equal";
    valueQ(editor).value = "de";
    editor.apply();
    expect(q.combinedExpression, "#1").toBe("{country} = 'de'");
    operatorQ(editor).value = "anyof";
    const value = valueQ(editor);
    expect(value.getType(), "#2").toBe("checkbox");
    expect((<any>value).visibleChoices.map((c) => c.value), "#3").toEqual(["de", "fr", "gb"]);
    expect(value.isEmpty(), "#4: dropdown -> checkbox does not keep the value").toBe(true);
    editor.apply();
    expect(q.getFieldCondition("country"), "#5: the condition is cleared with it").toBe(undefined);
    expect(q.combinedExpression, "#6").toBe("");
    value.value = ["fr"];
    editor.apply();
    expect(q.combinedExpression, "#7").toBe("{country} anyof ['fr']");
    editor.dispose();
  });
  test("empty hides the value question and sets the condition", () => {
    const q = createFilter();
    const editor = q.createQuickFilterEditor("country");
    operatorQ(editor).value = "empty";
    expect(valueQ(editor).isVisible, "#1").toBe(false);
    editor.apply();
    expect(q.getFieldCondition("country"), "#2").toEqual({ field: "country", operator: "empty", value: undefined });
    expect(q.combinedExpression, "#3").toBe("{country} empty");
    operatorQ(editor).value = "notempty";
    editor.apply();
    expect(q.combinedExpression, "#4").toBe("{country} notempty");
    operatorQ(editor).value = "equal";
    expect(valueQ(editor).isVisible, "#5").toBe(true);
    editor.apply();
    expect(q.getFieldCondition("country"), "#6: equal with no value is no condition").toBe(undefined);
    editor.dispose();
  });
  test("clearing the value removes the condition", () => {
    const q = createControl({ presets: [{ name: "adults", expression: "{age} > 18 and {country} = 'de'" }] });
    const editor = q.createQuickFilterEditor("country");
    valueQ(editor).clearValue();
    editor.apply();
    expect(q.getFieldCondition("country"), "#1").toBe(undefined);
    expect(q.combinedExpression, "#2: the preset's other condition stays").toBe("{age} > 18");
    editor.dispose();
  });
  test("a change that leaves no condition where there was none writes nothing", () => {
    const q = createControl();
    const editor = q.createQuickFilterEditor("country");
    operatorQ(editor).value = "notequal";
    editor.apply();
    expect(q.ownConditions, "#1").toBe(undefined);
    expect(q.combinedExpression, "#2").toBe("{age} > 18");
    expect(q.selectedPreset, "#3: the preset is still on").toBe("adults");
    editor.dispose();
  });
  test("an untouched editor's apply() writes nothing", () => {
    const q = createControl();
    const editor = q.createQuickFilterEditor("age");
    editor.apply();
    expect(q.ownConditions, "#1").toBe(undefined);
    expect(q.selectedPreset, "#2").toBe("adults");
    editor.dispose();
  });
  test("a bound control's field is edited the same way", () => {
    const survey = createBound();
    const q = <QuestionFilterModel>survey.getQuestionByName("f1");
    const editor = q.createQuickFilterEditor("country");
    operatorQ(editor).value = "equal";
    valueQ(editor).value = "fr";
    editor.apply();
    expect(q.combinedExpression, "#1").toBe("{country} = 'fr'");
    expect((<any>survey.getQuestionByName("m")).visibleRows.length, "#2").toBe(1);
    editor.dispose();
  });
  test("multi-value values are written in the field's choice order, unknown values after them", () => {
    const q = createFilter();
    const editor = q.createQuickFilterEditor("country");
    operatorQ(editor).value = "anyof";
    valueQ(editor).value = ["gb", "de"];
    editor.apply();
    expect(q.getFieldCondition("country"), "#1").toEqual({ field: "country", operator: "anyof", value: ["de", "gb"] });
    valueQ(editor).value = ["xx", "gb", "yy", "de"];
    editor.apply();
    expect(q.getFieldCondition("country").value, "#2").toEqual(["de", "gb", "xx", "yy"]);
    editor.dispose();
  });
});

describe("FilterConditionsEditor: a field with one allowed operator", () => {
  const countryOnlyAnyOf = (): any => ({ name: "country", fieldType: "dropdown", choices: ["de", "fr", "gb"], operators: ["anyof"] });
  test("a quick filter: no operator dropdown, the checkboxes alone; the first checked one writes anyof", () => {
    const q = createFilter({ presets: [], fields: [countryOnlyAnyOf(), { name: "age", fieldType: "text", inputType: "number" }] });
    const editor = q.createQuickFilterEditor("country");
    expect(operatorQ(editor).isVisible, "#1").toBe(false);
    expect(operatorQ(editor).value, "#2").toBe("anyof");
    expect(valueQ(editor).getType(), "#3").toBe("checkbox");
    expect(q.combinedExpression, "#4: nothing checked, no filter yet").toBe("");
    valueQ(editor).value = ["fr"];
    editor.apply();
    expect(q.combinedExpression, "#5").toBe("{country} anyof ['fr']");
    editor.dispose();
  });
  test("the Filters dialog hides it the same way and keeps it for a field with several operators", () => {
    const q = createFilter({ presets: [], fields: [countryOnlyAnyOf(), { name: "age", fieldType: "text", inputType: "number" }] });
    const editor = q.createAllFiltersEditor();
    expect(operatorQ(editor, 0).isVisible, "#1").toBe(false);
    expect(operatorQ(editor, 1).isVisible, "#2").toBe(true);
    editor.dispose();
  });
});

describe("FilterConditionsEditor: read-only", () => {
  test("design mode: the editor is display-only and writes nothing", () => {
    const survey = new SurveyModel();
    survey.setDesignMode(true);
    survey.fromJSON({ elements: [{ type: "filter", name: "f1", fields: [{ name: "age", fieldType: "text", inputType: "number" }] }] });
    const q = <QuestionFilterModel>survey.getQuestionByName("f1");
    const editor = q.createQuickFilterEditor("age");
    expect(editor.survey.mode, "#1").toBe("display");
    operatorQ(editor).value = "greater";
    valueQ(editor).value = 21;
    expect(q.ownConditions, "#2").toBe(undefined);
    editor.dispose();
  });
});

describe("FilterConditionsEditor: dispose", () => {
  test("dispose() disposes the editor survey and stops writing", () => {
    const q = createFilter();
    const editor = q.createQuickFilterEditor("age");
    const s = editor.survey;
    const operator = operatorQ(editor);
    const value = valueQ(editor);
    editor.dispose();
    expect(s.isDisposed, "#1").toBe(true);
    expect(editor.isDisposed, "#2").toBe(true);
    operator.value = "greater";
    value.value = 21;
    editor.apply();
    expect(q.ownConditions, "#3: a disposed editor writes nothing").toBe(undefined);
    expect(q.combinedExpression, "#4").toBe("");
    editor.dispose();
  });
});
describe("FilterConditionsEditor: rendering the rebuilt value question", () => {
  test("an operator change swaps the value row at once, even with animations on", () => {
    settings.animationEnabled = true;
    try {
      const q = createControl();
      const editor = q.createQuickFilterEditor("age");
      const panel = <PanelModel>editor.survey.getPanelByName("f0");
      panel.enableOnElementRerenderedEvent();
      expect(panel.animationAllowed, "#1: animations do run in the editor").toBe(true);
      operatorQ(editor).value = "less";
      const elements = panel.visibleRows.map(row => row.elements.map(el => el.name).join(","));
      expect(elements, "#2: the old value row is gone, the new one is in").toEqual(["f0_operator", "f0_value"]);
      expect(panel.visibleRows[1].elements[0], "#3: and it is the live question").toBe(valueQ(editor));
      editor.dispose();
    } finally {
      settings.animationEnabled = false;
    }
  });
});
describe("FilterConditionsEditor: the editor survey inside another survey", () => {
  test("renders compact: no frames of its own", () => {
    const editor = createControl().createQuickFilterEditor("age");
    expect(editor.survey.isCompact, "#1").toBe(true);
    editor.dispose();
  });
  test("its popups measure the window, not the host survey's root: a survey is often shorter than the screen", () => {
    const q = createControl();
    (<any>q.survey).rootElement = document.createElement("div");
    const editor = q.createQuickFilterEditor("country");
    const popup = (<any>valueQ(editor)).dropdownListModel.popupModel;
    popup.isVisible = true;
    const area = !!popup.getAreaCallback ? popup.getAreaCallback(document.createElement("div")) : undefined;
    expect(area, "#1").toBe(undefined);
    editor.dispose();
  });
});

// What a screen reader reads: the editor's own questions are named by index (f0_operator), and their
// names must never get to it.
describe("FilterConditionsEditor: accessible names", () => {
  const accessibleFields = [
    { name: "age", title: "Age", fieldType: "text", inputType: "number" },
    { name: "city", fieldType: "text" },
    { name: "note", title: "Note" },
    { name: "country", title: "Country", fieldType: "dropdown", choices: ["de", "fr"] },
    { name: "active", title: "Active", fieldType: "boolean" }
  ];
  const titles = ["Age", "city", "Note", "Country", "Active"];
  function createAccessibleControl(): QuestionFilterModel {
    const survey = new SurveyModel({ elements: [{ type: "filter", name: "f1", fields: accessibleFields }] });
    return <QuestionFilterModel>survey.getQuestionByName("f1");
  }
  const label = (editor: FilterConditionsEditor, name: string): string => (<any>editor.survey.getQuestionByName(name)).a11y_input_ariaLabel;

  test("the operator list, the value and their group are named by the field, issue #12678", () => {
    const survey = new SurveyModel({ elements: [
      { type: "filter", name: "filter", targetQuestion: "orders" },
      { type: "matrixdynamic", name: "orders", title: "Orders", columns: [{ name: "age", title: "Age", cellType: "text", inputType: "number" }] }
    ] });
    const popup = (<QuestionFilterModel>survey.getQuestionByName("filter")).createFieldPopup("age", () => { });
    const panel = popup.editor.survey.getPanelByName("f0");
    expect([panel.ariaRole, panel.ariaLabel, panel.ariaLabelledBy], "#1").toEqual(["group", "Age", null]);
    expect(panel.hasTitle, "#2: the chip already names the field, no title is shown").toBe(false);
    expect(label(popup.editor, "f0_operator"), "#3").toBe("Condition for Age");
    expect((<any>popup.editor.survey.getQuestionByName("f0_operator")).dropdownListModel.ariaInputLabel ||
      (<any>popup.editor.survey.getQuestionByName("f0_operator")).dropdownListModel.ariaQuestionLabel, "#4: rendered").toBe("Condition for Age");
    expect(label(popup.editor, "f0_value"), "#5").toBe("Age");
    popup.dispose();
  });
  test("every kind of field, in both forms of the editor, before and after the operator changes", () => {
    const q = createAccessibleControl();
    [false, true].forEach((useFieldKinds: boolean): void => {
      const editor = new FilterConditionsEditor(q, accessibleFields.map((f: any): string => f.name),
        { useFieldKinds: useFieldKinds, showFieldTitles: useFieldKinds });
      titles.forEach((title: string, i: number): void => {
        const info = title + ", useFieldKinds: " + useFieldKinds;
        const panel = editor.survey.getPanelByName("f" + i);
        expect([panel.title, panel.hasTitle], info).toEqual([title, useFieldKinds]);
        expect(label(editor, "f" + i + "_value"), info).toBe(title);
        const operator = editor.survey.getQuestionByName("f" + i + "_operator");
        if (!operator) return;
        expect(label(editor, operator.name), info).toBe("Condition for " + title);
        operator.value = operator.value === "notequal" ? "equal" : "notequal";
        expect(label(editor, "f" + i + "_value"), info + ": a rebuilt value").toBe(title);
      });
      editor.dispose();
    });
  });
  test("a search box stays above the fields when their titles are not shown", () => {
    const editor = new FilterConditionsEditor(createAccessibleControl(), ["age", "city"], { showSearch: true });
    expect(editor.survey.pages[0].elements.map((el: any): string => el.name)).toEqual(["search", "f0", "f1"]);
    editor.dispose();
  });
});
