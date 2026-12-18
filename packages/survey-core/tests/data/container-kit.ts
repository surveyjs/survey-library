import "../../src/question_dropdown";
import "../../src/question_expression";
import "../../src/question_matrixdynamic";
import "../../src/question_matrixdropdown";
import { SurveyModel } from "../../src/survey";
import { Question } from "../../src/question";
import { QuestionTextModel } from "../../src/question_text";
import { QuestionPanelDynamicModel } from "../../src/question_paneldynamic";
import { QuestionMatrixDropdownModelBase, MatrixDropdownRowModelBase } from "../../src/question_matrixdropdownbase";
import { ComponentCollection, QuestionCompositeModel } from "../../src/question_custom";

// One survey JSON per container, the same inner elements in each, so a rule's tests loop over the containers.

export type ContainerName = "survey" | "dynamicPanel" | "matrixCell" | "matrixDetail" | "composite" | "fixedCell" | "fixedDetail";
export const containerNames: Array<ContainerName> = ["survey", "dynamicPanel", "matrixCell", "matrixDetail", "composite"];
export const recordNames: Array<ContainerName> = ["dynamicPanel", "matrixCell", "matrixDetail"];
export const fixedNames: Array<ContainerName> = ["fixedCell", "fixedDetail"];
export const titles: { [name in ContainerName]: string } = {
  survey: "the survey",
  dynamicPanel: "a Dynamic Panel record",
  matrixCell: "a matrix row's cell",
  matrixDetail: "a matrix row's detail panel",
  composite: "a composite's content",
  fixedCell: "a matrixdropdown row's cell",
  fixedDetail: "a matrixdropdown row's detail panel"
};

export interface IContainerOptions {
  // Merged into the owner's JSON (the paneldynamic, the matrix); the survey and the composite ignore it.
  owner?: any;
  // Merged into the survey's JSON.
  survey?: any;
  // The survey's constructor options, e.g. { runtimeSettings: { keepEmptyValues: true } }.
  surveyOptions?: any;
  // Assigned to survey.data right after the survey is created, before any question is read.
  data?: any;
  // The elements next to the container, at the survey's top level.
  outer?: Array<any>;
}
export interface IContainer {
  name: ContainerName;
  survey: SurveyModel;
  // The paneldynamic, the matrix or the composite; undefined for the survey.
  owner: Question;
  // An expression inside the container writes this in front of a name of the container.
  prefix: string;
  // A question of the container by its name: reading it builds the record (and opens a matrix detail panel).
  q(name: string): Question;
  // The container's whole value, set from code.
  setValue(val: any): void;
  // The survey's data holding the container's value.
  wrap(val: any): any;
  // The container's value as survey.data holds it (undefined when absent).
  stored(): any;
  // The container's value read through its owner: survey.data, pd.value[0], row.value, composite.value.
  ownerValue(): any;
}

// An expression inside the container writes this in front of a name of the container.
export const prefixes: { [name in ContainerName]: string } = {
  survey: "", dynamicPanel: "panel.", matrixCell: "row.", matrixDetail: "row.", composite: "composite.", fixedCell: "row.", fixedDetail: "row."
};
export const toColumn = (el: any): any => {
  const res = Object.assign({}, el);
  res.cellType = el.type;
  delete res.type;
  return res;
};
const copy = (val: any): any => val === undefined ? undefined : JSON.parse(JSON.stringify(val));
const createSurvey = (elements: Array<any>, options: IContainerOptions): SurveyModel => {
  const json = Object.assign({ elements: (options.outer || []).concat(elements) }, options.survey);
  const survey = new SurveyModel(json, options.surveyOptions);
  if (options.data !== undefined) survey.data = options.data;
  return survey;
};
const detailRow = (row: MatrixDropdownRowModelBase): MatrixDropdownRowModelBase => {
  if (!row.isDetailPanelShowing) row.showDetailPanel();
  return row;
};
const create = (name: ContainerName, inner: Array<any>, options: IContainerOptions): IContainer => {
  const ownerJson = (json: any): any => Object.assign(json, options.owner);
  if (name === "survey") {
    const survey = createSurvey(inner, options);
    return { name, survey, owner: undefined, prefix: "", q: n => survey.getQuestionByName(n),
      setValue: val => { survey.data = val; }, wrap: val => val === undefined ? {} : val,
      stored: () => survey.data, ownerValue: () => survey.data };
  }
  if (name === "dynamicPanel") {
    const survey = createSurvey([ownerJson({ type: "paneldynamic", name: "pd", panelCount: 1, templateElements: inner })], options);
    const pd = <QuestionPanelDynamicModel>survey.getQuestionByName("pd");
    return { name, survey, owner: pd, prefix: "panel.", q: n => <Question>pd.panels[0].getQuestionByName(n),
      setValue: val => { survey.setValue("pd", [val]); }, wrap: val => ({ pd: [val] }),
      stored: () => survey.data.pd?.[0], ownerValue: () => pd.value?.[0] };
  }
  if (name === "composite") {
    ComponentCollection.Instance.add({ name: "pincomposite", elementsJSON: inner });
    const survey = createSurvey([{ type: "pincomposite", name: "cq" }], options);
    const cq = <QuestionCompositeModel>survey.getQuestionByName("cq");
    return { name, survey, owner: cq, prefix: "composite.", q: n => <Question>cq.contentPanel.getQuestionByName(n),
      setValue: val => { survey.setValue("cq", val); }, wrap: val => val === undefined ? {} : { cq: val },
      stored: () => survey.data.cq, ownerValue: () => cq.value };
  }
  const isFixed = name === "fixedCell" || name === "fixedDetail";
  const isDetail = name === "matrixDetail" || name === "fixedDetail";
  const matrixJson: any = isFixed ? { type: "matrixdropdown", name: "m", rows: ["r1"] } : { type: "matrixdynamic", name: "m", rowCount: 1 };
  if (isDetail) {
    matrixJson.detailPanelMode = "underRow";
    matrixJson.columns = [{ name: "col1", cellType: "text" }];
    matrixJson.detailElements = inner;
  } else {
    matrixJson.columns = inner.map(toColumn);
  }
  const survey = createSurvey([ownerJson(matrixJson)], options);
  const m = <QuestionMatrixDropdownModelBase>survey.getQuestionByName("m");
  const row = (): MatrixDropdownRowModelBase => m.visibleRows[0];
  return { name, survey, owner: m, prefix: "row.",
    q: n => isDetail ? <Question>detailRow(row()).detailPanel.getQuestionByName(n) : row().getQuestionByColumnName(n),
    setValue: val => { survey.setValue("m", isFixed ? { r1: val } : [val]); },
    wrap: val => isFixed ? { m: { r1: val } } : { m: [val] },
    stored: () => isFixed ? survey.data.m?.r1 : survey.data.m?.[0], ownerValue: () => row().value };
};
export function createContainer(name: ContainerName, inner: Array<any>, options: IContainerOptions = {}): IContainer {
  return create(name, inner, options);
}
// The composite's component is registered per survey: call it in afterEach.
export function clearContainers(): void {
  ComponentCollection.Instance.clear();
}
// A deep copy that drops nothing but undefined, to compare stored values with toStrictEqual.
export const plain = (val: any): any => copy(val);
export const blurText = (q: Question, text: string): void => (<QuestionTextModel>q).onBlur({ target: { value: text } });
export const keepEmptyOn = { runtimeSettings: { keepEmptyValues: true } };

// Counts survey events by name; log() lists them in order as "event:name".
export interface IEventLog { log: Array<string>, count(event: string): number, clear(): void }
export function logEvents(survey: SurveyModel, events: Array<string>): IEventLog {
  const res: IEventLog = { log: [], count: (event: string) => res.log.filter(item => item.indexOf(event + ":") === 0).length,
    clear: () => { res.log.splice(0, res.log.length); } };
  events.forEach(event => {
    (<any>survey)[event].add((_: any, options: any) => { res.log.push(event + ":" + (options.name ?? options.columnName ?? "")); });
  });
  return res;
}
