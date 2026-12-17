<template>
  <div :class="question.cssClasses.root" ref="root">
    <img
      v-if="imageUrl"
      :class="question.cssClasses.image"
      :src="imageUrl"
      :alt="question.renderedAltText"
      :width="question.renderedSize"
      :height="question.renderedSize"
    />
    <div v-else :class="question.cssClasses.noImage">
      <SvComponent
        :is="'sv-svg-icon'"
        :iconName="question.cssClasses.noImageSvgIconId"
        :size="48"
      ></SvComponent>
    </div>
  </div>
</template>

<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import type { QuestionQrCodeModel } from "survey-core";
import { useLocString, useQuestion } from "./base";
import { computed, ref } from "vue";
defineOptions({ inheritAttrs: false });
const props = defineProps<{ question: QuestionQrCodeModel }>();
const root = ref(null);
useQuestion(props, root);
// The text with piped values lives outside the property hash, so Vue tracks it through the localizable string.
const text = useLocString(() => props.question.locText);
const imageUrl = computed(() => text.value !== undefined ? props.question.renderedImageUrl : "");
</script>
