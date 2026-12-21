# survey-core/interview

> **Experimental.** `survey-core/interview` is experimental in its first release: its API may still
> change in a minor version, until a release drops this note.

Conducts a **survey** through a text interface: a chat widget, a voice front end or an AI agent. It
turns a live `SurveyModel` plus its data into **YAML inside Markdown**, accepts values back, and
reports the consequences of every answer: what became visible, hidden or required, and what failed
validation. The model evaluates `visibleIf`, `enableIf`, `requiredIf`, validators, dynamic panels and
matrices, so the consumer does not re-implement them.

It is a runtime for a *conversation*, not a renderer. It makes **no LLM calls** and has no prompts.
It has **no transport, no auth, no sessions and no persistence**: one interview is one object in one
process, and saving the answers (`survey.data`) is the caller's business. It **never re-implements
the survey logic**: every ordering, visibility and validation decision is asked of the `SurveyModel`.

The interview asks **one input at a time**: the model's own `questionsOnPageMode: "inputPerPage"`
mode, the same input a UI on the same model would show.

## Usage

```js
import { createInterview } from "survey-core/interview";
```

`survey-core/interview` is a separate entry point that treats `survey-core` as an **external**
dependency, so an application that only renders a survey never bundles it. CommonJS:
`require("survey-core/interview")`. UMD global: `SurveyInterview` (expects `Survey` on the page). The
two share one module closure, so the interview sees what the application customized: question types
registered in the `Serializer`, functions in `FunctionFactory.Instance`, and `settings`.

### The survey JSON, for a survey that needs no setup

```js
const interview = await createInterview({
  title: "Health check",
  elements: [
    { type: "text", name: "name", title: "Your name", isRequired: true },
    { type: "dropdown", name: "plan", title: "Plan", choices: ["basic", "gold"] },
    { type: "text", name: "concierge", title: "Concierge contact", visibleIf: "{plan} = 'gold'" }
  ]
});

console.log(interview.describe());
const result = await interview.answer("plan", "gold");
console.log(result.becameVisible);      // ["concierge"]
```

### The model, when anything about it has to be configured

```js
import { SurveyModel } from "survey-core";
import { createInterview } from "survey-core/interview";

const survey = new SurveyModel();
// Providers go in before the JSON is loaded: expressions and choicesByUrl requests run while the
// model is being built.
survey.dateProvider = { now: () => Date.now() };
survey.webProvider = {
  sendRequest: (request, onResponse) => {
    myFetch(request.url).then(body => onResponse({ status: 200, response: body }));
  }
};
survey.fromJSON(surveyJson);

survey.locale = "de";
survey.data = savedAnswers;                    // restore: conditions run, triggers do not
survey.setVariable("tier", "gold");
survey.onComplete.add((sender) => saveToMyBackend(sender.data));

const interview = await createInterview(survey, { timeout: 10000 });
```

### The model is yours

The interview conducts **one `SurveyModel` the integrator owns**. It sets exactly **one** property,
`questionsOnPageMode = "inputPerPage"`, and reads and writes everything else through the public
`Question` / `SurveyModel` surface, so a subclass of `SurveyModel` works as well.

* `firstPageIsStartPage`, `showPreviewBeforeComplete`, `checkErrorsMode`, `locale`,
  `clearInvisibleValues` and the rest stay as you set them.
* Everything a survey runs with (`data`, `locale`, variables, `dateProvider`, `webProvider`,
  `onServerValidateQuestions`, `onComplete`) is set on the model **before** the hand-over. The
  options carry only a [`timeout`](#options).
* Nothing is cached. A value written past the interview, by a UI on the same model or by your own
  code, is seen on the next call, and so is a `locale` you change afterwards.
* A UI may render the same model at the same time. It shows the input the interview asks for,
  because both read the model's single-input mode.
* The interview never disposes the model and holds nothing to release: drop the reference when you
  are done.

A model in the `"starting"` state is `start()`ed at creation: the single-input mode skips a start
page. If `start()` refuses, `createInterview` rejects with `startPageIncomplete` and the `names` of
the questions with errors: answer them, or set `firstPageIsStartPage` to `false`, before the
hand-over. A model handed over already `"completed"` is accepted: `current()` is `null`.

## API

Every mutating call returns a `Promise` that resolves once the model has settled: `choicesByUrl`
requests, asynchronous validators and expression functions, server validation and an asynchronous
`onCompleting` are waited for, so a result never describes a state that is about to change. The
settle also drains what the call created, such as a `choicesByUrl` request or an asynchronous
validator of a `defaultValue` in a row's [detail panel](#items-are-the-models-own-single-inputs).

The mutating calls, `answer()`, `skip()` and `complete()`, **run one at a time**. A call made while
another is settling starts once that one has resolved or rejected, so two calls sent without an
`await` between them behave as two sequential calls. A rejected call never blocks the next. A call
on an idle interview starts at once. A call made while `complete()` waits for an
`onServerValidateQuestions` handler waits too, up to the `timeout`. The reads, `current()` and
`describe()`, are synchronous and read the model as it is.

| Export | Description |
| --- | --- |
| `createInterview(survey, options?): Promise<IInterview>` | Takes a `SurveyModel` (used as is) or a survey JSON object (`new SurveyModel(json)`, nothing else configured). Anything else — a string, an array, `null`, a disposed model, a model from another copy of survey-core — is a `TypeError`, and so is an option other than `timeout`. |
| `interview.survey` | The model that was passed in. |
| `interview.current(): IInterviewItem \| null` | The first item that can be asked and is either unanswered or invalid; `null` when there is none. A synchronous read of settled state: it never moves the model, never runs a validator and never starts anything. |
| `interview.describe(): string` | The current item, the progress and the answers so far, as YAML in Markdown. |
| `interview.answer(value)` / `answer(name, value)` | Writes one answer, to the current item or to the item at the [address](#addresses) `name`, and reports the errors, what became visible, hidden or required, the next item, and the document. On a [summary step](#the-summary-step) it takes an action (`{ action: "add" }`, `remove`, `edit`, `done`) instead of a value. |
| `interview.skip()` | Leaves the current item unanswered and moves on. Refused for a required item. |
| `interview.complete()` | Validates every item, then calls `tryComplete()`. |
| `InterviewErrorCodes` | The frozen table of the codes the interview raises itself. A host localizes on the code. |

Nested inputs, inside dynamic panels, matrices, multiple texts and custom components, are answered
one at a time, each at its own [address](#addresses).

### Options

```ts
interface IInterviewOptions {
  timeout?: number;   // ms to wait for the model to settle; default 5000, 0 = do not wait
}
```

`timeout` is the only option. Any other key is a `TypeError` that names the keys. `undefined`,
`null` and `{}` mean the defaults; options that are not an object are a `TypeError` too.

`timeout` is wall-clock time and bounds each wait for the model to settle, chained operations
included. When it runs out, the call rejects with [`asyncTimeout`](#errors). The wait is for
`survey.getRunningAsyncOperations()`, not for `Question.isReady`: a question with a `choicesByUrl`
url stays un-ready forever if nothing sends the request.

`timeout: 0` never waits: the document shows what the model holds at that instant, with
`choicesUnknown: true` if the choices are still on their way. A failed request is
`choicesUnknown: true` as well, with the model's error text under `choicesError`, and so is a URL
whose `{placeholders}` are not answered yet.

### Errors

Every mutating call answers with an `errors` array of `{ name, message, code? }`.

| Field | Description |
| --- | --- |
| `name` | The address of the item the error is about, a container's or a panel's address for the errors of its own that `complete()` reports, or `""` when it is about the survey as a whole. |
| `message` | English, ready to show to a developer, **unless** there is no `code`: then it is the model's own localized error text, the string a rendered UI shows under the same input. |
| `code` | Present only for the errors the interview raises itself. The stable identifier a host localizes on, as it does on `SurveyLintReasons`: a message may be reworded, a code is API and is never renamed. |

`InterviewErrorCodes` is the whole table, frozen:

| Code | Raised when |
| --- | --- |
| `nothingToAnswer` | `answer(value)` or `skip()` with no current item: everything that can be asked is answered and valid. |
| `unknownQuestion` | `answer(name, value)` with a name that is not an item: it does not exist, it is invisible, or it is read-only by property and can never be answered. |
| `notAskable` | The item exists but cannot take a value: an `enableIf` turned it off — its own, or one of a panel, a page or a container it sits in (`disabled`) — it has no plain input — a file, a signature, an image picker (`unsupported`) — or it is a dynamic container with a `dataSource` or sits inside one (`reason: "dataSource"`). The message says which. |
| `notAChoice` | The value is not among the choices the item lists (`choices`, or a rating's `rateValues`), or it is a choice listed with `disabled: true` that the question does not already hold. Checked per element for a multi-select; `other` and `none` are choices like any other. Skipped when the item says `choicesUnknown`: the value is written unchecked, and the model keeps it. An item with `choices: []` refuses every value. A disabled choice that is already selected stays accepted, as the UI keeps a checked item checked: `["cat", "dog"]` with `cat` stored and disabled is accepted, `["cat", "dog"]` after `cat` was dropped is not. A value that differs from one choice only in case or surrounding spaces is written as that choice (see [the matching rule](#answer)); one that differs that way from several (`" a"` against `"a"` and `"A"`) is `notAChoice`. |
| `notANumber` | A string that is not a number, for an item whose value is a number. |
| `badFormat` | A value the input itself would not produce: a date-like `inputType` given anything but its shape — `date` `YYYY-MM-DD` (a valid date; a JavaScript `Date` is accepted too), `datetime-local` `YYYY-MM-DDTHH:mm[:ss]` (or a `Date`), `time` `HH:mm[:ss]`, `month` `YYYY-MM`, `week` `YYYY-Www` — or a value an input mask does not accept: it does not survive the mask unchanged, or leaves a `pattern` position unfilled (`"12"` for `999`), or lies outside the mask's own `min` / `max`, which the model does not check. A `numeric` or `currency` mask takes a number (`1.005` is refused at `precision: 2`), a `datetime` mask an ISO string in its `valueFormat`, and with `saveMaskedValue` either one or the exact text the input shows; see [Formats and masks](#formats-and-masks). Only the format otherwise: a well-formed date outside the question's `min` / `max` is the model's own validation error, without a code. |
| `tooLong` | A text longer than the input accepts (the question's `maxLength`, or the survey's `maxTextLength`) on a text, a comment or a multiple-text item. A text validator's `maxLength` is the model's own validation error instead, and the value is kept, as the model keeps it. |
| `tooManyChoices` | More selected choices than a checkbox's `maxSelectedChoices`, counted after the choices are matched (a choice sent twice is one). An answer-count validator's `maxCount` is the model's own validation error instead. |
| `badAction` | An action object (`{ action: "add" }`) sent to an item that takes a value, a plain value sent to a [summary step](#the-summary-step), an action the step does not offer, or a `remove` / `edit` without an `index` of an entry that exists. |
| `badAddress` | `answer(name, value)` with text that is not an [address](#addresses) at all, or with an index past the entries the container holds now. Only the summary step's `add` creates an entry. |
| `cannotAdd` | `{ action: "add" }` on a container that has reached its maximum count or has adding turned off. The error is named after the container. |
| `cannotRemove` | `{ action: "remove" }` on an entry the model offers no remove button for. The error is named after the container. |
| `requiredCannotSkip` | `skip()` on a required item. It stays current. |
| `invalidCannotSkip` | `skip()` on an optional item that has an error, a value a validator refuses. A skip keeps the value, and the value would still block `complete()`, so the item stays current; correct the value, or clear it with `answer(null)`, and then skip. |
| `completionBlocked` | A handler of `onCompleting` set `allow = false`. |
| `surveyCompleted` | `answer()` or `skip()` after the survey completed. |
| `startPageIncomplete` | `createInterview` rejects: the model shows a start page and `start()` refused to leave it. An `Error`, not an item error, carrying `names`. |
| `asyncTimeout` | A call, or `createInterview`, rejects: the model was still running an asynchronous operation when the [`timeout`](#options) ran out. An `Error`, not an item error, carrying `reason`, the operation type the model reported (`serverValidation`, `navigationHandler`, `validators`, `expressions`, `webChoices` or `dataSource`); `names`, the questions it was still running for (for `dataSource`, the container whose data source has not answered); and, for choices loading from a web service, the `urls` that have not answered. `names` and `urls` are there when the model reported them. |

An error with a code means **nothing was written**: the checks run before the value reaches the
model, and the same current item comes back.

The interview invents no prose for the interviewee. Every text a consumer sees is a localized model
string (a title, a choice text, an error text, an add-button caption) or a fixed YAML key. The
messages above are English only, for the developer or for an agent's next turn.

## Document format

`describe()` renders a plain object (`{ title, progress, answered, changes, errors, current }`) as
**YAML inside Markdown**: a heading and one fenced `yaml` block. A chat UI strips the heading and
renders the block; an agent parses the first fenced `yaml` block.
[The pet survey, end to end](#the-pet-survey-end-to-end) shows three documents.

* The heading is the survey's `processedTitle`; a survey with no title gets `# Survey`.
* The heading is **one line that cannot open a fence**, because the title may pipe in answers. Every
  line break (`\r\n`, `\r`, `\n`, `\v`, `\f`, U+0085, U+2028, U+2029) becomes a space, and a run of
  three or more backticks or tildes gets a backslash before each (`` \` `` and `\~` are CommonMark
  escapes and render as the plain characters). The heading is the only text outside the block.
* The sections come out in one fixed order: `progress`, `answered`, `changes`, `errors`, `current`.
* `progress` always carries both `answered` and `remainingRequired`.
* An optional section that carries nothing is **left out**: `answered` when nothing has been
  answered, `errors` when nothing failed, `changes` when all its lists are empty. Inside `changes`,
  each of `becameVisible`, `becameHidden` and `becameRequired` is left out when empty.
  `current: null` is written: "nothing left to ask" is information.
* `answered` maps an address to the raw value, in item order, and is the whole map: a checkbox answer
  is a sequence, a multiple-text answer a nested map, an answer with a comment the
  `{ value, comment }` object that `answer()` takes. An address that is not an identifier
  (`medications[0].dose`, `matrix.row.column`) is a quoted key. Skipped items are left out. A dynamic
  container appears under its own address, with its whole array as the value, once its
  [summary step](#the-summary-step) counts as answered; the inputs inside it are listed under their
  own addresses either way.
* `errors` is a sequence of `{ name, message }`, plus `code` for the errors the interview raises
  itself. `message` is the localized text the rendered UI shows for the same error.
* `current` is one item record: `name` (the [address](#addresses)), `type`, `title`, `description`,
  `required`, then the type-specific keys, then `entry` (the model's breadcrumb for the entry a nested
  input sits in) or `summary` (a container's [summary step](#the-summary-step)), and `error` last when
  the current answer failed validation. A key that carries nothing is not written: there is no
  `description: null` and no `disabled: false`. The one empty value written is `choices: []`: nothing
  can be chosen now (an empty `choicesFromQuestion` source, an empty list), and every value is refused
  with `notAChoice`. A list that cannot be enumerated is `choicesUnknown: true` instead, plus
  `choicesError` when a `choicesByUrl` request failed.
* `valueType` is **not** written: the choices, the input type or the constraints already say what a
  value is. The `IInterviewItem` records a host reads from `current()` and from a result carry it.

The item records, `current()` and a result's `current`, are plain strings, numbers, booleans, objects
and arrays, so `JSON.stringify` needs no replacer. `complete().data` is the exception: it is
`survey.data`, the model's own object, so a `Date` a host assigned as a value stays a `Date` there,
while every record the interview builds holds the model's normalized value.
`tests/interview/interviewJsonTests.ts` pins all of it.

### Quoting

The block is emitted by `toYaml`, a small emitter for what the documents use (maps, block and flow
sequences, scalars): no anchors, no tags, no block scalars, no multi-document streams. It guarantees
that **the value a consumer parses back is the value the survey holds**:

* A string a YAML parser would type as something else is double-quoted with JSON escaping: `"Yes"`,
  `"No"`, `"1"`, `"2024-01-01"`, `""`, `"true"`, `"~"`, a string that starts with an indicator
  (`- ? : , [ ] { } # & * ! | > ' " % @ \``) or with a space, ends with a space or a colon, or
  carries `: `, ` #`, a newline or a tab. `Dog`, `petType` and `Do you have a pet?` stay bare.
* YAML 1.1's rule applies too, for PyYAML and go-yaml v2: `y`, `n` (any case), `=`, `<<` and a
  base-60 number (`12:30`, `+1:2`, `1:2:3.5`) are quoted, as values and as keys.
* A string that holds DEL, a C1 control (0x80–0x9f, 0x85 included), U+2028, U+2029, U+FFFE, U+FFFF
  or a lone surrogate is quoted, and each of those characters is written as a `\uXXXX` escape.
* A root scalar that is `...`, or starts with `...` and whitespace, is quoted: the line would end the
  document.
* A multi-line string, such as an HTML description, is quoted with `\n` in it, never written as a
  block scalar.
* A sequence of scalars that fits in 80 columns is inline (`becameVisible: [petType, petAge]`);
  anything else is a block sequence, and a map inside one starts on its dash line (`- value: Dog`).
  In a flow sequence a string carrying `,` `[` `]` `{` `}` is quoted: `["a,b"]` is one value.
* Numbers, booleans and `null` are written as themselves; a non-finite number is quoted, so `NaN` and
  `Infinity` read back as the strings `"NaN"` and `"Infinity"`.

`tests/interview/interviewYamlTests.ts` pins every rule above and reads each fixture back with
`js-yaml`.

## Single-input mode

One item at a time: `current()` says what to ask, `answer()` writes it and reports what changed,
`skip()` moves past an optional item, `complete()` finishes.

### Items are the model's own single inputs

Every item is one input of the model's `questionsOnPageMode: "inputPerPage"` mode, which
`createInterview` sets. The mode puts one input on a page and splits the complex questions: a dynamic
panel into the questions of each panel, a matrix into its cells row by row, a multiple text into its
editors, a composite into its content questions. A dynamic container also gets a **summary step**,
the list of entries with add / remove / edit. So the interview and a UI on the same model never
disagree about what a question is.

The two host events that tune the mode tune the interview with it. `onCheckSingleInputPerPageMode`
turns nesting off for one question: the container becomes one input holding the whole array or
object, `answer()` takes that whole value, and there is no summary step. `onGetLoopQuestions` edits
the list of nested inputs: a question the host drops there is not an item, and its address answers
nothing. Both are set on the model before the hand-over.

The interview lists every input that exists, in document order, rebuilt from the survey's structure
on every call. That is not the mode's navigation list (`getSingleInputQuestions()`), which depends on
where the respondent is: once a container's summary step has been shown it returns the container
alone, and a dynamic panel lists only the panels that are incomplete or invalid. The progress, the
answered map and the change report follow the answers, not the navigation.

**A row's detail panel exists from the moment the row does.** A matrix creates a row's detail panel
lazily, at the row's first validation; until then the row's questions are its cells alone. The
interview creates the missing panels in the call that made the row visible: `createInterview` for
the rows there are at load, and every call that writes (a value that revealed a row through
`rowsVisibleIf`, a summary step's `add`) before it settles. So a detail question is an item from the
first `current()` on (`items[0].note` right after `items[0].sku`), and its `choicesByUrl` is drained
by the settle of the call that created the panel.

* **No read creates anything**: `current()` and `describe()` see a panel only once a call that
  writes has run.
* A row the matrix's `onHasDetailPanelCallback` excludes gets no panel, and a row whose panel exists
  is left as it is.
* The panel is created through `row.ensureDetailPanel()`, without expanding the row: with
  `detailPanelMode: "underRowSingle"` no other row collapses, and `onMatrixDetailPanelVisibleChanged`
  does not fire. The model still opens a row whose detail panel fails a validation, and
  `detailPanelShowOnAdding` still opens a new row, each with its event.
* Creating a panel has effects: `onCreateDetailPanelCallback` runs and `choicesByUrl` requests go
  out. A detail `defaultValue` reaches the question and `row.value` at once, and `survey.data` with
  the row's next write. A row nothing writes completes without it.

**The questions inside a choice are items of their own.** A radiogroup's or a checkbox's choice may
hold questions: `choices: [{ value: "Yes", elements: [{ type: "text", name: "petName" }] }, "No"]`.
The model shows them while the choice is selected and keeps their values at the top level of `data`,
under their own names: `{ hasPet: "Yes", petName: "Rex" }`. Such a question is an item right after
its owner, its name is its address, and it has no `entry` breadcrumb. Selecting the choice reports it
in `becameVisible`, deselecting it in `becameHidden`; the choice record does not announce it. It may
be anything a root may be: a container is filled as a root container is, a radiogroup with choice
questions of its own lists them after it, and a matrix among them gets its detail panels in the call
that selects the choice.

* The answer that selects a choice validates its questions with the owner. The interview leaves
  that run's errors off, as for a freshly added entry: an empty required question inside a choice is
  current without an error, and is an error at `complete()`.
* Deselecting the choice takes its questions out of every document. The model decides what happens
  to their values, by `clearInvisibleValues`: under the default `"onComplete"` a value survives the
  deselection and `complete()` drops it; `"onHidden"` drops it at once (the model clears a choice's
  questions only for an owner it has rendered, and the owner was the current input when it was
  answered). The interview does not clear what the model keeps.
* While a choice question is asked, the model's current single element is the **owner** (the
  outermost one for a choice inside a choice), which is what a UI on the same model shows: the panel
  under its choice. `current()` is the question all the same.
* A select question with choice questions **inside an entry** (a dynamic panel's template, a matrix's
  detail panel, a composite) keeps them at the top level of `data` too, one key shared by every
  entry. Until the model scopes them to the entry, the interview lists those questions nowhere, and
  `complete()` fails as the model's own validation does, with an error nobody can reach.

### Which item is current

`current()` is **the first item, in document order, that can be asked and is either unanswered or
invalid**, and `null` when there is none. An item cannot be asked when an `enableIf` turned it off,
its own or one of a panel, a page or a container it sits in (`disabled`); when it has no plain input,
such as a file, a signature or an image picker (`unsupported`); or when a data source owns its
records (`unsupported`, `reason: "dataSource"`).

This is not the mode's own navigation: `performNext()` goes to the input *after* the one the
respondent is on. So the interview selects the item and then **tells** the model: at the end of
`createInterview` and of every call that writes, `survey.currentSingleQuestion` and its nested
current input are set to the item, or, for a question inside a choice, to the choice's owner. When
nothing is left to ask, the model stays on the last input, where a respondent stands when they press
Complete.

One exception lasts one gesture: the `edit` action of a [summary step](#the-summary-step) opens an
entry that is answered and valid. That entry stays current until something is written; then the rule
applies again.

### When validators run

Validity is **persisted**: the errors an earlier validation left on the question, plus the
synchronous "required and empty" check. It is never computed on demand: `validate(false)` restarts
the asynchronous validators on every call and throws their result away.

Validators run only in these places, always keeping the errors and always followed by the settle:

* at `createInterview`, on every askable input that already holds a value, so a resumed answer that
  breaks a validator is invalid from the first `current()`. A container that holds a value validates
  its entries with it: a dynamic matrix stores an empty row as `{}`, as a dynamic panel stores an
  empty panel, so the entry of a dynamic panel that holds such a matrix is not empty;
* in `answer()`, on the input that was written;
* in `answer()`, on every input that held errors **before** the write: an expression validator or a
  `min`/`max` bound may depend on the value just written. An input that a `visibleIf` hides clears its
  own errors and is left alone;
* after every write (`answer()`, a summary step's action), on every input the call revealed that
  holds a value. Hiding it cleared its errors, and the value it kept (under the default
  `clearInvisibleValues`) is validated again. This covers a resumed value on a question hidden at
  `createInterview` too: an out-of-range `petAge` hidden and shown again is current again;
* on a container, after every `add` and `remove` of its [summary step](#the-summary-step): a
  `MinRowCountError`, a duplicated key, or a required container that has just lost its last entry;
* in `complete()`, on everything, containers and panels included.

In every run before `complete()`, an input that is empty, that the call did not write and that
carried no error before the call is left without one. An unanswered required input is an error at
`complete()`, not the moment its entry comes into being.

### Addresses

An **address** names an item: it is what `answer(name, value)` takes, what `errors[].name` and the
keys of the `answered` map carry, and what `current.name` is. A top-level question is its own name;
below it, the address says which container, which entry of it, and which input inside that entry.

| Input | Address | Value in `data` |
| --- | --- | --- |
| a top-level question | `email` | `data.email` |
| a question inside a selected choice | `petName` | `data.petName` |
| a question in panel *i* of a dynamic panel | `medications[0].dose` | `data.medications[0].dose` |
| a cell in row *i* of a dynamic matrix | `items[0].quantity` | `data.items[0].quantity` |
| a cell of a matrix dropdown | `matrix.row1.column1` | `data.matrix.row1.column1` |
| a row of a single-choice matrix | `satisfaction.price` | `data.satisfaction.price` |
| an item of a multiple text | `contact.email` | `data.contact.email` |
| a question of a composite component | `address.street` | `data.address.street` |
| the summary step of a dynamic container | `medications` | `data.medications`, the whole array |
| nested containers | `orders[1].items[0].sku` | as written |
| a container whose nesting the host turned off | `medications` | the whole array or object |

* A question inside a choice is its bare name, as the tester's `nameOf` gives it, because the model
  keeps its value there: `hasPet.petName` names nothing in `data`. It answers only while its choice is
  selected; after a deselection, `answer("petName", …)` is `unknownQuestion`.
* A segment matches a question by its **`name`**, never by `getValueName()`. A question with a
  `valueName` is addressed by its name, and its value lands under the `valueName`.
* An index counts the entries the interviewee **sees** (`visiblePanels`, `visibleRows`): the list the
  summary step numbers and `remove` and `edit` index. It is a position in that list, not an index into
  the value. With a `templateVisibleIf` hiding the first panel, `meds[0]` is the second record of
  `data.meds`; a `rowsVisibleIf` works the same way.
* A **sort** puts the entries in its order: after `sort("c", "asc")` on a matrix holding the rows `b`,
  `a`, `c`, `m[0].note` is the row of `a`, which is `data.m[1]`. A **`filterExpression`** leaves out
  the entries that fail it: with `"{dose} notempty"` and only the second and third panels holding a
  dose, `meds[0]` is the second panel, `meds[1]` the third, `meds[2]` is `badAddress`, and the first
  panel has no address and is never asked. Its value stays in `data`.
* An index past the entries that exist is `badAddress`: an entry comes into being through the
  summary step's `add`, never by answering an address.
* The entry cannot be left out. A dynamic panel or a dynamic matrix followed by another segment
  carries an index, and a matrix dropdown is followed by a row: `medications.dose`, `items.quantity`
  and `matrix.column1` are `badAddress`. The container's name alone is its summary step. A name after
  a matrix dropdown that is neither a row nor a column (a hidden row, a typo) is `unknownQuestion`.
* A segment that carries a `.`, a `[`, a `]` or a `"` is written as a double-quoted JSON string:
  `contact."e.mail"`, `matrix."row.one".c1`.
* A revisit works wherever the model is. The mode's navigation list drops a panel that is complete
  and valid; the interview's list does not, so `answer("medications[0].dose", "15mg")` writes it and
  moves the model there.
* The **depth** of a question is the number of containers above it: a root is at depth 0,
  `orders[1].items[0].sku` at 2. A question deeper than 20 containers has no address, no item and no
  record, and an address of more than 21 segments is `badAddress`.

The grammar is the twin of the tester's target names (`SurveyTestTargets.nameOf` / `resolve` in
`survey-core/tester`), and `tests/interview/interviewAddressTests.ts` pins the two against each
other. Two differences: the interview indexes the entries a respondent sees, where the tester indexes
`panels` for a dynamic panel (both index `visibleRows` for a dynamic matrix, so the two differ only
under a `templateVisibleIf`); and the tester's grammar has no quoted form and no name at all for a
multiple-text item or a composite's content question.

### The summary step

A dynamic panel or a dynamic matrix is not answered with a value. The mode gives it a **summary
step**, the list of entries with add / remove / edit that a UI on the same model shows. The interview
hands it over as one item, last among the container's inputs, and first again once it has been shown:

```yaml
current:
  name: medications
  type: paneldynamic
  title: Medications
  required: false
  summary:
    entries:
      - index: 0
        title: Aspirin           # the model's own entry title
        canRemove: true
      - index: 1
        title: Panel 2
        canRemove: true
    canAdd: true
    addText: Add new             # the model's localized add caption
```

`constraints.minCount` / `maxCount` are on the item when the container declares them. A subclass of
`QuestionPanelDynamicModel` or `QuestionMatrixDynamicModel` registered under a type name of its own
gets the same summary step; the item's `type` is that name.

Every string in it is the model's. The entry title is the processed `templateTitle` (`{panel.name}`
is why the entry above reads "Aspirin"), or `"Panel {panelIndex}"` / `"Row {rowIndex}"` / the row
name; `addText` is `addPanelText` / `addRowText`. With no entries, `entries` is left out and the
container's `noEntriesText` / `noRowsText` takes its place. `canAdd` and `canRemove` are the model's
`canAddPanel` / `canRemovePanel`, `canAddRow` / `canRemoveRow`.

`answer()` on a summary step takes an **action**, not a value:

| Action | Does | Then current is |
| --- | --- | --- |
| `{ action: "add" }` | Adds an entry, through the model's own add. | the new entry's first input |
| `{ action: "remove", index }` | Removes that entry. | the summary step again |
| `{ action: "edit", index }` | Opens that entry. | its first input, **even though it is answered** — the one place the current follows the model instead of the rule, until something is written |
| `{ action: "done" }` | Says the list is finished. | the next item |

* **`done` is the interview's own**; the model has no notion of it. A container is not finished
  because it holds entries, so the step counts as answered when, and only when, the interviewee says
  `done`. Adding, removing or editing an entry afterwards re-opens it, and `done` is asked for again.
* A **required container with no entries is invalid** by the model's own rule, so `done` does not
  get past it: the step stays current and `complete()` reports it.
* The container's own errors (`MinRowCountError`, a required container left empty) are reported
  under the container's address and shown on its summary step. An error on a question inside an
  entry, `KeyDuplicationError` among them, is reported at that question's address. A duplicated key
  is reported under every entry that carries it, the first one included.
* **Removing never prompts.** The summary's buttons go through `removePanelUI` / `removeRowUI`, which
  consult `confirmDelete` and may open a dialog nobody answers. The action uses the data-level calls,
  after checking that the model offers the entry a remove button. Asking "remove Aspirin?" first is
  the consumer's job.

### `answer()`

```js
await iv.answer("Yes");             // the current item
await iv.answer("petType", "Dog");  // by address: a revisit
```

Before anything is written, the interview makes the checks a UI makes and the model does not: the
model accepts whatever it is assigned. A value outside the listed choices is `notAChoice`, a
non-numeric string for a number is `notANumber`, an action object where a value belongs is
`badAction`, and so on through the [error codes](#errors). Each writes nothing and comes back with its
code and the same current item. A scalar answer to a question whose value is an array is **wrapped**
silently: a voice consumer says "Dog" and means `["Dog"]`.

A value is matched against the choices in two passes, and the first that finds something wins.
**Exact** (case and spaces kept, as the model compares) writes the value as sent. **Normalized**, only
when nothing matched exactly (case ignored, surrounding spaces trimmed), writes the one matching
choice's own `value`: `"yes"` and `" Yes"` for the choice `"Yes"` write `"Yes"`, with no error, and
the interview moves on as for an exact match. A variant that matches several choices is
`notAChoice`; with choices `"a"` and `"A"`, `"a"` and `"A"` are exact matches and are written as
sent. The same rule applies to every element of an array and to a rating's `rateValues`. A choice
sent twice in one array (`["dog", "Dog"]`, or `["Dog", "Dog"]`) is selected once, so it never counts
twice against `minSelectedChoices` or `maxSelectedChoices`.

An item that accepts a comment (the `other` choice, a comment area) takes the object form, and
reports it back the same way:

```js
await iv.answer({ value: "other", comment: "Ferret" });
// answered: { pet: { value: "other", comment: "Ferret" } }, data: { pet: "other", "pet-Comment": "Ferret" }
```

The value goes in through the question, never through `survey.data`, so triggers, `setValueIf`,
calculated values and conditions run at every nesting level as they do for a respondent. Then the
written input is validated, the model settles, and the result is assembled:

```ts
{
  errors,           // the written input's errors, or the one pre-check error
  becameVisible,    // addresses that were not being asked for before this call and are now
  becameHidden,     // the reverse
  becameRequired,   // required now, and not required-and-visible before
  current,          // the next item, or null
  describe          // the document, with the changes and the errors in it
}
```

An `enableIf` that turns true is not `becameVisible`: the item was listed before, as `disabled`. That
holds for a question's own `enableIf` and for one of a panel, a page or a container it sits in.

An input that stays invalid keeps its value (55 stays in the box with the error under it), and
`current()` stays on it. A question that went invisible had its value cleared by the model if the
survey says so (`clearInvisibleValues`); either way `answered` no longer lists it.

**Navigation-time triggers do not fire.** `"complete"` and `"skip"` triggers fire from
`performNext()`, when a respondent *leaves* an input. The interview never calls `performNext()`, so
they stay un-fired; value triggers (`setvalue`, `copyvalue`, `runexpression`) fire from the write
itself. A host that wants the navigation ones puts the model back on the input it answered and
navigates it:

```js
await iv.answer("go");
iv.survey.currentSingleQuestion = iv.survey.getQuestionByName("q1");
iv.survey.performNext();
```

### `skip()`

`skip()` marks the current item as passed over and selects the next one; the model has no notion of
a skip. A **required** item is refused with `requiredCannotSkip` and stays current. The value the
input holds is **not** erased, so an optional item with an error (`55` against a maximum of 40) is
refused with `invalidCannotSkip` and stays current too: the kept value would still block
`complete()`. Correct it, or clear it with `answer(null)`, and then skip. Answering a skipped item
un-skips it, and a skipped item that a `requiredIf` turns required is asked again.

A skipped item is left out of the `answered` map and counts as done for `progress.answered`.

A skip belongs to the input, not to its address. Removing `medications[0]` does not hand the skip of
`medications[0].dose` to the entry that moves into position 0: that entry's dose is still asked. A
single-choice matrix row is kept by the matrix and the row name, because the matrix rebuilds the
questions it asks its rows with. Under a **sort** the model hands its row objects to other records,
and a skip there follows the position.

### `complete()`

1. Every askable item is validated and the model settles. A required item that was never answered is
   an error **here** and nowhere else. The panels the items sit in are checked too (a required panel
   whose questions are all empty, an `onValidatePanel` error), which `tryComplete()` alone would let
   through. A panel's error is named after the panel: `contact` on a page, `people[0].contact` inside
   an entry of a dynamic panel. Any error ends the call with
   `{ completed: false, errors, data, completedHtml: "" }` and the survey still running.
2. With no errors, the model is moved to its last input and `survey.tryComplete()` runs, **not**
   `doComplete()`: only `tryComplete()` fires `onServerValidateQuestions` and waits until the host
   calls `options.complete()`.
3. The call settles again (an asynchronous `onCompleting`, the server validation and an asynchronous
   `onComplete` are waited for) and answers with `completed`, the errors the server added under their
   questions' addresses, `data`, and `completedHtml` (the model's `processedCompletedHtml`). An
   `onCompleting` handler that sets `allow = false` produces `completionBlocked`.

After the completion `current()` is `null`, `answer()` and `skip()` return `surveyCompleted`, and
`describe()` still renders the final progress and answers. Completing an already completed survey is
a no-op with the same answer.

### The pet survey, end to end

```js
const iv = await createInterview(petSurveyJson);
iv.describe();
```

````markdown
# Pet survey

```yaml
progress:
  answered: 0
  remainingRequired: 1
current:
  name: hasPet
  type: radiogroup
  title: Do you have a pet?
  required: true
  choices:
    - value: "Yes"
    - value: "No"
```
````

```js
const res = await iv.answer("Yes");
// res.becameVisible: ["petType", "petAge"], res.becameRequired: ["petType"]
```

````markdown
# Pet survey

```yaml
progress:
  answered: 1
  remainingRequired: 1
answered:
  hasPet: "Yes"
changes:
  becameVisible: [petType, petAge]
  becameRequired: [petType]
current:
  name: petType
  type: dropdown
  title: What kind?
  required: true
  choices:
    - value: Dog
    - value: Cat
    - value: Other
```
````

```js
await iv.answer("petType", "Dog");
await iv.answer(55);          // petAge, which is bounded at 40
```

````markdown
# Pet survey

```yaml
progress:
  answered: 2
  remainingRequired: 0
answered:
  hasPet: "Yes"
  petType: Dog
  petAge: 55
errors:
  - name: petAge
    message: The value should not be greater than 40
current:
  name: petAge
  type: text
  title: Pet age (years)
  required: false
  inputType: number
  constraints:
    min: 0
    max: 40
  error: The value should not be greater than 40
```
````

`answer(4)` clears the error, `current()` becomes `null`, and `complete()` answers
`{ completed: true, data: { hasPet: "Yes", petType: "Dog", petAge: 4 } }`.

### A dynamic panel, end to end

```js
const iv = await createInterview({
  title: "Health check",
  elements: [{
    type: "paneldynamic", name: "medications", title: "Medications", templateTitle: "{panel.name}",
    panelCount: 0,
    templateElements: [
      { type: "text", name: "name", title: "Name", isRequired: true },
      { type: "text", name: "dose", title: "Dose" }
    ]
  }]
});
iv.describe();
```

````markdown
# Health check

```yaml
progress:
  answered: 0
  remainingRequired: 0
current:
  name: medications
  type: paneldynamic
  title: Medications
  required: false
  summary:
    noEntriesText: "No entries yet.\nClick the button below to add a new entry."
    canAdd: true
    addText: Add new
```
````

```js
const added = await iv.answer({ action: "add" });
// added.becameVisible: ["medications[0].name", "medications[0].dose"]
// added.becameRequired: ["medications[0].name"], added.current.name: "medications[0].name"
await iv.answer("Aspirin");
const filled = await iv.answer("10mg");
```

````markdown
# Health check

```yaml
progress:
  answered: 2
  remainingRequired: 0
answered:
  "medications[0].name": Aspirin
  "medications[0].dose": 10mg
current:
  name: medications
  type: paneldynamic
  title: Medications
  required: false
  summary:
    entries:
      - index: 0
        title: Aspirin
        canRemove: true
    canAdd: true
    addText: Add new
```
````

```js
await iv.answer({ action: "done" });
// current() is null; answered now carries "medications" as well, the whole array
await iv.complete();
// { completed: true, data: { medications: [{ name: "Aspirin", dose: "10mg" }] } }
```

### A matrix dropdown, end to end

A matrix dropdown has a fixed set of rows: its cells are items, in row order, and there is **no**
summary step.

```js
const iv = await createInterview({
  elements: [{
    type: "matrixdropdown", name: "matrix", title: "Matrix", rows: ["row1", "row2"],
    columns: [{ name: "column1", title: "Rating", cellType: "dropdown", choices: ["low", "high"] }]
  }]
});
iv.describe();
```

````markdown
# Survey

```yaml
progress:
  answered: 0
  remainingRequired: 0
current:
  name: matrix.row1.column1
  type: dropdown
  title: Rating
  required: false
  choices:
    - value: low
    - value: high
  entry: row1
```
````

`answer("low")` moves to `matrix.row2.column1` with `entry: row2`; answering that one leaves
`current()` at `null` and `data.matrix` as `{ row1: { column1: "low" }, row2: { column1: "high" } }`.
`entry` is the row name here, a processed `templateTitle` in a dynamic panel, `"Row 1"` in a dynamic
matrix.

### A question inside a choice, end to end

```js
const iv = await createInterview({
  title: "Pets",
  elements: [
    { type: "radiogroup", name: "hasPet", title: "Do you have a pet?", choices: [
      { value: "Yes", elements: [{ type: "text", name: "petName", title: "Pet name", isRequired: true }] },
      "No"
    ] },
    { type: "text", name: "note", title: "Note" }
  ]
});
const res = await iv.answer("Yes");
// res.becameVisible: ["petName"], res.becameRequired: ["petName"]
```

````markdown
# Pets

```yaml
progress:
  answered: 1
  remainingRequired: 1
answered:
  hasPet: "Yes"
changes:
  becameVisible: [petName]
  becameRequired: [petName]
current:
  name: petName
  type: text
  title: Pet name
  required: true
```
````

```js
await iv.answer("Rex");      // current: note
await iv.skip();             // current: null
await iv.complete();
// { completed: true, data: { hasPet: "Yes", petName: "Rex" } }
```

### Addresses shift when an entry is removed

An address is a position. Removing entry 0 of three moves the two entries after it down, so
`medications[2].*` becomes `medications[1].*`. The change report is over addresses: the highest ones
stop being asked for and are listed in `becameHidden`, and an address that was visible stays visible
although the answer under it is now a different entry's.

```js
await iv.answer({ action: "remove", index: 0 });
// becameHidden: ["medications[2].name", "medications[2].dose"]
// answered: { "medications[0].name": "Ibuprofen", ... } - what was medications[1]
```

**A consumer keys on the addresses of the current document, never on ones it remembers from an
earlier turn.**

## Formats and masks

An input mask shows one text and stores another. In a de-DE survey a date input shows `01.05.2024`
and stores `"2024-05-01"`, and a currency input shows `1.234,5 €` and stores `1234.5`. The
description and the checks on write deal in the **stored** value.

**Where the formats come from.** `survey.locale`, then `survey.regionalFormat.locale`, then the
overrides in `survey.regionalFormat`, then the question's own `maskSettings`. The interview reads the
result off each question's mask, so a `maskSettings` override always wins. Nothing is cached: a
change of the locale or the regional format between two calls shows in the next document and changes
what the next write accepts. A mask the input type ignores (any `inputType` but `text` and `tel`) is
not described and not checked.

`constraints.mask` reports what the mask resolved, each key only for the mask types that use it:

```yaml
constraints:
  mask:
    type: currency
    decimalSeparator: ","
    thousandsSeparator: .
    precision: 2
    currencySymbol: €
    currencyPattern: "# @"
    example: 1.234,5 €
```

* `pattern`: a pattern mask's pattern, or a datetime mask's display pattern (`dd.mm.yyyy`).
* `valueFormat` (datetime): the ISO shape stored: `YYYY-MM-DDTHH:mm:ss`, `YYYY-MM-DDTHH:mm`,
  `YYYY-MM-DD`, `YYYY-MM`, `YYYY`, `HH:mm:ss` or `HH:mm`, the first whose sample comes back unchanged
  through the mask. A pattern that stores nothing readable (`mm/dd`, `HH`) has none, and every value
  is refused.
* `decimalSeparator`, `thousandsSeparator`, `precision`, `allowNegativeValues: false`, and `example`,
  1234.5 as the input shows it, when it is within the bounds (numeric, currency).
* `currencySymbol`, `currencyPattern` (currency).
* `min`, `max`: the mask's bounds.
* `saveMaskedValue: true`: the model stores the text the input shows.

**What `answer()` accepts.** One accepted form per question, and only a value that survives the mask
unchanged:

| Mask | Without `saveMaskedValue` | With `saveMaskedValue` |
| --- | --- | --- |
| `numeric`, `currency` | a number: `1234.5`. Text is refused, the input's own (`"1.234,5"`) included, and so is a number the mask changes — `1.005` at `precision: 2`, `-5` with `allowNegativeValues: false` | a number, stored as the mask formats it (`1234.5` → `"1.234,5 €"`), or that exact text. `"1.234,50 €"` is refused: the input would store `"1.234,5 €"`, and the message says so |
| `datetime` | an ISO string in `valueFormat`: `"2024-05-01"`. The display text (`"01.05.2024"`) is refused — `05/01/2024` is May in one locale and January in another — and so is an ISO value the mask changes: seconds for `HH:MM`, none for `HH:MM:ss`, a two-digit year in another century | the ISO string, stored as the mask formats it (`"2024-05-01"` → `"01.05.2024"`), or that exact text |
| `pattern` | text that fills the pattern | the same |

The mask's `min` / `max` are checked too, since the model does not: `150` against `max: 100` is
`badFormat`, and the message names the bounds. A datetime value is compared with a bound as ISO text,
each cut to the shorter of the two, so `"2024-12-31T10:30"` is within `max: "2024-12-31"`.

## Source layout

| File | Responsibility |
| --- | --- |
| `interview-types.ts` | The public interfaces: options, item, summary, action, error, changes, result, complete result and `IInterview`. The document type, `IInterviewDocument`, is declared here too and is internal. |
| `question-description.ts` | `describeQuestion()`: one plain record per question, read through the live model, which every item extends. Internal. |
| `interview.ts` | `createInterview` (model intake, the one property it sets, the start page) and the `Interview` class: the selection rule, the calls and the document. |
| `interview-items.ts` | The inventory of the model's single inputs, the questions inside a selected choice included; the item records; the answered / valid / errors predicates; and the one function that makes an input current. |
| `interview-address.ts` | The address grammar in both directions: derived from a nested question by walking its containers, and resolved against the live model. The twin of the tester's `test-targets.ts`. |
| `interview-summary.ts` | A dynamic container's summary step: the entries, the add caption and the "no entries" line as the model words them, and the four actions. |
| `interview-values.ts` | The checks of a value before it reaches the model: choices, numbers, formats, masks, lengths and counts. |
| `interview-dynamic.ts` | The one place that knows a dynamic container is a dynamic panel or a dynamic matrix: the checks, the entries and an entry's position, the remove, and whether a data source owns the records. |
| `interview-detail.ts` | The pass every settle starts with: it creates the missing detail panel of every visible row in every matrix reachable from the roots, the questions of a selected choice included. |
| `interview-state.ts` | The state the model has no notion of: the skipped set, and the snapshot / diff pair behind the change report. |
| `interview-errors.ts` | `InterviewErrorCodes`, frozen, and one composing function per code. |
| `interview-async.ts` | `settle()`: every mutating call ends with it before it reads the state it returns. An adapter over `src/utils/survey-async.ts`; the timeout error is the interview's own. |
| `yaml.ts` | `toYaml()`: the emitter, a pure function of plain data, with no options. The quoting rules live here. |
| `render.ts` | `renderInterviewDocument()`: the document as a Markdown heading and one fenced `yaml` block. Nothing else writes Markdown or YAML. |

`src/interview/**` imports nothing but `"survey-core"`, its own files and `src/utils/survey-async.ts`
(shared with `survey-core/tester`); nothing else under `src/` and no public entry point reaches it.
`tests/interview/interviewIsolationTests.ts` pins this, including that every value imported from
`"survey-core"` is exported by `"survey-core"`.

## Build and test

```bash
npm run build             # survey-core itself — required first
npm run build:interview   # rollup -c rollup.interview.config.mjs (part of npm run build:all)
npx vitest run tests/interview
```

`build:interview` resolves `survey-core` types through `./build`, so it fails on a clean checkout
unless `npm run build` ran before it. It emits `build/interview.js`, `build/interview.min.js`,
`build/fesm/interview.mjs` and `build/typings/entries/interview.d.ts`, reached through the
`"./interview"` entry of the package's exports map.
