import * as React from "react";
import { Base, SurveyModel, Helpers, PanelModel, LocalizableString, Question, IPropertyValueChangedEvent, IPropertyArrayValueChangedEvent } from "survey-core";
import { ISurveyCreator } from "./reactquestion";
import { ReactElementFactory } from "./element-factory";
import { ReactSurveyElementsWrapper } from "./reactsurveymodel";
import { PropertyAccessTracker, IPropertyAccessTracker } from "survey-core";

export class SurveyElementBase<P, S> extends React.Component<P, S> {
  public static renderLocString(
    locStr: LocalizableString,
    style: any = null,
    key?: string
  ): React.JSX.Element {
    return ReactElementFactory.Instance.createElement(locStr.renderAs, {
      model: locStr.renderAsData,
      style: style,
      key: key
    });
  }
  private update = (stateElement: Base, options: IPropertyValueChangedEvent) => {
    const key = options.name;
    if (!this.canUsePropInState(key)) return;
    this.changedStatePropNameValue = key;
    this.changedElements.add(stateElement);
    this.setState((state: any) => {
      var newState: { [index: string]: any } = {};
      newState[key] = options.newValue;
      return newState as S;
    });
  };
  private propertyAccessTracker: IPropertyAccessTracker = new PropertyAccessTracker(this.update);
  public static renderQuestionDescription(question: Question | PanelModel): React.JSX.Element {
    var descriptionText = SurveyElementBase.renderLocString(question.locDescription);
    return <div style={question.hasDescription ? undefined : { display: "none" }} id={question.ariaDescriptionId} className={question.cssDescription}>{descriptionText}</div>;
  }
  private changedStatePropNameValue: string | undefined;
  constructor(props: any) {
    super(props);
    const render = this.render;
    this.render = () => this.renderWithTracking(render);
  }
  private renderWithTracking(render: () => React.JSX.Element | null): React.JSX.Element | null {
    let res: React.JSX.Element | null = null;
    this.propertyAccessTracker.startTracking();
    try {
      if (this.canRender()) {
        this.forceHiddenDependencies();
        res = render.call(this);
      }
    } finally {
      this.propertyAccessTracker.stopTracking();
    }
    if (!!res) {
      res = this.wrapElement(res);
    }
    this.changedStatePropNameValue = undefined;
    return res;
  }
  componentDidMount() {
    this.syncStateElementsRerenderEvent();
    this.propertyAccessTracker.subscribe();
  }
  componentWillUnmount() {
    this.disableStateElementsRerenderEvent(Array.from(this.rerenderEventStateElements));
    this.rerenderEventStateElements.clear();
    this.changedElements.clear();
    this.propertyAccessTracker.unsubscribe();
  }
  componentDidUpdate(prevProps: any, prevState: any) {
    this.propertyAccessTracker.subscribe();
    const stateElements = this.syncStateElementsRerenderEvent();
    stateElements.forEach((el) => {
      el.afterRerender();
    });
    /* A component may render a property of an element that is not its state element: the question
       component renders the question's choices, and only the SurveyQuestion wrapper has the question as
       its state element. That element's animations wait for its rerender event, so it is fired here. */
    const changedElements = Array.from(this.changedElements);
    this.changedElements.clear();
    changedElements.forEach((el) => {
      if (stateElements.indexOf(el) < 0) {
        el.afterRerender();
      }
    });
  }
  // The elements whose tracked properties changed since the last render was committed.
  private changedElements = new Set<Base>();
  private rerenderEventStateElements = new Set<Base>();
  private syncStateElementsRerenderEvent(): Array<Base> {
    const stateElements = this.getStateElements();
    const current = new Set(stateElements);
    const prev = this.rerenderEventStateElements;
    this.disableStateElementsRerenderEvent(Array.from(prev).filter(el => !current.has(el)));
    this.enableStateElementsRerenderEvent(Array.from(current).filter(el => !prev.has(el)));
    this.rerenderEventStateElements = current;
    return stateElements;
  }
  private _allowComponentUpdate = true;
  protected allowComponentUpdate() {
    this._allowComponentUpdate = true;
    this.forceUpdate();
  }
  protected denyComponentUpdate() {
    this._allowComponentUpdate = false;
  }
  shouldComponentUpdate(nextProps: any, nextState: any): boolean {
    return this._allowComponentUpdate && (this.state !== nextState || Object.keys(this.props).some(key => nextProps[key] !== this.props[key]));
  }
  protected forceHiddenDependencies() {}
  render(): React.JSX.Element | null {
    return this.renderElement();
  }
  protected wrapElement(element: React.JSX.Element): React.JSX.Element {
    return element;
  }
  protected getRenderedElements(): Base[] {
    return this.getStateElements();
  }
  protected canRender(): boolean {
    return true;
  }
  protected renderElement(): React.JSX.Element | null {
    return null;
  }
  protected get changedStatePropName(): string | undefined {
    return this.changedStatePropNameValue;
  }
  protected disableStateElementsRerenderEvent(els: Array<Base>): void {
    els.forEach(el => {
      el.disableOnElementRerenderedEvent();
    });
  }
  protected enableStateElementsRerenderEvent(els: Array<Base>): void {
    els.forEach(el => {
      el.enableOnElementRerenderedEvent();
    });
  }
  protected getStateElements(): Array<Base> {
    var el = this.getStateElement();
    return !!el ? [el] : [];
  }
  protected getStateElement(): Base | null {
    return null;
  }
  protected get isDisplayMode(): boolean {
    const props: any = this.props;
    return props.isDisplayMode || false;
  }
  protected renderLocString(
    locStr: LocalizableString,
    style: any = null,
    key?: string
  ): React.JSX.Element {
    return SurveyElementBase.renderLocString(locStr, style, key);
  }
  protected canUsePropInState(key: string): boolean {
    return true;
  }
}

export interface IReactSurveyElementProps {
  cssClasses: any;
}

export class ReactSurveyElement<P extends IReactSurveyElementProps = any, S = any> extends SurveyElementBase<P, S> {
  constructor(props: any) {
    super(props);
  }
  protected get cssClasses(): any {
    return this.props.cssClasses;
  }
}

export class SurveyQuestionElementBase extends SurveyElementBase<any, any> {
  control: HTMLElement;
  content: HTMLElement;
  constructor(props: any) {
    super(props);
  }
  componentDidUpdate(prevProps: any, prevState: any) {
    super.componentDidUpdate(prevProps, prevState);
    this.updateDomElement();
  }
  componentDidMount() {
    super.componentDidMount();
    this.updateDomElement();
  }
  componentWillUnmount() {
    super.componentWillUnmount();
    if (!!this.questionBase) {
      const contentElement: HTMLElement = this.content || this.control;
      this.questionBase.beforeDestroyQuestionElement(contentElement);
      if (!!contentElement) {
        contentElement.removeAttribute("data-rendered");
      }
    }
  }
  protected updateDomElement() {
    const contentElement = this.content || this.control;
    if (!!contentElement) {
      if (contentElement.getAttribute("data-rendered") !== "r") {
        contentElement.setAttribute("data-rendered", "r");
        this.questionBase.afterRenderQuestionElement(contentElement);
      }
    }
  }
  protected get questionBase(): Question {
    return this.props.question;
  }
  protected getRenderedElements(): Base[] {
    return [this.questionBase];
  }
  protected get creator(): ISurveyCreator {
    return this.props.creator;
  }
  protected canRender(): boolean {
    return !!this.questionBase && !!this.creator;
  }
  public shouldComponentUpdate(nextProps: any, nextState: any): boolean {
    if (!super.shouldComponentUpdate(nextProps, nextState)) return false;

    return (
      !this.questionBase.customWidget ||
      !!this.questionBase.customWidgetData.isNeedRender ||
      !!this.questionBase.customWidget.widgetJson.isDefaultRender ||
      !!this.questionBase.customWidget.widgetJson.render
    );
  }
  protected get isDisplayMode(): boolean {
    const props: any = this.props;
    return (
      props.isDisplayMode ||
      (!!this.questionBase && this.questionBase.isInputReadOnly) || false
    );
  }
  protected wrapCell(
    cell: any,
    element: React.JSX.Element,
    reason: string
  ): React.JSX.Element {
    if (!reason) {
      return element;
    }
    const survey: SurveyModel = this.questionBase
      .survey as SurveyModel;
    let wrapper: React.JSX.Element | null = null;
    if (survey) {
      wrapper = ReactSurveyElementsWrapper.wrapMatrixCell(survey, element, cell, reason);
    }
    return wrapper ?? element;
  }
  public setControl(element: HTMLElement | null): void {
    if (!!element) {
      this.control = element;
    }
  }
  public setContent(element: HTMLElement | null): void {
    if (!!element) {
      this.content = element;
    }
  }
}

export class SurveyQuestionUncontrolledElement<
  T extends Question
> extends SurveyQuestionElementBase {
  constructor(props: any) {
    super(props);
    this.updateValueOnEvent = this.updateValueOnEvent.bind(this);
  }
  protected get question(): T {
    return this.questionBase as T;
  }
  protected forceHiddenDependencies(): void {
    this.getValueCore();
  }
  updateValueOnEvent = (event: any) => {
    if (
      !Helpers.checkIfValuesEqual(this.questionBase.value, event.target.value, { ignoreOrder: false, caseSensitive: true, trimStrings: false })
    ) {
      this.setValueCore(event.target.value);
    }
  };
  protected setValueCore(newValue: any) {
    this.questionBase.value = newValue;
  }
  protected getValueCore(): any {
    return this.questionBase.value;
  }
  protected updateDomElement() {
    if (!!this.control) {
      const control: any = this.control;
      const newValue = this.getValueCore();
      if (!Helpers.checkIfValuesEqual(newValue, control.value, { ignoreOrder: false, caseSensitive: true, trimStrings: false })) {
        control.value = this.getValue(newValue);
      }
    }
    super.updateDomElement();
  }
  private getValue(val: any): any {
    if (Helpers.isValueEmpty(val)) return "";
    return val;
  }
}
