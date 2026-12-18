---
title: Create a Multi-Page Survey | SurveyJS Form Libraries
description: SurveyJS Form Library lets you add multiple pages to your survey. Learn how to control page visibility and navigation, and configure the introductory and thank you pages.
---
# Create a Multi-Page Survey

This step-by-step tutorial will help you create a multi-page survey with SurveyJS Form Library. You'll show or hide pages based on respondents' answers, configure page navigation, and add a start page, a preview page, and a completion message. Then you'll render the survey.

The live example below shows the finished survey:

<details>
  <summary>View Live Example</summary>

<iframe src="/proxy/github/code-examples/multi-page-survey/html-css-js/index.html"
    style="width:100%; border:0; border-radius: 4px; overflow:hidden;"
></iframe>

</details>

[View Full Code on GitHub](https://github.com/surveyjs/code-examples/tree/main/multi-page-survey (linkStyle))

## Add Multiple Pages to a Survey

A page is a container for other survey elements ([panels and questions](https://surveyjs.io/Documentation/Library?id=design-survey-create-a-simple-survey#survey-structure)). Pages cannot be nested into each other. Every survey should have at least one visible page.

To configure pages, define the [`pages`](https://surveyjs.io/Documentation/Library?id=surveymodel#pages) array in the [survey model](https://surveyjs.io/Documentation/Library?id=design-survey-create-a-simple-survey#create-a-survey-model). Each object in this array configures a single [Page](https://surveyjs.io/Documentation/Library?id=pagemodel). Within the object, specify the [`elements`](https://surveyjs.io/Documentation/Library?id=pagemodel#elements) array to configure the page's questions and panels.

The following model defines a four-page survey that contains the [Radio Button Group](https://surveyjs.io/Documentation/Library?id=questionradiogroupmodel), [Long Text](https://surveyjs.io/Documentation/Library?id=questioncommentmodel), and [Rating Scale](https://surveyjs.io/Documentation/Library?id=questionratingmodel) question types. The pages are shown in order. The next step is to implement logic that hides specific pages based on the `"satisfaction-score"` question value.

```js
const surveyJson = {
  pages: [{
    elements: [{
      name: "satisfaction-score",
      title: "How would you describe your experience with our product?",
      type: "radiogroup",
      choices: [
        { value: 5, text: "Fully satisfying" },
        { value: 4, text: "Generally satisfying" },
        { value: 3, text: "Neutral" },
        { value: 2, text: "Rather unsatisfying" },
        { value: 1, text: "Not satisfying at all" }
      ],
      isRequired: true
    }]
  }, {
    elements: [{
      name: "what-would-make-you-more-satisfied",
      title: "What can we do to make your experience more satisfying?",
      type: "comment",
    }, {
      name: "nps-score",
      title: "On a scale of zero to ten, how likely are you to recommend our product to a friend or colleague?",
      type: "rating",
      rateMin: 0,
      rateMax: 10
    }],
  }, {
    elements: [{
      name: "how-can-we-improve",
      title: "In your opinion, how could we improve our product?",
      type: "comment"
    }],
  }, {
    elements: [{
      name: "disappointing-experience",
      title: "Please let us know why you had such a disappointing experience with our product",
      type: "comment"
    }],
  }]
};
```

## Configure Page Visibility

You can use the following properties to control page visibility:

- [`visible`](https://surveyjs.io/Documentation/Library?id=pagemodel#visible)     
A Boolean value that specifies whether the page is visible.

- [`visibleIf`](https://surveyjs.io/Documentation/Library?id=pagemodel#visibleIf)     
A [Boolean expression](https://surveyjs.io/Documentation/Library?id=design-survey-conditional-display#boolean-expressions) used to calculate the `visible` property value. If the expression evaluates to `true`, the page is visible; if it evaluates to `false`, the page is hidden. The expression is evaluated for the first time when the survey begins, and then re-evaluated again each time any of the question values change.

The `visible` and `visibleIf` properties are supported by pages, but you can also set these properties for nested panels and questions. If a page is hidden or all panels and questions on it are hidden, the survey skips this page automatically.

In the following code, the `visibleIf` property is set to a Boolean expression that specifies the visibility of pages and questions based on the `"satisfaction-score"` question value:

```js
const surveyJson = {
  pages: [{
    elements: [{
      name: "satisfaction-score",
      type: "radiogroup",
      // ...
    }]
  }, {
    elements: [{
      name: "what-would-make-you-more-satisfied",
      type: "comment",
      // ...
      visibleIf: "{satisfaction-score} = 4"
    }, {
      name: "nps-score",
      type: "rating",
      // ...
    }],
    visibleIf: "{satisfaction-score} >= 4"
  }, {
    elements: [{
      name: "how-can-we-improve",
      type: "comment",
      // ...
    }],
    visibleIf: "{satisfaction-score} = 3"
  }, {
    elements: [{
      name: "disappointing-experience",
      type: "comment",
      // ...
    }],
    visibleIf: "{satisfaction-score} =< 2"
  }],
};
```

If you need to access an array of visible pages, use the [SurveyModel](https://surveyjs.io/Documentation/Library?id=surveymodel)'s [`visiblePages`](https://surveyjs.io/Documentation/Library?id=surveymodel#visiblePages) property. If you only need the number of visible pages, use the [`visiblePageCount`](https://surveyjs.io/Documentation/Library?id=surveymodel#visiblePageCount) property. Both properties update dynamically as the respondent progresses in the survey.

<details>
  <summary>View Full Survey Model</summary>

```js
const surveyJson = {
  pages: [{
    elements: [{
      name: "satisfaction-score",
      title: "How would you describe your experience with our product?",
      type: "radiogroup",
      choices: [
        { value: 5, text: "Fully satisfying" },
        { value: 4, text: "Generally satisfying" },
        { value: 3, text: "Neutral" },
        { value: 2, text: "Rather unsatisfying" },
        { value: 1, text: "Not satisfying at all" }
      ],
      isRequired: true
    }]
  }, {
    elements: [{
      name: "what-would-make-you-more-satisfied",
      title: "What can we do to make your experience more satisfying?",
      type: "comment",
      visibleIf: "{satisfaction-score} = 4"
    }, {
      name: "nps-score",
      title: "On a scale of zero to ten, how likely are you to recommend our product to a friend or colleague?",
      type: "rating",
      rateMin: 0,
      rateMax: 10
    }],
    visibleIf: "{satisfaction-score} >= 4"
  }, {
    elements: [{
      name: "how-can-we-improve",
      title: "In your opinion, how could we improve our product?",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} = 3"
  }, {
    elements: [{
      name: "disappointing-experience",
      title: "Please let us know why you had such a disappointing experience with our product",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} =< 2"
  }]
};
```
</details>

## Configure Page Navigation

### Navigation Buttons

Respondents click the Next and Previous buttons to move between pages and the Complete button to submit the survey. Use the [`pageNextText`](/form-library/documentation/api-reference/survey-data-model#pageNextText), [`pagePrevText`](/form-library/documentation/api-reference/survey-data-model#pagePrevText), and [`completeText`](/form-library/documentation/api-reference/survey-data-model#completeText) properties to change the button captions.

```js
const surveyJson = {
  pageNextText: "Forward",
  pagePrevText: "Back",
  completeText: "Submit"
};
```

If you want to hide all navigation buttons, disable the [`showNavigationButtons`](/form-library/documentation/api-reference/survey-data-model#showNavigationButtons) property. You can then implement custom navigation using the methods described in [Switch Between Pages in Code](#switch-between-pages-in-code).

You can also set [`autoAdvanceEnabled`](/form-library/documentation/api-reference/survey-data-model#autoAdvanceEnabled) to `true` to advance respondents after they answer the questions on a page and their answers pass validation. [`autoAdvanceAllowComplete`](/form-library/documentation/api-reference/survey-data-model#autoAdvanceAllowComplete) controls whether the survey can complete automatically after the last page.

```js
const surveyJson = {
  showNavigationButtons: false,
  autoAdvanceEnabled: true,
  autoAdvanceAllowComplete: true
};
```

If you only want to hide the Previous button, set [`showPrevButton`](/form-library/documentation/api-reference/survey-data-model#showPrevButton) to `false`. Respondents can still edit earlier answers from the [preview page](#preview-page) when it is enabled.

```js
const surveyJson = {
  showPrevButton: false
};
```

The tutorial survey uses `pageNextText` and `completeText` to rename the buttons and `showPrevButton` to hide Previous.

<details>
  <summary>View Full Survey Model</summary>

```js
const surveyJson = {
  pages: [{
    elements: [{
      name: "satisfaction-score",
      title: "How would you describe your experience with our product?",
      type: "radiogroup",
      choices: [
        { value: 5, text: "Fully satisfying" },
        { value: 4, text: "Generally satisfying" },
        { value: 3, text: "Rather unsatisfying" },
        { value: 2, text: "Not satisfying at all" }
      ],
      isRequired: true
    }]
  }, {
    elements: [{
      name: "what-would-make-you-more-satisfied",
      title: "What can we do to make your experience more satisfying?",
      type: "comment",
      visibleIf: "{satisfaction-score} = 4"
    }, {
      name: "nps-score",
      title: "On a scale of zero to ten, how likely are you to recommend us to a friend or colleague?",
      type: "rating",
      rateMin: 0,
      rateMax: 10
    }],
    visibleIf: "{satisfaction-score} >= 4"
  }, {
    elements: [{
      name: "how-can-we-improve",
      title: "How can we improve your experience with our product?",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} = 3"
  }, {
    elements: [{
      name: "disappointing-experience",
      title: "Please let us know why you had such a disappointing experience with our product",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} =< 2"
  }],
  pageNextText: "Forward",
  completeText: "Submit",
  showPrevButton: false
};
```

</details>

### Table of Contents

A table of contents lists the survey pages and lets respondents jump directly to a page.

<img src="images/table-of-contents.png" alt="Table of contents in SurveyJS Form Library" width="1544" height="726">

Enable the [`showTOC`](/form-library/documentation/api-reference/survey-data-model#showTOC) property to display the table of contents and use [`tocLocation`](/form-library/documentation/api-reference/survey-data-model#tocLocation) to position it.

```js
const surveyJson = {
  showTOC: true,
  tocLocation: "left"
};
```

[Demo: Table of Contents](/form-library/examples/table-of-contents/ (linkStyle))

### Progress Bar

A progress bar shows how far respondents have progressed through the survey.

<img src="images/progress-bar.png" alt="Progress bar in SurveyJS Form Library" width="1544" height="616">

Enable the [`showProgressBar`](/form-library/documentation/api-reference/survey-data-model#showProgressBar) property to display it and use [`progressBarLocation`](/form-library/documentation/api-reference/survey-data-model#progressBarLocation) to position it. When [`progressBarType`](/form-library/documentation/api-reference/survey-data-model#progressBarType) is `"pages"`, respondents can also use the progress bar to switch between pages.

```js
const surveyJson = {
  showProgressBar: true,
  progressBarLocation: "aboveHeader",
  progressBarType: "pages"
};
```

[Demo: Progress Indicators](/form-library/examples/configure-form-navigation-with-progress-indicators/ (linkStyle))

### Switch Between Pages in Code

To switch between pages programmatically, use the [`currentPage`](https://surveyjs.io/Documentation/Library?id=surveymodel#currentPage) property. It contains the page the respondent currently works with. You can set this property to one of the following values:

```js
const survey = new Survey.Model(surveyJson);

// A page instance
survey.currentPage = myPage;

// A zero-based index of the desired page in the `visiblePages` array
survey.currentPage = visiblePageIndex;

// A page name
survey.currentPage = "myCurrentPage";
```

If you need to get the index of the current page in the [`visiblePages`](https://surveyjs.io/Documentation/Library?id=surveymodel#visiblePages) array, use the [`currentPageNo`](https://surveyjs.io/Documentation/Library?id=surveymodel#currentPageNo) property:

```js
const visiblePageIndex = survey.currentPageNo;
```

You can also use the following methods for page navigation:

- [`start()`](https://surveyjs.io/Documentation/Library?id=surveymodel#start)     
Begins the survey. Use this method only if you have a [start page](#start-page).

- [`nextPage()`](https://surveyjs.io/Documentation/Library?id=surveymodel#nextPage)      
Navigates the respondent to the next page. Returns `false` if the navigation did not happen, for instance, because of validation errors or if the current page is the last page.

- [`prevPage()`](https://surveyjs.io/Documentation/Library?id=surveymodel#prevPage)      
Navigates the respondent to the previous page. Returns `false` if the navigation did not happen, for instance, because the current page is the first page. Unlike with `nextPage()`, validation errors are ignored.

- [`tryComplete()`](https://surveyjs.io/Documentation/Library?id=surveymodel#tryComplete)      
Completes the survey. Fails and returns `false` if the current page has validation errors.

- [`doComplete()`](https://surveyjs.io/Documentation/Library?id=surveymodel#doComplete)       
Completes the survey regardless of present validation errors.

The following code shows how to call the described methods and handle possible navigation errors:

```js
const survey = new Survey.Model(surveyJson);

survey.start();

const navigatedForward = survey.nextPage();
if (!navigatedForward) {
  alert("Navigation failed!")
}

const navigatedBack = survey.prevPage();
if (!navigatedBack) {
  alert("Navigation failed!")
}

const completedSuccessfully = survey.tryComplete();
if (!completedSuccessfully) {
  alert("Check the answers for validation errors")
}

survey.doComplete();
```

In this tutorial, the survey uses out-of-the-box page navigation and does not demonstrate the described API members. However, the given information should help you implement custom page navigation if you find it more suitable in your scenario.

[Demo: External Form Navigation](/form-library/examples/external-form-navigation-system/ (linkStyle))

## Configure Special Pages

### Start Page

A start page usually shows an introduction to your survey. It does not affect the survey progress, and users cannot return to it once they start the survey. If you want to add a start page to your survey, configure the page in the first object of the [`pages`](https://surveyjs.io/Documentation/Library?id=surveymodel#pages) array. In the code below, the start page contains HTML markup:

```js
const surveyJson = {
  pages: [{
    elements: [{
      type: "html",
      name: "introduction",
      html: "<h2>In this survey, we will ask you a couple questions about your impressions of our product.</h2>"
    }]
  },
  // ...
  // Other pages are configured here
  // ...
  ],
};
```

Enable the [`firstPageIsStartPage`](https://surveyjs.io/Documentation/Library?id=surveymodel#firstPageIsStartPage) property to let the survey know that the first page is a start page and add a Start button to the page markup. You can use the [`startSurveyText`](https://surveyjs.io/Documentation/Library?id=surveymodel#startSurveyText) property to change the button caption:

```js
const surveyJson = {
  firstPageIsStartPage: true,
  startSurveyText: "Take the Survey",
};
```

[Demo: Make a Quiz](/form-library/examples/make-quiz-javascript/ (linkStyle))

If you need to access the start page in code, you can use the [`startPage`](https://surveyjs.io/Documentation/Library?id=surveymodel#startPage) property:

```js
const survey = new Survey.Model(surveyJson);

const startPage = survey.startPage;
```

<details>
  <summary>View Full Survey Model</summary>

```js
const surveyJson = {
  pages: [{
    elements: [{
      type: "html",
      name: "introduction",
      html: "<h2>In this survey, we will ask you a couple questions about your impressions of our product.</h2>"
    }]
  }, {
    elements: [{
      name: "satisfaction-score",
      title: "How would you describe your experience with our product?",
      type: "radiogroup",
      choices: [
        { value: 5, text: "Fully satisfying" },
        { value: 4, text: "Generally satisfying" },
        { value: 3, text: "Neutral" },
        { value: 2, text: "Rather unsatisfying" },
        { value: 1, text: "Not satisfying at all" }
      ],
      isRequired: true
    }]
  }, {
    elements: [{
      name: "what-would-make-you-more-satisfied",
      title: "What can we do to make your experience more satisfying?",
      type: "comment",
      visibleIf: "{satisfaction-score} = 4"
    }, {
      name: "nps-score",
      title: "On a scale of zero to ten, how likely are you to recommend our product to a friend or colleague?",
      type: "rating",
      rateMin: 0,
      rateMax: 10
    }],
    visibleIf: "{satisfaction-score} >= 4"
  }, {
    elements: [{
      name: "how-can-we-improve",
      title: "In your opinion, how could we improve our product?",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} = 3"
  }, {
    elements: [{
      name: "disappointing-experience",
      title: "Please let us know why you had such a disappointing experience with our product",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} =< 2"
  }],
  pageNextText: "Forward",
  completeText: "Submit",
  showPrevButton: false,
  firstPageIsStartPage: true,
  startSurveyText: "Take the Survey",
};
```
</details>

### Complete Page

A complete page displays a "Thank you" message when the survey ends. If you want to specify a custom message, use the following properties:

- [`completedHtml`](https://surveyjs.io/Documentation/Library?id=surveymodel#completedHtml)       
Custom HTML content displayed on the complete page.

  ```js
  const surveyJson = {
    completedHtml: "Thank you for your feedback!",
  };
  ```

- [`completedHtmlOnCondition`](https://surveyjs.io/Documentation/Library?id=surveymodel#completedHtmlOnCondition)        
An array that allows you to specify different complete page content based on conditions. Each object is this array should contain a [Boolean expression](https://surveyjs.io/Documentation/Library?id=design-survey-conditional-display#boolean-expressions) and HTML markup that applies when this expression evaluates to `true`:

  ```js
  const surveyJson = {
    completedHtmlOnCondition: [{
      expression: "{some_field} > 10",
      html: "Custom markup to show when some_field is greater than 10"
    }, {
      expression: "{some_field} < 10",
      html: "Custom markup to show when some_field is less than 10"
    },
    // ...
    ]
  };
  ```

    When none of the expressions evaluate to `true`, the complete page displays the HTML markup from the `completedHtml` property.

If your survey should not display a complete page, disable the [`showCompletePage`](https://surveyjs.io/Documentation/Library?id=surveymodel#showCompletePage) property.

<details>
  <summary>View Full Survey Model</summary>

```js
const surveyJson = {
  pages: [{
    elements: [{
      type: "html",
      name: "introduction",
      html: "<h2>In this survey, we will ask you a couple questions about your impressions of our product.</h2>"
    }]
  }, {
    elements: [{
      name: "satisfaction-score",
      title: "How would you describe your experience with our product?",
      type: "radiogroup",
      choices: [
        { value: 5, text: "Fully satisfying" },
        { value: 4, text: "Generally satisfying" },
        { value: 3, text: "Neutral" },
        { value: 2, text: "Rather unsatisfying" },
        { value: 1, text: "Not satisfying at all" }
      ],
      isRequired: true
    }]
  }, {
    elements: [{
      name: "what-would-make-you-more-satisfied",
      title: "What can we do to make your experience more satisfying?",
      type: "comment",
      visibleIf: "{satisfaction-score} = 4"
    }, {
      name: "nps-score",
      title: "On a scale of zero to ten, how likely are you to recommend our product to a friend or colleague?",
      type: "rating",
      rateMin: 0,
      rateMax: 10
    }],
    visibleIf: "{satisfaction-score} >= 4"
  }, {
    elements: [{
      name: "how-can-we-improve",
      title: "In your opinion, how could we improve our product?",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} = 3"
  }, {
    elements: [{
      name: "disappointing-experience",
      title: "Please let us know why you had such a disappointing experience with our product",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} =< 2"
  }],
  pageNextText: "Forward",
  completeText: "Submit",
  showPrevButton: false,
  firstPageIsStartPage: true,
  startSurveyText: "Take the Survey",
  completedHtml: "Thank you for your feedback!",
};
```
</details>

### Preview Page

A preview page allows respondents to review and correct their answers before the survey is completed. The preview page displays all visible survey pages as panels. Each panel has an Edit button that sends the respondent back to the corresponding page.

<img src="images/preview-page.png" alt="Preview page" width="772" height="606">

To enable the preview page, set the [`showPreviewBeforeComplete`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#showPreviewBeforeComplete) property to `true`. By default, the preview page displays all visible questions. If it should display only answered questions, change the [`previewMode`](https://surveyjs.io/form-library/documentation/api-reference/survey-data-model#previewMode) property value to `"answeredQuestions"`.

```js
const surveyJson = {
  showPreviewBeforeComplete: true,
  previewMode: "answeredQuestions"
};
```

[Demo: Survey Preview](https://surveyjs.io/form-library/examples/survey-preview/ (linkStyle))

When the preview page is enabled, the last page in the survey displays a Preview button instead of a Complete button. Set the [`previewText`](https://surveyjs.io/Documentation/Library?id=surveymodel#previewText) property if you want to change the Preview button caption:

```js
const surveyJson = {
  previewText: "Preview answers"
};
```

If your survey displays a [table of contents](#table-of-contents) or a [page-based progress bar](#progress-bar), enable the [`showPreviewInNavigation`](/form-library/documentation/api-reference/survey-data-model#showPreviewInNavigation) property to add the preview page as the final step. The step is titled **Preview** by default in English. Use the localizable [`previewNavigationTitle`](/form-library/documentation/api-reference/survey-data-model#previewNavigationTitle) property to customize the title in both controls. To display the title in the progress bar, enable [`progressBarShowNavigationText`](/form-library/documentation/api-reference/survey-data-model#progressBarShowNavigationText).

The following example shows the preview step as **Answer summary** in both controls:

```js
const surveyJson = {
  // ...
  showPreviewBeforeComplete: true,
  showPreviewInNavigation: true,
  showTOC: true,
  showProgressBar: true,
  progressBarType: "pages",
  progressBarShowNavigationText: true,
  previewNavigationTitle: "Answer summary"
};
```

[Demo: Survey Preview](https://surveyjs.io/form-library/examples/survey-preview/ (linkStyle))

To control preview page visibility in code, call the following methods:

- [`showPreview()`](https://surveyjs.io/Documentation/Library?id=surveymodel#showPreview)       
Shows the preview page. Fails and returns `false` if the current page has validation errors.

- [`cancelPreview()`](https://surveyjs.io/Documentation/Library?id=surveymodel#cancelPreview)     
Hides the preview page and switches the survey back to edit mode.

The following code shows how to call these methods and handle possible errors:

```js
const survey = new Survey.Model(surveyJson);

const previewShown = survey.showPreview();
if (!previewShown) {
  alert("Check the answers for validation errors")
}

survey.cancelPreview();
```

The example in this tutorial uses only the `showPreviewBeforeComplete` and `previewMode` properties:

<details>
  <summary>View Full Survey Model</summary>

```js
const surveyJson = {
  pages: [{
    elements: [{
      type: "html",
      name: "introduction",
      html: "<h2>In this survey, we will ask you a couple questions about your impressions of our product.</h2>"
    }]
  }, {
    elements: [{
      name: "satisfaction-score",
      title: "How would you describe your experience with our product?",
      type: "radiogroup",
      choices: [
        { value: 5, text: "Fully satisfying" },
        { value: 4, text: "Generally satisfying" },
        { value: 3, text: "Neutral" },
        { value: 2, text: "Rather unsatisfying" },
        { value: 1, text: "Not satisfying at all" }
      ],
      isRequired: true
    }]
  }, {
    elements: [{
      name: "what-would-make-you-more-satisfied",
      title: "What can we do to make your experience more satisfying?",
      type: "comment",
      visibleIf: "{satisfaction-score} = 4"
    }, {
      name: "nps-score",
      title: "On a scale of zero to ten, how likely are you to recommend our product to a friend or colleague?",
      type: "rating",
      rateMin: 0,
      rateMax: 10
    }],
    visibleIf: "{satisfaction-score} >= 4"
  }, {
    elements: [{
      name: "how-can-we-improve",
      title: "In your opinion, how could we improve our product?",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} = 3"
  }, {
    elements: [{
      name: "disappointing-experience",
      title: "Please let us know why you had such a disappointing experience with our product",
      type: "comment"
    }],
    visibleIf: "{satisfaction-score} =< 2"
  }],
  pageNextText: "Forward",
  completeText: "Submit",
  showPrevButton: false,
  firstPageIsStartPage: true,
  startSurveyText: "Take the Survey",
  completedHtml: "Thank you for your feedback!",
  showPreviewBeforeComplete: true,
  previewMode: "answeredQuestions"
};
```
</details>

## Render the Survey

Refer to the following platform-specific articles for information on how to render the survey in your application:

- [Render the Survey - Angular](https://surveyjs.io/form-library/documentation/get-started-angular#render-the-survey)
- [Render the Survey - Vue](https://surveyjs.io/form-library/documentation/get-started-vue#render-the-survey)
- [Render the Survey - React](https://surveyjs.io/form-library/documentation/get-started-react#render-the-survey)
- [Render the Survey - HTML/CSS/JavaScript](/form-library/documentation/get-started-html-css-javascript#render-the-survey)

[View Full Code on GitHub](https://github.com/surveyjs/code-examples/tree/main/multi-page-survey (linkStyle))

## See Also

- [Create a Quiz](https://surveyjs.io/Documentation/Library?id=design-survey-create-a-quiz)
- [Conditional Logic and Dynamic Texts](https://surveyjs.io/Documentation/Library?id=design-survey-conditional-logic)
- [Access Survey Results](https://surveyjs.io/Documentation/Library?id=handle-survey-results-access)
