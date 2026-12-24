<template>
  <div ref="root">
    <div v-if="question.getShowToolbar('top')" :class="question.cssClasses.headerBar">
      <SvComponent  :is="'sv-action-bar'" :model="question.toolbar"></SvComponent>
    </div>
    <div v-if="question.sortBarLocation === 'top'" :class="question.cssClasses.sortBarTop">
      <SvComponent :is="'sv-action-bar'" :model="question.recordsBar.sortActions"></SvComponent>
    </div>
    <SvComponent :is="'sv-records-content'" :question="question">
      <SvComponent
        :is="'survey-matrixtable'"
        v-if="question.showRowsTable"
        :question="question"
      />
      <SvComponent
        :is="'survey-placeholder-matrixdynamic'"
        v-else-if="question.showNoRowsPlaceholder"
        :question="question"
      />
      <SvComponent :is="'sv-records-nothing-found'" v-if="question.showNothingFound" :question="question" />
    </SvComponent>
    <div v-if="question.showPager || question.getShowToolbar('bottom')" :class="question.cssClasses.footerBar">
      <SvComponent v-if="question.getShowToolbar('bottom')" :is="'sv-action-bar'" :model="question.toolbar"></SvComponent>
      <SvComponent v-if="question.showPager" :is="'sv-action-bar'" :model="question.recordsBar.pagerActions"></SvComponent>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { QuestionMatrixDynamicModel } from "survey-core";
import { useQuestion } from "./base";
import { ref } from "vue";
import SvComponent from "@/SvComponent.vue";
defineOptions({ inheritAttrs: false });
const props = defineProps<{ question: QuestionMatrixDynamicModel }>();
const root = ref(null);
useQuestion(props, root);
</script>
