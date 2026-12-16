import { describe, test, expect, beforeAll, afterAll } from "vitest";
import { SurveyModel } from "../../src/survey";
import { surveyLocalization } from "../../src/surveyStrings";
import { QuestionFilterModel } from "../../src/question_filter";
import { FilterEditPresetDialog } from "../../src/filter/filter-preset-dialog";

// The Edit Preset dialog in the designer (Survey Creator, survey-creator#8254): the author edits an
// authored preset in New Preset's form, and Apply writes its expression and title into the preset
// itself - the JSON the author designs - whatever the respondent's permissions are.
const fields = [
  { name: "name" },
  { name: "country", fieldType: "dropdown", choices: [{ value: "de", text: "Germany" }, { value: "fr", text: "France" }] },
  { name: "age", fieldType: "text", inputType: "number" }
];
const presets = [
  { name: "adults", title: "Adults", expression: "{age} > 18" },
  { name: "germans", expression: "{country} = 'de'" },
  { name: "edges", expression: "{age} < 18 or {age} > 35" },
  { name: "fixed", expression: "{age} > 1", allowEdit: false, allowDelete: false }];
function designControl(over: any = {}): QuestionFilterModel {
  const survey = new SurveyModel();
  survey.setDesignMode(true);
  survey.fromJSON({ elements: [Object.assign({ type: "filter", name: "f1", fields: fields, presets: presets }, over)] });
  return <QuestionFilterModel>survey.getQuestionByName("f1");
}
function presetJSON(q: QuestionFilterModel, name: string): any {
  return q.toJSON().presets.filter((p: any): boolean => p.name === name)[0];
}
function picked(dialog: FilterEditPresetDialog): Array<string> {
  return dialog.form.getQuestionByName("presetFields").value || [];
}
function pick(dialog: FilterEditPresetDialog, keys: Array<string>): void {
  dialog.form.getQuestionByName("presetFields").value = keys;
}
function setTitle(dialog: FilterEditPresetDialog, title: string): void {
  dialog.form.setValue("presetTitle", title);
}
function setText(dialog: FilterEditPresetDialog, value: string): void {
  dialog.form.getQuestionByName("expression").value = value;
}

describe("The designer's Edit Preset dialog", () => {
  test("opens on any authored preset, editable, with no Delete and no AI", () => {
    const q = designControl();
    ["adults", "fixed"].forEach((name: string): void => {
      const dialog = q.createDesignPresetDialog(name);
      expect([dialog.title, dialog.preset.name, dialog.isReadOnly, dialog.form.mode, dialog.canDelete, dialog.aiPrompt], name)
        .toEqual(["Edit Filter Preset", name, false, "edit", false, undefined]);
      dialog.dispose();
    });
    expect(q.createDesignPresetDialog("adults").form.getValue("presetTitle"), "the preset's title").toBe("Adults");
    expect(q.createDesignPresetDialog("germans").form.getValue("presetTitle"), "no title: its name").toBe("germans");
  });
  test("no dialog for a name that is no preset", () => {
    const q = designControl();
    expect([q.createDesignPresetDialog("nosuchpreset"), q.createDesignPresetDialog("")]).toEqual([undefined, undefined]);
  });
  test("Apply writes the fields' conditions into the preset's expression", () => {
    const q = designControl();
    const dialog = q.createDesignPresetDialog("adults");
    expect(picked(dialog), "#1").toEqual(["age"]);
    dialog.editor.survey.getQuestionByName("f0_value").value = 21;
    expect(q.getPreset("adults").expression, "#2: nothing before Apply").toBe("{age} > 18");
    expect(dialog.apply(), "#3").toBe(true);
    expect(presetJSON(q, "adults"), "#4").toEqual({ name: "adults", title: "Adults", expression: "{age} > 21" });
    dialog.dispose();
  });
  test("a field added to the preset adds its condition", () => {
    const q = designControl();
    const dialog = q.createDesignPresetDialog("adults");
    pick(dialog, ["age", "country"]);
    dialog.editor.survey.getQuestionByName("f1_value").value = ["fr"];
    expect(dialog.apply(), "#1").toBe(true);
    expect(q.getPreset("adults").expression, "#2").toBe("{age} > 18 and {country} anyof ['fr']");
    dialog.dispose();
  });
  test("a preset with no title keeps none unless the author types one", () => {
    const q = designControl();
    let dialog = q.createDesignPresetDialog("germans");
    pick(dialog, ["country", "age"]);
    dialog.editor.survey.getQuestionByName("f1_value").value = 30;
    expect(dialog.apply(), "#1").toBe(true);
    dialog.dispose();
    expect(presetJSON(q, "germans"), "#2").toEqual({ name: "germans", expression: "{country} = 'de' and {age} = 30" });
    dialog = q.createDesignPresetDialog("germans");
    setTitle(dialog, "Germans");
    expect(dialog.apply(), "#3").toBe(true);
    dialog.dispose();
    expect(presetJSON(q, "germans").title, "#4").toBe("Germans");
  });
  test("a preset that does not decompose is edited as text", () => {
    const q = designControl();
    const dialog = q.createDesignPresetDialog("edges");
    expect(dialog.isTextMode, "#1").toBe(true);
    setText(dialog, "{age} < 10 or {age} > 60");
    expect(dialog.apply(), "#2").toBe(true);
    expect(q.getPreset("edges").expression, "#3").toBe("{age} < 10 or {age} > 60");
    dialog.dispose();
  });
  test("an untouched dialog writes nothing", () => {
    const q = designControl({ presets: [{ name: "spaced", expression: "{age}>18" }] });
    const dialog = q.createDesignPresetDialog("spaced");
    expect(dialog.apply(), "#1").toBe(true);
    expect(presetJSON(q, "spaced"), "#2").toEqual({ name: "spaced", expression: "{age}>18" });
    dialog.dispose();
  });
  test("an error keeps the dialog open and writes nothing", () => {
    const q = designControl();
    const dialog = q.createDesignPresetDialog("adults");
    const fieldsErrors = (): Array<string> => dialog.form.getPanelByName("contains").errors.map((e) => e.getText());
    pick(dialog, []);
    expect([dialog.apply(), fieldsErrors()], "#1: no field").toEqual([false, ["Select at least one field to filter by."]]);
    pick(dialog, ["age"]);
    expect([dialog.apply(), fieldsErrors()], "#2: a field with no value").toEqual([false, ["Select at least one value for each selected field."]]);
    dialog.editor.survey.getQuestionByName("f0_value").value = 21;
    setTitle(dialog, "");
    expect(dialog.apply(), "#3: no name").toBe(false);
    expect(presetJSON(q, "adults"), "#4").toEqual({ name: "adults", title: "Adults", expression: "{age} > 18" });
    dialog.dispose();
  });
  test("another preset's title is an error while the presets are hidden too", () => {
    const q = designControl({ showPresets: false });
    const dialog = q.createDesignPresetDialog("adults");
    setTitle(dialog, "germans");
    expect(dialog.apply(), "#1").toBe(false);
    expect(dialog.form.getQuestionByName("presetTitle").errors.map((e) => e.getText()), "#2").toEqual(["A preset with this name already exists."]);
    expect(q.getPreset("adults").title, "#3").toBe("Adults");
    dialog.dispose();
  });
  test("the runtime's Edit Preset still opens nothing in the designer", () => {
    const q = designControl();
    const dialog = q.createEditPresetDialog("adults");
    expect(dialog.preset, "#1").toBeUndefined();
    dialog.dispose();
  });
});

// What a host other than the control's own toolbars (Survey Creator) needs to show a preset dialog
// the way the control does: the caption of its main button and the classes of its popup.
describe("A preset dialog's popup", () => {
  beforeAll(() => { surveyLocalization.locales["presetdialogxx"] = { filterSaveAsSave: "Sichern" }; });
  afterAll(() => { delete surveyLocalization.locales["presetdialogxx"]; });
  test("the main button is Save, in the dialog's locale", () => {
    const q = designControl();
    const dialog = q.createDesignPresetDialog("adults");
    expect(dialog.applyText, "#1").toBe("Save");
    dialog.dispose();
    q.survey.locale = "presetdialogxx";
    const localized = q.createDesignPresetDialog("adults");
    expect(localized.applyText, "#2").toBe("Sichern");
    localized.dispose();
  });
  test("the popup's classes: the dialog's width, and the mobile frame on a phone", () => {
    const q = designControl();
    const dialog = q.createDesignPresetDialog("adults");
    expect(dialog.getPopupCss(false), "#1").toBe("sd-filter-modal sd-filter-preset-dialog");
    expect(dialog.getPopupCss(true), "#2").toBe("sd-filter-modal sd-filter-preset-dialog sd-filter-modal--mobile");
    dialog.dispose();
  });
});
