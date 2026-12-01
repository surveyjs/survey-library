<template>
  <div :class="model.rootCss" ref="root">
    <div v-for="section in model.sections" :key="section.id" :class="model.columnCss" role="listbox" :aria-label="section.id">
      <div
        v-for="item in section.items"
        :key="item.id"
        :class="model.getItemClass(item)"
        role="option"
        :aria-selected="item.selected"
        :data-selected="item.selected ? 'true' : undefined"
        :data-focused="item.focused ? 'true' : undefined"
        @click="model.select(section.id, item.id)"
      >{{ item.text }}</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import type { TimeSectionsModel } from "survey-core";
import { useBase } from "../../base";
import { onMounted, onUpdated, ref } from "vue";

const props = defineProps<{ model: TimeSectionsModel }>();
const root = ref<HTMLElement>();
useBase(() => props.model);

const scrollSelection = (): void => {
  const element = root.value;
  if (!element) return;
  const focused = element.querySelector("[data-focused='true']") as HTMLElement;
  if (focused) {
    focused.scrollIntoView({ block: "nearest" });
    return;
  }
  element.querySelectorAll("[data-selected='true']").forEach(item => (item as HTMLElement).scrollIntoView({ block: "nearest" }));
};
onMounted(scrollSelection);
onUpdated(scrollSelection);
</script>
