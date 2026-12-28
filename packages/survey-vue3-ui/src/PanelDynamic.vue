<template>
  <div :class="question.cssClasses.root" ref="root">
    <div :class="question.getTabsContainerCss()" v-if="question.hasTabbedMenu">
      <SvComponent
        :is="'sv-action-bar'"
        :model="question.tabbedMenu"
      ></SvComponent>
    </div>
    <div v-if="question.sortBarLocation === 'top'" :class="question.cssClasses.sortBarTop">
      <SvComponent :is="'sv-action-bar'" :model="question.recordsBar.sortActions"></SvComponent>
    </div>
    <SvComponent :is="'sv-records-content'" :question="question">
      <SvComponent v-if="question.showNothingFound" :is="'sv-records-nothing-found'" :question="question"
        :toolbar="question.getShowPlaceholderToolbar() ? question.footerToolbar : undefined" />
      <SvComponent
        v-if="question.getShowNoEntriesPlaceholder()"

        :is="'survey-placeholder-paneldynamic'"
        :question="question"
      />
      <div
        :class="question.cssClasses.progress"
        v-if="question.isProgressTopShowing && question.isRangeShowing"
      >
        <div
          :class="question.cssClasses.progressBar"
          :style="{ width: question.progress }"
          role="progressbar"
          :aria-label="question.progressBarAriaLabel"
        ></div>
      </div>
      <div :class="question.cssClasses.panelsContainer">
        <template
          v-for="(panel, index) in question.renderedPanels"
          :key="panel.id"
        >
          <div :class="question.getPanelWrapperCss(panel)">
            <SvComponent
              :is="getPanelComponentName(panel)"
              v-bind="getPanelComponentData(panel)"
            ></SvComponent>
            <SvComponent
              :is="'sv-action'"
              v-if="question.canRenderRemovePanelOnRight(panel)"
              :item="question.getRemovePanelAction(panel)"
            />
          </div>
          <hr
            :class="question.cssClasses.separator"
            v-if="question.showSeparator(index)"
            :key="'separator' + panel.id"
          />
        </template>
      </div>
    </SvComponent>
    <SvComponent
      :is="'survey-paneldynamicprogress'"
      v-if="question.showFooter"
      :question="question"
    />
  </div>
</template>

<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import type {
  PanelModel,
  QuestionPanelDynamicModel,
  SurveyModel,
} from "survey-core";
import { useQuestion } from "./base";
import { ref } from "vue";
defineOptions({ inheritAttrs: false });
const props = defineProps<{ question: QuestionPanelDynamicModel; css?: any }>();
const root = ref(null);
useQuestion(
  props,
  root
);

const getPanelComponentName = (panel: PanelModel): string => {
  const survey = props.question.getSurvey() as SurveyModel;
  if (survey) {
    const name = survey.getElementWrapperComponentName(panel);
    if (name) {
      return name;
    }
  }
  return "panel";
};
const getPanelComponentData = (panel: PanelModel): any => {
  const survey = props.question.getSurvey() as SurveyModel;
  let data: any;
  if (survey) {
    data = survey.getElementWrapperComponentData(panel);
  }
  return {
    componentName: "survey-panel",
    componentData: {
      element: panel,
      data: data,
    },
  };
};
</script>
