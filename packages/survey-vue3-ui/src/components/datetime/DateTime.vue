<template>
  <div class="sv-datetime">
    <SvComponent :is="'sv-calendar'" :model="model.calendarViewModel"></SvComponent>
    <div class="sv-datetime__time">
      <SvComponent v-if="model.timeView === 'multiSection'" :is="'sv-time-sections'" :model="model.timeSectionsModel"></SvComponent>
      <SvComponent v-else :is="'sv-list'" :model="model.timeListModel"></SvComponent>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { QuestionDateTimePickerModel } from "survey-core";
import SvComponent from "@/SvComponent.vue";
import { useBase } from "../../base";

const props = defineProps<{ model: QuestionDateTimePickerModel }>();
useBase(() => props.model);
</script>
