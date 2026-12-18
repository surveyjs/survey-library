import type { ActionContainer } from "../actions/container";
import type { Base } from "../base";
import type { LocalizableString } from "../localizablestring";
import type { SurveyModel } from "../survey";
import { getDeclaredProperty, getDefaultEditMode, RichTextEditMode } from "./edit-mode";
import { findUnsupported, UnsupportedRichText } from "./unsupported";
import { getDisallowedHtml, sanitizeHtml } from "./sanitizer";
import { setStringEditModeResolver } from "./survey-strings";
import { setRichTextStrings } from "./rich-text-strings";
import { RichTextEditorModel } from "./editor-model";

export type { RichTextEditMode } from "./edit-mode";

export interface IRichTextEditorOptions {
  mode: "inline" | "block";
  onInput?: () => void;
  // Fires when toolbarOpen changes. The string editor has no question, so the toolbar is on-selection.
  onState?: () => void;
}

export interface IRichTextEditorHandle {
  toolbar: ActionContainer;
  readonly toolbarOpen: boolean;
  detach(): void;
}

export class RichText {
  public static sanitizeHtml(html: string, options?: { inline?: boolean }): string {
    return sanitizeHtml(html, options);
  }
  public static getDisallowedHtml(html: string): string[] {
    return getDisallowedHtml(html);
  }
  public static findUnsupported(survey: SurveyModel): UnsupportedRichText[] {
    return findUnsupported(survey);
  }
  public static getEditMode(owner: Base, name: string, locStr: LocalizableString, defaultMode: RichTextEditMode): RichTextEditMode {
    return defaultMode;
  }
  public static getStringEditMode(stringOwner: Base, name: string, locStr: LocalizableString): RichTextEditMode {
    const declared = getDeclaredProperty(stringOwner, name);
    return RichText.getEditMode(declared.owner, declared.name, locStr, getDefaultEditMode(declared.owner, declared.name, locStr));
  }
  public static attachEditor(element: HTMLElement, options: IRichTextEditorOptions): IRichTextEditorHandle {
    const model = new RichTextEditorModel(undefined, {
      mode: options.mode,
      contentAgnostic: true,
      onInput: options.onInput
    });
    model.onState = options.onState;
    model.attach(element);
    model.syncSelection();
    return {
      toolbar: model.toolbar,
      get toolbarOpen(): boolean { return model.toolbarOpen; },
      detach: (): void => {
        model.onState = undefined;
        model.detach();
      }
    };
  }
}

setStringEditModeResolver((owner, name, locStr, defaultMode) => {
  return RichText.getEditMode(owner, name, locStr, defaultMode);
});

export { setRichTextStrings };
export type { UnsupportedRichText };
