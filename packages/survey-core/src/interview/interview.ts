import { SurveyModel } from "survey-core";
import type { Question } from "survey-core";
import { settle } from "./interview-async";
import {
  IInterview, IInterviewChanges, IInterviewCompleteResult, IInterviewDescription, IInterviewError,
  IInterviewItem, IInterviewOptions, IInterviewResult,
} from "./interview-types";
import {
  IInterviewContainer, IInterviewInput, IInterviewPanel, clearUntouchedInputErrors, getAnsweredValue,
  getDataSourceOwner, getInputErrors, getInterviewInputs, getInterviewPanels, getUnreportedContainers, isAskableInput,
  isInEntry, isInputAnswered, isInputValid, makeInputCurrent, updateCurrentItem, validateInput, validatePanels,
} from "./interview-items";
import { resolveAddress } from "./interview-address";
import { ISummaryActionResult, applySummaryAction } from "./interview-summary";
import { IPreparedValue, prepareValue } from "./interview-values";
import { ensureDetailPanels } from "./interview-detail";
import { InterviewQuestionSet, diffSnapshots, noChanges, takeSnapshot } from "./interview-state";
import {
  IInterviewRejection, InterviewErrorCodes, badAddressError, completionBlockedError,
  createRejection, getUnsupportedReason, invalidCannotSkipError, notAskableError, nothingToAnswerError,
  requiredCannotSkipError, surveyCompletedError, unknownQuestionError,
} from "./interview-errors";

// The interview conducts one SurveyModel the integrator owns. It sets one property,
// questionsOnPageMode, and never disposes the model, so a UI may render it at the same time. Nothing
// is cached: a value written past the interview, by that UI or by the host, is seen on the next call.
class Interview implements IInterview {
  // The skipped items and the summary steps marked done.
  private skipped = new InterviewQuestionSet();
  // The entry a summary step's "edit" opened. Its inputs are answered and valid, so the selection rule
  // would walk past them: "pending" holds those still to be asked again.
  private editing: { container: Question, entry: any, pending: InterviewQuestionSet };
  private timeoutValue: number;
  // The mutating calls run one at a time: "queued" counts the calls started and not yet settled, and
  // "lastCall" settles when the latest of them has, whether it resolved or rejected (serialize()).
  private queued = 0;
  private lastCall: Promise<void> = Promise.resolve();

  public static create(survey: SurveyModel, options?: IInterviewOptions): Promise<Interview> {
    const res = new Interview(survey, options);
    return res.initialize().then(() => res);
  }

  constructor(private surveyValue: SurveyModel, options?: IInterviewOptions) {
    this.timeoutValue = !!options ? options.timeout : undefined;
  }

  public get survey(): SurveyModel {
    return this.surveyValue;
  }

  // A start page is started: getSingleElements() skips it, so the interview could never ask its
  // questions nor get past it.
  private async initialize(): Promise<void> {
    const survey: any = this.surveyValue;
    // Setting the property re-runs onQuestionsOnPageModeChanged, which resets the single-input state
    // of every question and makes the first root current. A model already in the mode keeps whatever
    // input its owner navigated to.
    if (survey.questionsOnPageMode !== "inputPerPage") {
      survey.questionsOnPageMode = "inputPerPage";
    }
    if (survey.state === "starting" && !survey.start()) {
      throw createStartPageError(survey);
    }
    await this.settleSurvey();
    // A model resumed from data may hold a value that violates a validator. Validators run only with
    // fireCallback = true, so unless they run here the interview would ask for the next input instead
    // of the wrong one.
    const inputs = this.getInputs();
    const hadErrors = getErrorIds(inputs);
    inputs.forEach(input => {
      if (isAskableInput(input) && !input.question.isEmpty()) {
        input.question.validate(true);
      }
    });
    await this.settleSurvey();
    const after = this.getInputs();
    // That run also validated the empty entries of a container and the empty questions of a selected
    // choice: nobody has been asked for them yet.
    clearUntouchedInputErrors(after, input => hadErrors[input.question.id] === true);
    this.makeCurrent(after);
  }

  // The selection rule: the first item, in order, that can be asked and is unanswered or invalid. A
  // synchronous read: it never moves the model, validates or starts anything.
  public current(): IInterviewItem | null {
    return this.getCurrentItem(this.getInputs());
  }

  public describe(): IInterviewDescription {
    return this.createDescription(this.getInputs());
  }

  public answer(value: any): Promise<IInterviewResult>;
  public answer(name: string, value: any): Promise<IInterviewResult>;
  public answer(nameOrValue: any, value?: any): Promise<IInterviewResult> {
    // Two arguments mean a revisit by address; one means "the input you just asked me for". The
    // count is what tells them apart: answer(undefined) is a value, not a missing name.
    const hasName = arguments.length > 1;
    return this.serialize(() => this.answerCore(hasName ? nameOrValue : undefined,
      hasName ? value : nameOrValue, hasName));
  }

  public skip(): Promise<IInterviewResult> {
    return this.serialize(() => this.skipCore());
  }

  public complete(): Promise<IInterviewCompleteResult> {
    return this.serialize(() => this.completeCore());
  }

  // Two calls without an await between them would interleave at the settle, and the first would
  // report the second's write as its own consequence. So a call starts once every earlier one has
  // settled; a rejected one never blocks the next. An idle interview starts the call at once,
  // synchronously up to its first settle. Reads are not queued.
  private serialize<T>(run: () => Promise<T>): Promise<T> {
    const call = (): Promise<T> => new Promise<T>(resolve => resolve(run())).then(
      res => { this.queued--; return res; },
      error => { this.queued--; throw error; });
    this.queued++;
    const res = this.queued === 1 ? call() : this.lastCall.then(call);
    this.lastCall = res.then(() => undefined, () => undefined);
    return res;
  }

  // The model has no notion of a skip, and the value stays: "skip" means "move on", not "erase".
  private async skipCore(): Promise<IInterviewResult> {
    if (this.isCompleted()) return this.createErrorResult(surveyCompletedError(), []);
    const inputs = this.getInputs();
    const target = this.getCurrentInput(inputs);
    if (!target) return this.createErrorResult(nothingToAnswerError(), inputs);
    // An input with a valid value is current only while its entry is edited: the skip keeps the value,
    // and the input is not a skipped one.
    const isKept = !target.isSummary && !target.question.isEmpty() && isInputValid(target);
    if (target.item.required === true && !isKept) {
      // Required means asked. The same item stays current, so a consumer that loops on current()
      // does not spin past it.
      return this.createErrorResult(requiredCannotSkipError(target.address), inputs);
    }
    if (!isInputValid(target)) {
      // Refused, so the consumer hears why the same item comes back (invalidCannotSkipError).
      return this.createErrorResult(invalidCannotSkipError(target.address), inputs);
    }
    if (!isKept) {
      this.skipped.add(target.question);
    }
    this.editing?.pending.remove(target.question);
    await this.settleSurvey();
    const after = this.getInputs();
    this.makeCurrent(after);
    return this.createResult(after, noChanges(), []);
  }

  private async completeCore(): Promise<IInterviewCompleteResult> {
    const survey = this.surveyValue;
    if (this.isCompleted()) {
      // Completing a completed survey is not an error, it is a no-op with the same answer.
      return { completed: true, errors: [], data: survey.data, completedHtml: survey.processedCompletedHtml };
    }
    let inputs = this.getInputs();
    inputs.forEach(input => { if (isAskableInput(input)) input.question.validate(true); });
    // A container whose own errors no item carries validates itself here, or a RequiredInAllRowsError
    // would block completion while the interview reported nothing to correct.
    getUnreportedContainers(inputs).forEach(container => container.question.validate(true));
    // A panel's own errors - a required panel left empty, an onValidatePanel handler - the same way:
    // the mode validates the current question alone, and survey.tryComplete() would not refuse them.
    validatePanels(getInterviewPanels(inputs));
    await this.settleSurvey();
    inputs = this.getInputs();
    let errors = this.collectErrors(inputs);
    if (errors.length > 0) {
      // An unanswered required input is an error here and nowhere else.
      return { completed: false, errors: errors, data: survey.data, completedHtml: "" };
    }
    this.makeCurrent(inputs);
    // tryComplete(), not doComplete(): server validation lives only on this path -
    // doCurrentPageComplete(true) -> validateOnNavigate -> doServerValidation(true), which fires
    // onServerValidateQuestions and blocks until the host calls options.complete(). doComplete()
    // skips it, and a survey whose host validates on a server would be completed behind its back.
    survey.tryComplete();
    await this.settleSurvey();
    const completed = this.isCompleted();
    // Server validation puts its errors on the questions.
    errors = this.collectErrors(inputs);
    if (!completed && errors.length === 0) {
      errors = [completionBlockedError()];
    }
    return {
      completed: completed,
      errors: errors,
      data: survey.data,
      completedHtml: completed ? survey.processedCompletedHtml : "",
    };
  }

  private async answerCore(name: string, value: any, hasName: boolean): Promise<IInterviewResult> {
    if (this.isCompleted()) return this.createErrorResult(surveyCompletedError(), []);
    const inputs = this.getInputs();
    const target = hasName ? this.findInput(inputs, name) : this.getCurrentInput(inputs);
    if (!target) {
      return this.createErrorResult(hasName
        ? this.createAddressError(inputs, name)
        : nothingToAnswerError(), inputs);
    }
    if (!isAskableInput(target)) {
      return this.createErrorResult(
        notAskableError(target.address, target.item.disabled ? "disabled" : getUnsupportedReason(target.item)), inputs);
    }
    // A summary step takes an action, not a value: entries are grown and shrunk through the model's
    // own summary, as in the UI.
    if (target.isSummary) return this.answerSummary(target, value, inputs);
    const prepared = prepareValue(target.item, target.question, target.address, value);
    if (!!prepared.error) {
      // Nothing was written: one coded error and the same current item.
      return this.createErrorResult(prepared.error, inputs);
    }
    return this.writeAndReport(target, inputs, () => {
      this.write(target, prepared);
      return {};
    });
  }

  // Add, remove and edit are the model's own gestures (interview-summary.ts); the interview adds only
  // "done", which the model has no notion of.
  private answerSummary(target: IInterviewInput, value: any,
    inputs: Array<IInterviewInput>): Promise<IInterviewResult> {
    const isCurrent = target === this.getCurrentInput(inputs);
    // The model builds a container's summary (entries, remove buttons, add caption) only for its
    // current single input, so the step is made current before it is acted on.
    makeInputCurrent(this.surveyValue, target);
    return this.writeAndReport(target, inputs, () => {
      const applied = applySummaryAction(target.question, target.address, value);
      if (!!applied.error) return applied;
      // While an entry is edited, the current input is in it: a list nested in the entry is a step of
      // the edit. An action on any other list ends the edit.
      if (!isCurrent) {
        this.editing = undefined;
      }
      if (!!applied.editedEntry) {
        this.startEditing(target.question, applied.editedEntry, inputs);
      }
      if (applied.isDone === true) {
        this.skipped.add(target.question);
        this.editing?.pending.remove(target.question);
      } else {
        // Growing, shrinking or revisiting the list re-opens it: a "done" said earlier was about the
        // list as it was then, and the interviewee gets the summary back when the new entry is filled.
        this.skipped.remove(target.question);
      }
      return applied;
    });
  }

  // An entry edited inside another one joins the edit in progress, which goes on after it.
  private startEditing(container: Question, entry: any, inputs: Array<IInterviewInput>): void {
    if (!this.editing) {
      this.editing = { container: container, entry: entry, pending: new InterviewQuestionSet() };
    }
    inputs.forEach(input => {
      if (isInEntry(container, entry, input)) {
        this.editing.pending.add(input.question);
      }
    });
  }

  // The one write path of answer(): a value or a summary action. The order of the steps is behaviour.
  private async writeAndReport(target: IInterviewInput, inputs: Array<IInterviewInput>,
    write: () => ISummaryActionResult): Promise<IInterviewResult> {
    const before = takeSnapshot(this.surveyValue, inputs);
    // An expression validator or a min/max bound may depend on the value about to be written, so
    // every input that holds an error now is re-validated after the write. Stale errors would
    // otherwise keep an input current forever.
    const wereInvalid = inputs.filter(input => input !== target && input.question.errors.length > 0);
    const hadErrors = getErrorIds(wereInvalid);
    const written = write();
    if (!!written.error) {
      // A refused summary action: no entry was added, removed or opened, so nothing changed. The
      // model goes back to the item it left - it was moved here only to read the summary.
      this.makeCurrent(inputs);
      return this.createErrorResult(written.error, inputs);
    }
    // "done" changes nothing in the model, so there is nothing to validate.
    if (written.isDone !== true) {
      // Validation comes before the settle: it starts the asynchronous validators the settle waits
      // for. On a summary step it writes the container's own errors after an add or a remove.
      validateInput(this.surveyValue, target);
      wereInvalid.forEach(input => {
        // A visibleIf that hid an input cleared its errors on its own; validating it again would only
        // put a required error back on a question nobody can see.
        if (input.question.isVisibleInSurvey) input.question.validate(true);
      });
      validateRevealedInputs(inputs, this.getInputs());
    }
    await this.settleSurvey();
    const after = this.getInputs();
    // Validating a container validates its entries with it, and a freshly added entry is empty by
    // definition: what that run put on its inputs is dropped again.
    clearUntouchedInputErrors(after, input => input.question === target.question ||
      hadErrors[input.question.id] === true);
    this.makeCurrent(after);
    const errors = getInputErrors(target).map(message => ({ name: target.address, message: message }));
    return this.createResult(after, diffSnapshots(before, takeSnapshot(this.surveyValue, after)), errors);
  }

  // Through the question, never through survey.data: a top-level question routes into
  // SurveyModel.setValue and a nested one into its panel or its row, so triggers, setValueIf,
  // calculated values and conditions run at every level, exactly as they do for a respondent.
  private write(target: IInterviewInput, prepared: IPreparedValue): void {
    target.question.value = prepared.value;
    if (prepared.hasComment) {
      target.question.comment = prepared.comment;
    }
    this.skipped.remove(target.question);
    this.editing?.pending.remove(target.question);
  }

  private getInputs(): Array<IInterviewInput> {
    return getInterviewInputs(this.surveyValue);
  }

  private findInput(inputs: Array<IInterviewInput>, name: string): IInterviewInput {
    const direct = inputs.filter(input => input.address === name)[0];
    if (!!direct) return direct;
    // The same input written differently - a segment quoted that need not be, or the other way
    // round. The address is resolved against the live model and the item is then found by identity,
    // so the grammar has one reading and the inventory one entry per input.
    const resolved = resolveAddress(this.surveyValue, name);
    if (!resolved.question) return undefined;
    return inputs.filter(input => input.question === resolved.question)[0];
  }

  // Two mistakes a consumer acts on differently. "badAddress": not an address, or an index past the
  // entries (the fix is the "add" action). "unknownQuestion": well formed but names nothing being
  // asked for; the message lists what is.
  private createAddressError(inputs: Array<IInterviewInput>, name: string): IInterviewError {
    const resolved = resolveAddress(this.surveyValue, name);
    if (resolved.isBad === true) return badAddressError(name);
    // The model builds the entries of a container with a data source, so the address resolves, but
    // nothing inside it is an item (interview-dynamic.ts hasDataSource).
    if (!!resolved.question && !!getDataSourceOwner(resolved.question)) return notAskableError(name, "dataSource");
    return unknownQuestionError(name, inputs.filter(input => isAskableInput(input)).map(input => input.address));
  }

  private isCompleted(): boolean {
    return this.surveyValue.state === "completed";
  }

  private isAnswered(input: IInterviewInput): boolean {
    if (this.skipped.has(input.question) && input.item.required === true && !input.isSummary) {
      // A skipped item that a requiredIf turned required leaves the set: required means asked. Not a
      // summary step: its entry in the set is the "done" of the list, not a skip, and a required
      // container that is empty or invalid stays current through isInputValid without losing it.
      this.skipped.remove(input.question);
    }
    return isInputAnswered(input, this.skipped.has(input.question));
  }

  private getCurrentInput(inputs: Array<IInterviewInput>): IInterviewInput {
    if (this.isCompleted()) return undefined;
    const editing = this.editing;
    const open = inputs.filter(input => isAskableInput(input) &&
      (!this.isAnswered(input) || !isInputValid(input) || editing?.pending.has(input.question)));
    if (!!editing) {
      const next = open.filter(input => isInEntry(editing.container, editing.entry, input))[0];
      if (!!next) return next;
      // Everything in the entry has been asked again, or the entry is gone.
      this.editing = undefined;
    }
    return open[0];
  }

  private getCurrentItem(inputs: Array<IInterviewInput>): IInterviewItem | null {
    const input = this.getCurrentInput(inputs);
    if (!input) return null;
    updateCurrentItem(input);
    const errors = getInputErrors(input);
    // The first error text goes on the record, where a consumer reads it next to the value it has to
    // correct; the full list is the result's "errors".
    if (errors.length > 0) input.item.error = errors[0];
    return input.item;
  }

  // With nothing left to ask, the model moves to the last input: that is where a respondent stands
  // when they press Complete, and a survey with an onServerValidateQuestions handler does not
  // complete unless the mode considers itself at the end.
  private makeCurrent(inputs: Array<IInterviewInput>): void {
    const input = this.getCurrentInput(inputs) || getLastAskableInput(inputs);
    makeInputCurrent(this.surveyValue, input);
  }

  private collectErrors(inputs: Array<IInterviewInput>): Array<IInterviewError> {
    const res: Array<IInterviewError> = [];
    inputs.forEach(input => {
      if (!isAskableInput(input)) return;
      getInputErrors(input).forEach(message => res.push({ name: input.address, message: message }));
    });
    getUnreportedContainers(inputs).forEach((container: IInterviewContainer) => {
      container.question.errors.forEach(error => {
        res.push({ name: container.address, message: error.getText() });
      });
    });
    getInterviewPanels(inputs).forEach((item: IInterviewPanel) => {
      item.panel.errors.forEach(error => {
        res.push({ name: item.address, message: error.getText() });
      });
    });
    return res;
  }

  private getProgress(inputs: Array<IInterviewInput>): { answered: number, remainingRequired: number } {
    let answered = 0;
    let remainingRequired = 0;
    inputs.forEach(input => {
      // A summary step counts in neither direction: saying the list is done is not an answer, and the
      // container's inputs are counted one by one.
      if (input.isSummary) return;
      const isDone = this.isAnswered(input) && isInputValid(input);
      if (isDone) answered++;
      if (!isDone && isAskableInput(input) && input.item.required === true) remainingRequired++;
    });
    return { answered: answered, remainingRequired: remainingRequired };
  }

  // The whole map, in item order: a consumer that wants it short truncates it; the interview does not
  // guess which answers matter. A skipped item is left out: the interviewee chose not to answer it.
  private getAnswered(inputs: Array<IInterviewInput>): { [address: string]: any } {
    const res: { [address: string]: any } = {};
    inputs.forEach(input => {
      if (input.question.isEmpty()) return;
      if (input.isSummary) {
        // The container's whole value, once the list is done. Its inputs stay listed under their own
        // addresses either way, so a consumer reads the answers at whichever level it works at.
        if (this.isAnswered(input)) res[input.address] = input.question.createValueCopy();
        return;
      }
      if (this.skipped.has(input.question)) return;
      res[input.address] = getAnsweredValue(input);
    });
    return res;
  }

  private createDescription(inputs: Array<IInterviewInput>): IInterviewDescription {
    return {
      title: this.surveyValue.processedTitle,
      progress: this.getProgress(inputs),
      answered: this.getAnswered(inputs),
      // The loop condition: "no errors and nothing became visible" is not one - an agent that answers
      // one of two required questions produces neither and is not done.
      current: this.getCurrentItem(inputs),
    };
  }

  private createResult(inputs: Array<IInterviewInput>, changes: IInterviewChanges,
    errors: Array<IInterviewError>): IInterviewResult {
    return { ...this.createDescription(inputs), ...changes, errors: errors };
  }

  private createErrorResult(error: IInterviewError, inputs: Array<IInterviewInput>): IInterviewResult {
    return this.createResult(inputs, noChanges(), [error]);
  }

  // Every mutating call ends here, and so does initialize(). A row this call made visible gets its
  // detail panel first, so whatever creating the panel starts (a choicesByUrl request, an
  // asynchronous validator) is drained by the settle in the same call. No read creates a panel.
  private settleSurvey(): Promise<void> {
    ensureDetailPanels(this.surveyValue);
    return settle(this.surveyValue, this.timeoutValue);
  }
}

// The "before" of clearUntouchedInputErrors: the inputs that carry an error now.
function getErrorIds(inputs: Array<IInterviewInput>): { [id: string]: boolean } {
  const res: { [id: string]: boolean } = {};
  inputs.forEach(input => {
    if (input.question.errors.length > 0) res[input.question.id] = true;
  });
  return res;
}

// The inputs a call has revealed that hold a value. Hiding an input cleared its errors, and the value
// it kept was never validated again, so an invalid one would surface only at complete(); the same for
// a resumed value on a question hidden at the hand-over. A summary step is left out: validating a
// container validates every entry, empty ones included, and its entries are inputs of their own.
function validateRevealedInputs(before: Array<IInterviewInput>, after: Array<IInterviewInput>): void {
  const wereListed: { [id: string]: boolean } = {};
  before.forEach(input => { wereListed[input.question.id] = true; });
  after.forEach(input => {
    if (wereListed[input.question.id] === true || input.isSummary || !isAskableInput(input)) return;
    if (input.question.isEmpty()) return;
    input.question.validate(true);
  });
}

// The mode has no "no input is current" state that is still completable, so the end of the interview
// is the last input a respondent could stand on.
function getLastAskableInput(inputs: Array<IInterviewInput>): IInterviewInput {
  const askable = inputs.filter(input => isAskableInput(input));
  return askable[askable.length - 1];
}

// A SurveyModel instance, a subclass included, is used as is. A plain object is JSON and becomes a
// model with nothing else configured; a locale, data, variables, providers or events mean building
// the model and passing it.
export function createInterview(survey: SurveyModel | any, options?: IInterviewOptions): Promise<IInterview> {
  let model: SurveyModel;
  try {
    // The options first: a JSON object becomes a model below, and building one may already send its
    // choicesByUrl requests for a call that is about to be refused.
    checkOptions(options);
    model = toSurveyModel(survey);
  } catch(error) {
    return Promise.reject(error);
  }
  return Interview.create(model, options);
}

// The options carry nothing the model can express. An unknown key, such as { data, locale } in
// Issue#11818, would be dropped without a word and lose the caller's data, so it is refused and named.
const INTERVIEW_OPTION_KEYS = ["timeout"];

function checkOptions(options: any): void {
  if (options === undefined || options === null) return;
  if (typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("createInterview takes its options as an object, and it received " +
      describeArgument(options) + ".");
  }
  const unknown = Object.keys(options).filter(key => INTERVIEW_OPTION_KEYS.indexOf(key) < 0);
  if (unknown.length === 0) return;
  throw new TypeError("createInterview does not take the option" + (unknown.length > 1 ? "s " : " ") +
    unknown.map(key => JSON.stringify(key)).join(", ") + ": its options carry only \"timeout\". Data, " +
    "locale, variables, providers and event handlers are set on the SurveyModel before the hand-over: " +
    "build the model yourself, set them on it, and pass the model.");
}

function toSurveyModel(survey: SurveyModel | any): SurveyModel {
  if (survey instanceof SurveyModel) {
    if (survey.isDisposed) throw createTypeError("the SurveyModel passed to it is disposed");
    return survey;
  }
  if (isForeignModel(survey)) {
    // Read as JSON it would become a new, empty model with none of the owner's data, handlers or
    // providers, and the interview would run on that one (rollup.interview.config.mjs).
    throw new TypeError("createInterview received a SurveyModel that is not an instance of the " +
      "SurveyModel class \"survey-core/interview\" uses: it comes from another copy of survey-core. Install " +
      "one copy of survey-core, so that the application and survey-core/interview load the same one.");
  }
  if (!!survey && typeof survey === "object" && !Array.isArray(survey)) {
    return new SurveyModel(survey);
  }
  throw createTypeError("it received " + describeArgument(survey));
}

// JSON holds no functions, so an object with the two methods every SurveyModel has is a model.
function isForeignModel(survey: any): boolean {
  return !!survey && typeof survey.getAllQuestions === "function" && typeof survey.toJSON === "function";
}

function createTypeError(what: string): TypeError {
  return new TypeError("createInterview accepts a SurveyModel instance or a survey JSON object, and " +
    what + ". Parse JSON text with JSON.parse first, and build the model yourself when it needs a " +
    "locale, data, variables, providers or event handlers.");
}

function describeArgument(survey: any): string {
  if (survey === null) return "null";
  if (Array.isArray(survey)) return "an array";
  return "a value of type \"" + typeof survey + "\"";
}

// start() returns false when a required start-page question is empty. The interview never asks
// start-page questions, so the owner answers them or turns firstPageIsStartPage off before the
// hand-over. The model stays "starting".
function createStartPageError(survey: any): IInterviewRejection {
  const names = getStartPageErrorNames(survey);
  const error = createRejection(InterviewErrorCodes.startPageIncomplete, "The survey is showing its " +
    "start page and start() refused to leave it" +
    (names.length > 0 ? ": " + names.join(", ") + " " + (names.length === 1 ? "has" : "have") + " an error" : "") +
    ". Questions of a start page are never asked by the interview. Answer them, or set " +
    "firstPageIsStartPage to false, before createInterview.");
  error.names = names;
  return error;
}

function getStartPageErrorNames(survey: any): Array<string> {
  const page = survey.startPage;
  if (!page) return [];
  return page.questions.filter((question: any) => question.errors.length > 0)
    .map((question: any) => question.name);
}
