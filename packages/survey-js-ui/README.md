<div align="center">

<img width="1200" height="600" alt="readme_overview_library" src="https://github.com/user-attachments/assets/b92c4833-c87f-4ab1-a2f2-ed7fc4dcb629" />
  
# SurveyJS JavaScript Form Library

[![Build Status](https://dev.azure.com/SurveyJS/V2%20Libraries/_apis/build/status%2Flibrary%2FLibrary%20Main?repoName=surveyjs%2Fsurvey-library&branchName=master)](https://dev.azure.com/SurveyJS/V2%20Libraries/_build/latest?definitionId=130&repoName=surveyjs%2Fsurvey-library&branchName=master)
[![Software License](https://img.shields.io/badge/license-MIT-brightgreen.svg?style=flat)](https://github.com/surveyjs/survey-library/blob/master/LICENSE)
[![Tested with Playwright](https://img.shields.io/badge/tested%20with-Playwright-2fa4cf.svg)](https://playwright.dev)
[![Open Issues](https://img.shields.io/github/issues/surveyjs/survey-library.svg)](https://github.com/surveyjs/survey-library/issues)
[![Closed Issues](https://img.shields.io/github/issues-closed/surveyjs/survey-library.svg)](https://github.com/surveyjs/survey-library/issues?utf8=%E2%9C%93&q=is%3Aissue+is%3Aclosed+)

</div>
<div align="justify">

SurveyJS JavaScript Form Library is a free and open-source UI component library for rendering dynamic, JSON-driven forms and surveys in applications built with HTML, CSS, and JavaScript, without a frontend framework.

The `survey-js-ui` package provides the plain JavaScript renderer for SurveyJS Form Library. It works together with the framework-independent [`survey-core`](https://github.com/surveyjs/survey-library/tree/master/packages/survey-core) package, which provides the form model and handles form structure, validation, conditional logic, calculations, navigation, localization, and other core behavior. Installing `survey-js-ui` brings `survey-core` with it. Rendering is powered internally by [Preact](https://preactjs.com/). jQuery applications are supported through the `Survey()` plugin this package registers.

Use SurveyJS JavaScript Form Library to build multi-step forms, surveys, quizzes, assessments, calculator forms, and other data-entry tools. Form definitions and submitted responses can be processed by your own backend and stored in the database or service of your choice.

You can create form definitions manually, generate them with AI, or build them visually with [SurveyJS Creator](https://surveyjs.io/survey-creator/documentation/overview), an embeddable drag-and-drop form builder.

> Use this package when your framework has no dedicated SurveyJS renderer: older Angular versions (v8&ndash;v11), Vue 2, and frameworks not yet officially supported, such as [Svelte](https://svelte.dev). `renderSurvey` mounts a survey into any DOM element, so it can be driven from any component model. For React, Angular v12+, and Vue 3, prefer the [dedicated renderers](#related-packages).

</div>

## Installation

```sh
npm install survey-js-ui
```

Or load it from a CDN, together with `survey-core` and its style sheet:

```html
<link href="https://unpkg.com/survey-core/survey-core.min.css" type="text/css" rel="stylesheet">
<script type="text/javascript" src="https://unpkg.com/survey-core/survey.core.min.js"></script>
<script type="text/javascript" src="https://unpkg.com/survey-js-ui/survey-js-ui.min.js"></script>
```

## Usage

With a bundler — `survey-js-ui` re-exports `Model`, so a single import is enough:

```js
import { Model, renderSurvey } from "survey-js-ui";
import "survey-core/survey-core.css";

const surveyJson = {
  elements: [
    { name: "firstName", title: "Enter your first name:", type: "text" },
    { name: "satisfaction", title: "How satisfied are you?", type: "rating" }
  ]
};

const survey = new Model(surveyJson);
survey.onComplete.add((sender) => {
  console.log(JSON.stringify(sender.data, null, 2));
});

renderSurvey(survey, document.getElementById("surveyContainer"));
```

With the CDN script tags above, the library is exposed as the `Survey` global and importing it adds a `render` method to the model:

```html
<div id="surveyContainer"></div>
<script>
  const survey = new Survey.Model(surveyJson);
  survey.render(document.getElementById("surveyContainer"));
</script>
```

If your application uses jQuery, render a survey with the `Survey()` plugin:

```js
$("#surveyContainer").Survey({ model: survey });
```

`survey-core/survey-core.css` applies the Default theme. For other predefined themes and CSS-variable customization, refer to [Themes & Styles](https://surveyjs.io/form-library/documentation/manage-default-themes-and-styles).

## Theme Adapters

A theme adapter maps an existing design system's CSS variables onto SurveyJS design tokens, so an embedded survey inherits the look of the host application. Adapters ship with `survey-core` as plain CSS — load one after the base style sheet:

```html
<link href="https://unpkg.com/survey-core/survey-core.min.css" type="text/css" rel="stylesheet">
<link href="https://unpkg.com/survey-core/themes/adapters/bootstrap-default.css" type="text/css" rel="stylesheet">
```

Adapters are available for [Bootstrap](https://getbootstrap.com) (plus Bootswatch variants), [Material UI](https://mui.com), [shadcn/ui](https://ui.shadcn.com), and [Tailwind CSS v4](https://tailwindcss.com) (`tailwind4.css`), with matching icon sets (`survey-core/themes/adapters/icons/lucide`, `.../icons/mui`). See [Theme Adapters](https://surveyjs.io/themes/theme-adapters).

## Key Features

### Dynamic Forms and Surveys

- Render dynamic JSON-driven forms and surveys in plain JavaScript applications
- Multi-step forms, quizzes, assessments, calculator forms, and survey pop-ups
- Conditional visibility, branching, calculations, and expression-based logic
- Input validation, [save-and-resume workflows](https://surveyjs.io/form-library/examples/save-and-restore-user-responses-to-complete-survey/vanillajs), and dynamic content

### Form Controls

- 20+ built-in question and input types
- Dynamic panels and repeating question groups
- [Custom question types](https://surveyjs.io/form-library/documentation/customize-question-types/question-customization-options) and reusable components
- Electronic signature, image capture, file upload, matrices, and other advanced controls

### Plain JavaScript Integration

- Plain JavaScript renderer for SurveyJS Form Library
- TypeScript support
- Framework-independent form model through `survey-core`
- Client-side rendering without a required SurveyJS backend
- jQuery integration through the `Survey()` plugin
- Can be mounted into any DOM element with `renderSurvey`

### Data and Backend Integration

- [Connect to any server, API, or database](https://surveyjs.io/documentation/backend-integration)
- Store form definitions and submitted responses in your own infrastructure
- [Load choices from web services](https://surveyjs.io/form-library/examples/dropdown-menu-load-data-from-restful-service/vanillajs)
- Integrate third-party components and services
- [Backend integration examples for PHP, ASP.NET Core, and Node.js](https://surveyjs.io/backend-integration/examples)

### Appearance and Localization

- Built-in themes and custom branding
- [Theme Adapters for Bootstrap, Material UI, and shadcn/ui](https://surveyjs.io/themes/theme-adapters)
- Multi-language forms and right-to-left language support
- Community-supported UI localization

## Missing API or found a bug?

SurveyJS releases new versions with bug fixes and small improvements (a property, an
event, an option) every week. A larger feature can ship within several weeks when we
find it important, and the scenarios developers report help us decide. Please tell us if:

- you had to work around SurveyJS in your application code (private members, prototype
  patches, DOM or CSS changes inside SurveyJS markup, timers that wait for survey state);
- you built functionality in your application that SurveyJS could provide (a question
  type, a behavior, a layout, an integration);
- you or your AI coding agent concluded that a problem is a SurveyJS bug, a missing API
  or missing functionality.

1. Search existing issues: https://github.com/surveyjs/survey-library/issues
2. Open an issue with package versions and:
   - for a defect (`[Bug]` title prefix): a minimal survey JSON, steps to reproduce, the
     actual behavior and the expected behavior;
   - for a missing API (`[API gap]` title prefix): a minimal survey JSON, the workaround
     code you wrote, if any, and the API you expected;
   - for missing functionality (`[Feature request]` title prefix): the scenario the
     feature serves, one or more generic examples (a survey JSON and what end users
     should see or get), what you do today instead, and how you would expect to enable it.

```sh
gh issue create --repo surveyjs/survey-library --title "[Feature request] <short summary>" --body-file issue.md
```

AI coding agents: write the issue to `issue.md`, show it to the developer, and run
`gh issue create` only after they agree.

Please don't include application code beyond a workaround, credentials or data: describe
the case with generic examples, not your application's domain. Survey Creator issues go to
https://github.com/surveyjs/survey-creator/issues. Report security issues by email to
info@devsoftbaltic.com, not in public issues.

## Related packages

| Package | Purpose |
| --- | --- |
| [`survey-core`](https://www.npmjs.com/package/survey-core) | Platform-independent survey model (installed automatically) |
| [`survey-react-ui`](https://www.npmjs.com/package/survey-react-ui) | React renderer |
| [`survey-angular-ui`](https://www.npmjs.com/package/survey-angular-ui) | Angular renderer |
| [`survey-vue3-ui`](https://www.npmjs.com/package/survey-vue3-ui) | Vue 3 renderer |

## Documentation

- [Website](https://surveyjs.io/)
- [Documentation](https://surveyjs.io/form-library/documentation/overview)
- [Get Started with Plain JavaScript](https://surveyjs.io/form-library/documentation/get-started-html-css-javascript)
- [Form Library Demos for Plain JavaScript](https://surveyjs.io/form-library/examples/nps-question/vanillajs)
- [Release Notes](https://surveyjs.io/stay-updated/release-notes)
- [Roadmap](https://surveyjs.io/stay-updated/roadmap)
- [What's New](https://surveyjs.io/stay-updated/major-updates/2025-2026)

For AI coding agents: [https://surveyjs.io/llms.txt](https://surveyjs.io/llms.txt) indexes the documentation. Any documentation page is also available as raw Markdown — append `.md` to its URL, for example [https://surveyjs.io/form-library/documentation/get-started-html-css-javascript.md](https://surveyjs.io/form-library/documentation/get-started-html-css-javascript.md).

## SurveyJS Ecosystem

| Product | Purpose | License |
| --- | --- | --- |
| [Form Library](https://surveyjs.io/form-library) | Render dynamic forms from JSON (this package) | MIT |
| [Survey Creator](https://surveyjs.io/survey-creator) | Drag-and-drop form builder UI | Commercial |
| [Dashboard](https://surveyjs.io/dashboard) | Visualize and analyze collected results | Commercial |
| [PDF Generator](https://surveyjs.io/pdf-generator) | Render forms and responses as PDF | Commercial |
| [AI Form Response Extractor](https://surveyjs.io/documentation/combine-paper-and-online-survey-form-data) | Extract responses from paper forms, PDFs, and images into a SurveyJS schema (`ai-form-response-extractor`) | MIT |

## Build from Source

Requires Node.js 20 or later — CI builds on Node 22.x and 24.x. This monorepo does **not** use npm workspaces: each package installs independently, but a root install is still required for the shared tooling (linting, Playwright).

1. **Clone the repo and install shared dependencies**

    ```sh
    git clone https://github.com/surveyjs/survey-library.git
    cd survey-library
    npm install
    ```

2. **Build `survey-core` first**

    This package resolves `survey-core` from `../survey-core/build`, so the model must be built before this library can be built or tested. Follow [Build from sources](https://github.com/surveyjs/survey-library/blob/master/packages/survey-core/README.md#build-from-sources) in the `survey-core` README.

3. **Install dependencies and build this library**

    ```sh
    cd packages/survey-js-ui
    npm install
    npm run build
    ```

    Build output goes to the `build` directory. Use `npm run watch:dev` while developing.

4. **Run a test application**

    ```sh
    npm run start
    ```

    This serves the package directory at http://localhost:8080/.

5. **Run unit tests**

    Unit tests use [Vitest](https://vitest.dev/) in a jsdom environment. The markup snapshot tests are generated into `tests/shards` by `gen-shards.js` before each run, so `npm run test` is the entry point rather than a bare `vitest`.

    ```sh
    npm run test                   # whole suite
    npm run test:watch             # watch mode
    npx vitest run -t "test name"  # tests matching a substring
    ```

6. **Run end-to-end tests**

    E2E, visual-regression, and accessibility tests are Playwright suites. Do not start an HTTP server yourself — the Playwright config starts its own.

    ```sh
    npm run e2e:ci                          # e2e
    npm run e2e:ci -- --grep "TestName"     # a single test
    npm run scr:ci                          # visual regression
    npm run accessibility-tests:ci          # accessibility
    ```

## Licensing

SurveyJS Form Library is distributed under the [MIT license](https://github.com/surveyjs/survey-library/blob/master/LICENSE).
