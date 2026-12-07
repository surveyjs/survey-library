<template>
  <div
    :id="question.getItemId(item)"
    :tabindex="question.getItemTabIndex(item)"
    :data-sv-drop-target-ranking-item="index"
    :class="question.getItemClass(item)"
    v-on:keydown="
      (event) => {
        question.handleKeydown.call(question, event, item);
      }
    "
    v-on:pointerdown="
      (event) => {
        question.handlePointerDown.call(
          question,
          event,
          item,
          event.currentTarget as HTMLElement
        );
      }
    "
    v-on:pointerup="
      (event) => {
        question.handlePointerUp.call(
          question,
          event,
          item,
          event.currentTarget as HTMLElement
        );
      }
    "
  >
    <div tabindex="-1" style="outline: none">
      <div :class="question.cssClasses.itemGhostNode"></div>
      <div :class="question.cssClasses.itemContent">
        <div :class="question.cssClasses.itemIconContainer">
          <svg :class="question.getIconHoverCss()">
            <use :xlink:href="question.dragDropSvgIcon"></use>
          </svg>
          <svg :class="question.getIconFocusCss()">
            <use :xlink:href="question.arrowsSvgIcon"></use>
          </svg>
        </div>

        <div
          v-if="question.isRankDropdownVisible(item)"
          :class="question.cssClasses.itemRankDropdown"
        >
          <select
            :class="question.cssClasses.itemRankDropdownControl"
            :value="question.getRankDropdownValue(item)"
            :disabled="question.isRankDropdownDisabled(item)"
            :aria-label="question.getRankDropdownAriaLabel(item)"
            v-on:change="
              (event) => {
                question.setItemRank(item, (event.target as HTMLSelectElement).value);
              }
            "
          >
            <option
              v-for="option in question.getRankDropdownOptions()"
              :key="option.value"
              :value="option.value"
            >
              {{ option.text }}
            </option>
          </select>
          <svg :class="question.cssClasses.itemRankDropdownIcon" aria-hidden="true">
            <use :xlink:href="question.rankDropdownSvgIcon"></use>
          </svg>
        </div>
        <div
          v-else-if="!unrankedItem && indexText"
          :class="question.getItemIndexClasses(item)"
        >
          {{ indexText }}
        </div>
        <div v-else :class="question.getItemIndexClasses(item)">
          <svg>
            <use :xlink:href="question.emptyIndexSvgIcon"></use>
          </svg>
        </div>
        <SvComponent
          :is="question.itemComponent"
          :item="item"
          :cssClasses="question.cssClasses"
        ></SvComponent>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import type { ItemValue, QuestionRankingModel } from "survey-core";
import { useBase } from "./base";
import { computed } from "vue";
defineOptions({ inheritAttrs: false });
const props = defineProps<{
  index: number;
  question: QuestionRankingModel;
  item: ItemValue;
  unrankedItem?: boolean;
}>();
const indexText = computed(() => props.question.getNumberByIndex(props.index));
useBase(() => props.item);
</script>
