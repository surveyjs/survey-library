import { Base } from "./base";
import { createRecordsPagerActions, IRecordsPagerCssClasses, IRecordsPagerOwner } from "./records/records-pager";
import { createRecordsSortActions, getShowSort, IRecordsSortActions, IRecordsSortBarCssClasses, IRecordsSortBarOwner, RecordsSortBarContainer } from "./records/records-sort-bar";
import type { ActionContainer } from "./actions/container";
import type { Action } from "./actions/action";
import { isPopupFocused } from "./records/records-sort-items";

// The class names of the bar, of its pager block and of the sort bar, from the question's css, and the items' classes.
export interface IRecordsBarCssClasses extends IRecordsPagerCssClasses, IRecordsSortBarCssClasses { root: string, sortBar: string }

/* What the records bar reads from its question and the moves it makes. The question implements it on a
   private object, so the members it calls stay protected on the question. */
export interface IQuestionRecordsBarOwner extends IRecordsPagerOwner, IRecordsSortBarOwner {
  readonly isDisposed: boolean;
  readonly isMobile: boolean;
  // The type's rule for the pager (more than one page; the dynamic panel in list mode).
  readonly showPager: boolean;
  getCssClasses(): IRecordsBarCssClasses;
  createActionContainer<T extends ActionContainer>(container?: T): T;
}

/* The records bar of a dynamic panel and of a matrix: the pager under the records and the sort bar
   in the question header. It computes nothing about paging or sorting of its own: it shows what its
   question answers and passes the respondent's moves back. Only sv-records-bar observes the bar, and
   it renders the pager only: the question decides from its own state whether the footer shows and
   where the sort bar goes (sortBarLocation). Both containers are built on their first read; whether
   each part shows is known without them (update()). */
export class QuestionRecordsBar extends Base {
  constructor(private owner: IQuestionRecordsBarOwner) {
    super();
    this.update();
  }
  public getType(): string {
    return "recordsbar";
  }
  /* The question's pager rule, mirrored so that sv-records-bar re-renders on the bar's own property
     changes. The question's renderer reads the question's showPager to place the footer. */
  public get showPager(): boolean {
    return this.getPropertyValue("showPager", false);
  }
  /* The one visibility rule of the sort bar (getShowSort): its items and the question's
     sortBarLocation read it, and add no condition of their own. */
  public get showSort(): boolean {
    return this.getPropertyValue("showSort", false);
  }
  // The renderers draw the bar under the records while it has a pager to show.
  public get isVisible(): boolean {
    return this.showPager;
  }
  public get cssClasses(): IRecordsBarCssClasses {
    return this.owner.getCssClasses();
  }
  // Sets what the bar shows from the question's current state. The question calls it whenever an input changes.
  public update(): void {
    if (this.isDisposed || this.owner.isDisposed) return;
    this.setPropertyValue("showPager", this.owner.showPager);
    this.setPropertyValue("showSort", getShowSort(this.owner, this.owner.sortFields));
    if (!!this.sortActionsValue) {
      this.sortActionsValue.update();
    }
  }
  private pagerActionsValue: ActionContainer;
  public get pagerActions(): ActionContainer {
    if (!this.pagerActionsValue) {
      Base.runUntracked(() => {
        this.pagerActionsValue = this.owner.createActionContainer();
        createRecordsPagerActions(this.pagerActionsValue, this.owner);
        this.pagerActionsValue.containerCss = this.owner.getCssClasses().root;
      });
    }
    return this.pagerActionsValue;
  }
  private sortActionsValue: IRecordsSortActions;
  public get sortActions(): ActionContainer {
    if (!this.sortActionsValue) {
      Base.runUntracked(() => {
        // It fits the bar to its width by whole levels, and shows "..." instead of "+" while a level is out.
        const container = this.owner.createActionContainer(new RecordsSortBarContainer());
        container.containerCss = this.owner.getCssClasses().sortBar;
        this.sortActionsValue = createRecordsSortActions(container, this.owner, this);
      });
    }
    return this.sortActionsValue.container;
  }
  /* The action whose button takes the focus back after a read that starts from one of the bar's popups - the page
     list, a sort list, the sort dialog. The popup has the focus as the read starts and gives it back to that button
     as it hides, but the read has disabled the button (QuestionRecordsModel.keepFocusForLoading). A function: the
     sort dialog's button is known once the bar is fitted again. */
  public getFocusedPopupOpener(): () => Action {
    const pager = this.pagerActionsValue;
    const pageAction = !!pager ? pager.actions.filter((action: Action): boolean => isPopupFocused(action))[0] : undefined;
    if (!!pageAction) return (): Action => pageAction;
    return !!this.sortActionsValue ? this.sortActionsValue.getFocusedPopupOpener() : undefined;
  }
  public dispose(): void {
    if (!!this.pagerActionsValue) {
      this.pagerActionsValue.dispose();
      this.pagerActionsValue = undefined;
    }
    if (!!this.sortActionsValue) {
      this.sortActionsValue.dispose();
      this.sortActionsValue = undefined;
    }
    super.dispose();
  }
}
