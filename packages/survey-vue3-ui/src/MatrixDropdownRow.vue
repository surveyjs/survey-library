<template>
  <tr
    :data-sv-drop-target-matrix-row="row.dropTargetId"
    :class="row.className"
    v-if="row.visible"
    ref="root"
  >
    <template v-for="cell in row.cells" :key="row.id + '_' + cell.id">
      <td
        v-if="cell.viewText !== undefined"
        :class="cell.className"
        :title="cell.getTitle()"
        :style="{ width: cell.width, minWidth: cell.minWidth }"
        :colspan="cell.colSpans"
      >
        <span v-if="cell.showResponsiveTitle" :class="cell.responsiveTitleCss">
          <SvComponent
            :is="'survey-string'"
            :locString="cell.responsiveLocTitle"
          />
          <SvComponent
            :is="'survey-matrixheaderrequired'"
            :column="cell.column"
            :question="question"
          />
        </span>
        <div :class="cell.cellQuestionWrapperClassName">
          <div :class="question.viewModeCssClass">{{ cell.viewText }}</div>
        </div>
      </td>
      <SvComponent
        v-else
        :is="'survey-matrixdropdown-cell'"
        :cell="cell"
        :question="question"
      />
    </template>
  </tr>
</template>
<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import type {
  QuestionMatrixDropdownRenderedRow,
  QuestionMatrixDropdownModel,
} from "survey-core";
import { useBase } from "./base";
import { watch, onMounted, onUnmounted, ref } from "vue";
const props = defineProps<{
  question: QuestionMatrixDropdownModel;
  row: QuestionMatrixDropdownRenderedRow;
}>();
const root = ref<HTMLElement>();

useBase(() => props.row);

const stopWatch = watch(
  () => props.row,
  (newValue, oldValue) => {
    if (oldValue) {
      oldValue.setRootElement(undefined as any);
    }
    newValue.setRootElement(root.value as any);
  }
);

onMounted(() => {
  props.row.setRootElement(root.value as any);
});
onUnmounted(() => {
  props.row.setRootElement(undefined as any);
  stopWatch();
});
</script>
