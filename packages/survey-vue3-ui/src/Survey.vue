<template>
  <div
    :class="vueSurvey.getRootCss()"
    :style="vueSurvey.themeVariables"
    :lang="vueSurvey.rootLang"
    :dir="vueSurvey.localeDir"
    ref="root"
  >
    <SvComponent :is="'sv-scroll'" :disabled="vueSurvey.rootScrollDisabled">
      <SvComponent
        :is="'sv-svg-bundle'"
        v-if="vueSurvey.needRenderIcons"
      ></SvComponent>
      <div :class="vueSurvey.wrapperFormCss">
        <SvComponent :is="'survey-popup-modal'" />
        <div
          v-if="vueSurvey.renderBackgroundImage"
          :class="css.rootBackgroundImage"
          :style="vueSurvey.backgroundImageStyle"
        ></div>
        <component :is="nestedForm ? 'div' : 'form'" @submit.prevent>
          <SvComponent
            :is="'sv-scroll'"
            :disabled="vueSurvey.formScrollDisabled"
          >
            <div v-if="!vueSurvey.hasLogo" class="sv_custom_header"></div>
            <div :class="css.container">
              <SvComponent
                :is="'survey-header'"
                v-if="vueSurvey.headerView === 'basic'"
                :survey="vueSurvey"
              />
              <SvComponent
                :is="'sv-components-container'"
                :survey="vueSurvey"
                :container="'header'"
                :needRenderWrapper="false"
              ></SvComponent>
              <template v-if="vueSurvey.isShowingPage">
                <div :class="vueSurvey.bodyContainerCss">
                  <SvComponent
                    :is="'sv-components-container'"
                    :survey="vueSurvey"
                    :container="'left'"
                    :needRenderWrapper="true"
                  ></SvComponent>
                  <div
                    class="sv-components-column sv-components-column--expandable"
                  >
                    <SvComponent
                      :is="'sv-components-container'"
                      :survey="vueSurvey"
                      :container="'center'"
                      :needRenderWrapper="true"
                    ></SvComponent>
                    <div
                      :class="vueSurvey.bodyCss"
                      :style="{ maxWidth: vueSurvey.renderedWidth }"
                      :id="pageId"
                    >
                      <SvComponent
                        :is="'sv-components-container'"
                        :survey="vueSurvey"
                        :container="'contentTop'"
                        :needRenderWrapper="true"
                      ></SvComponent>
                      <SvComponent
                        :is="vueSurvey.pageComponent || 'sv-page'"
                        :key="pageKey"
                        :survey="vueSurvey"
                        :page="vueSurvey.activePage"
                        :css="css"
                      />
                      <SvComponent
                        :is="'sv-components-container'"
                        :survey="vueSurvey"
                        :container="'contentBottom'"
                        :needRenderWrapper="true"
                      ></SvComponent>
                      <SvComponent
                        :is="'sv-brand-info'"
                        v-if="vueSurvey.showBrandInfo"
                      ></SvComponent>
                    </div>
                  </div>
                  <SvComponent
                    :is="'sv-components-container'"
                    :survey="vueSurvey"
                    :container="'right'"
                    :needRenderWrapper="true"
                  ></SvComponent>
                </div>
              </template>
              <div v-if="hasCompletedPage">
                <div
                  v-html="getProcessedCompletedHtml()"
                  :class="vueSurvey.completedCss"
                ></div>
                <SvComponent
                  :is="'sv-components-container'"
                  :survey="vueSurvey"
                  :container="'completePage'"
                  :needRenderWrapper="true"
                ></SvComponent>
              </div>
              <div
                v-if="vueSurvey.state === 'completedbefore'"
                :class="vueSurvey.completedBeforeCss"
                v-html="getProcessedCompletedBeforeHtml()"
              ></div>
              <div
                v-if="vueSurvey.state === 'loading'"
                :class="vueSurvey.loadingBodyCss"
                v-html="getProcessedLoadingHtml()"
              ></div>
              <div v-if="vueSurvey.state === 'empty'" :class="css.bodyEmpty">
                {{ vueSurvey.emptySurveyText }}
              </div>
              <SvComponent
                :is="'sv-components-container'"
                :survey="vueSurvey"
                :container="'footer'"
                :needRenderWrapper="false"
              ></SvComponent>
            </div>
          </SvComponent>
        </component>
        <SvComponent
          :is="'sv-notifier'"
          :model="vueSurvey.notifier"
        ></SvComponent>
      </div>
    </SvComponent>
  </div>
</template>

<script lang="ts">
import { addIconsToThemeSet, SvgRegistry } from "survey-core";
import { icons as iconsV2 } from "survey-core/icons/iconsV2";
addIconsToThemeSet("v2", iconsV2);
SvgRegistry.registerIcons(iconsV2);
</script>

<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import { type SurveyModel } from "survey-core";
import {
  toRaw,
  ref,
  computed,
  inject,
  onMounted,
  provide,
  triggerRef
} from "vue";
import { useBase, useLocString } from "./base";

const props = defineProps<
  | {
      model: SurveyModel;
      survey?: SurveyModel;
    }
  | {
      model?: SurveyModel;
      survey: SurveyModel;
    }
>();
// A survey drawn inside another survey is a div. A form inside a form is invalid HTML.
const nestedForm = inject("surveyForm", false);
provide("surveyForm", true);
const root = ref<HTMLElement>();
const updater = ref(1);
const vueSurvey = computed((): SurveyModel => {
  const survey = props.survey ? props.survey : props.model;
  return toRaw(survey) as SurveyModel;
});
const pageId = computed(() => {
  return vueSurvey.value.activePage ? vueSurvey.value.activePage.renderedId : "";
});
const getActivePageId = () => {
  const id = pageId.value;
  return !!vueSurvey.value && id + updater.value.toString();
};
const hasCompletedPage = computed(
  () =>
    vueSurvey.value.showCompletedPage && vueSurvey.value.state === "completed"
);
const css = computed(() => vueSurvey.value.css);
// A localizable string keeps its value outside the property hash, so the template does not track it.
// Reading these refs re-renders the page when the string changes; the getters still compute the HTML.
const completedHtml = useLocString(() => vueSurvey.value.locCompletedHtml);
const completedBeforeHtml = useLocString(() => vueSurvey.value.locCompletedBeforeHtml);
const loadingHtml = useLocString(() => vueSurvey.value.locLoadingHtml);
const getProcessedCompletedHtml = () => {
  completedHtml.value;
  return vueSurvey.value.processedCompletedHtml;
};
const getProcessedCompletedBeforeHtml = () => {
  completedBeforeHtml.value;
  return vueSurvey.value.processedCompletedBeforeHtml;
};
const getProcessedLoadingHtml = () => {
  loadingHtml.value;
  return vueSurvey.value.processedLoadingHtml;
};
const pageKey = computed(() => "page" + getActivePageId());

const setupSurvey = (model: SurveyModel) => {
  if (!model) return;
  var el = root.value;
  if (el) model.afterRenderSurvey(el);
  model.renderCallback = () => {
    updater.value++;
    triggerRef(vueSurvey);
  };
  model.startTimerFromUI();
};

useBase(
  () => vueSurvey.value,
  (newValue: SurveyModel, oldValue?: SurveyModel) => {
    if (newValue && oldValue) {
      setupSurvey(newValue);
    }
  },
  (model: SurveyModel) => {
    model.stopTimer();
    model.beforeDestroySurveyElement();
    model.renderCallback = undefined as any;
  }
);

onMounted(() => {
  setupSurvey(vueSurvey.value);
});
</script>
