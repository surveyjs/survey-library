---
title: Survey JSON Validation | SurveyJS Form Libraries
description: Learn how to validate Survey JSON schemas and response data with the SurveyJS model, the SurveyJS Linter, and a server-side JSON Schema Validator.
---

# Survey JSON Validation

Survey JSON validation checks whether a form definition is structurally valid and whether its logic can be resolved before you render the form or store it. Early validation helps prevent silently hidden questions, broken navigation, empty choice lists, and conditions that never fire.

SurveyJS provides several complementary ways to validate a survey JSON schema and response data:

- [Use the SurveyJS model](#validate-survey-json-with-a-survey-model) to detect unknown properties and element types when loading a schema and validate response data against that schema.
- [Use the SurveyJS Linter](#use-the-surveyjs-linter) to find static logic defects such as broken references, dead conditions, and cycles.
- [Deploy the SurveyJS JSON Schema Validator on your server](#validate-survey-json-on-your-server) to validate schemas and user responses through an HTTP API.

## Validate Survey JSON with a Survey Model

The survey model can be used to check both the survey JSON schema and user responses. The `Model` constructor checks the schema when creating the model, while the model's `setData()` method checks response data against that schema.

### Validate the Survey JSON Schema

Pass a survey JSON schema to the [`Model`](/form-library/documentation/api-reference/survey-data-model) constructor to create a model. The Form Library checks the schema for unknown properties and element types while loading it. Inspect the [`jsonErrors`](/form-library/documentation/api-reference/survey-data-model#jsonErrors) array to access these errors:

```js
import { Model } from "survey-core";

const surveyJson = {
  elements: [{
    type: "text",
    name: "email",
    visiblIf: "{consent} = true"
  }]
};

const survey = new Model(surveyJson);

if (Array.isArray(survey.jsonErrors) && survey.jsonErrors.length > 0) {
  console.error(survey.jsonErrors);
}
```

Schema validation with the model does not detect logic defects. In particular, a `visibleIf` expression that references a missing question can load without a model error. To check the JSON schema for logic errors, use the [linter](#use-the-surveyjs-linter) or [server validator](#validate-survey-json-on-your-server) after model validation.

### Validate Response Data

To check response data against a survey JSON schema, pass the data object to the survey model's [`setData()`](/form-library/documentation/api-reference/survey-data-model#setData) method. It applies the same survey logic as assigning an object to the [`data`](/form-library/documentation/api-reference/survey-data-model#data) property, then checks the resulting values and returns an array of issues. Direct assignment to `data` does not perform these checks.

#### Check a User Response

The following example checks a response for a survey with an `email` question. The extra `legacyId` property produces an `unknownProperty` issue:

```js
import { Model } from "survey-core";

const survey = new Model(surveyJson);
const response = {
  email: "user@example.com",
  legacyId: 42
};

const issues = survey.setData(response);

issues.forEach(({ type, path, value }) => {
  console.log(type, path, value);
});
// unknownProperty legacyId 42
```

Each [issue](/form-library/documentation/api-reference/idataissue) includes its `type`, the `path` to the affected value, and the `value` itself. The `question` property identifies the associated question when available. An empty array means that the enabled checks found no issues.

#### Configure Data Checks

Pass an options object as the second argument to `setData()` to configure which issues it reports:

| Option | Default | Reports |
| --- | --- | --- |
| `reportUnknownProperties` | `true` | Data properties that do not correspond to a question or another recognized survey result field. |
| `reportInvalidValueTypes` | `true` | Values whose type or structure does not match the question configuration. |
| `reportInvalidChoiceValues` | `true` | Values that do not match an available choice, matrix column or row, or rating value. |
| `reportExpressionResultMismatches` | `false` | Values added, changed, or removed by expressions, defaults, triggers, or other logic applied during loading. |

For example, disable unknown-property reporting and enable reporting of changes made during loading:

```js
const issues = survey.setData(response, {
  reportUnknownProperties: false,
  reportExpressionResultMismatches: true
});
```

For an `expressionResultMismatch` issue, `value` contains the original value and `expressionResult` contains the value stored in the survey after loading. These differences can occur even when the supplied data is valid.

The `setData()` method does not check required answers or run the validation rules defined in the survey JSON schema. To run those checks, call [`validate()`](/form-library/documentation/api-reference/survey-data-model#validate) separately. For details, refer to [Data Validation](/form-library/documentation/data-validation).

## Use the SurveyJS Linter

> Available in `survey-core` version 3.0.3 and later.

The SurveyJS Linter statically analyzes a survey JSON schema and reports logic defects before the survey reaches runtime.

The linter can find:

- Misspelled question references
- Conditions that can never be true
- Calculated-value and trigger cycles
- Invalid choice comparisons
- Other issues that are not reported by [model validation](#validate-survey-json-with-a-survey-model)

The linter uses pure functions: they analyze the survey JSON without building a survey model, return findings, and do not modify the input. A finding can include a [fix that you apply to a copy of the JSON](#apply-a-fix).

### Import the Linter

Import linter functions from the `survey-core/linter` entry point:

```js
import { lintSurvey, renderFindings, getRules } from "survey-core/linter";
```

### Run a Basic Check

To lint a survey JSON schema, pass it to the `lintSurvey` function.

The example below contains a typo in the `visibleIf` expression. The linter reports `reference/unknown` and suggests `hasInsurance`.

```js
import { lintSurvey, renderFindings } from "survey-core/linter";

const surveyJson = {
  pages: [{
    name: "page1",
    elements: [
      {
        type: "radiogroup",
        name: "hasInsurance",
        choices: ["yes", "no"]
      },
      {
        type: "text",
        name: "provider",
        visibleIf: "{hasInsurnce} = 'yes'"
      }
    ]
  }]
};

const result = lintSurvey(surveyJson);

if (result.errorCount > 0) {
  console.log(renderFindings(result));
}
```

If the survey JSON schema comes as a string, parse it before passing it to `lintSurvey`:

```js
const surveyJson = JSON.parse(text);
const result = lintSurvey(surveyJson);
```

### Read Lint Results

`lintSurvey` returns an object with the following properties:

| Property | Description |
| --- | --- |
| `findings` | Findings that were not suppressed, sorted by JSON path and then rule ID. |
| `errorCount` | Number of findings with `error` severity. |
| `warningCount` | Number of findings with `warning` severity. |
| `infoCount` | Number of findings with `info` severity. |
| `suppressedCount` | Number of findings filtered out by suppressions. |
| `suppressed` | Suppressed findings, returned only when `reportSuppressed` is `true`. |

Each finding is an object with the following properties:

| Property | Description |
| --- | --- |
| `ruleId` | ID of the rule that reported the finding. |
| `severity` | Finding severity: `error`, `warning`, or `info`. |
| `message` | Human-readable description of the issue. |
| `path` | Path to the affected value in the survey JSON (for example, `pages[0].elements[1].visibleIf` or `triggers[0].setToName`). |
| `elementName` | Name of the affected survey element, if available. |
| `elementType` | Type of the affected survey element, if available. |
| `suggestion` | Closest known name, when the defect looks like a typo. |
| `fix` | A [machine-applicable repair](#apply-a-fix), when the defect has exactly one. |
| `related` | Related elements or paths, if available. |
| `reproduction` | Reproduction steps or details that demonstrate the finding, if available. |

Use `renderFindings` to produce a human-readable report:

```js
console.log(renderFindings(result));
```

### Apply a Fix

When an issue has a single unambiguous repair, the finding includes a `fix` property. Pass this fix and the survey JSON to `applyFix`, which returns a repaired copy without modifying the original:

```js
import { lintSurvey, applyFix } from "survey-core/linter";

const result = lintSurvey(surveyJson);
const finding = result.findings.find(f => f.fix);
if (finding) {
  const fixedJson = applyFix(surveyJson, finding.fix);
}
```

Apply one fix at a time and lint the repaired JSON before applying another because a fix can change array indexes, making paths in earlier findings outdated.

The following loop applies fixes until no fixable findings remain, linting the updated JSON after each fix:

```js
let current = surveyJson;
while (true) {
  const finding = lintSurvey(current).findings.find(f => f.fix);
  if (!finding) break;
  current = applyFix(current, finding.fix);
}
```

### Linter Rules

| Rule ID | Default severity | Detects |
| --- | --- | --- |
| `choices/dead-source` | Error | [`choicesFromQuestion`](/form-library/documentation/api-reference/checkbox-question-model#choicesFromQuestion) or related properties that cannot supply choices. |
| `choices/duplicate` | Warning | Duplicate values in choice lists, rating values, or Single-Select Matrix rows or columns. This includes listed choices that duplicate built-in items such as "Other". |
| `cycle/calculated-value` | Error | Calculated values that depend on one another in a cycle or repeatedly compute a new result from their own value. |
| `cycle/trigger` | Warning | Triggers that react to values set by other triggers in a loop. |
| `cycle/value-write` | Warning | Cycles across different kinds of value updates, such as a trigger and a calculated value that depend on each other's results. Also detects value expressions that copy the value they set or use it to compute a new result. |
| `element/count-contradiction` | Warning | Conflicting count or range settings, such as [`minRowCount`](/form-library/documentation/api-reference/dynamic-matrix-table-question-model#minRowCount) above [`maxRowCount`](/form-library/documentation/api-reference/dynamic-matrix-table-question-model#maxRowCount). |
| `element/never-visible` | Warning | A [`visibleIf`](/form-library/documentation/api-reference/question#visibleIf) condition that requires a value from a question that can never appear and has no source for that value. |
| `element/unknown-type` | Info | A missing or unrecognized question or element type. |
| `expression/contradiction` | Warning | Conditions that can never be true. |
| `expression/meaningless-condition` | Warning | Always-true conditions, arithmetic where a Boolean is expected, or redundant parts of a condition such as a comparison of a value with itself. |
| `expression/no-reference` | Off | Conditions that reference no question, calculated value, or variable. |
| `expression/syntax` | Error | Expressions that cannot be parsed. |
| `expression/type-mismatch` | Warning | Operators applied to incompatible value shapes. |
| `expression/unknown-choice` | Warning | Conditions that compare an answer with a value that matches none of the question's allowed answers. |
| `expression/unknown-function` | Warning | Calls to functions that are not registered or declared as known. |
| `mask/mismatch` | Warning | Unknown or incompatible input mask types and settings. |
| `name/duplicate` | Error | Duplicate element names, duplicate calculated value names, or a name shared by an element and a calculated value. |
| `name/reserved` | Error | Reserved names such as `constructor` or `toString` used as data keys. |
| `name/shadowing` | Warning | Names or data keys that mask built-in variables or conflict with other values stored under the same key. |
| `page/empty` | Warning | Pages or panels with nothing that can ever render. |
| `property/dead` | Info | Properties ignored at runtime, overwritten through an alternate property name, or omitted when the survey is saved. |
| `property/invalid-value` | Warning | Unsupported property values, such as an unrecognized [`titleLocation`](/form-library/documentation/api-reference/question#titleLocation) or a number outside its allowed range. |
| `property/not-an-array` | Warning | A single value supplied for a property that expects an array. |
| `property/required` | Error | Missing or empty required properties, or names supplied as numbers or Boolean values. |
| `property/unknown` | Warning | Properties the deserializer does not recognize for the declared object type. |
| `reference/self` | Error | A [`visibleIf`](/form-library/documentation/api-reference/question#visibleIf), [`enableIf`](/form-library/documentation/api-reference/question#enableIf), or [`requiredIf`](/form-library/documentation/api-reference/question#requiredIf) that references its own element. |
| `reference/unknown` | Error | References to missing questions, panels, pages, calculated values, or variables. |
| `trigger/unknown-target` | Error | Triggers that target a missing question, page, or variable. |
| `trigger/unknown-type` | Warning | Unknown or missing trigger types. |
| `validator/dead` | Warning | Validators that cannot check answers as intended, such as a length check on a numeric answer or a validator with contradictory bounds. |
| `validator/unknown-type` | Warning | Unknown or missing validator types. |
| `value/not-a-choice` | Warning | Default values, correct answers, or trigger assignments that use values the target question cannot accept. |
| `variable/collision` | Error | Variables declared in a preset definition that share a data key with a top-level question or calculated value. |
| `variable/preset` | Warning | Invalid variable preset structures, duplicate preset names, undeclared variables, or values the variable definition rejects. |

#### Configure Rule Severity

Rules support the following severity values:

- `"error"`
- `"warning"`
- `"info"`
- `"off"`

Errors indicate that an expression or reference cannot be evaluated. Warnings often indicate a condition that evaluates but cannot produce the intended result. Info findings usually mean that the linter needs more information about a custom type.

Use `getRules()` if you need to access the installed rule registry as `{ id, defaultSeverity }` pairs.

To override severity for individual rules or disable a rule, specify the `rules` config in the options object passed as the second argument to `lintSurvey`:

```js
const result = lintSurvey(surveyJson, {
  rules: {
    "page/empty": "off",
    "expression/type-mismatch": "error"
  }
});
```

#### Configure Suppressed Rules

Suppressed rules are checked but not included in findings by default and do not break the build.

To configure a suppressed rule, specify its `ruleId`, `elementName` (case-insensitive), and/or `path`. All specified fields must match for the suppression to trigger. A path ending in `.*` matches that path and everything below it.

Suppressed findings are counted in `suppressedCount`. Add `reportSuppressed: true` to inspect them in `result.suppressed` and include them in rendered output when needed:

```js
const result = lintSurvey(surveyJson, {
  suppress: [
    { ruleId: "reference/unknown", elementName: "legacyPatientId" },
    { ruleId: "page/empty", path: "pages[2].*" }
  ],
  reportSuppressed: true
});

console.log(renderFindings(result, { includeSuppressed: true }));
```

> Prefer a narrow suppression with a reason over disabling a rule globally.

### Handle Custom Variables, Functions, and Components

The linter reads customizations from the current `survey-core` process. Register custom functions and components before calling `lintSurvey`:

```js
import { ComponentCollection, FunctionFactory } from "survey-core";
import { lintSurvey } from "survey-core/linter";

FunctionFactory.Instance.register("scoreSection", (params) => {
  // ...
  return params[0];
});

const result = lintSurvey(surveyJson);
```

If linting runs in a separate process, declare runtime-provided names through options instead:

- `knownVariables` resolves references such as `{userRole}` and trigger targets.
- `knownFunctions` prevents custom function calls from being reported as unknown.
- `components` lets the linter resolve paths into specialized and composite questions, such as `{fn.firstName}`.

```js
const result = lintSurvey(surveyJson, {
  knownVariables: ["userRole", "tenant.plan"],
  knownFunctions: ["scoreSection"],
  components: {
    fullname: {
      elementsJSON: [
        { type: "text", name: "firstName" },
        { type: "text", name: "lastName" }
      ]
    }
  }
});
```

### Add Custom Rules

Built-in rules detect issues that SurveyJS can identify on its own. To enforce your own requirements, pass custom rules in the `customRules` array. Each rule has a unique `id`, a `defaultSeverity`, and a `run(ctx)` function that inspects the survey JSON and reports findings. Custom findings are returned in the same result as built-in findings, and the `rules`, `suppress`, and `reportSuppressed` options apply to them.

The `ctx` object provides the following members:

| Member | Description |
| --- | --- |
| `json` | The survey JSON passed to `lintSurvey`. Do not modify it. In the Survey Creator JSON Editor, every object in this JSON has a `pos` key with its position in the text, and the root object's `pos` refers back to the root. Skip this key when you traverse the JSON, and do not pass the JSON or its object values to `JSON.stringify` without a replacer. |
| `properties` | Properties specified in the survey JSON. Each entry contains the class of the object that owns the property (`className`), the property name (`propertyName`), the key as written in the JSON (`key`), `value`, `path`, and the name and type of the nearest named element (`elementName`, `elementType`). `className` is the object's own class, not a base class. For example, a choice is `"choiceitem"`, and a Single-Line Input question is `"text"`. To match a base class, call `Serializer.isDescendantOf(prop.className, "question")`. |
| `report(finding)` | Reports a finding. `message` and `path` are required strings. Optionally, specify `reason`, `elementName`, `elementType`, and `suggestion` (strings), `messageData` (an object), `fix` (`{ reason, edits }`, where each edit has an `op` (`"set"`, `"remove"`, `"rename"`, or `"wrap"`) and a string `path`, a `"rename"` edit also has a string `key`, and a `"set"` edit also has a `value`, which can be `null` and can reuse parts of the survey JSON), and `related` (an array of `{ path, elementName }` objects). A field of the wrong type makes `report` throw a `TypeError`. `null` is treated as not specified. |

The following rule allows only the listed properties for the listed classes. Any other property of these classes, including properties added in future SurveyJS versions, is reported as an error:

```js
import { lintSurvey } from "survey-core/linter";

const allowedProperties = {
  survey: ["title", "pages", "elements"],
  page: ["name", "elements"],
  text: ["name", "title", "isRequired"]
};

const result = lintSurvey(surveyJson, {
  customRules: [{
    id: "custom/property-not-allowed",
    defaultSeverity: "error",
    run(ctx) {
      ctx.properties.forEach((prop) => {
        const allowed = allowedProperties[prop.className];
        if (!allowed || allowed.includes(prop.propertyName)) return;
        ctx.report({
          message: `"${prop.key}" is not allowed.`,
          path: prop.path,
          elementName: prop.elementName,
          fix: { reason: "removeKey", edits: [{ op: "remove", path: prop.path }] }
        });
      });
    }
  }]
});
```

In Survey Creator, add custom rules in the `onLintSurvey` event handler to have the JSON Editor report them:

```js
creator.onLintSurvey.add((_, options) => {
  options.lintOptions.customRules = [ /* ... */ ];
});
```

A custom rule ID must not match a built-in rule ID. Prefix IDs with your own namespace (for example, `custom/`) instead of a built-in category such as `property/`. Otherwise, a built-in rule that a later SurveyJS version adds with the same ID will make `lintSurvey` throw a `TypeError`. If `run` throws an exception, `lintSurvey` rethrows it.

The `run` function must be synchronous. If it returns a promise (for example, when declared as `async`), `lintSurvey` throws a `TypeError`. Do not store `ctx` to report findings later: once `lintSurvey` returns, `ctx.report` throws an error. If your allowlist is loaded asynchronously, load it before you call `lintSurvey`. The `properties` array and its entries are frozen because all custom rules in one `lintSurvey` call share them.

### Add Linting to a Workflow

#### Lint Survey JSON Files with Node.js

The linter doesn't provide a built-in CLI, but you can create a Node script to run it and output errors and warnings:

```js
// scripts/lint-surveys.mjs
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { lintSurvey, renderFindings } from "survey-core/linter";

const directory = "surveys";
let failed = 0;

for (const entry of await readdir(directory, { recursive: true })) {
  if (!entry.endsWith(".json")) continue;

  const file = join(directory, entry);
  let surveyJson;

  try {
    surveyJson = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    console.error(`${file}: invalid JSON`);
    failed++;
    continue;
  }

  let result;
  try {
    result = lintSurvey(surveyJson);
  } catch (error) {
    console.error(`${file}: expected a Survey JSON object`);
    failed++;
    continue;
  }

  if (result.findings.length === 0) continue;
  console.log(`\n${file}`);
  console.log(renderFindings(result));
  if (result.errorCount > 0) failed++;
}

process.exit(failed > 0 ? 1 : 0);
```

Add this script to the `scripts` section of your `package.json` to run the survey JSON linter with an npm command:

```json
{
  "scripts": {
    "lint:surveys": "node scripts/lint-surveys.mjs"
  }
}
```

#### Run Linting in CI

Run the same Node script in CI after dependencies are installed:

```yaml
- run: npm ci
- run: npm run lint:surveys
```

Since finding order is stable (results are sorted by path and then rule ID), CI output artifacts are easy to compare between runs.

## Validate Survey JSON on Your Server

SurveyJS provides the [JSON Schema Validator](https://github.com/surveyjs/surveyjs-json-schema-validator), which is an open-source backend service that you can deploy as part of your own infrastructure. It validates SurveyJS schemas for structural, syntactic, and logical errors and verifies that user responses conform to those schemas, including required questions and data types.

### Run the Service

Install dependencies and start the service locally:

```sh
npm i
npm run dev
```

The service is available at `http://localhost:3000`. You can also deploy it with Docker:

```sh
docker build -t surveyjs-json-schema-validator .
docker run -d -p 3000:3000 surveyjs-json-schema-validator
```

Refer to the [repository README](https://github.com/surveyjs/surveyjs-json-schema-validator) for the latest deployment instructions.

### Validate a Schema

Send a survey JSON schema in the body of a `POST` request to the `/schema` endpoint. The service returns an empty object when the schema is valid. If validation fails, the response contains an `errors` array that describes the detected issues.

```js
const surveyJson = {
  elements: [{
    type: "text",
    name: "email",
    isRequired: true
  }]
};

fetch("http://localhost:3000/schema", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify(surveyJson)
})
  .then((response) => response.json())
  .then((data) => console.log(data))
  .catch((error) => console.error("Request failed:", error));
```

### Validate a User Response

Send the schema and the response object in a `POST` request to the `/response` endpoint. The service returns validation errors when the response does not satisfy the schema requirements.

```js
const userResponse = {
  email: "user@example.com"
};

fetch("http://localhost:3000/response", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    schema: surveyJson,
    response: userResponse
  })
})
  .then((response) => response.json())
  .then((data) => console.log(data))
  .catch((error) => console.error("Request failed:", error));
```

## Combine the Validation Checks

All the checks described above serve different purposes:

| Check | Use it to find |
| --- | --- |
| [Model schema checks](#validate-the-survey-json-schema) (`jsonErrors`) | Unknown properties and unknown element types encountered while loading the schema. |
| [Response data checks](#validate-response-data) (`setData`) | Unknown data properties, invalid value types, invalid choice values, and optional reports of changes made during loading. |
| [Linter](#use-the-surveyjs-linter) (`lintSurvey`) | Broken references, dead conditions, cycles, invalid choice comparisons, and other static logic defects. |
| [SurveyJS JSON Schema Validator](#validate-survey-json-on-your-server) | Structural, syntactic, and logical schema errors, plus user-response errors when called through its `/response` endpoint. |

Combine these checks when implementing a survey JSON validation workflow. For example, the linter does not detect a misspelled property such as `visiblIf`, but `jsonErrors` reports it as an unknown property. On the other hand, the linter checks the schema for logical issues.

## See Also

- [Data Validation](/form-library/documentation/data-validation)
- [Conditional Logic and Dynamic Texts](/form-library/documentation/design-survey/conditional-logic)
