import { SurveyModel } from "survey-core";
import type { Question } from "survey-core";
import { settle } from "./interview-async";
import { renderInterviewDocument } from "./render";
import {
  IInterview, IInterviewChanges, IInterviewCompleteResult, IInterviewDocument, IInterviewError,
  IInterviewItem, IInterviewOptions, IInterviewResult,
} from "./interview-types";
import {
  IInterviewContainer, IInterviewInput, IInterviewPanel, clearUntouchedInputErrors, getAnsweredValue,
  getDataSourceOwner, getInputErrors, getInterviewInputs, getInterviewPanels, getUnreportedContainers, isAskableInput,
  isInputAnswered, isInputValid, makeInputCurrent, updateCurrentItem, validateInput, validatePanels,
} from "./interview-items";
import { resolveAddress } from "./interview-address";
import { applySummaryAction } from "./interview-summary";
import { IPreparedValue, prepareValue } from "./interview-values";
import { ensureDetailPanels } from "./interview-detail";
import { InterviewSkipped, diffSnapshots, noChanges, takeSnapshot } from "./interview-state";
import {
  IInterviewRejection, InterviewErrorCodes, badAddressError, completionBlockedError,
  createRejection, getUnsupportedReason, invalidCannotSkipError, notAskableError, nothingToAnswerError,
  requiredCannotSkipError, surveyCompletedError, unknownQuestionError,
} from "./interview-errors";

// The interview conducts one SurveyModel the integrator owns (overview 2.6). It sets exactly one
// property of that model - questionsOnPageMode, the mode it drives - and never disposes it, so the
// same model may be rendered by a UI at the same time and everything else on it stays whatever the
// developer configured. Nothing is cached: a value written past the interview, by that UI or by the
// host's own code, is seen on the next call.
class Interview implements IInterview {
  // The interview's own state, the part the model has no notion of: which optional items the
  // interviewee chose to skip, and (tier 06) which summary steps were marked done. dispose() drops
  // it; the model is left alone.
  private skipped = new InterviewSkipped();
  // The one input the selection rule is suspended for: the entry a summary step's "edit" action
  // opened. That entry is answered and valid, so the rule would walk straight past it, and the
  // interviewee has just asked to see it. It is dropped by the next call that writes anything, which
  // is where the rule resumes.
  private editingQuestion: Question;
  private timeoutValue: number;
  // The mutating calls run one at a time: "queued" counts the calls started and not yet settled, and
  // "lastCall" settles when the latest of them has, whether it resolved or rejected (serialize()).
  private queued = 0;
  private lastCall: Promise<void> = Promise.resolve();

  // The one way an interview comes into being (createInterview): initialize() runs once, before the
  // instance is handed out, and is not something a caller can run again.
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
  public get data(): any {
    return this.surveyValue.data;
  }

  // The model is put into the mode the interview drives and, if it is showing a start page, started:
  // the start page is a UI concept that getSingleElements() skips, so an interview would otherwise
  // never ask its questions and never get past it.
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
    // A model resumed from data may already hold a value that violates a validator. Validators only
    // ever run with fireCallback = true, so unless they are run here that input would be reported
    // valid until something wrote to it - and the interview would ask for the next input instead of
    // the wrong one.
    const inputs = this.getInputs();
    const hadErrors = getErrorIds(inputs);
    inputs.forEach(input => {
      if (isAskableInput(input) && !input.question.isEmpty()) {
        input.question.validate(true);
      }
    });
    await this.settleSurvey();
    const after = this.getInputs();
    // A container that holds a value validated its empty entries - a dynamic panel's entry holding
    // the empty rows of a matrix -, and an owner with a choice selected the empty questions of the
    // choice: nobody has been asked for them yet.
    clearUntouchedInputErrors(after, input => hadErrors[input.question.id] === true);
    this.makeCurrent(after);
  }

  // The issue's rule: the first item, in order, that can be asked and is either unanswered or
  // invalid. A synchronous read of settled state - it never moves the model, never validates and
  // never starts anything.
  public current(): IInterviewItem | null {
    return this.getCurrentItem(this.getInputs());
  }

  public describe(): string {
    return renderInterviewDocument(this.getSingleDocument());
  }

  // The document describe() renders, as data. Not a second reading of the model: the text is a pure
  // function of this object (render.ts), so a host that wants JSON next to the YAML gets both from
  // one state and neither can drift from the other. It carries one key the text does not - valueType
  // - which is API rather than something to show a reader. Synchronous, like describe(): a read of
  // settled state that never moves the model and never validates.
  public getSingleDocument(): IInterviewDocument {
    return this.createDocument(this.getInputs());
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

  // Two calls without an await between them would interleave at the settle: the second writes while
  // the first is waiting, and the first then reports the second's write as its own consequence. So a
  // call starts once every call before it has settled, resolved or rejected - a rejected one never
  // blocks the next. An idle interview starts the call at once, synchronously up to its first settle,
  // as it did before anything was queued. The reads are not queued: they read whatever the model
  // holds when they are called.
  private serialize<T>(run: () => Promise<T>): Promise<T> {
    const call = (): Promise<T> => new Promise<T>(resolve => resolve(run())).then(
      res => { this.queued--; return res; },
      error => { this.queued--; throw error; });
    this.queued++;
    const res = this.queued === 1 ? call() : this.lastCall.then(call);
    this.lastCall = res.then(() => undefined, () => undefined);
    return res;
  }

  // Skipping lives only in the interview: the model has no notion of it, and the value - if the input already held one - stays. "Skip" means "move on", not "erase".
  private async skipCore(): Promise<IInterviewResult> {
    if (this.isCompleted()) return this.createErrorResult(surveyCompletedError(), []);
    const inputs = this.getInputs();
    const target = this.getCurrentInput(inputs);
    if (!target) return this.createErrorResult(nothingToAnswerError(), inputs);
    if (target.item.required === true) {
      // Required means asked. The same item stays current, so a consumer that loops on current()
      // does not spin past it.
      return this.createErrorResult(requiredCannotSkipError(target.address), inputs);
    }
    if (!isInputValid(target)) {
      // The skip keeps the value, and the error keeps the item current whatever the skipped set says:
      // refused, so that the consumer hears why the same item comes back.
      return this.createErrorResult(invalidCannotSkipError(target.address), inputs);
    }
    this.skipped.add(target.question);
    this.editingQuestion = undefined;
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
    // A container whose own errors no item carries - a single-choice matrix, a matrix dropdown, a
    // multiple text, a composite - validates itself here, or a RequiredInAllRowsError would keep the
    // model from completing while the interview reported nothing to correct.
    getUnreportedContainers(inputs).forEach(container => container.question.validate(true));
    // A panel's own errors - a required panel left empty, an onValidatePanel handler - the same way:
    // the mode validates the current question alone, and survey.tryComplete() would not refuse them.
    validatePanels(getInterviewPanels(inputs));
    await this.settleSurvey();
    inputs = this.getInputs();
    let errors = this.collectErrors(inputs);
    if (errors.length > 0) {
      // A required input that was never answered is an error here and nowhere else: the interview
      // cannot know the person is done until every required input holds a value.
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
    // Server validation puts its errors on the questions, so they are read back the same way every
    // other error is.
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

  public dispose(): void {
    this.skipped.clear();
    this.editingQuestion = undefined;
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
    // The summary step of a dynamic container takes an action - add, remove, edit, done - and not a
    // value: the entries are grown and shrunk through the model's own summary, which is what the UI
    // offers a respondent.
    if (target.isSummary) return this.answerSummary(target, value, inputs);
    const prepared = prepareValue(target.item, target.question, target.address, value);
    if (!!prepared.error) {
      // Nothing was written, so nothing changed: the result carries the one coded error and the same
      // current item.
      return this.createErrorResult(prepared.error, inputs);
    }
    const before = takeSnapshot(this.surveyValue, inputs);
    // An expression validator or a min/max bound may depend on the value about to be written, so
    // every input that holds an error now is re-validated after the write. Stale errors would
    // otherwise keep an input current forever.
    const wereInvalid = inputs.filter(input => input !== target && input.question.errors.length > 0);
    const hadErrors = getErrorIds(wereInvalid);
    this.write(target, prepared);
    // Validation comes before the settle: it is what starts the asynchronous validators the settle
    // waits for.
    validateInput(this.surveyValue, target);
    wereInvalid.forEach(input => {
      // A visibleIf that hid an input cleared its errors on its own; validating it again would only
      // put a required error back on a question nobody can see.
      if (input.question.isVisibleInSurvey) input.question.validate(true);
    });
    validateRevealedInputs(inputs, this.getInputs());
    await this.settleSurvey();
    const after = this.getInputs();
    clearUntouchedInputErrors(after, input => input.question === target.question ||
      hadErrors[input.question.id] === true);
    this.makeCurrent(after);
    const errors = getInputErrors(target).map(message => ({ name: target.address, message: message }));
    return this.createResult(after, diffSnapshots(before, takeSnapshot(this.surveyValue, after)), errors);
  }

  // An action on a summary step. Adding, removing and editing an entry are the model's own gestures
  // and they are run through the model (interview-summary.ts); the interview adds only "done", which
  // the model has no notion of - an optional container with entries in it is not finished until the
  // interviewee says so, exactly as the mode keeps the summary in front of them.
  private async answerSummary(target: IInterviewInput, value: any,
    inputs: Array<IInterviewInput>): Promise<IInterviewResult> {
    // The model builds a container's summary - the entries, their remove buttons, the add caption -
    // only for the container that is its current single input, so the step is made current before it
    // is acted on. A call that answers this step is a write, and moving the model is what every
    // write ends with anyway.
    makeInputCurrent(this.surveyValue, target);
    const before = takeSnapshot(this.surveyValue, inputs);
    const wereInvalid = inputs.filter(input => input !== target && input.question.errors.length > 0);
    const hadErrors = getErrorIds(wereInvalid);
    const applied = applySummaryAction(target.question, target.address, value);
    if (!!applied.error) {
      // No entry was added, removed or opened, so nothing changed: the one coded error and the same
      // current item. The model goes back to that item - it was moved here only to read the summary.
      this.makeCurrent(inputs);
      return this.createErrorResult(applied.error, inputs);
    }
    this.editingQuestion = undefined;
    if (applied.isDone === true) {
      this.skipped.add(target.question);
    } else {
      // Growing, shrinking or revisiting the list re-opens it: a "done" said earlier was about the
      // list as it was then, and the interviewee gets the summary back when the new entry is filled.
      this.skipped.remove(target.question);
      // MinRowCountError, a required container that has just lost its last entry: the container's
      // own errors are written by validating it after every add and every remove, and so is a
      // duplicated key on the key fields of its entries.
      validateInput(this.surveyValue, target);
      wereInvalid.forEach(input => {
        if (input.question.isVisibleInSurvey) input.question.validate(true);
      });
      validateRevealedInputs(inputs, this.getInputs());
    }
    await this.settleSurvey();
    const after = this.getInputs();
    // Validating the container validates its entries with it, and a freshly added entry is empty by
    // definition: what that run put on its inputs is dropped again.
    clearUntouchedInputErrors(after, input => input.question === target.question ||
      hadErrors[input.question.id] === true);
    // "edit" is the one gesture whose current follows the model instead of the rule: the entry it
    // opens is answered and valid, so the rule would walk straight past it, and the interviewee has
    // just asked to see it. It stays current until something is written, and the rule resumes there.
    if (applied.followsModel === true) {
      this.editingQuestion = this.getModelLeaf();
    }
    this.makeCurrent(after);
    const errors = getInputErrors(target).map(message => ({ name: target.address, message: message }));
    return this.createResult(after, diffSnapshots(before, takeSnapshot(this.surveyValue, after)), errors);
  }

  // Where the model stands now: the leaf of the single-input mode, the input a UI on the same model
  // would be showing.
  private getModelLeaf(): Question {
    const root = this.surveyValue.currentSingleQuestion;
    if (!root) return undefined;
    return root.singleInputBehavior.currentSingleInputQuestion || root;
  }

  // Through the question, never through survey.data: a top-level question routes into
  // SurveyModel.setValue and a nested one into its panel or its row, so triggers, setValueIf,
  // calculated values and conditions run at every level, exactly as they do for a respondent.
  private write(target: IInterviewInput, prepared: IPreparedValue): void {
    target.question.value = prepared.value;
    if (prepared.hasComment) {
      target.question.comment = prepared.comment;
    }
    // An answer un-skips: the interviewee changed their mind about leaving it alone.
    this.skipped.remove(target.question);
    // The entry an "edit" opened has been answered: the selection rule takes over again.
    this.editingQuestion = undefined;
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

  // Two different mistakes, and a consumer acts on them differently. "badAddress": the text is not
  // an address at all, or it indexes an entry that does not exist - the answer to which is the "add"
  // action of a summary step, not another address. "unknownQuestion": the address is well formed and
  // names nothing that is being asked for, and the message lists what is.
  private createAddressError(inputs: Array<IInterviewInput>, name: string): IInterviewError {
    const resolved = resolveAddress(this.surveyValue, name);
    if (resolved.isBad === true) return badAddressError(name);
    // The model builds the entries of a container with a data source, so the address resolves, but
    // nothing inside it is an item (interview-dynamic.ts hasDataSource).
    if (!!resolved.question && !!getDataSourceOwner(resolved.question)) return notAskableError(name, "dataSource");
    return unknownQuestionError(name, this.getAskableAddresses(inputs));
  }

  private getAskableAddresses(inputs: Array<IInterviewInput>): Array<string> {
    return inputs.filter(input => isAskableInput(input)).map(input => input.address);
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
    if (!!this.editingQuestion) {
      const editing = inputs.filter(input => input.question === this.editingQuestion &&
        isAskableInput(input))[0];
      if (!!editing) return editing;
      // The entry it belonged to is gone, or the input is no longer being asked for.
      this.editingQuestion = undefined;
    }
    return inputs.filter(input => isAskableInput(input) &&
      (!this.isAnswered(input) || !isInputValid(input)))[0];
  }

  private getCurrentItem(inputs: Array<IInterviewInput>): IInterviewItem | null {
    const input = this.getCurrentInput(inputs);
    if (!input) return null;
    // The two keys that are read off the model's current single input - the entry breadcrumb and a
    // container's summary - are filled here, for the one item that is current, because the model has
    // just been moved to it.
    updateCurrentItem(input);
    const errors = getInputErrors(input);
    // The first error text goes on the record, where a consumer reads it next to the value it has to
    // correct; the full list is the errors section of the document.
    if (errors.length > 0) input.item.error = errors[0];
    return input.item;
  }

  // The interview selects and then tells the model. When there is nothing left to ask, the model is
  // moved to the last input instead of to nothing: that is where a respondent stands when they press
  // Complete, and the model's completion path checks it - a survey with an onServerValidateQuestions
  // handler does not complete unless the mode considers itself at the end.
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

  // The whole map, in item order. The issue calls it "a short answered: map"; a consumer that wants
  // it short truncates it - the interview does not guess which answers matter. A skipped item is not
  // in it: it holds whatever it held, and the interviewee said they did not want to answer it.
  private getAnswered(inputs: Array<IInterviewInput>): { [address: string]: any } {
    const res: { [address: string]: any } = {};
    inputs.forEach(input => {
      if (input.question.isEmpty()) return;
      if (input.isSummary) {
        // The container's whole value - the array of panels, the array of rows - under its own
        // address, once the interviewee said the list is done. Its inputs stay listed under their own
        // addresses either way, so a consumer can read the answers at whichever level it works at.
        if (this.isAnswered(input)) res[input.address] = input.question.value;
        return;
      }
      if (this.skipped.has(input.question)) return;
      res[input.address] = getAnsweredValue(input);
    });
    return res;
  }

  // The title, the progress, the answers so far, the changes and the errors of the call, and the
  // item that is current.
  private createDocument(inputs: Array<IInterviewInput>, changes?: IInterviewChanges,
    errors?: Array<IInterviewError>): IInterviewDocument {
    const res: IInterviewDocument = {
      title: this.surveyValue.processedTitle,
      progress: this.getProgress(inputs),
      answered: this.getAnswered(inputs),
    };
    // A bare describe() carries neither: they are the consequences of one call, and a document that
    // is not the answer to a call has no call to report on.
    if (!!changes) res.changes = changes;
    if (!!errors) res.errors = errors;
    res.current = this.getCurrentItem(inputs);
    return res;
  }

  private createResult(inputs: Array<IInterviewInput>, changes: IInterviewChanges,
    errors: Array<IInterviewError>): IInterviewResult {
    const document = this.createDocument(inputs, changes, errors);
    return {
      errors: errors,
      becameVisible: changes.becameVisible,
      becameHidden: changes.becameHidden,
      becameRequired: changes.becameRequired,
      // The loop condition: "no errors and nothing became visible" is not one - an agent that answers
      // one of two required questions produces neither and is not done.
      current: document.current,
      describe: renderInterviewDocument(document),
    };
  }

  private createErrorResult(error: IInterviewError, inputs: Array<IInterviewInput>): IInterviewResult {
    return this.createResult(inputs, noChanges(), [error]);
  }

  // Every mutating call ends here, and so does initialize(). The materialization pass comes first: a
  // row this call made visible - the load, a write that revealed it through rowsVisibleIf, a summary
  // step that added it - gets its detail panel now, and whatever creating the panel starts (a choicesByUrl
  // request, an asynchronous validator of a defaultValue) is drained by the settle right after it, in
  // the same call. No read ever creates a panel (interview-detail.ts).
  private settleSurvey(): Promise<void> {
    ensureDetailPanels(this.surveyValue);
    return settle(this.surveyValue, this.timeoutValue);
  }
}

// Which of the inputs carry an error now, by question id: the "before" a call's untouched-errors rule
// compares with.
function getErrorIds(inputs: Array<IInterviewInput>): { [id: string]: boolean } {
  const res: { [id: string]: boolean } = {};
  inputs.forEach(input => {
    if (input.question.errors.length > 0) res[input.question.id] = true;
  });
  return res;
}

// The inputs a call has revealed - by a visibleIf, a rowsVisibleIf, a selected choice, an added entry
// - that hold a value. A visibleIf that hid an input cleared its errors, and the value it kept (the
// model clears it only if the survey says so) was never validated again, so an invalid one would be
// neither current nor listed and would surface only at complete(). The same holds for a resumed value
// on a question that was hidden at the hand-over. A summary step is left out: validating a container
// validates every entry with it, empty ones included, and its entries are inputs of their own here.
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

// A SurveyModel instance is used as is - a subclass is an instance too, and the interview reads and
// writes it through the public Question/SurveyModel surface only, so a subclass is transparent. A
// plain object is JSON and becomes a model with nothing else configured: the convenience form for a
// survey that needs no setup. Anything a developer wants set - locale, data, variables, providers,
// events - means building the model themselves and passing it.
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

// The options carry nothing the model can express (interview-types.ts IInterviewOptions). A key that
// is not one of them - the issue's { data, locale } - would be dropped without a word, and the caller
// would lose the data they passed, so it is refused and named.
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

// start() validates the start page and returns false when a required question on it is empty. Those
// questions are never items - getSingleElements() skips the start page - so the interview cannot ask
// them; the owner answers them or turns firstPageIsStartPage off before the hand-over. The model is
// left in the "starting" state.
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
