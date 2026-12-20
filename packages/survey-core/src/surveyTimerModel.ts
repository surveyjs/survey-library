import { ILayoutElementModel, ISurvey, LayoutElementContainer, ISurveyLayoutElement } from "./base-interfaces";
import { Base } from "./base";
import { EventBase } from "./event";
import { SurveyTimer, SurveyTimerEvent } from "./surveytimer";
import { property } from "./decorators";
import { PageModel } from "./page";
import { SurveyModel } from "./survey";
import { CurrentPageChangedEvent } from "./survey-events-api";
import { toCssClasses } from "./utils/cssClassBuilder";

export interface ISurveyTimerText {
  timerInfoText: string;
  timerInfo: { spent: number, limit?: number };
  timerClock: { majorText: string, minorText?: string };
  getCss(): any;
  mode: string;
  isStartPageActive: boolean;
  isTimerPanelShowingOnBottom: boolean;
  isTimerPanelShowingOnTop: boolean;
  progressTextModel: { getProgressLocation(edge: "top" | "bottom"): { container: LayoutElementContainer, index: number } | undefined };
  onCurrentPageChanged: EventBase<SurveyModel>;
}

export class SurveyTimerModel extends Base implements ILayoutElementModel {
  public onTimerTick: (page: PageModel) => void;
  private surveyValue: ISurvey;
  constructor(survey: ISurvey) {
    super();
    this.surveyValue = survey;
  }
  @property() text: string;
  @property() progress: number;
  @property() clockMajorText: string;
  @property() clockMinorText: string;
  @property({ defaultValue: 0 }) spent: number;
  public get survey(): ISurveyTimerText { return <any>this.surveyValue; }
  private timerFunc: any = null;
  private carriedMs: number = 0;
  private onPageChanged = (_: SurveyModel, options: CurrentPageChangedEvent): void => {
    // In questionPerPage mode the event also fires when only the question changes on the same page.
    if (this.isRunning && options.oldCurrentPage !== options.newCurrentPage) {
      // A page's time is counted from the moment the page is shown (#12580).
      // The part of a second that passed since the previous tick still counts for the survey.
      this.carriedMs += SurveyTimer.instance.restart();
      const seconds = Math.floor(this.carriedMs / 1000);
      this.carriedMs -= seconds * 1000;
      this.spent = this.spent + seconds;
    }
    this.update();
  };
  public start(): void {
    if (!this.survey) return;
    if (this.isRunning || this.isDesignMode) return;
    this.survey.onCurrentPageChanged.add(this.onPageChanged);
    this.carriedMs = 0;
    this.timerFunc = (sender: SurveyTimer, options: SurveyTimerEvent): void => { this.doTimer(options.seconds); };
    this.setIsRunning(true);
    this.update();
    SurveyTimer.instance.start(this.timerFunc);
  }
  public stop(): void {
    if (!this.isRunning) return;
    this.setIsRunning(false);
    SurveyTimer.instance.stop(this.timerFunc);
  }
  public get isRunning(): boolean {
    return this.getPropertyValue("isRunning", false);
  }
  private setIsRunning(val: boolean): void {
    this.setPropertyValue("isRunning", val);
  }
  private update() {
    this.updateText();
    this.updateProgress();
  }
  private doTimer(seconds: number): void {
    var page = <PageModel>(<ISurvey><any>this.survey).currentPage;
    if (page) {
      const pageMaxTime = page.getMaxTimeToFinish();
      if (pageMaxTime > 0 && pageMaxTime < page.timeSpent + seconds) {
        seconds = pageMaxTime - page.timeSpent;
      }
      page.timeSpent = page.timeSpent + seconds;
    }
    this.spent = this.spent + seconds;
    this.update();
    if (this.onTimerTick) {
      this.onTimerTick(page);
    }
  }
  private updateProgress() {
    let { spent, limit } = this.survey.timerInfo;
    if (!limit) {
      this.progress = undefined;
    } else {
      if (spent == 0) {
        this.progress = 0;
        setTimeout(() => {
          this.progress = Math.floor((spent + 1) / limit * 100) / 100;
        }, 0);
      } else if (spent <= limit) {
        this.progress = Math.floor((spent + 1) / limit * 100) / 100;
      }
      if (this.progress > 1) {
        this.progress = undefined;
      }
    }
  }
  private updateText(): void {
    let timerClock = this.survey.timerClock;
    this.clockMajorText = timerClock.majorText;
    this.clockMinorText = timerClock.minorText;
    this.text = this.survey.timerInfoText;
  }
  public get showProgress(): boolean {
    return this.progress !== undefined;
  }
  public get showTimerAsClock(): boolean {
    return !!this.survey.getCss().clockTimerRoot;
  }

  public get rootCss(): string {
    return toCssClasses(
      this.survey.getCss().clockTimerRoot,
      this.survey.isTimerPanelShowingOnTop && this.survey.getCss().clockTimerRootTop,
      this.survey.isTimerPanelShowingOnBottom && this.survey.getCss().clockTimerRootBottom
    );
  }
  public getProgressCss(): string {
    return toCssClasses(this.survey.getCss().clockTimerProgress, this.progress > 0 && this.survey.getCss().clockTimerProgressAnimation);
  }
  public get textContainerCss(): string {
    return this.survey.getCss().clockTimerTextContainer;
  }
  public get minorTextCss(): string {
    return this.survey.getCss().clockTimerMinorText;
  }

  public get majorTextCss(): string {
    return this.survey.getCss().clockTimerMajorText;
  }

  public createLayoutElements(): Array<ISurveyLayoutElement> {
    const layoutElement: ISurveyLayoutElement = {
      id: "timerpanel",
      component: "sv-timerpanel",
      getData: () => this,
      isInContainer: (container: LayoutElementContainer) => this.isTimerPanelInContainer(layoutElement, container)
    };
    return [layoutElement];
  }

  private isTimerPanelInContainer(layoutElement: ISurveyLayoutElement, container: LayoutElementContainer): boolean {
    if (this.survey.mode === "display" || this.survey.isStartPageActive) return false;
    const edge = this.survey.isTimerPanelShowingOnTop ? "top" : (this.survey.isTimerPanelShowingOnBottom ? "bottom" : undefined);
    if (!edge) return false;
    // contentBottom is not sticky, so a bottom bar there does not take the timer along.
    const location = this.survey.progressTextModel.getProgressLocation(edge);
    const progress = !!location && location.container !== "contentBottom" ? location : undefined;
    const target = progress ? progress.container : (edge === "top" ? "header" : "footer");
    if (container !== target) return false;
    if (progress) {
      layoutElement.index = progress.index + 1;
    } else {
      delete layoutElement.index;
    }
    return true;
  }
}