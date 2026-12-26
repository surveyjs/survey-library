<template>
  <div v-if="model.hasDateTimeTabs" class="sv-datetime sv-datetime--tabs">
    <div class="sv-datetime__tabs" role="tablist">
      <button v-for="tab in tabs" :key="tab.id" type="button" role="tab"
        :id="model.getDateTimeTabId(tab.id)"
        :aria-selected="model.dateTimeTab === tab.id"
        :aria-controls="model.getDateTimeTabPanelId(tab.id)"
        :tabindex="model.dateTimeTab === tab.id ? 0 : -1"
        :class="'sv-datetime__tab' + (model.dateTimeTab === tab.id ? ' sv-datetime__tab--selected' : '')"
        @click="model.selectDateTimeTab(tab.id)"
        @keydown="model.onDateTimeTabKeyDown($event)">
        <span class="sv-datetime__tab-text">{{ tab.text }}</span>
      </button>
    </div>
    <div class="sv-datetime__panels">
      <div role="tabpanel" :id="model.getDateTimeTabPanelId('date')" :aria-labelledby="model.getDateTimeTabId('date')"
        :class="'sv-datetime__date' + (model.dateTimeTab !== 'date' ? ' sv-datetime__panel--hidden' : '')">
        <SvComponent :is="'sv-calendar'" :model="model.calendarViewModel"></SvComponent>
      </div>
      <div role="tabpanel" :id="model.getDateTimeTabPanelId('time')" :aria-labelledby="model.getDateTimeTabId('time')"
        :class="'sv-datetime__time' + (model.dateTimeTab !== 'time' ? ' sv-datetime__panel--hidden' : '')">
        <SvComponent v-if="model.timeView === 'multiSection'" :is="'sv-time-sections'" :model="model.timeSectionsModel"></SvComponent>
        <SvComponent v-else :is="'sv-list'" :model="model.timeListModel"></SvComponent>
      </div>
    </div>
  </div>
  <div v-else class="sv-datetime">
    <SvComponent :is="'sv-calendar'" :model="model.calendarViewModel"></SvComponent>
    <div class="sv-datetime__time">
      <SvComponent v-if="model.timeView === 'multiSection'" :is="'sv-time-sections'" :model="model.timeSectionsModel"></SvComponent>
      <SvComponent v-else :is="'sv-list'" :model="model.timeListModel"></SvComponent>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { QuestionDateTimePickerModel } from "survey-core";
import { computed } from "vue";
import SvComponent from "@/SvComponent.vue";
import { useBase } from "../../base";

const props = defineProps<{ model: QuestionDateTimePickerModel }>();
useBase(() => props.model);
// The tab captions show the picked day and time, so the calendar and the time list are watched too
useBase(() => (props.model.hasDateTimeTabs ? props.model.calendar : undefined) as any);
useBase(() => (props.model.hasDateTimeTabs && props.model.timeView !== "multiSection" ? props.model.timeListModel : undefined) as any);
const tabs = computed(() => [
  { id: "date", text: props.model.dateTimeDateTabText },
  { id: "time", text: props.model.dateTimeTimeTabText }
]);
</script>
