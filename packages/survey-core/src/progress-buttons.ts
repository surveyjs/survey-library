
import { Base } from "./base";
import { EventBase } from "./event";
import { surveyCss } from "./defaultCss/defaultCss";
import { property, propertyArray } from "./decorators";
import { PageModel } from "./page";
import { SurveyModel } from "./survey";
import { getLocaleString } from "./surveyStrings";
import { toCssClasses } from "./utils/cssClassBuilder";
import { LocalizableString } from "./localizablestring";
import { DomWindowHelper } from "./global_variables_utils";
import { revealElementInHorizontalScroller } from "./utils/scroll-utils";

export class PreviewNavigationStep extends Base {
  constructor(public survey: SurveyModel) {
    super();
  }
  public get locNavigationTitle(): LocalizableString {
    return this.survey.locPreviewNavigationTitle;
  }
  public get renderedNavigationTitle(): string {
    return this.locNavigationTitle.renderedHtml;
  }
  public get navigationDescription(): string {
    return "";
  }
}

export type ProgressButtonsItem = PageModel | PreviewNavigationStep;

const surveyPropertiesAffectingItems = ["isShowingPreview", "showPreviewInNavigation", "showPreviewBeforeComplete", "readOnly", "questionsOnPageMode", "pages"];

export class ProgressButtons extends Base {
  constructor(public survey: SurveyModel) {
    super();
    survey.onPagesVisibleChangedCallback = () => {
      this.visiblePages = survey.visiblePages;
      this.updateItems();
    };
    survey.onCurrentPageChanged.add(this.onCurrentPageChanged);
    survey.onAfterRenderSurvey.add(this.onAfterRenderSurvey);
    survey.onValueChanged.add(this.onSurveyValueChanged);
    survey.registerFunctionOnPropertiesValueChanged(surveyPropertiesAffectingItems, this.updateItems, this.itemsKey);
    // onCurrentPageChanged is not raised when the preview is shown
    survey.registerFunctionOnPropertyValueChanged("isShowingPreview", () => this.scheduleScrollCurrentItemIntoView(), this.scrollKey);
    this.visiblePages = survey.visiblePages;
    this.updateItems();
    if (survey.rootElement) {
      this.scheduleScrollCurrentItemIntoView();
    }
  }

  @propertyArray() visiblePages: PageModel[];
  // Lazy: the survey can change page visibility many times during one condition run, and a survey without
  // a page progress bar never reads the items. updateItems only marks them for recalculation.
  public get items(): ProgressButtonsItem[] {
    return this.getPropertyValue("items", undefined, () => this.calcItems());
  }
  @property({ defaultValue: 0 }) private valueChangedCounter: number;
  private readonly itemsKey = "progressButtonsItems" + this.uniqueId;
  private readonly scrollKey = "progressButtonsScroll" + this.uniqueId;
  private previewStepValue: PreviewNavigationStep;

  private get previewStep(): PreviewNavigationStep {
    if (!this.previewStepValue) {
      this.previewStepValue = new PreviewNavigationStep(this.survey);
    }
    return this.previewStepValue;
  }
  // The real pages, never the preview or single-page container: isShowingPreview changes before the container is updated
  private calcItems(): ProgressButtonsItem[] {
    const items: ProgressButtonsItem[] = [].concat(this.survey.navigationPages);
    if (this.hasPreviewStep) {
      items.push(this.previewStep);
    }
    return items;
  }
  private readonly updateItems = (): void => {
    this.resetPropertyValue("items");
  };
  // A single-page survey shows its preview step in the TOC only
  private get hasPreviewStep(): boolean {
    return this.survey.isPreviewInNavigation && !this.survey.isSinglePage;
  }
  private isPreviewStep(item: ProgressButtonsItem): item is PreviewNavigationStep {
    return item instanceof PreviewNavigationStep;
  }
  public get currentIndex(): number {
    if (!this.hasPreviewStep) return this.survey.currentPageNo;
    if (this.survey.state === "preview") return this.items.length - 1;
    return this.items.indexOf(this.survey.currentPage);
  }

  public isListElementClickable(index: number | any): boolean {
    if (!this.survey.onServerValidateQuestions ||
      (<EventBase<SurveyModel>>this.survey.onServerValidateQuestions).isEmpty ||
      this.survey.checkErrorsMode === "onComplete") {
      return true;
    }
    return index <= this.currentIndex + 1;
  }
  public isListElementPassed(index: number): boolean {
    const item = this.items[index];
    if (this.isPreviewStep(item)) {
      return this.survey.wasPreviewShown && this.items.every((_, i) => i === index || this.isListElementPassed(i));
    }
    return item.wasShown && item.hasValueAnyQuestion(false, false) && this.isAllRequiredAnswered(item);
  }
  private isAllRequiredAnswered(page: PageModel): boolean {
    const info = page.getProgressInfo();
    return info.requiredAnsweredQuestionCount >= info.requiredQuestionCount;
  }
  public getRootCss(container: string = "center"): string {
    let result = this.survey.css.progressButtonsContainerCenter;
    if (this.survey.css.progressButtonsRoot) {
      result += " " + this.survey.css.progressButtonsRoot + " " + this.survey.css.progressButtonsRoot + "--" + (["footer", "contentBottom"].indexOf(container) !== -1 ? "bottom" : "top");
      result += " " + this.survey.css.progressButtonsRoot + "--" + (this.showItemTitles ? "with-titles" : "no-titles");
      if (this.pageTitleLocation === "bottom" && this.survey.css.progressButtonsTitlesBottom) {
        result += " " + this.survey.css.progressButtonsTitlesBottom;
      }
      if (this.pageTitleLocation === "inline" && this.survey.css.progressButtonsTitlesInline) {
        result += " " + this.survey.css.progressButtonsTitlesInline;
      }
    }
    if (this.showItemNumbers && this.survey.css.progressButtonsNumbered) {
      result += " " + this.survey.css.progressButtonsNumbered;
    }
    if (this.isFitToSurveyWidth) {
      result += " " + this.survey.css.progressButtonsFitSurveyWidth;
    }
    if (this.showItemDescriptions) {
      result += " " + this.survey.css.progressButtonsWithDescriptions;
    }
    return result;
  }
  public getListElementCss(index: number | any): string {
    if (index >= this.items.length) return;
    return toCssClasses(
      this.isListElementPassed(index) && this.survey.css.progressButtonsListElementPassed,
      this.currentIndex === index && this.survey.css.progressButtonsListElementCurrent,
      !this.isListElementClickable(index) && this.survey.css.progressButtonsListElementNonClickable,
      this.isInlineItemWithoutDescription(index) && this.survey.css.progressButtonsListElementNoDescription
    );
  }
  // An inline label centers the title against the marker when the step has no description.
  // Decided here, not with :empty in CSS: renderers differ in the whitespace they leave in an empty description.
  private isInlineItemWithoutDescription(index: number): boolean {
    return this.pageTitleLocation === "inline" && this.showItemDescriptions && !this.items[index].navigationDescription;
  }
  public clickListElement(element: number | ProgressButtonsItem): void {
    const item = typeof element === "number" ? this.items[element] : element;
    if (this.isPreviewStep(item)) {
      this.survey.showPreviewFromNavigation();
    } else if (!!item) {
      this.survey.tryNavigateToPage(item);
    }
  }

  public get isFitToSurveyWidth(): boolean {
    if (surveyCss.currentType !== "default") {
      return false;
    }
    return this.survey.progressBarInheritWidthFrom === "survey" && this.survey.widthMode == "static";
  }
  public get progressWidth(): string {
    if (this.isFitToSurveyWidth) {
      return this.survey.renderedWidth;
    }
    return "";
  }
  public get showItemNumbers(): boolean {
    if (surveyCss.currentType !== "default") {
      return false;
    }
    return this.survey.progressBarShowPageNumbers;
  }
  public get showItemTitles(): boolean {
    if (surveyCss.currentType !== "default") {
      return true;
    }
    return this.survey.progressBarShowNavigationText;
  }
  public get showItemDescriptions(): boolean {
    return this.showItemTitles;
  }
  public get pageTitleLocation(): "top" | "bottom" | "inline" {
    return this.survey.progressBarNavigationTextLocation || "top";
  }
  public getItemNumber(item: ProgressButtonsItem): string {
    let result = "";
    if (this.showItemNumbers) {
      result += this.items.indexOf(item) + 1;
    }
    return result;
  }
  public get progressText(): string {
    return this.getPropertyValue("progressText", undefined, () => this.survey.getProgressText());
  }
  public get progressBarAriaLabel(): string {
    return getLocaleString("progressbar", this.survey.getLocale());
  }
  public resetProgressText(): void {
    this.resetPropertyValue("progressText");
  }
  public getTabIndex(index: number): number {
    return this.isPageSelected(index) ? 0 : -1;
  }
  public isPageSelected(index: number): boolean {
    return index === this.currentIndex;
  }

  public dispose(): void {
    this.survey.onCurrentPageChanged.remove(this.onCurrentPageChanged);
    this.survey.onAfterRenderSurvey.remove(this.onAfterRenderSurvey);
    this.survey.onValueChanged.remove(this.onSurveyValueChanged);
    this.survey.unRegisterFunctionOnPropertiesValueChanged(surveyPropertiesAffectingItems, this.itemsKey);
    this.survey.unRegisterFunctionOnPropertyValueChanged("isShowingPreview", this.scrollKey);
    this.previewStepValue?.dispose();
    super.dispose();
  }

  private readonly onCurrentPageChanged = (): void => {
    this.resetProgressText();
    this.scheduleScrollCurrentItemIntoView();
  };
  private readonly onAfterRenderSurvey = (): void => {
    this.scheduleScrollCurrentItemIntoView();
  };
  private scheduleScrollCurrentItemIntoView(): void {
    if (!DomWindowHelper.isAvailable()) return;
    setTimeout(() => this.scrollCurrentItemIntoView(), 0);
  }
  // Finds the step by its index, not by the current css class: the UI may not have rendered the new class yet.
  // Scrolls the progress bar only: the host page must not move when a survey is rendered or changes its page.
  private scrollCurrentItemIntoView(): void {
    const root = this.survey.rootElement;
    if (!root || typeof root.querySelectorAll !== "function") return;
    const buttons = root.querySelectorAll(`[role="tablist"] [data-page-index="${this.currentIndex}"]`);
    for (let i = 0; i < buttons.length; i++) {
      const item = buttons[i].closest("li");
      const container = item?.closest("ul")?.parentElement;
      if (container) {
        revealElementInHorizontalScroller(item, container);
      }
    }
  }
  private readonly onSurveyValueChanged = (): void => {
    this.valueChangedCounter++;
  };

  public getButtonAriaLabel(item: ProgressButtonsItem): string {
    const index = this.items.indexOf(item) + 1;
    return item.renderedNavigationTitle || this.survey.getLocalizationFormatString("progressbarPage", index);
  }
  public onKeyDown(event: KeyboardEvent): void {
    const tabs = this.items;
    if (!tabs.length) return;

    const target = event.target as HTMLElement;
    const currentIndex = Number(target.dataset.pageIndex);
    if (currentIndex < 0) return;

    let nextIndex: number;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const container = target.closest("[role='tablist']");
    const nextButton = container?.querySelector<HTMLElement>(`[data-page-index="${nextIndex}"]`);
    if (nextButton) {
      nextButton.focus();
    }
  }
}