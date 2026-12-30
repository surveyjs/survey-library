import Page from "./Page.vue";
import HeaderBasic from "./Header.vue";
import Row from "./Row.vue";
import Question from "./Question.vue";
import Panel from "./Panel.vue";
import ElementHeader from "./ElementHeader.vue";
import String from "./String.vue";
import StringViewer from "./StringViewer.vue";
import StringEditor from "./StringEditor.vue";
import Skeleton from "./components/Skeleton.vue";
import Scroll from "./components/Scroll.vue";
import QuestionText from "./Text.vue";
import Checkbox from "./Checkbox.vue";
import CheckboxItem from "./CheckboxItem.vue";
import Radiogroup from "./Radiogroup.vue";
import RadiogroupItem from "./RadiogroupItem.vue";
import Signaturepad from "./Signaturepad.vue";
import Html from "./Html.vue";
import Image from "./Image.vue";
import Expression from "./Expression.vue";
import QuestionView from "./QuestionView.vue";
import File from "./File.vue";
import ImagePicker from "./Imagepicker.vue";
import ImagePickerItem from "./ImagepickerItem.vue";
import ImageMap from "./Imagemap.vue";
import Comment from "./Comment.vue";
import RichTextComment from "./components/rich-text/RichTextComment.vue";
import Dropdown from "./Dropdown.vue";
import DropdownSelect from "./DropdownSelect.vue";
import DropdownOptionItem from "./components/dropdown/OptionItem.vue";
import DropdownInput from "./components/dropdown/Dropdown.vue";
import Tagbox from "./Tagbox.vue";
import TagboxInput from "./components/tagbox/Tagbox.vue";
import TagboxFilter from "./components/tagbox/TagboxFilter.vue";
import TagboxItem from "./components/tagbox/TagboxItem.vue";
import Ranking from "./Ranking.vue";
import RankingItem from "./RankingItem.vue";
import RankingItemContent from "./RankingItemContent.vue";
import Rating from "./Rating.vue";
import RatingItem from "./components/rating/RatingItem.vue";
import RatingItemSmiley from "./components/rating/RatingItemSmiley.vue";
import RatingItemStar from "./components/rating/RatingItemStar.vue";
import RatingDropdownItem from "./components/rating/RatingDropdownItem.vue";
import RatingDropdown from "./RatingDropdown.vue";
import Boolean from "./Boolean.vue";
import BooleanRadio from "./BooleanRadio.vue";
import BooleanRadioItem from "./BooleanRadioItem.vue";
import BooleanCheckbox from "./BooleanCheckbox.vue";
import BooleanSwitch from "./BooleanSwitch.vue";
import MultipleText from "./Multipletext.vue";
import MultipleTextRow from "./MultipleTextRow.vue";
import MultipletextItem from "./MultipletextItem.vue";
import Breadcrumbs from "./components/breadcrumbs/Breadcrumbs.vue";
import SingleInputSummary from "./components/SingleInputSummary.vue";
import Slider from "./Slider.vue";
import DateTimePicker from "./DateTimePicker.vue";
import Calendar from "./components/calendar/Calendar.vue";
import TimeSections from "./components/time-sections/TimeSections.vue";
import DateTime from "./components/datetime/DateTime.vue";
import SliderLabelItem from "./components/slider/SliderLabelItem.vue";

import Matrix from "./Matrix.vue";
import MatrixDropdownRow from "./MatrixDropdownRow.vue";
import MatrixCell from "./MatrixCell.vue";
import MatrixDropdown from "./MatrixDropdown.vue";
import MatrixTable from "./MatrixTable.vue";
import MatrixHeaderRequired from "./MatrixHeaderRequired.vue";
import MatrixHeaderSortButton from "./MatrixHeaderSortButton.vue";
import MatrixDropdownCellComp from "./MatrixDropdownCellComp.vue";
import MatrixDynamic from "./MatrixDynamic.vue";
import MatrixDynamicPlaceholder from "./MatrixDynamicPlaceholder.vue";
import DragDropIcon from "./components/matrix-actions/drag-drop-icon/DragDropIcon.vue";

import PanelDynamic from "./PanelDynamic.vue";
import PanelDynamicProgress from "./PanelDynamicProgress.vue";
import PanelDynamicPlaceholder from "./PanelDynamicPlaceholder.vue";
import PaneldynamicProgressText from "./components/paneldynamic-actions/PaneldynamicProgressText.vue";

import Errors from "./Errors.vue";
import QuestionComment from "./QuestionComment.vue";
import TitleElement from "./components/title/TitleElement.vue";
import TitleContent from "./components/title/TitleContent.vue";
import TitleActions from "./components/title/TitleActions.vue";
import BrandInfo from "./components/BrandInfo.vue";
import SvgIcon from "./components/svg-icon/SvgIcon.vue";
import QuestionError from "./components/QuestionError.vue";

import ActionBar from "./components/action-bar/ActionBar.vue";
import Action from "./components/action-bar/Action.vue";
import ActionBarItem from "./components/action-bar/ActionBarItem.vue";
import ActionBarItemDropdown from "./components/action-bar/ActionBarItemDropdown.vue";
import ActionBarSeparator from "./components/action-bar/ActionBarSeparator.vue";

import SortBarLevel from "./components/records-bar/SortBarLevel.vue";
import Filter from "./Filter.vue";
import FilterChip from "./components/filter/FilterChip.vue";
import FilterListItem from "./components/filter/FilterListItem.vue";
import FilterFieldPopup from "./components/filter/FilterFieldPopup.vue";
import FilterSaveAsPopup from "./components/filter/FilterSaveAsPopup.vue";
import FilterModal from "./components/filter/FilterModal.vue";
import FilterPresetDialog from "./components/filter/FilterPresetDialog.vue";
import List from "./components/list/List.vue";
import ListItem from "./components/list/ListItem.vue";
import ListItemContent from "./components/list/ListItemContent.vue";
import ListLoading from "./components/list/ListLoading.vue";
import ListItemGroup from "./components/list/ListItemGroup.vue";

import Popup from "./components/popup/Popup.vue";
import PopupContainer from "./components/popup/PopupContainer.vue";
import PopupPointer from "./components/popup/PopupPointer.vue";
import PopupCloseButton from "./components/popup/PopupCloseButton.vue";

import Container from "./components/Container.vue";

import Progress from "./components/progress/Progress.vue";
import ProgressButtonsComponent from "./components/progress/ProgressButtons.vue";
import ProgressToc from "./components/progress/ProgressToc.vue";
import SurveyVue from "./Survey.vue";
import Notifier from "./Notifier.vue";
import OtherChoice from "./QuestionOther.vue";
import PopupSurvey from "./PopupSurvey.vue";
import CustomWidget from "./CustomWidget.vue";
import PopupModal from "./components/popup/PopupModal.vue";
import TextAreaComponent from "./components/TextArea.vue";
import CharacterCounterComponent from "./components/CharacterCounter.vue";
import QuestionHint from "./components/QuestionHint.vue";
import Composite from "./Composite.vue";
import Custom from "./Custom.vue";
import TimerPanel from "./TimerPanel.vue";
import LoadingIndicator from "./components/LoadingIndicator.vue";
import RecordsLoadingOverlay from "./components/records/RecordsLoadingOverlay.vue";
import RecordsContent from "./components/records/RecordsContent.vue";

import Header from "./components/header/Header.vue";
import HeaderCell from "./components/header/HeaderCell.vue";
import HeaderMobile from "./components/header/HeaderMobile.vue";

import Element from "./Element.vue";

import TemplateRenderer from "./TemplateRenderer.vue";

import {
  RendererFactory, SurveyModel, filterChipComponentName, filterListItemComponentName, filterFieldPopupComponentName, filterSaveAsPopupComponentName,
  filterModalComponentName, filterPresetDialogComponentName
} from "survey-core";
import type { App } from "vue";
import FileCleanButton from "./FileCleanButton.vue";
import FileVideo from "./FileVideo.vue";
import FileChooseButton from "./components/file/FileChooseButton.vue";
import FilePreview from "./components/file/FilePreview.vue";
import ButtonGroup from "./buttongroup/ButtonGroup.vue";
import ButtonGroupItem from "./buttongroup/ButtonGroupItem.vue";
import ButtonGroupDropdown from "./buttongroup/ButtonGroupDropdown.vue";
import Logo from "./Logo.vue";
import SvgBundle from "./SvgBundle.vue";
import { ComponentFactory } from "./component-factory";
import { key2ClickDirective } from "./directives/key2click";
import FilePage from "./components/file/FilePage.vue";
import FileItem from "./components/file/FileItem.vue";
import MatrixRow from "./MatrixRow.vue";

export { useBase, useLocString, useQuestion } from "./base";
export { ComponentFactory };
export { key2ClickDirective } from "./directives/key2click";
export { default as SvComponent } from "./SvComponent.vue";
export { PopupSurvey as PopupSurveyComponent };
export { SurveyVue as SurveyComponent };

SurveyModel.platform = "vue3";

function registerComponentWithFunction(
  registerFunc: (name: string, component: any) => void,
  name: string,
  component: any
) {
  registerFunc(name, component);
}

function registerComponents(
  registerFunc: (name: string, component: any) => void
) {
  const registerComponent = registerComponentWithFunction.bind(
    undefined,
    registerFunc
  );
  registerComponent("sv-svg-bundle", SvgBundle);
  registerComponent("popup-survey", PopupSurvey);
  registerComponent("survey-header", HeaderBasic);
  registerComponent("sv-logo-image", Logo);
  registerComponent("sv-page", Page);
  registerComponent("survey-row", Row);
  registerComponent("survey-question", Question);
  registerComponent("survey-panel", Panel);
  registerComponent("survey-element-header", ElementHeader);
  registerComponent("survey-string", String);
  registerComponent("sv-string-viewer", StringViewer);
  registerComponent("sv-string-editor", StringEditor);
  registerComponent("sv-skeleton", Skeleton);
  registerComponent("sv-scroll", Scroll);
  registerComponent("survey-text", QuestionText);
  registerComponent("survey-checkbox", Checkbox);
  registerComponent("survey-checkbox-item", CheckboxItem);
  registerComponent("survey-radiogroup", Radiogroup);
  registerComponent("survey-radiogroup-item", RadiogroupItem);
  registerComponent("survey-signaturepad", Signaturepad);
  registerComponent("survey-html", Html);
  registerComponent("survey-image", Image);
  registerComponent("survey-expression", Expression);
  registerComponent("survey-question-view", QuestionView);
  registerComponent("survey-file", File);
  registerComponent("sv-file-choose-btn", FileChooseButton);
  registerComponent("sv-file-clean-btn", FileCleanButton);
  registerComponent("sv-file-preview", FilePreview);
  registerComponent("sv-file-page", FilePage);
  registerComponent("sv-file-item", FileItem);
  registerComponent("sv-file-video", FileVideo);
  registerComponent("survey-imagepicker", ImagePicker);
  registerComponent("survey-imagepicker-item", ImagePickerItem);
  registerComponent("survey-imagemap", ImageMap);
  registerComponent("survey-comment", Comment);
  registerComponent("sv-rich-text", RichTextComment);
  registerComponent("survey-dropdown", Dropdown);
  registerComponent("sv-dropdown-select", DropdownSelect);
  registerComponent("sv-dropdown-option-item", DropdownOptionItem);
  registerComponent("sv-dropdown", DropdownInput);
  registerComponent("survey-tagbox", Tagbox);
  registerComponent("sv-tagbox", TagboxInput);
  registerComponent("sv-tagbox-item", TagboxItem);
  registerComponent("sv-tagbox-filter", TagboxFilter);
  registerComponent("survey-ranking", Ranking);
  registerComponent("survey-ranking-item", RankingItem);
  registerComponent("sv-ranking-item", RankingItemContent);
  registerComponent("survey-rating", Rating);
  registerComponent("sv-rating-item", RatingItem);
  registerComponent("sv-rating-item-smiley", RatingItemSmiley);
  registerComponent("sv-rating-item-star", RatingItemStar);
  registerComponent("sv-rating-dropdown", RatingDropdown);
  registerComponent("sv-rating-dropdown-item", RatingDropdownItem);
  registerComponent("survey-boolean", Boolean);
  registerComponent("sv-boolean-radio", BooleanRadio);
  registerComponent("sv-boolean-radio-item", BooleanRadioItem);
  registerComponent("sv-boolean-checkbox", BooleanCheckbox);
  registerComponent("sv-boolean-switch", BooleanSwitch);
  registerComponent("survey-multipletext", MultipleText);
  registerComponent("sv-multipletext-row", MultipleTextRow);
  registerComponent("survey-multipletext-item", MultipletextItem);
  registerComponent("sv-breadcrumbs", Breadcrumbs);
  registerComponent("sv-single-input-summary", SingleInputSummary);
  registerComponent("survey-slider", Slider);
  registerComponent("survey-datetimepicker", DateTimePicker);
  registerComponent("sv-calendar", Calendar);
  registerComponent("sv-time-sections", TimeSections);
  registerComponent("sv-datetime", DateTime);
  registerComponent("sv-slider-label-item", SliderLabelItem);

  registerComponent("survey-matrix", Matrix);
  registerComponent("sv-matrix-row", MatrixRow);
  registerComponent("survey-matrix-row", MatrixDropdownRow);
  registerComponent("survey-matrix-cell", MatrixCell);
  registerComponent("survey-matrixdropdown", MatrixDropdown);
  registerComponent("survey-matrixtable", MatrixTable);
  registerComponent("survey-matrixheaderrequired", MatrixHeaderRequired);
  registerComponent("survey-matrixheadersortbutton", MatrixHeaderSortButton);
  registerComponent("survey-matrixdropdown-cell", MatrixDropdownCellComp);
  registerComponent("survey-matrixdynamic", MatrixDynamic);
  registerComponent("survey-placeholder-matrixdynamic", MatrixDynamicPlaceholder);
  registerComponent("sv-matrix-drag-drop-icon", DragDropIcon);

  registerComponent("survey-paneldynamic", PanelDynamic);
  registerComponent("survey-paneldynamicprogress", PanelDynamicProgress);
  registerComponent("survey-placeholder-paneldynamic", PanelDynamicPlaceholder);
  registerComponent("sv-paneldynamic-progress-text", PaneldynamicProgressText);
  registerComponent("sv-components-container", Container);

  registerComponent("sv-progress-buttons", ProgressButtonsComponent);
  registerComponent("sv-navigation-toc", ProgressToc);
  registerComponent("sv-progress-pages", Progress);
  registerComponent("sv-progress-questions", Progress);
  registerComponent("sv-progress-correctquestions", Progress);
  registerComponent("sv-progress-requiredquestions", Progress);

  registerComponent("survey-errors", Errors);
  registerComponent("survey-question-comment", QuestionComment);
  registerComponent("survey-element-title", TitleElement);
  registerComponent("survey-element-title-content", TitleContent);
  registerComponent("sv-title-actions", TitleActions);
  registerComponent("sv-brand-info", BrandInfo);
  registerComponent("sv-question-error", QuestionError);
  registerComponent("sv-svg-icon", SvgIcon);

  registerComponent("sv-action-bar", ActionBar);
  registerComponent("sv-action", Action);
  registerComponent("sv-action-bar-item", ActionBarItem);
  registerComponent("sv-action-bar-item-dropdown", ActionBarItemDropdown);
  registerComponent("sv-action-bar-separator", ActionBarSeparator);
  registerComponent("sv-sort-bar-level", SortBarLevel);
  registerComponent("survey-filter", Filter);
  registerComponent(filterChipComponentName, FilterChip);
  registerComponent(filterListItemComponentName, FilterListItem);
  registerComponent(filterFieldPopupComponentName, FilterFieldPopup);
  registerComponent(filterSaveAsPopupComponentName, FilterSaveAsPopup);
  registerComponent(filterModalComponentName, FilterModal);
  registerComponent(filterPresetDialogComponentName, FilterPresetDialog);

  registerComponent("sv-list", List);
  registerComponent("sv-list-item-content", ListItemContent);
  registerComponent("sv-list-loading", ListLoading);
  registerComponent("sv-list-item-group", ListItemGroup);
  registerComponent("sv-list-item", ListItem);

  registerComponent("sv-popup", Popup);
  registerComponent("sv-popup-container", PopupContainer);
  registerComponent("popup-pointer", PopupPointer);
  registerComponent("popup-close-button", PopupCloseButton);

  registerComponent("sv-notifier", Notifier);
  registerComponent("survey-other-choice", OtherChoice);
  registerComponent("survey-customwidget", CustomWidget);
  registerComponent("survey-popup-modal", PopupModal);

  registerComponent("survey-composite", Composite);
  registerComponent("survey-custom", Custom);
  registerComponent("sv-timerpanel", TimerPanel);
  registerComponent("sv-loading-indicator", LoadingIndicator);
  registerComponent("sv-records-loading-overlay", RecordsLoadingOverlay);
  registerComponent("sv-records-content", RecordsContent);
  registerComponent("sv-header", Header);
  registerComponent("sv-header-cell", HeaderCell);
  registerComponent("sv-header-mobile", HeaderMobile);
  registerComponent("sv-template-renderer", TemplateRenderer);
  registerComponent("sv-character-counter", CharacterCounterComponent);
  registerComponent("sv-question-hint", QuestionHint);
  registerComponent("sv-text-area", TextAreaComponent);
  registerComponent("survey-element", Element);

  registerComponent("survey-buttongroup", ButtonGroup);
  registerComponent("sv-button-group-item", ButtonGroupItem);
  registerComponent("sv-buttongroup-dropdown", ButtonGroupDropdown);
  registerComponent("survey", SurveyVue);
}

registerComponents((name, component) =>
  ComponentFactory.Instance.registerComponent(name, component)
);
RendererFactory.Instance.registerRenderer("question", "view", "survey-question-view");

export const surveyPlugin = {
  install(app: App) {
    app.component("SurveyComponent", SurveyVue);
    app.component("PopupSurveyComponent", PopupSurvey);
    app.directive("key2click", key2ClickDirective);
    registerComponents((name, component) => {
      app.component(name, component);
      ComponentFactory.Instance.registerComponent(name, name);
    });
  },
};
