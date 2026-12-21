# survey-core/interview

> **Experimental.** `survey-core/interview` is experimental in its first release: its API may still
> change in a minor version, until a release drops this note.

Conducts a **survey** through a text interface. A chat widget, a voice front end or an AI agent
that fills a survey today gets the survey JSON and has to re-implement `visibleIf`, `enableIf`,
`requiredIf`, validators, dynamic panels and matrices — and gets them wrong. `SurveyModel` already
runs in Node and already evaluates all of it. This module turns a live model plus the current data
into **YAML inside Markdown**, accepts values back, and reports the consequences of every answer:
what became visible, what became hidden, what became required, what failed validation.

It is a Node runtime for a *conversation*, not a renderer:

* it makes **no LLM calls** and has no prompts — the consumer talks to its own model;
* it has **no transport, no auth, no sessions and no persistence** — one interview is one object in
  one process, and saving the answers is `survey.data`, the caller's business;
* it **never re-implements the survey logic** — every ordering decision, every visibility decision
  and every validation is asked of the `SurveyModel`.

The interview asks **one input at a time**: the model's own `questionsOnPageMode: "inputPerPage"`
mode, the same input a UI on the same model would show.

## Usage

```js
import { createInterview } from "survey-core/interview";
```

`survey-core/interview` is a separate entry point that treats `survey-core` as an **external**
dependency, so it is never pulled into the bundle of an application that only renders a survey.
CommonJS: `require("survey-core/interview")`. UMD global: `SurveyInterview` (expects `Survey` on
the page). Because the two share one module closure, the interview sees what the application
customized: question types registered in the `Serializer`, functions in `FunctionFactory.Instance`,
and `settings`.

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

The interview conducts **one `SurveyModel` the integrator owns**. It sets exactly **one** property
of it — `questionsOnPageMode = "inputPerPage"`, the mode it drives — and reads and writes everything
else through the public `Question` / `SurveyModel` surface, so a subclass of `SurveyModel` is
transparent to it.

* `firstPageIsStartPage`, `showPreviewBeforeComplete`, `checkErrorsMode`, `locale`, `clearInvisibleValues`
  and the rest stay whatever you set. The interview never writes them.
* Everything a survey needs in order to run — `data`, `locale`, variables, `dateProvider`,
  `webProvider`, `onServerValidateQuestions`, `onComplete` — is set on the model **before** the
  hand-over. That is why the options carry nothing but a `timeout`: there is no second place to
  configure a survey. Any other key — `{ data }`, `{ locale }` — is a `TypeError` that names it, so
  a setting is never dropped without a word.
* Nothing is cached. A value written past the interview — by a UI rendering the same model, by your
  own code — is seen on the next call, and so is a `locale` you change afterwards.
* A UI may render the same model at the same time. The input the interview asks for is the input
  that UI shows, because both read the model's single-input mode.
* `dispose()` drops the interview's own state — the set of items the interviewee skipped — and
  **leaves the model alone**. Disposing the model is the owner's call.

The one thing the interview does to the state of the model at creation, besides the mode: a model
in the `"starting"` state is `start()`ed, because a start page is a UI concept that the single-input
mode skips and an interview would otherwise never get past it. If a required question on the start
page is empty, `start()` refuses and `createInterview` rejects with an `Error` carrying
`code: "startPageIncomplete"` and `names`, the questions with errors — answer them, or set
`firstPageIsStartPage` to `false`, before the hand-over. A model handed over already `"completed"`
is accepted: `current()` is `null` and there is nothing left to ask.

## API

Every mutating call returns a `Promise`: `choicesByUrl` goes out over the network, and asynchronous
validators, asynchronous expression functions, server validation and an asynchronous `onCompleting`
all hand control back while the model is still deciding. A call resolves once the model has settled,
so what it describes is never a state that is about to change. The settle also covers what the call
brought into being: a row's [detail panel](#items-are-the-models-own-single-inputs) the call created
— a `choicesByUrl` of a detail question, an asynchronous validator of its `defaultValue` — is
drained by the same call.

The mutating calls of one interview — `answer()`, `skip()` and `complete()` — **run one at a
time**. A call made while another is still settling starts once that one has resolved or rejected,
so two calls sent without an `await` between them answer exactly as two sequential calls do; a
rejected call never blocks the next. A call on an idle interview starts at once. A call made while
`complete()` waits for an `onServerValidateQuestions` handler therefore waits too, up to the
`timeout`. The reads — `current()`, `describe()`, `getSingleDocument()` — stay synchronous and read
the model as it is.

| Export | Description | Arrives in |
| --- | --- | --- |
| `createInterview(survey, options?): Promise<IInterview>` | Takes a `SurveyModel` (used as is) or a survey JSON object (`new SurveyModel(json)`, nothing else configured). Anything else — a string, an array, `null`, a disposed model, a model from another copy of survey-core — is a `TypeError`, and so is an option other than `timeout`. | tier 02 |
| `interview.survey` | The model that was passed in. | tier 02 |
| `interview.data` | `survey.data`. | tier 02 |
| `interview.dispose()` | Drops the interview's own state. The model is untouched. | tier 02 |
| `interview.current(): IInterviewItem \| null` | The first item that can be asked and is either unanswered or invalid; `null` when there is none. A synchronous read of settled state — it never moves the model and never runs a validator. | tier 04 |
| `interview.describe(): string` | The current item, the progress and the answers so far, as YAML in Markdown. | tier 03 / 04 |
| `interview.getSingleDocument(): IInterviewDocument` | The same state as **data**: the very object `describe()` renders. Plain records only, so `JSON.stringify` of it is the JSON form of that document. | tier 03 / 04 |
| `interview.answer(value)` / `answer(name, value)` | Writes one answer — to the current item, or to the item at the [address](#addresses) `name` — and reports the consequences: the errors, what became visible, hidden or required, the next item, and the document. On a [summary step](#the-summary-step) it takes an action (`{ action: "add" }`, `remove`, `edit`, `done`) instead of a value. | tier 04 / 06 |
| `interview.skip()` | Leaves the current item unanswered and moves on. Refused for a required item. | tier 04 |
| `interview.complete()` | Validates every item, then calls `tryComplete()`. | tier 04 |
| `toYaml(value, options?): string` | The emitter the documents are written with — plain data in, YAML out. Exported so that a host rendering its own text from the item records quotes exactly the way `describe()` does. | tier 03 |
| `InterviewErrorCodes` | The frozen table of the codes the interview raises itself. A host localizes on the code. | tier 04 |

Nested inputs — inside dynamic panels, matrices, multiple text and custom components — are answered
one at a time, each at its own [address](#addresses).

### Options

```ts
interface IInterviewOptions {
  timeout?: number;   // ms to wait for the model to settle; default 5000, 0 = do not wait
}
```

`timeout` is the only option. Any other key is a `TypeError` that names the keys: data, a locale and
everything else a survey runs with are set on the model before the hand-over (see
[The model is yours](#the-model-is-yours)). `undefined`, `null` and `{}` mean the defaults; options
that are not an object are a `TypeError` too.

`timeout` is wall-clock time and it bounds each wait for the model to settle, chained operations
included. When it runs out, the call rejects with an `Error` carrying `code: "asyncTimeout"`, the
`reason` the model reported (one of its six operation types: `serverValidation`, `navigationHandler`,
`validators`, `expressions`, `webChoices`, `dataSource`), the `names` of the questions it was still
running for (for `dataSource`, the container whose data source has not answered) and, for choices
loading from a web service, the `urls` that have not answered. `timeout: 0` never waits:
the interview then describes whatever the model holds at that instant — `choicesUnknown: true`, if
the choices are still on their way. A request that failed is `choicesUnknown: true` as well, with the
model's error text under `choicesError`; so is a URL whose `{placeholders}` are not answered yet.

`Question.isReady` is deliberately not waited for: a question with a `choicesByUrl` url is un-ready
from the moment it has the url and stays un-ready forever if nothing ever sends the request. What is
waited for is `survey.getRunningAsyncOperations()`, the one place in survey-core that enumerates the
asynchronous mechanisms.

### Errors

Every mutating call answers with an `errors` array of `{ name, message, code? }`.

| Field | Description |
| --- | --- |
| `name` | The address of the item the error is about, a container's or a panel's address for the errors of its own that `complete()` reports, or `""` when it is about the survey as a whole. |
| `message` | English, ready to show to a developer — **unless** there is no `code`, in which case it is the model's own localized error text, the string a rendered UI shows under the same input. |
| `code` | Present only for the errors the interview raises itself. The stable identifier a host localizes on, the way it localizes on `SurveyLintReasons`: a message is prose and may be reworded, a code is API and is never renamed. |

`InterviewErrorCodes` is the whole table, frozen:

| Code | Raised when |
| --- | --- |
| `nothingToAnswer` | `answer(value)` or `skip()` with no current item — everything that can be asked is answered and valid. |
| `unknownQuestion` | `answer(name, value)` with a name that is not an item: it does not exist, it is invisible, or it is read-only by property and can never be answered. |
| `notAskable` | The item exists but cannot take a value: an `enableIf` turned it off — its own, or one of a panel, a page or a container it sits in (`disabled`) — it has no plain input — a file, a signature, an image picker (`unsupported`) — or it is a dynamic container with a `dataSource` or sits inside one (`reason: "dataSource"`). The message says which. |
| `notAChoice` | The value is not among the choices the item lists — `choices`, or a rating's `rateValues` — or it is a choice listed with `disabled: true` that the question does not already hold. Checked per element for a multi-select; `other` and `none` are choices like any other; skipped entirely when the item says `choicesUnknown` — a value is then written unchecked, and the model keeps it too, because it does not judge a value without a usable list. An item with `choices: []` refuses every value: nothing can be chosen now, and the model would clear what was written. A disabled choice that is already selected stays accepted, as the UI keeps a checked item checked: `["cat", "dog"]` with `cat` stored and disabled is accepted, `["cat", "dog"]` after `cat` was dropped is not. A value that differs from one choice only in case or surrounding spaces is not an error — the choice's own value is written (see [the matching rule](#items-are-the-models-own-single-inputs)) — but one that differs that way from several (`" a"` against `"a"` and `"A"`) is `notAChoice`. |
| `notANumber` | A string that is not a number, for an item whose value is a number. |
| `badFormat` | A value the input itself would not produce: a date-like `inputType` given anything but its shape — `date` `YYYY-MM-DD` (a valid date; a JavaScript `Date` is accepted too), `datetime-local` `YYYY-MM-DDTHH:mm[:ss]` (or a `Date`), `time` `HH:mm[:ss]`, `month` `YYYY-MM`, `week` `YYYY-Www` — or a value an input mask does not accept: it does not survive the mask unchanged, or leaves a `pattern` position unfilled (`"12"` for `999`), or lies outside the mask's own `min` / `max`, which the model does not check. A `numeric` or `currency` mask takes a number (`1.005` is refused at `precision: 2`), a `datetime` mask an ISO string in its `valueFormat`, and with `saveMaskedValue` either one or the exact text the input shows; see [Formats and masks](#formats-and-masks). Only the format otherwise: a well-formed date outside the question's `min` / `max` is the model's own validation error, without a code. |
| `tooLong` | A text longer than the input accepts — the question's `maxLength`, or the survey's `maxTextLength` — on a text, a comment or a multiple-text item. A text validator's `maxLength` is the model's own validation error instead, and the value is kept, as the model keeps it. |
| `tooManyChoices` | More selected choices than a checkbox's `maxSelectedChoices`, counted after the choices are matched (a choice sent twice is one). An answer-count validator's `maxCount` is the model's own validation error instead. |
| `badAction` | An action object (`{ action: "add" }`) sent to an item that takes a value, a plain value sent to a [summary step](#the-summary-step), an action the step does not offer, or a `remove` / `edit` without an `index` of an entry that exists. |
| `badAddress` | `answer(name, value)` with text that is not an [address](#addresses) at all, or with an index past the entries the container holds now. The entry a well-formed index names into thin air is created by the summary step's `add`, not by answering. |
| `cannotAdd` | `{ action: "add" }` on a container that has reached its maximum count or has adding turned off. The error is named after the container. |
| `cannotRemove` | `{ action: "remove" }` on an entry the model offers no remove button for. The error is named after the container, like `cannotAdd`. |
| `requiredCannotSkip` | `skip()` on a required item. It stays current. |
| `invalidCannotSkip` | `skip()` on an optional item that has an error — a value a validator refuses. A skip keeps the value, and the value would still block `complete()`, so the item stays current; correct the value, or clear it with `answer(null)`, and then skip. |
| `completionBlocked` | A handler of `onCompleting` set `allow = false`. |
| `surveyCompleted` | `answer()` or `skip()` after the survey completed. |
| `startPageIncomplete` | `createInterview` rejects: the model shows a start page and `start()` refused to leave it. An `Error`, not an item error, carrying `names`. |
| `asyncTimeout` | A call, or `createInterview`, rejects: the model was still running an asynchronous operation when the [`timeout`](#options) ran out. An `Error`, not an item error, carrying `reason`, one of the model's six operation types, and `names` / `urls` when the model reported them. For `dataSource`, `names` holds the container whose data source has not answered. |

An error with a code means **nothing was written**: the pre-checks run before the value reaches the
model, and the same current item comes back.

The interview invents no prose for the interviewee: every text a consumer sees is either a localized
model string — a title, a choice text, an error text, an add-button caption — or a fixed YAML key.
The messages above are for the developer or for an agent's next turn, and they are English only.

## Document format

`describe()` renders a plain object, an `IInterviewDocument`
(`{ title, progress, answered, changes, errors, current }`), as **YAML inside Markdown**: a
heading and one fenced `yaml` block. A chat UI strips the heading and renders the block; an agent
parses the first fenced `yaml` block and never sees anything else.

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

* The heading is the survey's `processedTitle`. A survey with no title gets `# Survey`, so that a
  document always starts the same way.
* The heading is **one line that cannot open a fence**. The title pipes answers in, so `"Hello {nm}"`
  with an `nm` that holds a newline and a ```` ```yaml ```` fence would otherwise put a block of the
  interviewee's making before the real one. Every line break (`\r\n`, `\r`, `\n`, `\v`, `\f`, U+0085,
  U+2028, U+2029) becomes a space, and a run of three or more backticks or tildes gets a backslash
  before each — `` \` `` and `\~` are CommonMark escapes and render as the plain characters, and a
  consumer that searches the text for ```` ```yaml ```` finds only the real block. The heading is
  the only text outside the block; any text added there later is written the same way.
* The sections come out in one fixed order — `progress`, `answered`, `changes`, `errors`, then
  `current` — whatever order the document was built in.
* `progress` always carries both `answered` and `remainingRequired`.
* An optional section that carries nothing is **left out**, not written as an empty container:
  `answered` when nothing has been answered, `errors` when nothing failed, `changes` when every one
  of its lists is empty — and inside `changes`, each of `becameVisible`, `becameHidden` and
  `becameRequired` is left out on its own when it is empty. `current: null` is the exception: it is
  written, because "nothing left to ask" is information.
* `answered` maps an address to the raw value, in item order — a checkbox answer is a sequence, a
  multiple-text answer a nested map, an answer with a comment the `{ value, comment }` object that
  `answer()` itself takes. An address that is not an identifier (`medications[0].dose`,
  `matrix.row.column`) is a quoted key; a consumer reads it as a string either way. It is the whole
  map: a consumer that wants it short truncates it, the interview does not guess which answers matter.
  Items the interviewee skipped are left out. A dynamic container appears under its own address, with
  its whole array as the value, once its [summary step](#the-summary-step) counts as answered; the
  inputs inside it are listed under their own addresses either way, so a consumer can read the
  answers at whichever level it works at.
* `errors` is a sequence of `{ name, message }`, plus `code` for the errors the interview raises
  itself. `message` is the localized text the rendered UI shows for the same error.
* `current` is one item record — `name`, `type`, `title`, `description`, `required`, then the
  type-specific keys, then `entry` (the model's breadcrumb for the entry a nested input sits in) or
  `summary` (a container's [summary step](#the-summary-step)), and `error` last when the current
  answer failed validation. A key that carries nothing is not written at all:
  there is no `description: null` and no `disabled: false`, so a key a consumer sees is a key it can
  act on. The one empty value that is written is `choices: []`: it says that nothing can be chosen
  now — an empty `choicesFromQuestion` source, an empty list — and every value is refused with
  `notAChoice`. A list that cannot be enumerated is `choicesUnknown: true` instead, plus
  `choicesError` when a `choicesByUrl` request failed. `name` is the [address](#addresses), not
  necessarily the question's name.
* One key of the record is deliberately **not** written: `valueType`. A reader already knows what a
  value is from the choices, the input type or the constraints. The `IInterviewItem` records a host
  reads from `current` and from a result do carry it.

### The same document as JSON

The text is not the only form. `getSingleDocument()` returns the `IInterviewDocument` that
`describe()` renders — the *same* object, not a second reading of the model, so the two forms cannot
drift apart:

```js
const document = iv.getSingleDocument();
JSON.stringify(document);            // the JSON form of exactly what describe() wrote
document.current.name;               // the current item as a record, without parsing any text
```

Everything a document can reach is a string, a number, a boolean, a plain object or an array — no
model object, no function, no cycle — so `JSON.stringify` needs no replacer and the round trip is
lossless. A chat front end takes the text, an HTTP or MCP host takes the JSON, and a host that wants
its own rendering walks the records rather than parsing our YAML.

Two differences between the object and the block, both deliberate:

* `title` is the Markdown **heading** above the block, not a key inside it.
* the item records carry `valueType`, which the block leaves out (see above).

The one field of the API that is *not* a record of ours is `complete().data`: it is `survey.data`,
the model's own object, so whatever a host assigned to a question is what comes back — a `Date`
assigned as a value stays a `Date` there, while every record the interview builds holds the
model's normalized value. `tests/interview/interviewJsonTests.ts` pins all of it.

### Quoting

The block is emitted by `toYaml`, a small emitter written here because survey-core ships no runtime
dependencies. It covers what the documents use — maps, block and flow sequences, scalars — and
nothing else: no anchors, no tags, no block scalars, no multi-document streams.

What it guarantees is that **the value a consumer parses back is the value the survey holds**:

* A string a YAML parser would type as something else is double-quoted with JSON escaping — `"Yes"`,
  `"No"`, `"1"`, `"2024-01-01"`, `""`, `"true"`, `"~"`, a string that starts with an indicator
  (`- ? : , [ ] { } # & * ! | > ' " % @ \``) or with a space, ends with a space or a colon, or
  carries `: `, ` #`, a newline or a tab. `Dog`, `petType` and `Do you have a pet?` stay bare.
* The rule is YAML 1.1's as well, which PyYAML and go-yaml v2 still speak: `y`, `n` (any case), `=`,
  `<<` and a base-60 number (`12:30`, `+1:2`, `1:2:3.5`) are quoted, as values and as keys. js-yaml
  is YAML 1.2 and would read all of them back as strings either way, so the tests assert the text.
* A string that holds DEL, a C1 control (0x80–0x9f, 0x85 included), U+2028, U+2029, U+FFFE, U+FFFF
  or a lone surrogate is quoted, and each of those characters is written as a `\uXXXX` escape. js-yaml
  refuses them in a plain scalar — the whole document with it — and PyYAML refuses them anywhere, or
  reads 0x85 and U+2028/U+2029 as line breaks.
* A root scalar that is `...`, or starts with `...` and whitespace, is quoted: the line would end the
  document.
* A multi-line string — an HTML description — is quoted with `\n` in it, never written as a block
  scalar: one line per key keeps the consumer's parser trivial.
* A sequence of scalars that fits in 80 columns is inline (`becameVisible: [petType, petAge]`);
  anything else is a block sequence, and a map inside one starts on its dash line
  (`- value: Dog`). In a flow sequence `,` `[` `]` `{` `}` are delimiters, so a string carrying one
  is quoted there even though it is bare in block context: `["a,b"]` is one value, not two.
* Numbers, booleans and `null` are written as themselves; a non-finite number is quoted, so `NaN`
  and `Infinity` read back as the strings `"NaN"` and `"Infinity"` — JSON has no such values either.

`tests/interview/interviewYamlTests.ts` pins every rule above and reads each fixture back with
`js-yaml` — a real parser, on purpose: a second parser written next to the emitter would only agree
with its own assumptions.

## Single-input mode

One item at a time: `current()` says what to ask, `answer()` writes it and reports what changed,
`skip()` moves past an optional item, `complete()` finishes.

### Items are the model's own single inputs

The interview does not decide what an input is. `SurveyModel` has a mode for exactly this —
`questionsOnPageMode: "inputPerPage"`, which puts one input field on a page and splits the complex
questions: a dynamic panel into the questions of each panel, a matrix into its cells row by row, a
multiple text into its editors, a composite into its content questions, and a dynamic container also
into a **summary step**, the list of entries with add / remove / edit. `createInterview` sets that
mode, and every item is one of its inputs. So the input the interview asks for is the input a UI
rendering the same model shows, and the two can never disagree about what a question is.

The two host events that tune the mode tune the interview with it:
`onCheckSingleInputPerPageMode` turns nesting off for one question — the container then becomes a
single input holding the whole array or object, `answer()` takes that whole value, and there is no
summary step because there is nothing to add or remove one entry at a time — and `onGetLoopQuestions`
edits the list of nested inputs, so a question the host drops there is not an item and its address
answers nothing. Both are set on the model, before the hand-over, like everything else.

**A row's detail panel exists from the moment the row does.** A matrix creates the detail panel of a
row lazily — left to the model, at the row's first validation — and until then the row's questions
are its cells alone. The interview creates the missing panels itself, in the call that made the row
visible: `createInterview` for the rows there are at load, and every call that writes — a value that
revealed a row through `rowsVisibleIf`, a summary step's `add` that added one — before it settles.
So a detail question is an item from the first `current()` on (`items[0].note` right after
`items[0].sku`), and a `choicesByUrl` on it is drained by the settle of the call that created the
panel. **No read creates anything**: `current()` and `describe()` see a panel only once a call that
writes has run. A row the matrix's `onHasDetailPanelCallback` excludes gets no panel, and a row whose
panel already exists is left as it is.

The panel is created through `row.ensureDetailPanel()`, without expanding the row: with
`detailPanelMode: "underRowSingle"` no other row collapses, and `onMatrixDetailPanelVisibleChanged`
does not fire, so a UI on the same model shows what it showed. The model still opens a row whose detail
panel fails a validation, and `detailPanelShowOnAdding` still opens a new row, each with its event.
Creating a panel is not free of effects: `onCreateDetailPanelCallback` runs and `choicesByUrl` requests
go out. A detail `defaultValue` reaches the question and `row.value` at once, and `survey.data` with
the row's next write. A row nothing writes completes without it.

**The questions inside a choice are items of their own.** A radiogroup's or a checkbox's choice may
hold questions — `choices: [{ value: "Yes", elements: [{ type: "text", name: "petName" }] }, "No"]` —
and the model shows them while the choice is selected and keeps their values at the top level of
`data`, under their own names: `{ hasPet: "Yes", petName: "Rex" }`, the owner's value staying the
plain choice. The interview does the same. Such a question is an item right after its owner, its name
is its address, it carries no `entry` breadcrumb, and it is to the interview what a question in a
`visibleIf` panel is — the condition being the choice. Selecting the choice reports it in
`becameVisible`, deselecting it in `becameHidden`; nothing on the choice record announces it
beforehand. A question inside a choice may be anything a root may be — a container is filled the way a
root container is, a radiogroup with choice questions of its own lists them after it in turn — and
the detail panel of a matrix among them is created in the call that selects the choice.

* Validating the owner validates the questions of its selected choice with it, so the answer that
  selects a choice would put "Response required." on a question nobody has asked for yet. The
  interview leaves such an error off, as it does for a freshly added entry: an empty required
  question inside a choice is current without an error, and is an error at `complete()`.
* Deselecting the choice takes the questions out of every document — `answered` is a map over the
  inputs there are, and they are no longer inputs — while the model decides what happens to their
  values, by `clearInvisibleValues`. Under the default `"onComplete"` a value survives the
  deselection and `complete()` drops it. `"onHidden"` drops it as soon as the choice is deselected:
  the model clears a choice's questions only for an owner it has rendered, and the owner was the
  current input when it was answered. The interview does not clear what the model keeps.
* While one of its choice questions is asked, the model's current single element is the **owner** —
  the outermost one for a choice inside a choice — which is what a UI on the same model shows: the
  panel under its choice. The mode's navigation does not know the choice questions, and a survey whose
  current input were one of them would never consider itself at the end: one that ends inside a
  choice would validate on the server and stay running. `current()` is the question all the same.
* A select question with choice questions **inside an entry** — a dynamic panel's template, a
  matrix's detail panel, a composite — keeps those questions at the top level of `data` too, one key
  shared by every entry: the model gives the choice's panel the survey as its data provider, not the
  entry. That is the model's gap, and until the model scopes them to the entry the interview lists
  those questions nowhere; `complete()` then fails the way the model's own validation does, with an
  error nobody can reach.

What the interview keeps of its own is the **inventory**: every input that exists, in document order,
rebuilt from the structure of the survey on every call. That is deliberately *not* the mode's own
navigation list (`getSingleInputQuestions()`), which answers a different question — "what do I walk
the respondent through next" — and depends on where the respondent already is: once a container's
summary step has been shown it returns the container alone, and a dynamic panel lists only the panels
that are incomplete or invalid. Right for walking forward, wrong as a record of what exists. If the
progress numbers, the answered map or the change report were built from it, all three would change
with the navigation instead of with the answers.

### Which item is current

`current()` is **the first item, in document order, that can be asked and is either unanswered or
invalid**, and `null` when there is none. "Can be asked" leaves out an item that an `enableIf` turned
off — its own, or one of a panel, a page or a container it sits in (`disabled`) — and one with no plain input — a file, a signature, an image picker (`unsupported`) —
or whose records a data source owns (`unsupported`, `reason: "dataSource"`).

That is the issue's rule, and it is not the mode's own navigation: `performNext()` goes to the input
*after* the one the respondent is on, wherever that is. So the interview selects first and then
**tells** the model — `survey.currentSingleQuestion` and its nested current input are set to the item
that was selected, at the end of `createInterview` and of every call that writes; for a question
inside a choice, the model is set to the choice's owner
([why](#items-are-the-models-own-single-inputs)). When there is
nothing left to ask, the model is left on the last input, which is where a respondent stands when
they press Complete.

`current()` itself never moves the model, never validates and never starts anything: it is a
synchronous read of state that has already settled.

The rule has exactly one exception, and it lasts one gesture: the `edit` action of a
[summary step](#the-summary-step) opens an entry that is answered and valid, which the rule would
walk straight past. That entry stays current until something is written, and then the rule takes
over again.

### When validators run

Validity is a **persisted** state — the errors an earlier validation run left on the question, plus
the synchronous "required and empty" check. It is never computed on demand: `validate(false)` starts
the asynchronous validators over on every call and then throws their result away, so a consumer that
merely reads the items repeatedly would restart them forever and never see their errors.

Validators therefore run in exactly these places, always with the errors kept, and always followed by
the settle:

* at `createInterview`, on every askable input that already holds a value — a model resumed from
  saved data with an answer that violates a validator is invalid from the first `current()`. A
  container that holds a value validates its entries with it: a dynamic matrix stores an empty row
  as `{}`, as a dynamic panel stores an empty panel, so the entry of a dynamic panel that holds such a
  matrix is not empty. What that run puts on an empty input is dropped, as below;
* in `answer()`, on the input that was written;
* in `answer()`, on every input that held errors **before** the write — an expression validator or a
  `min`/`max` bound may depend on the value just written, and a stale error would keep an input
  current forever. (An input that a `visibleIf` hides clears its own errors and is left alone.)
* after every write — `answer()`, an action of a summary step — on every input the call revealed
  that holds a value: a `visibleIf` that hid it cleared its errors, and the value it kept (under the
  default `clearInvisibleValues`) is validated again once it is shown. The same covers a resumed
  value on a question that was hidden at `createInterview`. Without it, an out-of-range `petAge`
  hidden and shown again would not be current, and only `complete()` would refuse it.
* on a container, after every `add` and every `remove` of its [summary step](#the-summary-step) — a
  `MinRowCountError`, a duplicated key or a required container that has just lost its last entry.
  Validating a container validates its entries with it, and an entry that was just created is empty
  by definition, so the errors that run puts on inputs nobody has been asked for yet are dropped:
  an unanswered required input is an error at `complete()`, not the moment its entry comes into being.
  One rule covers every run above: an input that is empty, that the call did not write and that
  carried no error before the call is left without one.
* in `complete()`, on everything, containers and panels included.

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

* A question inside a choice is its bare name — the same name the tester's `nameOf` gives it — because
  that is where the model keeps its value; `hasPet.petName` names nothing in `data`. It answers only
  while its choice is selected: an address names an input that exists now, and after a deselection
  `answer("petName", …)` is `unknownQuestion`.
* A segment matches a question by its **`name`**, never by `getValueName()`. A question with a
  `valueName` is addressed by its name and its value lands under the `valueName`: the address is the
  survey's structure, the data key is the model's.
* An index counts the entries the interviewee **sees** — `visiblePanels`, `visibleRows` — which is
  the list the summary step numbers and the `remove` and `edit` actions index. It is a position in
  that list, not an index into the value: the two differ wherever the list leaves a record out or
  reorders it — a `templateVisibleIf` or a `rowsVisibleIf` that hides an entry, a sort, a filter.
  With a `templateVisibleIf` hiding the first panel, `meds[0]` is the second record of
  `data.meds`. An index past the entries that exist is `badAddress`: an entry comes into being
  through the summary step's `add`, never by answering an address that names nothing.
* The entry cannot be left out. A dynamic panel or a dynamic matrix followed by another segment
  carries an index, and a matrix dropdown is followed by a row: `medications.dose`, `items.quantity`
  and `matrix.column1` are `badAddress`, not a way to say "the first one". The container's own
  name alone is its summary step. A name after a matrix dropdown that is neither a row nor a column — a
  hidden row, a typo — names nothing (`unknownQuestion`).
* The view decides, whatever made it. A **sort** puts the entries in its order: after
  `sort("c", "asc")` on a matrix holding the rows `b`, `a`, `c`, `m[0].note` is the row of `a`, which
  is `data.m[1]`. A **`filterExpression`** leaves out the entries that fail it: with
  `"{dose} notempty"` and only the second and third panels holding a dose, `meds[0]` is the second
  panel, `meds[1]` the third, `meds[2]` is `badAddress`, and the first panel has no address and is
  never asked. Its value stays in `data` untouched.
* A segment that carries a `.`, a `[`, a `]` or a `"` is written as a double-quoted JSON string:
  `contact."e.mail"`, `matrix."row.one".c1`.
* A revisit works whatever the mode is doing. The mode's own navigation list drops a panel that is
  complete and valid; the interview's inventory does not, so `answer("medications[0].dose", "15mg")`
  writes it and moves the model there.
* The **depth** of a question is the number of containers above it — a root is at depth 0,
  `orders[1].items[0].sku` at 2 — and its address has one segment more than that. A question
  deeper than 20 containers has no address, no item and no record: the grammar refuses an address of
  more than 21 segments (`badAddress`). Nothing a survey can express gets there.

It is the same grammar as the tester's target names (`SurveyTestTargets.nameOf` / `resolve` in
`survey-core/tester`), and the two are implemented separately because neither sub-bundle may import
the other — `tests/interview/interviewAddressTests.ts` pins them against each other over a nested
fixture. Two differences: the interview indexes the entries a respondent sees where the tester
indexes `panels` for a dynamic panel — for a dynamic matrix both index `visibleRows`, so the two
differ only under a `templateVisibleIf` — and the tester's grammar has no quoted form and no name at
all for a multiple-text item or a composite's content question.

### The summary step

A dynamic panel and a dynamic matrix are not filled by answering a value. The mode gives them a
**summary step** — the list of entries with add / remove / edit that a UI on the same model shows —
and the interview hands it over as one item, last among the container's inputs, and first again once
it has been shown:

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

`constraints.minCount` / `maxCount` are on the item as well when the container declares them, the
way every other constraint of the description layer is.

The step belongs to the container and not to its type name: a subclass of `QuestionPanelDynamicModel`
or `QuestionMatrixDynamicModel` registered under a type name of its own is the same container, with
the same summary step. The item's `type` is that name.

Every string in it is the model's: the entry title is the processed `templateTitle` (piping included
— `{panel.name}` is why the entry above reads "Aspirin"), or `"Panel {panelIndex}"` / `"Row
{rowIndex}"` / the row name; `addText` is `addPanelText` / `addRowText`; and when there are no
entries, `entries` is left out and the container's own `noEntriesText` / `noRowsText` takes its
place. `canAdd` and `canRemove` are the model's `canAddPanel` / `canRemovePanel`, `canAddRow` /
`canRemoveRow`.

`answer()` on a summary step takes an **action**, not a value:

| Action | Does | Then current is |
| --- | --- | --- |
| `{ action: "add" }` | Adds an entry, through the model's own add. | the new entry's first input |
| `{ action: "remove", index }` | Removes that entry. | the summary step again |
| `{ action: "edit", index }` | Opens that entry. | its first input, **even though it is answered** — the one place the current follows the model instead of the rule, until something is written |
| `{ action: "done" }` | Says the list is finished. | the next item |

```js
await iv.answer({ action: "add" });        // -> medications[0].name
await iv.answer("Aspirin");
await iv.answer("10mg");                   // -> the summary, with one entry
await iv.answer({ action: "done" });       // -> the next question
```

* **`done` is the interview's own**, and the only part of a summary step the model has no notion of.
  A container is not finished because it holds entries — an optional dynamic panel with two
  medications in it may still want a third — so the step counts as answered when, and only when, the
  interviewee says so, exactly as the mode keeps the summary in front of them. Adding, removing or
  editing an entry afterwards re-opens it, and `done` is asked for again.
* A **required container with no entries is invalid** by the model's own rule, so `done` does not
  get past it: the step stays current and `complete()` reports it.
* The container's own errors — `MinRowCountError`, a required container left empty — are reported
  under the container's address and shown on its summary step. An error the model puts on a question
  inside an entry, `KeyDuplicationError` among them, is reported at that question's address, which is
  where a consumer can ask for a different value. A duplicated key is reported under every entry that
  carries it, the first one included.
* **Removing never prompts.** The buttons the summary carries go through `removePanelUI` /
  `removeRowUI`, which consult `confirmDelete` and hand a populated entry to a confirmation dialog —
  and nobody answers a dialog in Node, so the removal would stay pending forever. The action uses the
  data-level calls instead, after checking that the model offers the entry a remove button at all.
  Asking "remove Aspirin?" first is the consumer's job: a chat or a voice front end is where that
  question belongs.
* A plain value sent to a summary step, an action it does not offer, and a `remove` or `edit` without
  the index of an entry that exists are all `badAction`; adding to a full container is `cannotAdd`
  and removing an entry that offers no remove button is `cannotRemove`. None of them changes anything.

### `answer()`

```js
await iv.answer("Yes");             // the current item
await iv.answer("petType", "Dog");  // by address: a revisit
```

Before anything is written, three checks the model cannot make — it accepts whatever it is assigned,
and what keeps a respondent from entering an impossible value is the UI, which a text consumer does
not have. A value outside the listed choices is `notAChoice`, a non-numeric string for a number is
`notANumber`, an action object where a value belongs is `badAction`; each writes nothing and comes
back with its code and the same current item. A scalar answer to a question whose value is an array
is **wrapped** silently — a voice consumer says "Dog" and means `["Dog"]`.

A value is matched against the choices in two passes, and the first that finds something wins.
**Exact** — case and spaces kept, the comparison the model itself makes when it clears an unknown
value — writes the value as sent. **Normalized**, only when nothing matched exactly — case ignored,
surrounding spaces trimmed — writes the one matching choice's own `value`: `"yes"` and `" Yes"` for the
choice `"Yes"` write `"Yes"`, with no error and no notice, and the interview moves on as for an exact
match. Writing the variant itself would have the model drop it on its next validation. A variant that
matches several choices is `notAChoice`; with choices `"a"` and `"A"`, `"a"` and `"A"` are exact
matches and are written as sent. The same rule applies to every element of an array and to a
rating's `rateValues`. A choice sent twice in one array — `["dog", "Dog"]`, or `["Dog", "Dog"]` — is
selected once, so it never counts twice against `minSelectedChoices` or `maxSelectedChoices`.

An item that accepts a comment — the `other` choice, a comment area — takes the object form, and
reports it back the same way:

```js
await iv.answer({ value: "other", comment: "Ferret" });
// answered: { pet: { value: "other", comment: "Ferret" } }, data: { pet: "other", "pet-Comment": "Ferret" }
```

The value goes in through the question, never through `survey.data`, so triggers, `setValueIf`,
calculated values and conditions run at every nesting level exactly as they do for a respondent.
Then the written input is validated, the model is allowed to settle, and the result is assembled:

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

An `enableIf` that turns true is not `becameVisible`: the item was listed before, as `disabled`, so
it was already being reported — it became answerable, not visible. That holds for a question's own
`enableIf` and for one of a panel, a page or a container it sits in.

An input that stays invalid keeps its value — 55 stays in the box with the error under it — and
`current()` stays on it. A question that went invisible had its value cleared by the model if the
survey says so (`clearInvisibleValues`); either way `answered` simply no longer lists it.

**Navigation-time triggers do not fire.** In a rendered UI, `"complete"` and `"skip"` triggers fire
when the respondent *leaves* an input, from `performNext()`. The interview selects its own next
input and never calls `performNext()`, and completion here is explicit, so those triggers stay
un-fired; value triggers — `setvalue`, `copyvalue`, `runexpression` — fire from the write itself and
work normally. A host that wants the navigation ones puts the model back on the input it answered and
navigates it:

```js
await iv.answer("go");
iv.survey.currentSingleQuestion = iv.survey.getQuestionByName("q1");
iv.survey.performNext();
```

### `skip()`

Skipping lives only in the interview — the model has no notion of it.
`skip()` marks the current item as passed over and selects the next one; a **required** item is
refused with `requiredCannotSkip` and stays current. The value the input already holds is **not**
erased: skip means "move on". So an optional item with an error — `55` against a maximum of 40 — is
refused with `invalidCannotSkip` and stays current too: the kept value would still block
`complete()`. Correct it, or clear it with `answer(null)`, and then skip. Answering a skipped item
un-skips it, and a skipped item that a `requiredIf` turns required is asked again — required means
asked.

A skipped item is left out of the `answered` map and counts as done for `progress.answered`.

A skip belongs to the input, not to its address. Removing `medications[0]` does not hand the skip of
`medications[0].dose` to the entry that moves into position 0: that entry's dose is still asked. A
single-choice matrix row is the one input named rather than identified — the matrix rebuilds the
questions it asks its rows with — so its skip is kept by the matrix and the row name. Under a **sort**
the model hands its row objects to other records, and a skip there still follows the position.

### `complete()`

1. Every askable item is validated and the model is allowed to settle. A required item that was never
   answered is an error **here** and nowhere else: the interview cannot know the person is done until
   every required input holds a value. The panels the items sit in are checked too — a required
   panel whose questions are all empty, an `onValidatePanel` error — because the mode validates the
   current question alone and `tryComplete()` would let them through. A panel's error is named after
   the panel: `contact` on a page, `people[0].contact` inside an entry of a dynamic panel. Any error at
   this point ends the call with `{ completed: false, errors, data, completedHtml: "" }` and the
   survey still running.
2. With no errors, the model is moved to its last input and `survey.tryComplete()` runs — **not**
   `doComplete()`. Server validation lives only on the `tryComplete` path: it reaches
   `doServerValidation`, which fires `onServerValidateQuestions` and blocks until the host calls
   `options.complete()`. `doComplete()` skips it, and a survey whose host validates on a server would
   be completed behind its back.
3. The call settles again — an asynchronous `onCompleting`, the server validation and an asynchronous
   `onComplete` are all waited for — and answers with `completed`, the errors the server added under
   their questions' addresses, `data`, and `completedHtml` (the model's `processedCompletedHtml`).
   An `onCompleting` handler that sets `allow = false` produces `completionBlocked`.

After the completion `current()` is `null`, `answer()` and `skip()` return `surveyCompleted`, and
`describe()` still renders — a transcript wants the final progress and answers. Completing an
already completed survey is a no-op with the same answer.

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
summary step — there is nothing to add or remove.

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
`entry` is the model's own breadcrumb for the entry an input sits in — the row name here, a processed
`templateTitle` in a dynamic panel, `"Row 1"` in a dynamic matrix.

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

The change report is over addresses, and an address is a position. Removing entry 0 of three moves
the two entries after it down, so `medications[2].*` becomes `medications[1].*`. The diff says what
is true of the addresses themselves: the highest ones stop being asked for and are listed in
`becameHidden`, and an address that was already visible stays visible even though the answer under it
is now a different entry's.

```js
await iv.answer({ action: "remove", index: 0 });
// becameHidden: ["medications[2].name", "medications[2].dose"]
// answered: { "medications[0].name": "Ibuprofen", ... } - what was medications[1]
```

**A consumer keys on the addresses of the current document, never on ones it remembers from an
earlier turn.** The document that comes back from every call is the whole truth about where the
answers are now.

## Formats and masks

An input mask shows one text and stores another. In a de-DE survey a date input shows
`01.05.2024` and stores `"2024-05-01"`, and a currency input shows `1.234,5 €` and stores `1234.5`.
The description and the checks on write deal in the **stored** value.

**Where the formats come from.** `survey.locale`, then `survey.regionalFormat.locale`, then the
overrides in `survey.regionalFormat`, then the question's own `maskSettings`. The interview reads the
result off each question's mask, never `survey.regionalFormat` itself, so a `maskSettings` override
always wins. Nothing is cached: a change of the locale or the regional format between two calls
shows in the next document and changes what the next write accepts. A mask the input type ignores
(any `inputType` but `text` and `tel`) is not described and not checked.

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
* `valueFormat` (datetime): the ISO shape stored — `YYYY-MM-DDTHH:mm:ss`, `YYYY-MM-DDTHH:mm`,
  `YYYY-MM-DD`, `YYYY-MM`, `YYYY`, `HH:mm:ss` or `HH:mm`. The mask decides it: the first shape whose
  sample comes back unchanged through the mask. A pattern that stores nothing readable (`mm/dd`,
  `HH`) has none, and every value is refused.
* `decimalSeparator`, `thousandsSeparator`, `precision`, `allowNegativeValues: false`, and `example`
  — 1234.5 as the input shows it, when it is within the bounds (numeric, currency).
* `currencySymbol`, `currencyPattern` (currency).
* `min`, `max`: the mask's bounds.
* `saveMaskedValue: true`: the model stores the text the input shows.

**What `answer()` accepts.** One accepted form per question, and only a value that survives the mask
unchanged — the model would otherwise store a value the input could never produce, or reformat it
silently:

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
| `interview-types.ts` | The public interfaces of the whole module: options, item, summary, action, error, changes, result, document. |
| `question-description.ts` | `describeQuestion()` / `IQuestionDescription`: one plain record per question, read through the live model — the record every item extends. Exported from `survey-core/interview` for a consumer that describes questions itself, such as the Creator's JSON → text generator. |
| `interview.ts` | `createInterview` — model intake, the one property the interview sets, the start page — and the `Interview` class: the selection rule, the four calls of single-input mode, the pre-checks and the documents. |
| `interview-items.ts` | The inventory over the model's single inputs, including the questions inside a selected choice, the item records, the three predicates (answered / valid / errors) and the one function that makes an input current. |
| `interview-address.ts` | The address grammar in both directions: derived from a nested question by walking its containers, and resolved against the live model. The twin of the tester's `test-targets.ts`. |
| `interview-summary.ts` | A dynamic container's summary step: the entries, the add caption and the "no entries" line as the model words them, and the four actions an answer can name. |
| `interview-values.ts` | The pre-checks of a value: choices, numbers, formats, masks, lengths and counts, run before anything reaches the model. An error means nothing was written. |
| `interview-dynamic.ts` | The one place that knows a dynamic container is a dynamic panel or a dynamic matrix: the checks, the entries and an entry's position, the remove, and whether a data source owns the records. It imports nothing of the interview. |
| `interview-detail.ts` | The one place a row's detail panel is brought into being: the pass every settle starts with, over every matrix the interview reaches, on the page and inside a selected choice. Nothing describing or reading imports it. |
| `interview-state.ts` | The state the model has no notion of: the skipped set, and the snapshot / diff pair behind the change report. |
| `interview-errors.ts` | `InterviewErrorCodes`, frozen, and one composing function per code. |
| `interview-async.ts` | `settle()`: the one asynchronous primitive. Every mutating call ends with it before it reads the state it returns. An adapter over `src/utils/survey-async.ts`, which owns the waiting; the timeout error is the interview's own. |
| `yaml.ts` | `toYaml()`: the emitter, a pure function of plain data. It is where the quoting rules live. |
| `render.ts` | `renderInterviewDocument()`: the document as a Markdown heading and one fenced `yaml` block. The one place text is assembled; nothing else writes Markdown or YAML by hand. |

`src/interview/**` imports nothing but `"survey-core"`, its own files and `src/utils/survey-async.ts`,
the async waiting it shares with `survey-core/tester` and compiles in; that file imports only types
from `"survey-core"`. Nothing under `src/` outside this folder imports from it, and no public entry
point — nor `survey-core/tester` and `survey-core/linter`, the other two sub-bundles — reaches it.
`tests/interview/interviewIsolationTests.ts` pins all of that, including that every value it imports
from `"survey-core"` is really exported by `"survey-core"`: the bundle declares the package external,
so a symbol the public surface does not export would be `undefined` at run time while the unit tests,
which alias the specifier to `entries/index.ts`, kept passing.

What the model knows about a question stays in survey-core — `Question.getValueType()`,
`isSelectQuestion()`, `hasPlainInput`, `getValueChoices()`, `hasUnknownChoices` — and the record
built from it, `describeQuestion` / `IQuestionDescription`, lives here and is exported from
`"survey-core/interview"`.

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
