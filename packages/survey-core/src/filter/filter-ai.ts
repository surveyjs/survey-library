import { ItemValue } from "../itemvalue";
import { settings } from "../settings";
import { surveyLocalization } from "../surveyStrings";
import type { Question } from "../question";
import { IDataSourceFilterField, getFilterFieldTitle } from "../data-source/data-source-filter-fields";
import { IFilterCondition } from "../interfaces/ui-interfaces";
import { AIRequestIssue, AIRequestSendingEvent, AIResponseFormat, FilterAIRequestEvent } from "../interfaces/ai-interfaces";
import { AIRequestResult, AIRequestSession, IAIFeature, IAIRequest } from "../ai/ai-request";
import { getAIFencedBlocks, getAIFencedText, isAIObject, parseAIObject } from "../ai/ai-response";
import { parseExpressionResponse, readExpressionData } from "../ai/expression-response";
import { getExpressionGuideText } from "../ai/expression-guide";
import { getExpressionFunctions, IExpressionContextFunction } from "../ai/expression-context";
import {
  analyzeFilterExpression, canParseFilterExpression, conditionsToExpression, getFieldsByValueName,
  normalizeFilterCondition, normalizeFilterConditions
} from "./filter-conditions";
import { getFieldChoiceItems, toExpressionConst } from "./filter-expression";
import { FilterFieldEditorKind, getFilterFieldListItems } from "./filter-field-kinds";
import { filterPresetTitleMaxLength, isFilterPresetTitleTaken } from "./filter-preset";

// The AI side of a Filter Control: what the model is told about the control's fields, and how its
// answer is read and checked. The answer is a filter the control shows as conditions - one per field,
// joined by "and" - where it can, and as text otherwise; one that does not parse is sent back with
// what is wrong with it (see AIRequestSession).

// The title of a preset written with AI: the model's, or the titles of the fields it filters by, cut
// to a preset's length; one another preset has (compared as Add New Preset compares them) gets " 2",
// " 3"..., the title cut further so the number still fits.
export function makeFilterAITitle(title: string, fieldTitles: Array<string>, otherTitles: Array<string>): string {
  const max = filterPresetTitleMaxLength;
  const base = ((title || "").trim() || fieldTitles.filter((t: string): boolean => !!t).join(", ")).substring(0, max).trim();
  const isTaken = (t: string): boolean => isFilterPresetTitleTaken(t, otherTitles);
  if (!isTaken(base)) return base;
  for (let n = 2; ; n++) {
    const suffix = " " + n;
    const res = base.substring(0, max - suffix.length).trim() + suffix;
    if (!isTaken(res)) return res;
  }
}

// Raise whenever the guide or the rules of the prompt change: a host that caches a prompt knows it is stale.
export const filterAIGuideVersion = "3";
// The choices of one field the context lists, and the rows of a list; the rest are left out and
// truncated.choices (truncated.rows) says so.
export const filterAIMaxChoices = 100;

export interface IFilterAIField {
  // the variable the expression names: {name}
  name: string;
  title: string;
  valueType: string;
  editor: FilterFieldEditorKind;
  operators: Array<string>;
  choices?: Array<{ value: any, text: string }>;
}
// A value of a record that is no field: a filter that reads it is in the text form.
export interface IFilterAIValue {
  // the variable the expression names: {name}
  name: string;
  title: string;
  valueType: string;
  choices?: Array<{ value: any, text: string }>;
}
// The list a control filters - its target question: the expression runs once for each record of it.
export interface IFilterAIList {
  // the target's type: "matrixdynamic", "matrixdropdown", "paneldynamic"...
  type: string;
  name: string;
  title: string;
  // the rows of a target whose rows are its records (a matrix with fixed rows)
  rows?: Array<{ value: any, text: string }>;
  // the values of a record no field reads, a hidden column's too, in the target's order
  otherValues: Array<IFilterAIValue>;
}
export interface IFilterAIContext {
  guideVersion: string;
  fields: Array<IFilterAIField>;
  // only for a control with a target question
  list?: IFilterAIList;
  locales: { survey: string };
  truncated: { choices: boolean, rows: boolean };
}
// The target as the context describes it; rows: those of a target whose rows are its records.
export interface IFilterTargetInfo {
  type: string;
  name: string;
  title: string;
  rows?: Array<{ value: any, text: string }>;
}
// What the context is read from: the control's public API.
export interface IFilterAIContextOwner {
  getAllFieldKeys(): Array<string>;
  getFieldByName(key: string): IDataSourceFilterField;
  getFieldOperators(key: string): Array<string>;
  getFieldEditorKind(key: string): FilterFieldEditorKind;
  getLocale(): string;
  // the target's catalog, a hidden field included; empty with no target
  getTargetFilterFields(): Array<IDataSourceFilterField>;
  // undefined with no target
  getFilterTargetInfo(): IFilterTargetInfo;
}

function getAIChoices(field: IDataSourceFilterField, locale: string, truncated: { choices: boolean }): Array<{ value: any, text: string }> {
  const items = getFilterFieldListItems(field, locale);
  if (items.length === 0) return undefined;
  if (items.length > filterAIMaxChoices) truncated.choices = true;
  return items.slice(0, filterAIMaxChoices).map((item): { value: any, text: string } => ({ value: item.value, text: item.text }));
}
// The target of a control: what it is, its rows when they are its records, and every value of its
// catalog - a hidden one too - that no field reads. undefined with no target.
function buildFilterAIList(owner: IFilterAIContextOwner, fields: Array<IFilterAIField>, locale: string,
  truncated: { choices: boolean, rows: boolean }): IFilterAIList {
  const target = owner.getFilterTargetInfo();
  if (!target) return undefined;
  const res = <IFilterAIList>{ type: target.type, name: target.name, title: target.title };
  if (Array.isArray(target.rows)) {
    if (target.rows.length > filterAIMaxChoices) truncated.rows = true;
    res.rows = target.rows.slice(0, filterAIMaxChoices).map((row): { value: any, text: string } => ({ value: row.value, text: row.text }));
  }
  res.otherValues = [];
  const used = fields.map((field: IFilterAIField): string => field.name);
  owner.getTargetFilterFields().forEach((field: IDataSourceFilterField): void => {
    if (used.indexOf(field.valueName) > -1) return;
    used.push(field.valueName);
    const value: IFilterAIValue = { name: field.valueName, title: getFilterFieldTitle(field), valueType: field.valueType };
    const choices = getAIChoices(field, locale, truncated);
    if (!!choices) value.choices = choices;
    res.otherValues.push(value);
  });
  return res;
}

// Every field the Filters dialog shows, in its order, and with a target the list it filters.
export function buildFilterAIContext(owner: IFilterAIContextOwner): IFilterAIContext {
  const locale = owner.getLocale() || surveyLocalization.defaultLocale;
  const truncated = { choices: false, rows: false };
  const fields: Array<IFilterAIField> = [];
  owner.getAllFieldKeys().forEach((key: string): void => {
    const field = owner.getFieldByName(key);
    if (!field) return;
    const entry: IFilterAIField = {
      name: field.valueName,
      title: getFilterFieldTitle(field),
      valueType: field.valueType,
      editor: owner.getFieldEditorKind(key),
      operators: owner.getFieldOperators(key)
    };
    const choices = getAIChoices(field, locale, truncated);
    if (!!choices) entry.choices = choices;
    fields.push(entry);
  });
  // the keys in this order: the JSON of the prompt reads fields, then the list
  const res = <IFilterAIContext>{ guideVersion: filterAIGuideVersion, fields: fields };
  const list = buildFilterAIList(owner, fields, locale, truncated);
  if (!!list) res.list = list;
  res.locales = { survey: locale };
  res.truncated = truncated;
  return res;
}

// The examples of the guide, over the fields name (text), country (choices "de", "fr"), price
// (number) and discontinued (boolean). isValid: the example decomposes into the fields' conditions
// (the "fields form"); one that does not is still a filter, kept as text. A test runs each through
// analyzeFilterExpression, so the two forms cannot drift from the parser.
export const filterAIGuideExamples: Array<{ expression: string, isValid: boolean, note?: string }> = [
  { expression: "{price} > 100", isValid: true },
  { expression: "{country} = 'de'", isValid: true, note: "a choice is compared by its value, never by its text \"Germany\"" },
  { expression: "{country} anyof ['de', 'fr']", isValid: true, note: "any of several values" },
  { expression: "{country} noneof ['de']", isValid: true, note: "none of the values" },
  { expression: "{name} contains 'tea'", isValid: true, note: "the text holds 'tea'" },
  { expression: "{discontinued} = true", isValid: true },
  { expression: "{name} notempty", isValid: true, note: "has a value; empty is the opposite" },
  { expression: "{price} > 10 and {country} = 'de'", isValid: true, note: "conditions on different fields, joined by and" },
  { expression: "{price} > 10 or {country} = 'de'", isValid: false, note: "or" },
  { expression: "{price} >= 10 and {price} <= 20", isValid: false, note: "two conditions on one field: a range" },
  { expression: "{price} * 2 > 10", isValid: false, note: "arithmetic" },
  { expression: "!({country} = 'de')", isValid: false, note: "negation; notequal or noneof keeps the fields form" },
];
// The sections of the expression guide a filter needs: the ones about survey questions (references,
// scopes, derived keys) do not apply to the fields of a list.
const filterAIGuideSections = ["Literals", "Comparison", "Logic", "Empty values", "Several values", "Arithmetic", "Functions"];
function getGuideText(): string {
  const lines: Array<string> = [];
  lines.push("## Filter expressions");
  lines.push("The fields form of a filter is one or more conditions joined by \"and\", at most one condition per field. A condition is a field name in curly braces, an operator and a value: {price} > 100. Strings go in single quotes, an array of values in square brackets. Operators: = != < > <= >= contains notcontains anyof noneof allof empty notempty. A filter in the fields form is edited as fields; any other SurveyJS expression over the fields is kept as text.");
  lines.push("Examples:");
  filterAIGuideExamples.forEach((e): void => {
    lines.push("- " + (e.isValid ? "fields form" : "text form") + ": " + e.expression + (!!e.note ? " - " + e.note : ""));
  });
  return lines.join("\n");
}
// The functions an expression may call: the synchronous ones - a filter over records waits for none.
function getFunctionsText(): string {
  const functions = getExpressionFunctions().filter((f: IExpressionContextFunction): boolean => !f.isAsync);
  return functions.map((f: IExpressionContextFunction): string => "- " + (f.signature || f.name + "()") + (!!f.description ? " - " + f.description : "")).join("\n");
}

// What a record of a list is, by the target's type: [the record, the target].
const filterAIListWords: { [type: string]: [string, string] } = {
  matrixdynamic: ["row", "dynamic matrix"], matrixdropdown: ["row", "matrix"], paneldynamic: ["panel", "dynamic panel"]
};
// The expression runs over the whole record, with nothing of the survey around it (see DataSourceView).
function getListText(list: IFilterAIList): string {
  const words = filterAIListWords[list.type] || ["record", "question"];
  const record = words[0];
  const vars = settings.expressionVariables;
  const lines: Array<string> = [];
  lines.push("## The list");
  lines.push("The filter runs once for each " + record + " of the " + words[1] + " \"" + list.title + "\" and keeps the " + record + "s it is true for. {name} reads a value of that " +
    record + ": there is no {" + vars.row + ".} or {" + vars.panel + ".} prefix, and the other questions of the survey cannot be read.");
  lines.push("\"fields\" are the fields the filter shows; \"list.otherValues\" are the " + record + "'s other values, which have no field: a filter that reads one of them is in the text form.");
  if (!!list.rows) {
    lines.push("The rows are listed under \"list.rows\": {" + vars.rowValue + "} is a row's value and {" + vars.rowTitle + "} its text; compare {" +
      vars.rowValue + "} with the values, never with the texts.");
  }
  return lines.join("\n");
}

// Deprecated: the prompt of the AI request events. With settings.ai.serviceUrl the AI server builds the prompt.
// Same context in, byte-identical prompt out: a host may cache it.
export function buildFilterAISystemPrompt(context: IFilterAIContext): string {
  const list = context.list;
  const lines: Array<string> = [];
  lines.push("You turn a user's description of the records they need into a SurveyJS filter expression over the fields of a list. The user describes in words what the records must be; you answer with one filter and a short title for it.");
  lines.push("");
  lines.push(getGuideText());
  lines.push("");
  if (!!list) {
    lines.push(getListText(list));
    lines.push("");
  }
  lines.push(getExpressionGuideText(filterAIGuideSections));
  lines.push("");
  lines.push("## Functions you may call");
  lines.push(getFunctionsText());
  lines.push("");
  lines.push("## The fields and the list the filter reads (JSON)");
  lines.push(JSON.stringify(context, null, 2));
  lines.push("");
  lines.push("## Rules");
  if (!!list) {
    const rowVars = !!list.rows ? " and {" + settings.expressionVariables.rowValue + "}, {" + settings.expressionVariables.rowTitle + "}" : "";
    lines.push("- In the fields form, use only the names listed under \"fields\" and only the operators listed for each. A text-form filter may also read the names under \"list.otherValues\"" +
      rowVars + "; use no other names.");
  } else {
    lines.push("- Use only the names listed under \"fields\", and in a condition of the fields form only the operators listed for its field.");
  }
  lines.push("- Prefer the fields form: conditions joined by \"and\", at most one per field. Use \"or\", functions, arithmetic or \"!\" only when the description cannot be expressed in that form.");
  lines.push("- Compare a field or a value that lists choices with the values of its choices, never with their texts.");
  if (context.truncated.choices) lines.push("- Some choice lists are partial: a field may have more values than are shown.");
  if (context.truncated.rows) lines.push("- The list of rows is partial: the list has more rows than are shown.");
  lines.push("- When the description cannot be expressed with what is listed, return an empty expression and say why in the explanation.");
  lines.push("");
  lines.push("## Answer");
  lines.push("Answer with JSON only, nothing around it: {\"expression\": \"...\", \"title\": \"...\", \"explanation\": \"...\"}. The title names the filter in at most " +
    filterPresetTitleMaxLength + " characters; the explanation is one sentence.");
  lines.push("Write the title and the explanation in the language with locale code \"" + context.locales.survey + "\", whatever language the description uses.");
  return lines.join("\n");
}

const emptyOption = "If the description cannot be expressed with the listed fields, return an empty expression and say why in the explanation.";
// Deprecated: the prompt of the AI request events. With settings.ai.serviceUrl the AI server builds the prompt.
// The last user message of a request: a new filter, a change to the current one (the prompt says what
// to change), or a rejected answer and its problems.
export function buildFilterAIInstruction(action: "generate" | "modify" | "fix", prompt: string, expression: string,
  issues?: Array<AIRequestIssue>): string {
  switch(action) {
    case "generate":
      return "Write a filter for this description:\n" + (prompt || "") + "\n\n" + emptyOption;
    case "modify":
      return "The current filter:\n" + (expression || "") + "\n\nChange it like this:\n" + (prompt || "") +
        "\n\nKeep the parts of the filter the change does not touch.\n\n" + emptyOption;
    default:
      return "This filter failed the check:\n" + (expression || "") + "\n\nProblems found:\n" +
        (issues || []).map((issue: AIRequestIssue): string => "- [" + issue.severity + "] " + issue.message).join("\n") + "\n\n" +
        "Return a corrected filter that still matches the description. " + emptyOption;
  }
}

export interface IFilterAIResponse {
  expression: string;
  title: string;
  explanation: string;
}
// The answer the system prompt asks for, as a structured-output schema
export const filterAIResponseFormat: AIResponseFormat = {
  name: "survey_filter",
  schema: {
    type: "object",
    properties: {
      expression: { type: "string" },
      title: { type: "string" },
      explanation: { type: "string" },
    },
    required: ["expression", "title", "explanation"],
    additionalProperties: false,
  },
};

const choiceOperators: { [operator: string]: boolean } = { equal: true, notequal: true, anyof: true, noneof: true, allof: true };
const syntaxMessage = "The filter is not a valid SurveyJS expression. Check the brackets, the quotes and the operators.";
// A condition on a field that lists choices must hold their values: an answer that compares with a
// choice's text would filter out every record.
function getChoiceIssue(field: IDataSourceFilterField, condition: IFilterCondition): AIRequestIssue {
  if (!choiceOperators[condition.operator]) return undefined;
  const items = getFieldChoiceItems(field);
  if (items.length === 0) return undefined;
  const values: Array<any> = Array.isArray(condition.value) ? condition.value : [condition.value];
  const wrong = values.filter((v: any): boolean => !ItemValue.getItemByValue(items, v));
  if (wrong.length === 0) return undefined;
  const allowed = items.slice(0, filterAIMaxChoices).map((item: ItemValue): string => toExpressionConst(item.value)).join(", ");
  return { severity: "error", code: "filter:choice",
    message: wrong.map((v: any): string => toExpressionConst(v)).join(", ") + " is not a choice value of the field \"" + condition.field + "\". Use the choice values: " + allowed + "." };
}

// The title of the object the expression was read from: data, the text as one object or one fenced
// block, or one of the text's fenced blocks - in the order parseExpressionResponse reads them.
function getAnswerTitle(data: any, text: string, expression: string): string {
  if (!expression) return "";
  const trimmed = typeof text === "string" ? text.trim() : "";
  const objects = [data, parseAIObject(trimmed), parseAIObject(getAIFencedText(trimmed))]
    .concat(getAIFencedBlocks(trimmed).map((block: string): any => parseAIObject(block)));
  const source = objects.filter((obj: any): boolean => {
    const answer = readExpressionData(obj);
    return !!answer && answer.expression === expression;
  })[0];
  return !!source && typeof source.title === "string" ? source.title.trim() : "";
}

// The filter's part of an AI request. getFields: the control's fields at the moment the answer comes.
export class FilterAIFeature implements IAIFeature<IFilterAIResponse, AIRequestIssue> {
  public readonly responseFormat = filterAIResponseFormat;

  constructor(private getFields: () => Array<IDataSourceFilterField>) { }

  public parse(data: any, text: string): IFilterAIResponse {
    // data is the first object the text holds; one that is no answer leaves the text to read
    const res = (isAIObject(data) ? readExpressionData(data) : undefined) || parseExpressionResponse(text);
    const expression = (!!res && res.expression || "").trim();
    return { expression: expression, title: getAnswerTitle(data, text, expression), explanation: !!res && res.explanation || "" };
  }
  public isEmpty(answer: IFilterAIResponse): boolean {
    return !answer.expression;
  }
  public serialize(answer: IFilterAIResponse): string {
    return JSON.stringify({ expression: answer.expression, title: answer.title || "", explanation: answer.explanation || "" });
  }
  // An answer in the fields form is checked as conditions; any other is a filter kept as text, and only
  // one that does not parse is an error.
  public validate(answer: IFilterAIResponse, action: string): Array<AIRequestIssue> {
    if (!answer || !answer.expression) return [];
    const fields = this.getFields();
    const fieldsByValueName = getFieldsByValueName(fields);
    const res = analyzeFilterExpression(answer.expression, fields);
    if ("problem" in res) {
      return canParseFilterExpression(answer.expression) ? [] : [{ severity: "error", code: "filter:syntax", message: syntaxMessage }];
    }
    const issues: Array<AIRequestIssue> = [];
    res.conditions.forEach((condition: IFilterCondition): void => {
      const field = fieldsByValueName[condition.field];
      if (!normalizeFilterCondition(field, condition)) {
        issues.push({ severity: "error", code: "filter:value",
          message: "The condition on the field \"" + condition.field + "\" has no value the operator \"" + condition.operator + "\" needs." });
        return;
      }
      const issue = getChoiceIssue(field, condition);
      if (!!issue) issues.push(issue);
    });
    return issues;
  }
  public buildFixInstruction(answer: IFilterAIResponse, issues: Array<AIRequestIssue>): string {
    return buildFilterAIInstruction("fix", "", answer.expression, issues);
  }
}

// A checked answer as the control takes it: its conditions where it decomposes into the fields' ones, the filter
// as text where it parses, an error otherwise. The fields may have changed while the model answered.
export function toFilterAIAnswer(answer: IFilterAIResponse, fields: Array<IDataSourceFilterField>): FilterAIResult {
  const expression = answer.expression;
  const parsed = analyzeFilterExpression(expression, fields);
  if ("conditions" in parsed) return { status: "answer", conditions: normalizeFilterConditions(parsed.conditions, fields), title: answer.title };
  if (!canParseFilterExpression(expression)) return { status: "error", error: syntaxMessage };
  return { status: "expression", expression: expression, title: answer.title };
}

// How many rejected answers a request sends back to the model before it gives up.
export const filterAIFixAttempts = 2;
// What a request ends with: the filter as the control's conditions and the title the model gave it;
// the filter as text, when it is not in the fields form; no filter and the model's reason; or an
// error - the handler's, or the problem an answer still had after every attempt.
export type FilterAIResult =
  { status: "answer", conditions: Array<IFilterCondition>, title: string } |
  { status: "expression", expression: string, title: string } |
  { status: "empty", explanation: string } |
  { status: "error", error: string };
// What a request reads from the control and calls on it.
export interface IFilterAIRequestOwner extends IFilterAIContextOwner {
  getFilterFields(): Array<IDataSourceFilterField>;
  fireAIRequest(options: FilterAIRequestEvent): void;
  // survey.onAIRequestSending: before every step sent to settings.ai.serviceUrl
  fireAIRequestSending(options: AIRequestSendingEvent): void;
}

// One conversation of a dialog with the application's model through the deprecated survey.onAIFilterRequest: a
// new request aborts the running one, and an answer that comes late or after dispose() is ignored - see
// AIRequestSession. FilterAIServerRequest asks the AI server of settings.ai.serviceUrl instead. The caller
// disposes it.
export class FilterAIRequest {
  protected feature: FilterAIFeature;
  private session: AIRequestSession<IFilterAIResponse, AIRequestIssue, FilterAIRequestEvent>;

  // The control: the owner, and the question the event names.
  constructor(protected owner: IFilterAIRequestOwner & Question) {
    this.feature = new FilterAIFeature((): Array<IDataSourceFilterField> => owner.getFilterFields());
    this.session = new AIRequestSession<IFilterAIResponse, AIRequestIssue, FilterAIRequestEvent>({
      fire: (options: FilterAIRequestEvent): void => { owner.fireAIRequest(options); },
      getFixAttempts: (): number => filterAIFixAttempts
    });
  }
  public generate(prompt: string, done: (res: FilterAIResult) => void): void {
    this.send("generate", prompt, "", done);
  }
  // expression: the filter as it is now; prompt: what to change in it
  public modify(prompt: string, expression: string, done: (res: FilterAIResult) => void): void {
    this.send("modify", prompt, (expression || "").trim(), done);
  }
  // A result's conditions as the text the fields write them as.
  public toExpression(conditions: Array<IFilterCondition>): string {
    const fields = this.owner.getFilterFields();
    return conditionsToExpression(normalizeFilterConditions(conditions || [], fields), fields);
  }
  public cancel(): void {
    this.session.cancel();
  }
  public dispose(): void {
    this.session.dispose();
  }

  protected send(action: "generate" | "modify", prompt: string, expression: string, done: (res: FilterAIResult) => void): void {
    const context = buildFilterAIContext(this.owner);
    const request: IAIRequest<IFilterAIResponse, AIRequestIssue> = {
      feature: this.feature,
      action: action,
      userPrompt: prompt,
      instruction: buildFilterAIInstruction(action, prompt, expression),
      context: context,
      systemPrompt: buildFilterAISystemPrompt(context),
      buildSystemPrompt: (ctx: IFilterAIContext): string => buildFilterAISystemPrompt(ctx),
      getFields: (retryOf?: IFilterAIResponse): { [name: string]: any } =>
        ({ expression: !!retryOf ? retryOf.expression : expression, question: this.owner })
    };
    this.session.send(request, (result: AIRequestResult<IFilterAIResponse, AIRequestIssue>): void => { done(this.toResult(result)); });
  }
  private toResult(result: AIRequestResult<IFilterAIResponse, AIRequestIssue>): FilterAIResult {
    if (result.status === "error") return { status: "error", error: result.error };
    if (result.status === "empty") return { status: "empty", explanation: result.answer.explanation || "" };
    const error = result.issues.filter((issue: AIRequestIssue): boolean => issue.severity === "error")[0];
    if (!!error) return { status: "error", error: error.message };
    return toFilterAIAnswer(result.answer, this.owner.getFilterFields());
  }
}
