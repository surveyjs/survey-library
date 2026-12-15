// Loaded with survey-core. Registers the "richtext" question, its renderer and the toolbar icons.
// It does not attach event handlers. Survey strings change only when a customer adds renderStringHandler.
// The UI packages look the editor up on this global.

import { RendererFactory } from "../rendererFactory";
import { SvgRegistry } from "../svgbundle";
import { richTextIcons } from "./icons";
import { RichTextEditorModel } from "./editor-model";
import { RichText } from "./api";
import "../question_richtext";

RendererFactory.Instance.registerRenderer("richtext", "default", "sv-rich-text", true);
SvgRegistry.registerIcons(richTextIcons);

const host = globalThis as any;
if (!host.SurveyRichText) host.SurveyRichText = {};
host.SurveyRichText.RichText = RichText;
host.SurveyRichText.RichTextEditorModel = RichTextEditorModel;

export { RichText } from "./api";
export { RichTextEditorModel } from "./editor-model";
export { QuestionRichTextModel } from "../question_richtext";
export type { RichTextToolbarVisibility } from "../question_richtext";
export { setRichTextStrings } from "./rich-text-strings";
export type { RichTextEditMode } from "./edit-mode";
export type { IRichTextEditorHandle, IRichTextEditorOptions, UnsupportedRichText } from "./api";
