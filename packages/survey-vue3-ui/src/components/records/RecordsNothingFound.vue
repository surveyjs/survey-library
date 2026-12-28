<template>
  <div :class="question.cssClasses.nothingFound">
    <SvComponent :is="'sv-svg-icon'" :className="question.cssClasses.nothingFoundIcon" :iconName="'icon-search-24x24'" :size="'auto'"></SvComponent>
    <div aria-hidden="true">{{ question.nothingFoundText }}</div>
    <SvComponent v-if="toolbar" :is="'sv-action-bar'" :model="toolbar" />
  </div>
</template>

<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import { useBase } from "@/base";
import type { ActionContainer, QuestionRecordsModel } from "survey-core";

/* "Nothing found" in place of the records (QuestionRecordsModel.showNothingFound). The text is hidden from screen
   readers: the status region of the records container announces it. The buttons under it (a dynamic panel's Add)
   are not. */
defineOptions({ inheritAttrs: false });
const props = defineProps<{ question: QuestionRecordsModel, toolbar?: ActionContainer }>();
useBase(() => props.question);
</script>
