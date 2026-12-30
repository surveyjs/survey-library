<template>
  <div
    :style="{ overflowX: question.showHorizontalScroll ? 'scroll' : '' as any }"
    :class="question.getTableWrapperCss()"
  >
    <table :class="question.getTableCss()">
      <thead v-if="table.showHeader">
        <tr>
          <template v-for="cell in table.headerRow.cells" :key="'header_' + cell.id">
            <th
              v-if="cell.hasTitle"
              :class="cell.className"
              :style="{ minWidth: cell.minWidth, width: cell.width }"
              :aria-sort="cell.ariaSort"
            >
              <SvComponent
                :is="question.getColumnHeaderWrapperComponentName(cell as any)"
                :componentData="question.getColumnHeaderWrapperComponentData(cell as any)"
              >
                <SvComponent
                  v-if="cell.isSortable"
                  :is="'survey-matrixheadersortbutton'"
                  :cell="cell"
                  :question="question"
                >
                  <SvComponent :is="'survey-string'" :locString="cell.locTitle" />
                  <SvComponent
                    :is="'survey-matrixheaderrequired'"
                    :column="cell.column"
                    :question="question"
                  ></SvComponent>
                </SvComponent>
                <template v-else>
                  <SvComponent :is="'survey-string'" :locString="cell.locTitle" />
                  <SvComponent
                    :is="'survey-matrixheaderrequired'"
                    v-if="!!cell.column"
                    :column="cell.column"
                    :question="question"
                  ></SvComponent>
                </template>
                <SvComponent
                  v-if="cell.headerActions"
                  :is="'sv-action-bar'"
                  :model="cell.headerActions"
                  :handleClick="false"
                ></SvComponent>
              </SvComponent>
            </th>
            <td
              v-if="!cell.hasTitle"
              :class="cell.className"
              :style="{ minWidth: cell.minWidth, width: cell.width }"
            ></td>
          </template>
        </tr>
      </thead>
      <tbody :class="question.getTableBodyCss()">
        <template
          v-for="row in table.renderedRows"
          :key="question.inputId + '_' + row.id"
        >
          <SvComponent
            :is="'survey-matrix-row'"
            :row="row"
            :question="question"
          ></SvComponent>
        </template>
      </tbody>
      <tfoot v-if="table.showFooter">
        <tr :class="table.footerRow.className">
          <SvComponent
            :is="'survey-matrixdropdown-cell'"
            :cell="cell"
            :question="question"
            v-for="(cell, cellIndex) in table.footerRow.cells"
            :key="'footer_' + cellIndex"
          />
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import type { QuestionMatrixDropdownModelBase } from "survey-core";
import { computed } from "vue";
import { useBase } from "./base";

const props = defineProps<{ question: QuestionMatrixDropdownModelBase }>();
const table = computed(() => {
  return props.question.renderedTable;
});
useBase(() => table.value);
</script>
