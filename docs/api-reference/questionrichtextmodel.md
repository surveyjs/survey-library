---
title: QuestionRichTextModel
product: Form Library
api-type: class
description: The Rich Text question lets respondents format their answers with bold, italics, links, and lists.
source: https://surveyjs.io/form-library/documentation/api-reference/questionrichtextmodel
---

# `QuestionRichTextModel`

The Rich Text question lets respondents format their answers with bold, italics, links, and lists. SurveyJS stores each answer as an HTML string in the survey data.

Rich Text questions work out of the box. To enable rich text formatting in supported titles, descriptions, and other UI text, call `setupRichContent()` before you create the survey:

```js
import { SurveyModel, setupRichContent } from "survey-core";

setupRichContent();

const survey = new SurveyModel({
  title: "<strong>Customer feedback</strong>",
  elements: [
    {
      type: "comment",
      name: "feedback",
      title: "What could we <strong>improve</strong>?",
      description: "Please include <em>one example</em>."
    }
  ]
});
```

## Inheritance

[`Base`](https://surveyjs.io/form-library/documentation/api-reference/base.md) &rarr; [`SurveyElementCore`](https://surveyjs.io/form-library/documentation/api-reference/surveyelementcore.md) &rarr; [`SurveyElement`](https://surveyjs.io/form-library/documentation/api-reference/surveyelement.md) &rarr; [`Question`](https://surveyjs.io/form-library/documentation/api-reference/question.md) &rarr; [`QuestionTextBase`](https://surveyjs.io/form-library/documentation/api-reference/questiontextbase.md) &rarr; [`QuestionCommentModel`](https://surveyjs.io/form-library/documentation/api-reference/questioncommentmodel.md) &rarr; `QuestionRichTextModel`

## Properties

### `toolbarVisibility`

**Type**: `"always" | "onFocus" | "onTextSelection" | "never"`

Specifies when the formatting toolbar appears while respondents edit a Rich Text answer.

Possible values:

- `"always"` (default) &mdash; Keeps the toolbar visible below the editing area.
- `"onFocus"` &mdash; Show a floating toolbar when the editor receives focus.
- `"onTextSelection"` &mdash; Shows a floating toolbar when respondents select text in the editor.
- `"never"` &mdash; Hides the toolbar. Respondents can use keyboard shortcuts for bold, italics, and underline.
