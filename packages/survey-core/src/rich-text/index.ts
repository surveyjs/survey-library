// Loaded with survey-core. Registers the "richtext" question and its renderer.
// Toolbar icons live in images-v2 and arrive with the v2 icon set.
// A localizable string renders as HTML when its serializer type is "html" or "inlinehtml".
// The UI packages look the editor up on this global.

import { RendererFactory } from "../rendererFactory";
import { RichTextEditorModel } from "./editor-model";
import { RichText } from "./api";
import "../question_richtext";

RendererFactory.Instance.registerRenderer("richtext", "default", "sv-rich-text", true);

const host = globalThis as any;
if (!host.SurveyRichText) host.SurveyRichText = {};
host.SurveyRichText.RichText = RichText;
host.SurveyRichText.RichTextEditorModel = RichTextEditorModel;

export { RichText } from "./api";
export { RichTextEditorModel } from "./editor-model";
export { QuestionRichTextModel } from "../question_richtext";
export type { RichTextToolbarVisibility } from "../question_richtext";
export { setRichTextStrings } from "./rich-text-strings";
export { setupRichContent } from "./setup-rich-content";
export type { RichTextEditMode } from "./edit-mode";
export type { IRichTextEditorHandle, IRichTextEditorOptions, UnsupportedRichText } from "./api";
