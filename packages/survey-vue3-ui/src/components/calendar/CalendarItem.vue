<template>
  <div :class="item.css" @click="select" @dblclick="calendar.doubleClickItem(item)" @mouseenter="calendar.hoverItem(item)">{{ item.text }}</div>
</template>

<script lang="ts" setup>
import type { CalendarItem, CalendarViewModel } from "survey-core";
import { useBase } from "../../base";

const props = defineProps<{ item: CalendarItem, calendar: CalendarViewModel }>();
useBase(() => props.item);
function select(event: MouseEvent): void {
  if (event.detail > 1) return;
  props.calendar.selectItem(props.item);
}
</script>
