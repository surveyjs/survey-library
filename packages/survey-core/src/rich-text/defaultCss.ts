// Class names for the rich text question. The question keeps the comment theme
// classes (getCssType is "comment") and these names are added beside them.
// Wrappers read them from question.cssClasses. They are not part of core defaultCss.
export const richTextCss = {
  editor: "sd-rich-text",
  area: "sd-rich-text__area",
  display: "sd-rich-text__content",
  toolbar: "sd-rich-text__toolbar",
  footer: "sd-rich-text__footer",
  footerSpace: "sd-rich-text__footer-space",
  source: "sd-rich-text sd-rich-text--source",
  notice: "sd-rich-text__notice",
  editAnyway: "sd-rich-text__edit-anyway",
  toolbarNone: "sd-rich-text--toolbar-none",
  toolbarOnFocus: "sd-rich-text--toolbar-on-focus",
  toolbarOnSelection: "sd-rich-text--toolbar-on-selection",
  toolbarStatic: "sd-rich-text--toolbar-static",
  toolbarOpen: "sd-rich-text--toolbar-open",
  linkPreview: "sd-rich-text__link-preview",
  grip: "sd-rich-text__grip"
};

// The URL dialog is a survey rendered inside the editor. Creator styles target the
// usual survey classes, so this survey uses its own names. rich-text.scss draws them.
export const richTextLinkSurveyCss = {
  root: "sd-rich-text__link-survey",
  container: "sd-rich-text__link-container",
  header: "sd-rich-text__link-survey-title",
  body: "sd-rich-text__link-body",
  footer: "sd-rich-text__link-navigation",
  row: "sd-rich-text__link-row",
  pageRow: "sd-rich-text__link-page-row",
  page: {
    root: "sd-rich-text__link-page",
    emptyHeaderRoot: "sd-rich-text__link-page--empty-header",
    header: "sd-rich-text__link-page-header",
    title: "sd-rich-text__link-page-title",
    description: "sd-rich-text__link-page-description",
    content: "sd-rich-text__link-page-content"
  },
  question: {
    mainRoot: "sd-rich-text__link-question",
    rootSingleInput: "sd-rich-text__link-question",
    flowRoot: "sd-rich-text__link-question",
    questionContainer: "sd-rich-text__link-question-container",
    headerAndContentContainer: "sd-rich-text__link-question-header-content",
    header: "sd-rich-text__link-question-header",
    headerTop: "sd-rich-text__link-question-header--top",
    headerLeft: "sd-rich-text__link-question-header--left",
    headerBottom: "sd-rich-text__link-question-header--bottom",
    title: "sd-rich-text__link-question-title",
    titleLeftRoot: "sd-rich-text__link-question--left",
    titleTopRoot: "sd-rich-text__link-question--title-top",
    titleBottomRoot: "sd-rich-text__link-question--title-bottom",
    descriptionUnderInputRoot: "sd-rich-text__link-question--description-under-input",
    content: "sd-rich-text__link-question-content"
  },
  text: {
    root: "sd-rich-text__link-field",
    small: "",
    rootDisabled: "sd-rich-text__link-field--disabled",
    rootReadOnly: "sd-rich-text__link-field--readonly",
    rootPreview: "sd-rich-text__link-field--preview",
    control: "sd-rich-text__link-input",
    content: "sd-rich-text__link-question-content",
    onError: "sd-rich-text__link-field--error",
    isValueChanged: "sd-rich-text__link-input--value-changed",
    hasMask: "sd-rich-text__link-input--mask"
  }
};
