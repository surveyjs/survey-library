import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { TextAreaComponent } from "./components/text-area/text-area.component";
import { SurveyComponent } from "./survey.component";
import { PopupSurveyComponent } from "./popup.survey.component";
import { PageComponent } from "./page.component";
import { QuestionComponent } from "./question.component";
import { StringViewerComponent } from "./string-viewer.component";
import { PopupPointerComponent } from "./components/popup/popup-pointer.component";
import { PopupCloseButtonComponent } from "./components/popup/popup-close-button.component";
import { PopupComponent } from "./components/popup/popup.component";
import { PopupBaseContainerComponent } from "./components/popup/popup-container.component";
import { QuestionSkeletonComponent } from "./components/skeleton.component";
import { ScrollComponent } from "./components/scroll/scroll.component";
import { CharacterCounterComponent } from "./components/character-counter/character-counter.component";
import { DropdownComponent } from "./components/dropdown/dropdown.component";
import { TagboxFilterComponent } from "./components/tagbox/tagbox-filter.component";
import { TagboxItemComponent } from "./components/tagbox/tagbox-item.component";
import { TagboxComponent } from "./components/tagbox/tagbox.component";
import { DropdownOptionItemComponent } from "./components/renderAs/dropdown-select/dropdown-option-item.component";
import { DropdownSelectComponent } from "./components/renderAs/dropdown-select/dropdown-select.component";
import { TextQuestionComponent } from "./questions/text.component";
import { HtmlQuestionComponent } from "./questions/html.component";
import { RadiogroupComponent } from "./questions/radiogroup.component";
import { RadiogroupItemComponent } from "./questions/radiogroup-item.component";
import { CheckboxComponent } from "./questions/checkbox.component";
import { CheckboxItemComponent } from "./questions/checkbox-item.component";
import { DropdownQuestionComponent } from "./questions/dropdown.component";
import { TagboxQuestionComponent } from "./questions/tagbox.component";
import { RatingQuestionComponent } from "./questions/rating.component";
import { SliderQuestionComponent } from "./questions/slider.component";
import { DateTimePickerQuestionComponent } from "./questions/datetimepicker.component";
import { CalendarComponent } from "./components/calendar/calendar.component";
import { TimeSectionsComponent } from "./components/time-sections/time-sections.component";
import { DateTimeComponent } from "./components/datetime/datetime.component";
import { CalendarItemComponent } from "./components/calendar/calendar-item.component";
import { SliderLabelItemComponent } from "./components/slider/slider-label-item.component";
import { BooleanQuestionComponent } from "./questions/boolean.component";
import { ImagePickerItemComponent } from "./questions/imagepicker-item.component";
import { ImagePickerQuestionComponent } from "./questions/imagepicker.component";

import { ActionBarComponent } from "./components/action-bar/action-bar.component";
import { SortBarLevelComponent } from "./components/records-bar/sort-bar-level.component";
import { FilterQuestionComponent } from "./components/filter/filter-question.component";
import { FilterChipsComponent } from "./components/filter/filter-chips.component";
import { FilterChipComponent } from "./components/filter/filter-chip.component";
import { FilterListItemComponent } from "./components/filter/filter-list-item.component";
import { FilterEditorPageComponent } from "./components/filter/filter-editor-page.component";
import { FilterFieldPopupComponent } from "./components/filter/filter-field-popup.component";
import { FilterSaveAsPopupComponent } from "./components/filter/filter-save-as-popup.component";
import { FilterModalComponent } from "./components/filter/filter-modal.component";
import { FilterPresetDialogComponent } from "./components/filter/filter-preset-dialog.component";

import { ActionComponent } from "./components/action-bar/action.component";
import { ActionBarItemComponent } from "./components/action-bar/action-bar-item.component";
import { ActionBarItemDropdownComponent } from "./components/action-bar/action-bar-item-dropdown.component";
import { SelectBaseItemComponent } from "./questions/selectbase-item";
import { SelectBaseComponent } from "./questions/selectbase.component";
import { SurveyCommentComponent } from "./comment.component";
import { SurveyCommentChoiceComponent } from "./comment-choice.component";
import { ElementHeaderComponent } from "./components/element-header/element-header.component";
import { ElementTitleActionsComponent } from "./components/element-title/title-actions.component";
import { ElementTitleComponent } from "./components/element-title/element-title.component";
import { SurveyHeaderComponent } from "./components/survey-header/survey-header.component";

import { DynamicHeadComponent } from "./components/element-title/dynamic-head.component";
import { ListComponent } from "./components/list/list.component";
import { ListItemComponent } from "./components/list/list-item.component";
import { ListItemContentComponent } from "./components/list/list-item-content.component";
import { ListLoadingComponent } from "./components/list/list-loading.component";
import { ListItemGroupComponent } from "./components/list/list-item-group.component";
import { RatingItemComponent } from "./components/rating/rating-item.component";
import { RatingItemStarComponent } from "./components/rating/rating-item-star.component";
import { RatingItemSmileyComponent } from "./components/rating/rating-item-smiley.component";
import { RowComponent } from "./row.component";
import { RatingDropdownItemComponent } from "./components/renderAs/rating-dropdown/rating-dropdown-item.component";
import { RatingDropdownComponent } from "./components/renderAs/rating-dropdown/rating-dropdown.component";
import { BooleanCheckboxComponent } from "./components/renderAs/boolean-checkbox/boolean-checkbox.component";
import { BooleanRadioComponent } from "./components/renderAs/boolean-radio/boolean-radio.component";
import { BooleanRadioItemComponent } from "./components/renderAs/boolean-radio/boolean-radio-item.component";
import { BooleanSwitchComponent } from "./components/renderAs/boolean-switch/boolean-switch.component";
import { ButtonGroupDropdownComponent } from "./components/renderAs/buttongroup-dropdown/button-group-dropdown.component";
import { ProgressDefaultComponent } from "./components/progress/default/progress.component";
import { ProgressButtonsComponent } from "./components/progress/buttons/progress.component";
import { ProgressTocComponent } from "./components/progress/toc/progress.component";
import { PanelComponent } from "./panel.component";
import { PopupService } from "./components/popup/popup.service";
import { MatrixQuestionComponent } from "./questions/matrix.component";
import { SvgIconComponent } from "./components/svg-icon/svg-icon.component";
import { SvgIconRegisteredComponent } from "./components/svg-icon/svg-icon-registered.component";
import { FileQuestionComponent, } from "./questions/file.component";
import { VisibleDirective } from "./utils/ng-show.directive";
import { Key2ClickDirective } from "./utils/ng-key2click.directive";
import { SafeUrlPipe, SafeResourceUrlPipe } from "./utils/safe-url.pipe";
import { SafeHtmlPipe } from "./utils/safe-html.pipe";
import { CommentQuestionComponent } from "./questions/comment.component";
import { RichTextCommentComponent } from "./components/rich-text/rich-text-comment.component";
import { SignaturePadQuestionComponent } from "./questions/signature.component";
import { MultipleTextComponent } from "./questions/multipletext.component";
import { ErrorsComponent } from "./errors.component";
import { MultipleTextItemComponent } from "./questions/multipletextitem.component";
import { DynamicComponentDirective } from "./utils/dynamic.directive";
import { RankingQuestionComponent } from "./questions/ranking.component";
import { RankingItemComponent } from "./questions/ranking-item.component";
import { RankingItemContentComponent } from "./questions/ranking-item-content.component";
import { SurveyStringComponent } from "./survey-string.component";
import { StringEditorComponent } from "./string-editor.component";
import { PanelDynamicProgressText } from "./components/paneldynamic-actions/paneldynamic-progress-text.component";
import { PanelDynamicQuestionComponent } from "./questions/paneldynamic.component";
import { EmbeddedViewContentComponent } from "./embedded-view-content.component";
import { ElementComponent } from "./element.component";
import { CustomWidgetComponent } from "./questions/customwidget.component";
import { MatrixCellComponent } from "./questions/matrixcell.component";
import { MatrixDropdownCellComponent } from "./questions/matrixdropdowncell.component";
import { MatrixTableComponent } from "./questions/matrixtable.component";
import { MatrixDropdownComponent } from "./questions/matrixdropdown.component";
import { MatrixDynamicComponent } from "./questions/matrixdynamic.component";
import { MatrixDynamicDragDropIconComponent } from "./components/matrix-actions/drag-drop-icon/drag-drop-icon";
import { MatrixRequiredHeader } from "./questions/matrixrequiredheader.component";
import { MatrixResponsiveTitleComponent } from "./questions/matrixresponsivetitle.component";
import { MatrixHeaderSortButtonComponent } from "./questions/matrixheadersortbutton.component";
import { ExpressionComponent } from "./questions/expression.component";
import { QuestionViewComponent } from "./questions/question-view.component";
import { ImageQuestionComponent } from "./questions/image.component";
import { BrandInfoComponent } from "./components/brand-info/brand-info.component";
import { QuestionErrorComponent } from "./components/question-error/question-error.component";
import { QuestionHintComponent } from "./components/question-hint/question-hint.component";
import { CustomQuestionComponent } from "./questions/custom.component";
import { CompositeQuestionComponent } from "./questions/composite.component";
import { SurveyContentComponent } from "./survey-content.component";
import { TemplateRendererComponent } from "./template-renderer.component";
import { ModalComponent } from "./components/popup/modal-container.component";
import { ButtonGroupQuestionComponent } from "./questions/button-group/button-group.component";
import { ButtonGroupItemComponent } from "./questions/button-group/button-group-item.component";
import { MatrixRowComponent } from "./questions/matrix-row.component";
import { LogoImageComponent } from "./components/survey-header/logo-image.component";
import { SkeletonComponent } from "./components/skeleton/skeleton.component";
import { TimerPanelComponent } from "./components/timer-panel/timer-panel.component";
import { NotifierComponent } from "./components/notifier/notifier.component";
import { ComponentsContainerComponent } from "./components-container.component";
import { MultipleTextRowComponent } from "./questions/multipletextrow.component";
import { LoadingIndicatorComponent } from "./components/loading-indicator/loading-indicator.component";
import { RecordsLoadingOverlayComponent } from "./components/records-loading-overlay/records-loading-overlay.component";
import { HeaderComponent } from "./components/header/header.component";
import { HeaderCellComponent } from "./components/header/header-cell.component";
import { HeaderMobileComponent } from "./components/header/header-mobile.component";
import { ChooseFileBtn } from "./components/file/choose-file.component";
import { FilePreviewComponent } from "./components/file/file-preview.component";
import { FileItemComponent } from "./components/file/file-item.component";
import { FilePageComponent } from "./components/file/file-page.component";
import { SvgBundleComponent } from "./svgbundle.component";
import { BreadcrumbsComponent } from "./components/breadcrumbs/breadcrumbs.component";
import { SingleInputSummaryComponent } from "./components/single-input-summary/single-input-summary.component";
import { MatrixDynamicPlaceholderComponent } from "./components/matrixdynamicplaceholder/matrixdynamicplaceholder.component";
import { PanelDynamicPlaceholderComponent } from "./components/paneldynamicplaceholder/paneldynamicplaceholder.component";
import { ImageMapQuestionComponent } from "./questions/imagemap.component";

@NgModule({
  declarations: [
    VisibleDirective, Key2ClickDirective, PanelDynamicProgressText, ElementComponent, TemplateRendererComponent,
    SurveyComponent, SurveyContentComponent, PopupSurveyComponent, PageComponent, PanelComponent, QuestionComponent, StringViewerComponent, SurveyStringComponent, StringEditorComponent,
    TextAreaComponent,
    QuestionSkeletonComponent, ScrollComponent, TextQuestionComponent, RadiogroupComponent, RadiogroupItemComponent, CheckboxComponent, CheckboxItemComponent,
    DropdownComponent, DropdownQuestionComponent, DropdownSelectComponent, DropdownOptionItemComponent,
    PopupComponent, PopupBaseContainerComponent, PopupPointerComponent, PopupCloseButtonComponent,
    CharacterCounterComponent, ListComponent, ListItemComponent, ListItemContentComponent, ListLoadingComponent, ListItemGroupComponent, RatingItemComponent, RatingItemStarComponent, RatingItemSmileyComponent,
    TagboxFilterComponent, TagboxComponent, TagboxQuestionComponent, TagboxItemComponent,
    ActionBarComponent, SortBarLevelComponent, ActionComponent, ActionBarItemComponent, ActionBarItemDropdownComponent, HtmlQuestionComponent,
    FilterQuestionComponent, FilterChipsComponent, FilterChipComponent, FilterListItemComponent,
    FilterEditorPageComponent, FilterFieldPopupComponent, FilterSaveAsPopupComponent, FilterModalComponent, FilterPresetDialogComponent,
    SelectBaseItemComponent, SelectBaseComponent, SurveyCommentComponent, SurveyCommentChoiceComponent, ElementHeaderComponent, ElementTitleActionsComponent, ElementTitleComponent, DynamicHeadComponent, RowComponent,
    RatingQuestionComponent, SliderQuestionComponent, DateTimePickerQuestionComponent, CalendarComponent, TimeSectionsComponent, DateTimeComponent, CalendarItemComponent, SliderLabelItemComponent, RatingDropdownItemComponent, RatingDropdownComponent, ButtonGroupDropdownComponent, BooleanQuestionComponent, BooleanCheckboxComponent, BooleanRadioComponent, BooleanRadioItemComponent, BooleanSwitchComponent, ImagePickerItemComponent, ImagePickerQuestionComponent, ImageQuestionComponent,
    SurveyHeaderComponent, ProgressDefaultComponent, ProgressButtonsComponent, ProgressTocComponent, MatrixQuestionComponent, SvgIconComponent, FileQuestionComponent, SafeUrlPipe, SafeHtmlPipe, CommentQuestionComponent, RichTextCommentComponent, SignaturePadQuestionComponent, ErrorsComponent,
    MultipleTextComponent, MultipleTextItemComponent, DynamicComponentDirective, RankingQuestionComponent, RankingItemComponent, RankingItemContentComponent, PanelDynamicQuestionComponent, EmbeddedViewContentComponent, CustomWidgetComponent,
    MatrixCellComponent, MatrixDropdownCellComponent, MatrixTableComponent, MatrixDropdownComponent,
    MatrixDynamicComponent, MatrixDynamicDragDropIconComponent, MatrixRequiredHeader, MatrixResponsiveTitleComponent, MatrixHeaderSortButtonComponent, ExpressionComponent, QuestionViewComponent, SafeResourceUrlPipe, BrandInfoComponent, QuestionErrorComponent, QuestionHintComponent,
    CustomQuestionComponent, CompositeQuestionComponent, ButtonGroupItemComponent, ButtonGroupQuestionComponent, MatrixRowComponent, ModalComponent, LogoImageComponent, SkeletonComponent, TimerPanelComponent,
    NotifierComponent, ComponentsContainerComponent, MultipleTextRowComponent, LoadingIndicatorComponent, RecordsLoadingOverlayComponent, HeaderComponent, HeaderCellComponent, HeaderMobileComponent, ChooseFileBtn, FilePreviewComponent, SvgBundleComponent, FileItemComponent, FilePageComponent,
    BreadcrumbsComponent, SingleInputSummaryComponent, MatrixDynamicPlaceholderComponent, PanelDynamicPlaceholderComponent, ImageMapQuestionComponent, SvgIconRegisteredComponent
  ],
  imports: [
    CommonModule, FormsModule
  ],
  exports: [
    VisibleDirective, Key2ClickDirective, PanelDynamicProgressText, ElementComponent, TemplateRendererComponent,
    SurveyComponent, SurveyContentComponent, PopupSurveyComponent, PageComponent, PanelComponent, QuestionComponent, StringViewerComponent, SurveyStringComponent, StringEditorComponent,
    TextAreaComponent,
    QuestionSkeletonComponent, ScrollComponent, TextQuestionComponent, RadiogroupComponent, RadiogroupItemComponent, CheckboxComponent, CheckboxItemComponent,
    CharacterCounterComponent,
    QuestionHintComponent,
    DropdownComponent, DropdownQuestionComponent, DropdownSelectComponent, DropdownOptionItemComponent,
    PopupComponent, PopupBaseContainerComponent, PopupPointerComponent, PopupCloseButtonComponent,
    CharacterCounterComponent, ListComponent, ListItemComponent, ListItemContentComponent, ListLoadingComponent, ListItemGroupComponent, RatingItemComponent, RatingItemStarComponent, RatingItemSmileyComponent,
    TagboxFilterComponent, TagboxComponent, TagboxQuestionComponent, TagboxItemComponent,
    ActionBarComponent, SortBarLevelComponent, ActionComponent, ActionBarItemComponent, ActionBarItemDropdownComponent, HtmlQuestionComponent,
    FilterQuestionComponent, FilterChipComponent, FilterListItemComponent,
    FilterFieldPopupComponent, FilterSaveAsPopupComponent, FilterModalComponent, FilterPresetDialogComponent,
    SelectBaseItemComponent, SelectBaseComponent, SurveyCommentComponent, SurveyCommentChoiceComponent, ElementHeaderComponent, ElementTitleComponent, DynamicHeadComponent, RowComponent,
    RatingQuestionComponent, SliderQuestionComponent, DateTimePickerQuestionComponent, CalendarComponent, TimeSectionsComponent, DateTimeComponent, SliderLabelItemComponent, RatingDropdownItemComponent, RatingDropdownComponent, ButtonGroupDropdownComponent, BooleanQuestionComponent, BooleanCheckboxComponent, BooleanRadioComponent, BooleanRadioItemComponent, BooleanSwitchComponent, ImagePickerItemComponent, ImagePickerQuestionComponent, ImageQuestionComponent,
    SurveyHeaderComponent, ProgressDefaultComponent, ProgressButtonsComponent, MatrixQuestionComponent, SvgIconComponent, FileQuestionComponent, SafeUrlPipe, SafeHtmlPipe, CommentQuestionComponent, RichTextCommentComponent, SignaturePadQuestionComponent, ErrorsComponent,
    MultipleTextComponent, MultipleTextItemComponent, DynamicComponentDirective, RankingQuestionComponent, RankingItemComponent, RankingItemContentComponent, PanelDynamicQuestionComponent, EmbeddedViewContentComponent, CustomWidgetComponent,
    MatrixCellComponent, MatrixDropdownCellComponent, MatrixTableComponent, MatrixDropdownComponent,
    MatrixDynamicComponent, MatrixDynamicDragDropIconComponent, MatrixRequiredHeader, MatrixResponsiveTitleComponent, MatrixHeaderSortButtonComponent, ExpressionComponent, QuestionViewComponent, SafeResourceUrlPipe,
    CustomQuestionComponent, CompositeQuestionComponent, ButtonGroupQuestionComponent, ModalComponent, LogoImageComponent, SkeletonComponent, TimerPanelComponent,
    NotifierComponent, ComponentsContainerComponent, MultipleTextRowComponent, LoadingIndicatorComponent, RecordsLoadingOverlayComponent, HeaderComponent, HeaderCellComponent, HeaderMobileComponent, FilePreviewComponent, SvgBundleComponent, FileItemComponent, FilePageComponent,
    BreadcrumbsComponent, SingleInputSummaryComponent, MatrixDynamicPlaceholderComponent, PanelDynamicPlaceholderComponent, ImageMapQuestionComponent, SvgIconRegisteredComponent
  ],
  providers: [PopupService],
})
export class SurveyModule { }
