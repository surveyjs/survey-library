import { describe, test, expect } from "vitest";
import { createFilter } from "./filter-test-helpers";
import { QuestionFilterModel } from "../../src/question_filter";
import { FilterModal } from "../../src/filter/filter-modal";
import { FilterPresetDialog } from "../../src/filter/filter-preset-dialog";
import { Action } from "../../src/actions/action";
import { ActionContainer } from "../../src/actions/container";
import { settings } from "../../src/settings";

// The Filters dialog and a preset that does not decompose: while it applies as it is, its text shows
// under the presets - "<Preset> Expression" and Edit... - in place of the fields with several
// presets, over them with one.
const presets = [
  { name: "adults", title: "Adults", expression: "{age} > 18" },
  { name: "edges", title: "Edges", expression: "{age} < 18 or {age} > 35" }];
// The respondent may add, edit and delete presets here: the permissions are off by default.
const editable = { allowAddPresets: true, allowEditPresets: true, allowDeletePresets: true };
function control(over: any = {}): QuestionFilterModel {
  return createFilter(Object.assign({ presets: presets }, editable, over));
}
function chip(modal: FilterModal, name: string): Action {
  return <Action>modal.presetsToolbar.getActionById("sv-filter-modal-preset-" + name);
}
// What the editor's page shows: its elements that are visible, in order.
function shown(modal: FilterModal): Array<string> {
  return modal.editor.survey.pages[0].elements.filter((e: any): boolean => e.isVisible).map((e: any): string => e.name);
}
function block(modal: FilterModal): any {
  if (!modal.showExpression) return undefined;
  return { title: modal.expressionTitle, text: modal.presetExpression };
}
function editExpression(modal: FilterModal): Action {
  return <Action>modal.expressionToolbar.getActionById("sv-filter-modal-edit-expression");
}
function fieldQ(modal: FilterModal, name: string): any {
  return modal.editor.survey.getQuestionByName("f" + modal.editor.fieldNames.indexOf(name) + "_value");
}

describe("FilterModal: the text of a preset that does not decompose", () => {
  test("several presets: the text in place of the fields while the preset is on as it is", () => {
    const q = control();
    const modal = q.createFilterModal();
    expect([block(modal), shown(modal)], "#1").toEqual([undefined, ["f0", "f1", "f2"]]);
    chip(modal, "edges").action();
    expect([block(modal), shown(modal), modal.presetExpression], "#2")
      .toEqual([{ title: "Edges Expression", text: "{age} < 18 or {age} > 35" }, [], "{age} < 18 or {age} > 35"]);
    chip(modal, "adults").action();
    expect([block(modal), shown(modal), modal.presetExpression], "#3: a preset that decomposes shows in the fields")
      .toEqual([undefined, ["f0", "f1", "f2"], ""]);
    chip(modal, "edges").action();
    chip(modal, "edges").action();
    expect([block(modal), shown(modal)], "#4: turned off").toEqual([undefined, ["f0", "f1", "f2"]]);
    modal.dispose();
  });
  test("the control's own text has no preset to name: the block is titled \"Filter expression\"", () => {
    const q = control();
    q.applyFilter("{age} < 18 or {country} = 'de'");
    const modal = q.createFilterModal();
    expect(block(modal)).toEqual({ title: "Filter expression", text: "{age} < 18 or {country} = 'de'" });
    modal.dispose();
  });
  test("it opens with the control's preset, and Clear All takes it away", () => {
    const q = control();
    q.togglePreset("edges");
    const modal = q.createFilterModal();
    expect(block(modal).text, "#1").toBe("{age} < 18 or {age} > 35");
    modal.clearAll();
    expect([block(modal), shown(modal)], "#2").toEqual([undefined, ["f0", "f1", "f2"]]);
    modal.dispose();
  });
  test("the text is no edit: the preset stays on and applies as it is", () => {
    const q = control();
    const modal = q.createFilterModal();
    chip(modal, "edges").action();
    expect(modal.state, "#1").toEqual({ selectedPreset: "edges", conditions: undefined, searchString: "" });
    modal.apply();
    expect([q.selectedPreset, q.combinedExpression], "#2").toEqual(["edges", "{age} < 18 or {age} > 35"]);
    modal.dispose();
  });
  test("hidden presets: the default preset's text over the fields; the first edit starts from nothing and takes it away", () => {
    const q = control({ showPresets: false, defaultPreset: "edges" });
    const modal = q.createFilterModal();
    expect([block(modal), shown(modal), editExpression(modal).visible], "#1")
      .toEqual([{ title: "Edges Expression", text: "{age} < 18 or {age} > 35" }, ["f0", "f1", "f2"], false]);
    fieldQ(modal, "age").value = 30;
    expect([block(modal), shown(modal), modal.presetExpression], "#2").toEqual([undefined, ["f0", "f1", "f2"], ""]);
    expect(modal.state.conditions, "#3").toEqual([{ field: "age", operator: "equal", value: 30 }]);
    modal.dispose();
  });
  test("Edit... where the preset may be changed; the block hides while Search in Filters looks", () => {
    const q = control({ presets: presets.concat([{ name: "fixed", title: "Fixed", expression: "{age} < 1 or {age} > 99", allowEdit: false, allowDelete: false }]) });
    const modal = q.createFilterModal();
    chip(modal, "edges").action();
    const edit = editExpression(modal);
    expect([edit.title, edit.visible], "#1").toEqual(["Edit...", true]);
    modal.filterText = "age";
    expect([modal.showExpression, shown(modal)], "#2").toEqual([false, []]);
    modal.filterText = "";
    chip(modal, "fixed").action();
    expect([modal.showExpression, editExpression(modal).visible], "#3").toEqual([true, false]);
    modal.dispose();
  });
  test("no Edit... at the text of a preset that may be deleted but not changed", () => {
    const q = control({ allowEditPresets: false });
    const modal = q.createFilterModal();
    chip(modal, "edges").action();
    expect([q.canDeletePreset(q.getPresetByName("edges")), modal.showExpression, editExpression(modal).visible]).toEqual([true, true, false]);
    modal.dispose();
  });
  test("disposed with the text shown, the editor's survey goes with no error", () => {
    const q = control();
    q.togglePreset("edges");
    const modal = q.createFilterModal();
    const survey = modal.editor.survey;
    modal.dispose();
    expect(survey.isDisposed).toBe(true);
  });
});

describe("FilterToolbars: Add Preset over the text of a preset", () => {
  test("New Preset starts with the text", () => {
    const saved = settings.showDialog;
    const calls: Array<any> = [];
    settings.showDialog = (o: any): any => {
      const dialog: any = { options: o, footerToolbar: new ActionContainer(), model: { hide: () => o.onHide() } };
      dialog.cancel = (): void => { o.onCancel(); o.onHide(); };
      calls.push(dialog);
      return dialog;
    };
    try {
      const q = control();
      q.togglePreset("edges");
      q.showAllFilters();
      const modal: FilterModal = calls[0].options.data.holder.modal;
      (<Action>modal.presetsToolbar.getActionById("sv-filter-modal-add-preset")).action();
      const add: FilterPresetDialog = calls[1].options.data.holder.presetDialog;
      expect([add.isTextMode, add.form.getValue("expression")], "#1").toEqual([true, "{age} < 18 or {age} > 35"]);
      calls[1].cancel();
      calls[0].cancel();
    } finally {
      settings.showDialog = saved;
    }
  });
  test("Edit... opens the preset's editing over the Filters dialog", () => {
    const saved = settings.showDialog;
    const calls: Array<any> = [];
    settings.showDialog = (o: any): any => {
      const dialog: any = { options: o, footerToolbar: new ActionContainer(), model: { hide: () => o.onHide() } };
      dialog.cancel = (): void => { o.onCancel(); o.onHide(); };
      calls.push(dialog);
      return dialog;
    };
    try {
      const q = control();
      q.togglePreset("edges");
      q.showAllFilters();
      const modal: FilterModal = calls[0].options.data.holder.modal;
      editExpression(modal).action();
      const edit: any = calls[1].options.data.holder.presetDialog;
      expect([edit.preset.name, edit.isTextMode], "#1").toEqual(["edges", true]);
      calls[1].cancel();
      calls[0].cancel();
    } finally {
      settings.showDialog = saved;
    }
  });
});
