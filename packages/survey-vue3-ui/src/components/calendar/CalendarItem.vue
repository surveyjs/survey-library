<template>
  <div :class="item.css" @mousedown="press" @mouseup="calendar.releaseItem(item)" @click="select" @dblclick="calendar.doubleClickItem(item)" @mouseenter="calendar.hoverItem(item)">{{ item.text }}</div>
</template>

<script lang="ts" setup>
import type { CalendarItem, CalendarViewModel } from "survey-core";
import { useBase } from "../../base";

const props = defineProps<{ item: CalendarItem, calendar: CalendarViewModel }>();
useBase(() => props.item);
function press(event: MouseEvent): void {
  if (event.button !== 0) return;
  props.calendar.pressItem(props.item);
}
function select(event: MouseEvent): void {
  if (props.calendar.model.range && props.item.kind === "day") return;
  if (event.detail > 1) return;
  props.calendar.selectItem(props.item);
}
</script>
