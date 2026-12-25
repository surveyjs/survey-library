import type { PanelModel, Question, SurveyModel } from "survey-core";
import type { IInterviewItem } from "./interview-types";
import { MAX_NESTING_DEPTH, getAddress, getPanelAddress, getParentContainer } from "./interview-address";
import { getEntryIndexOf, getEntryObjects, hasDataSource, isDynamicContainer, isDynamicPanel } from "./interview-dynamic";
import { getSummaryDescription } from "./interview-summary";
import { describeQuestion } from "./question-description";

// The inventory: everything the interview can address, in document order, rebuilt from the survey's
// structure on every call; nothing is cached. It never reads the mode's navigation list
// (singleInputBehavior.getSingleInputQuestions()): that list depends on where the respondent stands
// (after a summary step it returns the container alone, a dynamic panel lists only incomplete
// panels), and progress, the answered map and the change report must not. The mode is only moved,
// through makeInputCurrent().

// A single-choice matrix is the one type whose inputs are not questions of the JSON: the mode
// synthesizes one radiogroup or checkbox per row, with the columns as its choices.
const MATRIX_TYPE = "matrix";

export interface IInterviewInput {
  // The name in answer(name, value), errors[].name and the answered map (interview-address.ts).
  address: string;
  // The question a value is written to and read from, and whose errors are the item's errors.
  question: Question;
  // The top-level question the input belongs to - the one the mode makes current.
  root: Question;
  // A dynamic container's summary step: an item that takes an action, not a value.
  isSummary: boolean;
  item: IInterviewItem;
}

export function getInterviewInputs(survey: SurveyModel): Array<IInterviewInput> {
  const res: Array<IInterviewInput> = [];
  getRootQuestions(survey).forEach(root => addInputs(survey, root, root, 0, res));
  return res;
}

// What getSingleElements() would return: the visible questions of the visible pages, flat; never a
// start-page question, since createInterview has already left the start page. Plus the questions of
// the selected choices of a radiogroup or a checkbox, right after their owner: the model keeps their
// values at the top level of data, so they are roots, not nested inputs of the owner. Neither list
// holds them, and getAllQuestions(includeNested) would render every page and walk every container.
export function getRootQuestions(survey: SurveyModel): Array<Question> {
  const res: Array<Question> = [];
  survey.getAllQuestions().forEach(question => {
    // Should getAllQuestions() ever list choice questions, the choice walk alone still lists them:
    // the page list would keep them after a deselection, since their own visibility never changes.
    if (!question.isVisibleInSurvey || isOnStartPage(question) || !!getDirectChoiceOwner(question)) return;
    res.push(question);
    addChoiceQuestions(question, res, 0);
  });
  return res;
}

// The switch is the choice's isPanelShowing, which the model sets on every value write. A
// choice-panel question stays visible after its choice is deselected (the panel is what hides), so
// its visibility alone is not enough. choice.panel creates the panel on first access, so it is read
// only after isPanelShowing (selecting the choice created it) and the inventory creates nothing.
function addChoiceQuestions(owner: Question, res: Array<Question>, depth: number): void {
  // Only for a question in no entry: the model gives a choice panel the survey as its data provider,
  // so inside a dynamic panel, a detail panel or a composite every entry would share one top-level
  // key. Drop this condition once ChoiceItem.setPanelSurvey (src/question_baseselect.ts) hands the
  // panel the owner's data provider. getParentContainer does not count a choice's owner
  // (parentQuestion) as a container, so a radiogroup inside a choice passes.
  if (!!getParentContainer(owner) || depth >= MAX_NESTING_DEPTH || !hasChoiceElements(owner)) return;
  const choices: Array<any> = (<any>owner).visibleChoices;
  if (!Array.isArray(choices)) return;
  choices.forEach(choice => {
    if (!choice || choice.isPanelShowing !== true) return;
    const panel: any = choice.panel;
    // panel.questions flattens the static panels inside the choice, in document order.
    const questions: Array<Question> = !!panel && Array.isArray(panel.questions) ? panel.questions : [];
    // A question sits in one panel and a choice's panel in one choice: no duplicates.
    questions.forEach(question => {
      if (!question.isVisibleInSurvey) return;
      res.push(question);
      addChoiceQuestions(question, res, depth + 1);
    });
  });
}

// A radiogroup and a checkbox; a dropdown, a tagbox and a ranking have no choice panels. Duck-typed,
// the way isDynamicContainer duck-types addPanel.
function hasChoiceElements(question: Question): boolean {
  const target: any = question;
  return !!target && typeof target.supportElementsInChoice === "function" &&
    target.supportElementsInChoice() === true;
}

// The container with a data source that holds the question, or is it, at any depth. A cell or an
// entry's question names its container as parentQuestion.
export function getDataSourceOwner(question: Question): Question | undefined {
  let current: any = question;
  for (let depth = 0; depth <= MAX_NESTING_DEPTH && !!current; depth++) {
    if (hasDataSource(current)) return current;
    current = current.parentQuestion;
  }
  return undefined;
}

// The outermost select question whose selected choice holds the question. Derived, never
// remembered: a choice panel carries its choice ("choiceItem", set by ChoiceItem.createPanel), and
// the choice names its owner.
function getChoiceOwner(question: Question): Question | undefined {
  let res: Question = undefined;
  let owner = getDirectChoiceOwner(question);
  for (let depth = 0; depth < MAX_NESTING_DEPTH && !!owner; depth++) {
    res = owner;
    owner = getDirectChoiceOwner(owner);
  }
  return res;
}

function getDirectChoiceOwner(question: Question): Question | undefined {
  const choice = getDirectChoice(question);
  return !!choice ? choice.choiceOwner || undefined : undefined;
}

function getDirectChoice(question: Question): any {
  let node: any = !!question ? question.parent : undefined;
  // Static panels: the bound only stops a cycle.
  for (let depth = 0; depth < MAX_NESTING_DEPTH && !!node; depth++) {
    if (!!node.choiceItem) return node.choiceItem;
    node = node.parent;
  }
  return undefined;
}

export function isOnStartPage(question: Question): boolean {
  const page: any = question.page;
  return !!page && page.isStartPage === true;
}

// "depth" is the number of containers above the question (interview-address.ts): a root is at 0.
function addInputs(survey: SurveyModel, question: Question, root: Question, depth: number,
  res: Array<IInterviewInput>): void {
  // One input, not walked into: a container the host turned nesting off for
  // (onCheckSingleInputPerPageMode), as the mode shows it; a select question with choice questions,
  // whose choice questions are roots (getRootQuestions); a container with a data source, described
  // as unsupported.
  if (!survey.supportsNestedSingleInput(question) || hasChoiceElements(question) || hasDataSource(question)) {
    addInput(question, root, res);
    return;
  }
  const isMatrix = question.getType() === MATRIX_TYPE;
  const isDynamic = isDynamicContainer(question);
  // Navigation-free. Empty means the question is an input of its own, except a dynamic container: it
  // has no nested question until an entry is added, and shows its summary step meanwhile.
  const children = isMatrix ? getMatrixRowInputs(question) : question.getNestedQuestions(true, false);
  if (depth >= MAX_NESTING_DEPTH && (isMatrix || isDynamic || children.length > 0)) {
    // Nothing at the ceiling exists for the interview: not its summary step, not its whole value.
    return;
  }
  if (isMatrix) {
    children.forEach(row => addInput(row, root, res));
    return;
  }
  // The host's onGetLoopQuestions may drop or reorder nested questions. The mode's list applies it,
  // and the inventory does not read that list, so it applies it here, or a question the host removed
  // would still be asked for.
  survey.updateNestedSingleQuestions(question, children);
  if (children.length === 0 && !isDynamic) {
    addInput(question, root, res);
    return;
  }
  children.forEach(child => addInputs(survey, child, root, depth + 1, res));
  if (isDynamic) {
    // The summary step sits last, where the mode puts it.
    addInput(question, root, res, true);
  }
}

// The containers whose own errors no item carries: a single-choice matrix, a matrix dropdown, a
// multiple text and a composite (a dynamic container is its own summary step). Without them
// RequiredInAllRowsError, EachRowUniqueError and a required empty container would go unreported at
// completion. Walked up from the inputs, so nested containers are found too.
export function getUnreportedContainers(inputs: Array<IInterviewInput>): Array<IInterviewContainer> {
  const seen: { [id: string]: boolean } = {};
  const res: Array<IInterviewContainer> = [];
  inputs.forEach(input => { seen[input.question.id] = true; });
  inputs.forEach(input => {
    let parent = getParentContainer(input.question);
    for (let depth = 0; depth < MAX_NESTING_DEPTH && !!parent; depth++) {
      if (seen[parent.id] !== true) {
        seen[parent.id] = true;
        const address = getAddress(parent);
        if (!!address) res.push({ address: address, question: parent });
      }
      parent = getParentContainer(parent);
    }
  });
  return res;
}

export interface IInterviewContainer {
  address: string;
  question: Question;
}

// The panels the inputs sit in: a page's static panels, an entry's panel and the panels in it, a
// choice's panel, a detail panel. A required panel or an onValidatePanel handler gives a panel errors
// no item carries, and the mode never validates a panel (in inputPerPage, PanelModelBase.validateCore
// validates the current question alone). Walked up from every input, unaskable ones included, and
// every container above it; a panel holding nothing visible is invisible, and the model skips it too.
export function getInterviewPanels(inputs: Array<IInterviewInput>): Array<IInterviewPanel> {
  const seen: { [id: string]: boolean } = {};
  const res: Array<IInterviewPanel> = [];
  inputs.forEach(input => {
    let question: any = input.question;
    for (let depth = 0; depth <= MAX_NESTING_DEPTH && !!question; depth++) {
      let node: any = question.parent;
      // Static panels: the bound only stops a cycle.
      for (let level = 0; level < MAX_NESTING_DEPTH && !!node && node.isPanel === true; level++) {
        if (seen[node.id] !== true) {
          seen[node.id] = true;
          res.push({ address: getPanelAddress(node, question) || "", panel: node });
        }
        // The panel of an entry or of a choice is the top of its own tree; what holds it is reached
        // through the question it belongs to.
        if (!!node.parentQuestion || !!node.choiceItem) break;
        node = node.parent;
      }
      question = question.parentQuestion;
    }
  });
  return res;
}

export interface IInterviewPanel {
  address: string;
  panel: PanelModel;
}

// validateContainerOnly() is the model's own check of a panel without its questions - the one it
// runs when a question of a panel with errors changes - and it goes on to every panel above. So it
// is called on the innermost panels only, and the panels above them are checked on the way up.
export function validatePanels(panels: Array<IInterviewPanel>): void {
  const isParent: { [id: string]: boolean } = {};
  panels.forEach(item => {
    const parent: any = item.panel.parent;
    if (!!parent) isParent[parent.id] = true;
  });
  panels.forEach(item => {
    if (isParent[item.panel.id] !== true) item.panel.validateContainerOnly();
  });
}

function getMatrixRowInputs(question: Question): Array<Question> {
  const rows = (<any>question).getMatrixSingleInputQuestions(undefined, true);
  return Array.isArray(rows) ? rows : [];
}

function addInput(question: Question, root: Question, res: Array<IInterviewInput>, isSummary?: boolean): void {
  const address = getAddress(question);
  // A model shape the address grammar cannot name has no item: nobody could answer it.
  if (!address) return;
  const item = createItem(question, address);
  // No description means read-only by property, never answerable. A question with an enableIf is an
  // item described as disabled, and is never made current.
  if (!item) return;
  res.push({
    address: address,
    question: question,
    root: root,
    isSummary: !!isSummary,
    item: item,
  });
}

function createItem(question: Question, address: string): IInterviewItem {
  const description = describeQuestion(question);
  if (!description) return undefined;
  // The describer's key order is the order a reader of the JSON sees, so the record is copied and only
  // "name" is replaced in place; anything added lands after the described keys.
  const res: IInterviewItem = { ...description };
  res.name = address;
  if (hasDataSource(question)) {
    res.unsupported = true;
    res.reason = "dataSource";
  }
  // No "entry" and no "summary" yet: only the current item is shown with them, so
  // updateCurrentItem() adds them then, still before the "error" getCurrentItem() sets.
  return res;
}

// The keys only the current item is described with.
export function updateCurrentItem(input: IInterviewInput): void {
  if (input.isSummary) {
    input.item.summary = getSummaryDescription(input.question);
    return;
  }
  const entry = getEntryTitle(input);
  if (!!entry) input.item.entry = entry;
}

// The breadcrumb a UI on the same model shows above the input ("Panel 2", the processed templateTitle,
// "Row 1", a row name): the title of the root's entry the input sits in. Not singleInputLocTitle: the
// model processes that one for the entry it stands on, and a respondent may have left it on another.
function getEntryTitle(input: IInterviewInput): string {
  const root: any = input.root;
  const child = getEntryChild(root, input.question);
  if (!child) return undefined;
  let locTitle: any;
  let text: string;
  if (isDynamicPanel(root)) {
    const panel = getEntryObjects(root)[getEntryIndexOf(root, child)];
    if (!panel) return undefined;
    locTitle = root.locTemplateTitle;
    text = panel.getProcessedText(locTitle.text || root.getLocalizationString("panelDynamicTabTextFormat"));
  } else if (typeof root.processSingleInputTitle === "function") {
    // A dynamic matrix and a matrix dropdown: a cell question's "data" is its row.
    locTitle = root.locSingleInputTitleTemplate;
    text = root.processSingleInputTitle(locTitle.text, child.data);
  }
  if (!text) return undefined;
  return root.getMarkdownHtml(text, locTitle.name) || text;
}

// The question, or the container above it, that an entry of the container holds directly.
function getEntryChild(container: Question, question: Question): Question {
  let res = question;
  for (let depth = 0; depth < MAX_NESTING_DEPTH && !!res && getParentContainer(res) !== container; depth++) {
    res = getParentContainer(res);
  }
  return res;
}

// Whether the entry, a panel or a row, holds the input at any depth. false once the entry is gone.
export function isInEntry(container: Question, entry: any, input: IInterviewInput): boolean {
  const child = getEntryChild(container, input.question);
  return !!child && getEntryObjects(container)[getEntryIndexOf(container, child)] === entry;
}

// A disabled or unsupported item stays in the inventory, so an answer that names it hears why it is
// refused; it is never made current.
export function isAskableInput(input: IInterviewInput): boolean {
  return !input.item.disabled && !input.item.unsupported;
}

// A summary step is answered by "done" (kept in the skipped set), never by the container holding a
// value: an optional dynamic panel with two entries is not finished until the person says so, as the
// mode keeps the summary in front of them.
export function isInputAnswered(input: IInterviewInput, isSkipped: boolean): boolean {
  if (input.isSummary) return isSkipped;
  return isSkipped || !input.question.isEmpty();
}

// Reads what an earlier validate(true) left, never validates: validate(false) restarts the
// asynchronous validators on every call. hasRequiredError() is synchronous.
export function isInputValid(input: IInterviewInput): boolean {
  return input.question.errors.length === 0 && !input.question.hasRequiredError();
}

// Validating a question validates what it holds: a container its entries (a dynamic matrix in an
// entry validates its empty rows, Bug#12147), a radiogroup or a checkbox the questions of its
// selected choices (QuestionSelectBase.validateElementCore). That puts "Response required." on inputs
// nobody has asked for yet. So after every validation run but complete()'s, an input that is empty,
// untouched by the call and had no error before is cleared: an unanswered required input is an error
// at complete(), not when its entry appears or its choice is selected.
export function clearUntouchedInputErrors(inputs: Array<IInterviewInput>,
  isTouched: (input: IInterviewInput) => boolean): void {
  inputs.forEach(input => {
    const question = input.question;
    if (question.errors.length === 0 || !question.isEmpty() || isTouched(input)) return;
    question.clearErrors();
  });
}

// The localized texts the rendered UI shows for the same errors. "errors", not getAllErrors(): a
// scalar input answers for itself, and a container's collected errors belong to its own items.
export function getInputErrors(input: IInterviewInput): Array<string> {
  return input.question.errors.map(error => error.getText());
}

// The interview selects its next input itself, then tells the model, so that
// survey.currentSingleQuestion and currentSingleInputQuestion agree with current() and a UI on the
// same model shows the input being asked.
//
// A root inside a choice is not a page element: the model's current is its outermost choice owner.
// The mode walks the owner's selected-choice questions as the owner's own steps, so the question is
// focused as that step; the survey then also sees itself at the end on the last one, which an
// onServerValidateQuestions handler needs to complete. A host that turned those steps off
// (onCheckSingleInputPerPageMode) gets the owner alone. current() never reads the model.
export function makeInputCurrent(survey: SurveyModel, input: IInterviewInput): void {
  if (!input) return;
  const owner = getChoiceOwner(input.root);
  const directOwner = getDirectChoiceOwner(input.root);
  const isOwnerStep = !!directOwner && survey.supportsNestedSingleInput(directOwner);
  if (input.question === input.root && !isOwnerStep) {
    survey.currentSingleQuestion = owner || input.root;
  } else {
    // Sets the root current and walks setSingleInputQuestion down the whole parent chain (its final
    // focusInputElement is a no-op with no DOM), so a nested container is reached too.
    input.question.singleInputBehavior.focusSingleInput(false);
  }
  if (input.isSummary) {
    // A dynamic container is its own last input, and the mode builds the summary - the entries,
    // their remove buttons, the add caption - only while that is where it stands.
    input.question.singleInputBehavior.setSingleInputQuestion(input.question);
  }
  // A container inside a choice has just been walked into as the model's current; its own
  // single-input state - the nested input, the summary - is cached on it and survives the move.
  if (!!owner && survey.currentSingleQuestion !== owner) {
    survey.currentSingleQuestion = owner;
  }
}

// What answer() reports back for an answered item. An item that accepts a comment - "other", a
// comment area - reports the object form, the same shape answer() takes. The value is a copy: it goes
// to the host, and question.value is the model's own array or object.
export function getAnsweredValue(input: IInterviewInput): any {
  const value = input.question.createValueCopy();
  if (!input.item.comment) return value;
  const comment = input.question.comment;
  return !!comment ? { value: value, comment: comment } : value;
}

// Validators run only with fireCallback = true: on a write, at creation for an input that holds a
// value, and at completion. validateSingleInput() validates the leaf the mode considers current; any
// other input (a revisit, a dependent input, a plain root) validates itself.
export function validateInput(survey: SurveyModel, input: IInterviewInput): void {
  const root = input.root;
  if (input.isSummary) {
    // A summary step reports the container's own errors (MinRowCountError, a required container with
    // no entries), so the container validates itself after every add and remove. The same run marks
    // a duplicated key on every entry that carries it.
    input.question.validate(true);
    return;
  }
  if (survey.currentSingleQuestion === root &&
    root.singleInputBehavior.currentSingleInputQuestion === input.question) {
    root.validateSingleInput();
    return;
  }
  input.question.validate(true);
}
