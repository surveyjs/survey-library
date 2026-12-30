<template>
  <span :class="cell.responsiveTitleCss">
    <SvComponent :is="'survey-string'" :locString="cell.responsiveLocTitle" />
    <SvComponent
      :is="'survey-matrixheaderrequired'"
      :column="cell.column"
      :question="cell.matrix"
    />
  </span>
</template>

<script lang="ts" setup>
// The column title in a cell of a matrix on a phone.
import SvComponent from "@/SvComponent.vue";
import type { QuestionMatrixDropdownRenderedCell } from "survey-core";
defineProps<{
  cell: QuestionMatrixDropdownRenderedCell;
}>();
</script>
