import type { ISurvey, ISurveyImpl } from "../base-interfaces";
import type { PanelModelBase } from "../panel";
import type { Question } from "../question";
import { Helpers } from "../helpers";
import { getDataNestingKey, getValueNameKey } from "./data-nesting-key";
import { PanelDataScope, getDataScopeHost, getRootObjectScope } from "./panel-data-scope";
import { readQuestionsOnKeyChange } from "./survey-root-data-scope";

// Where a container is for nested data: "survey" - on the survey's data; "record" - inside a dynamic panel's or a
// detail panel's record, at any depth; "template" - inside a records template, where the key applies to the records
// built from it; "composite" - inside a composite question's content, at any depth; "" - never: a record panel or a
// template itself (it is the record, or the records' shape), a composite's content panel (it is the composite's value).
type DataNestingPlace = "survey" | "record" | "template" | "composite" | "";

// A record item (a dynamic panel's item, a matrix row), told by a member only QuestionRecordItem has: an
// ObjectDataScope check would match a composite's scope too.
const isRecordItem = (data: any): boolean => typeof data?.getVariableName === "function";
// A composite question is its content panel's data.
const isCompositeData = (data: any): boolean => data?.isQuestion === true && typeof data.getContentDataScope === "function";
// Only a dynamic panel gives a panel a parent question.
function getTopPanelPlace(top: any): DataNestingPlace {
  if (ContainerDataNesting.isRecordTemplate(top)) return "template";
  if (!!top.parentQuestion || isRecordItem(top.data)) return "record";
  if (isCompositeData(top.data)) return "composite";
  if (top.isContentElement) return "";
  // Another data than the survey or a nesting scope is not a survey place.
  return !top.data || top.data === top.survey || top.data instanceof PanelDataScope ? "survey" : "";
}

// A container's nested data: where it is attached, its key, its scope, and its elements attached again when the
// key changes. PanelModelBase owns one and delegates to it.
export class ContainerDataNesting {
  // Kept once created: it passes everything through while the container has no key.
  private scope: PanelDataScope;
  // Whether the elements got the scope at the last attach. scope.isActive cannot answer it: inside a record an
  // attached scope stays inactive under "none" and turns on with the mode, without an attach.
  private isUsed: boolean = false;
  private place: DataNestingPlace = "survey";
  // The key at the last attach: a key change inside a record re-reads the record. isActive cannot tell it ("a" to
  // "b"), and the key is read after the valueName or name has changed.
  private attachedKey: string = "";

  // getContainerKind: "panel", "page", or "" for the single-page container.
  constructor(private readonly container: PanelModelBase, private readonly getContainerKind: () => string) {
  }
  public getScope(): PanelDataScope {
    return this.isUsed ? this.scope : null;
  }
  private getMode(): string {
    const container = this.container;
    return getDataScopeHost(container.survey || ContainerDataNesting.getTemplateOwnerSurvey(container))?.dataNesting;
  }
  // Inside a record or a template the kind is "record", which no by-name mode lists: a by-name mode never changes a
  // record's shape. Inside a composite a valueName nests in every mode, "none" included: the component's author owns
  // the shape of its value, and the same component gives the same value in every survey.
  private getKeyAt(place: DataNestingPlace, valueName: string, name: string): string {
    if (place === "composite") return getValueNameKey(valueName);
    const kind = place === "survey" ? this.getContainerKind() : !!place ? "record" : "";
    return getDataNestingKey(this.getMode(), kind, valueName, name);
  }
  public getKey(): string {
    return this.isUsed ? this.getKeyAt(this.place, this.container.valueName, this.container.name) : "";
  }
  // A template panel answers with the key of the records built from it: the Creator asks it before a rename.
  public getKeyFor(valueName: string, name: string): string {
    return this.getKeyAt(ContainerDataNesting.getPlace(this.container), valueName || "", name || "");
  }
  public isKeyIgnored(): boolean {
    const place = ContainerDataNesting.getPlace(this.container);
    return place === "" || place !== "composite" && this.getMode() === "none";
  }
  public getRecordKey(): string {
    return this.getKeyAt("record", this.container.valueName, this.container.name);
  }
  public get isNesting(): boolean {
    return !!this.getScope() && this.scope.isActive;
  }
  // See "Structured Data Views" in docs/design-survey-nested-data.md.
  public collectValue(data: any): void {
    const val = this.getScope().getObjectValue();
    if (!Helpers.isValueEmpty(val)) {
      data[this.getKey()] = Helpers.getUnbindValue(val);
    }
  }
  public attach(value: ISurveyImpl): ISurveyImpl {
    this.place = ContainerDataNesting.getPlace(this.container);
    this.isUsed = !!value && this.canAttach(value);
    if (this.isUsed && !this.scope) {
      this.scope = new PanelDataScope(this.container);
    }
    this.attachedKey = this.getKey();
    if (!this.isUsed) return value;
    this.scope.setParent(value);
    getDataScopeHost(value.getSurvey())?.getRootDataScope().used();
    return this.scope;
  }
  private canAttach(value: ISurveyImpl): boolean {
    const { place, container } = this;
    if (place !== "survey" && place !== "record" && place !== "composite" || !value.getSurveyData()) return false;
    if (!!this.scope) return true;
    // Inside a record a panel with valueName gets a scope under "none" too: the survey's dataNesting changes
    // reach no panel inside a record, and its key turns on when the mode does.
    return place !== "survey" ? !!getValueNameKey(container.valueName) : !!this.getKeyAt(place, container.valueName, container.name);
  }
  public onKeyChanged(impl: ISurveyImpl): void {
    const prevKey = this.attachedKey;
    this.updateAttachment(impl);
    if (!this.isUsed) return;
    const root = getDataScopeHost(this.container.survey)?.getRootDataScope();
    const record = this.place === "record" || this.place === "composite" ? getRootObjectScope(this.container.data) : null;
    if (!record) {
      root?.dataScopeChanged(this.container, prevKey !== this.attachedKey);
      return;
    }
    // The instances the key touches: the record item's or the composite's (the root's is dropped too, at no cost: no
    // walk of the pages reaches a record or a composite's content).
    root?.dataScopeKeysChanged(this.container);
    if (prevKey !== this.attachedKey) {
      // The survey's indexes do not hold a record's questions: they read the record (the composite's value) again.
      readQuestionsOnKeyChange(this.container.questions, () => record.updateValuesFromData());
    }
  }
  // The key may have changed (the valueName, the name, the survey's dataNesting): the data does not move
  // ("Limitations" in docs/design-survey-nested-data.md).
  // Whether the key changed.
  public updateAttachment(impl: ISurveyImpl): boolean {
    const prevImpl = this.getScope() || impl;
    const prevKey = this.attachedKey;
    const elementsImpl = this.attach(impl);
    if (elementsImpl !== prevImpl) {
      this.container.elements.forEach(el => el.setSurveyImpl(elementsImpl));
    }
    this.elementsAttached();
    return prevKey !== this.attachedKey;
  }
  // The elements may have changed while the container was elsewhere or held no data, its parent may be another
  // scope, and a read during the attach saw only some of them: the instance is built again on its next read.
  public elementsAttached(): void {
    this.scope?.resetDataKeyIndex();
  }

  // A top record panel, template or composite's content panel ignores its key: its object is the record or the
  // component's value. A choice panel never nests: it holds the select question's data; a panel in it is where that question is.
  public static getPlace(panel: PanelModelBase): DataNestingPlace {
    if (!!(<any>panel).choiceItem) return "";
    let top: any = panel;
    while(!!top.parent) top = top.parent;
    const place = getTopPanelPlace(top);
    return top === panel && place !== "survey" ? "" : place;
  }
  // A dynamic panel's template, or a matrix's detail panel template.
  public static isRecordTemplate(panel: PanelModelBase): boolean {
    const pq: any = panel.parentQuestion;
    return !!pq && pq.template === panel || !!(<any>panel.selectedElementInDesign)?.isDetailPanelTemplate?.(panel);
  }
  // A template's records question is its design owner; a record panel's is its record item's (a dynamic panel's
  // new panel has none before its item is created).
  public static getRecordsOwner(panel: PanelModelBase): Question {
    if (ContainerDataNesting.isRecordTemplate(panel)) return <Question><any>panel.selectedElementInDesign;
    const data: any = !panel.parent ? panel.data : null;
    return isRecordItem(data) ? data.data : null;
  }
  // A detail panel template has no survey, nor has a template inside one: the walk climbs the design owners to
  // one that has. It follows the design owner, so a choice panel in a detail panel template finds it too.
  private static getTemplateOwnerSurvey(panel: PanelModelBase): ISurvey {
    let el: any = panel;
    for (;;) {
      while(!!el.parent) el = el.parent;
      const owner: any = el.selectedElementInDesign;
      if (!owner || owner === el) return undefined;
      if (!!owner.survey) return owner.survey;
      el = owner;
    }
  }
}
