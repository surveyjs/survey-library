<template>
  <div :class="question.getRootClass()" @click="question.onContainerClick($event)" ref="root">
    <div v-if="question.isReadOnlyRenderDiv()">
      {{ question.value }}
    </div>
    <template v-else>
      <component :is="question.hasMaskHint ? 'div' : NoWrapper" v-bind="question.hasMaskHint ? { class: question.cssClasses.maskWrapper } : {}">
        <input
          :disabled="question.isDisabledAttr"
          :readonly="question.isReadOnlyAttr"
          :class="question.getControlClass()"
          :type="question.inputType"
          :maxlength="question.getMaxLength()"
          :min="question.renderedMin"
          :max="question.renderedMax"
          :step="question.renderedStep"
          :size="question.renderedInputSize"
          :style="inputStyle"
          :id="question.inputId"
          :list="question.dataListId"
          :placeholder="question.renderedPlaceholder"
          :autocomplete="question.autocomplete"
          :value="question.renderedInputValue"
          @change="question.onChange"
          @click="question.readOnlyBlocker"
          @pointerdown="question.readOnlyBlocker"
          @keyup="question.onKeyUp"
          @keydown="question.onKeyDown"
          @composition-update="question.onCompositionUpdate"
          @blur="question.onBlur"
          @focus="question.onFocus"
          :aria-required="question.a11y_input_ariaRequired"
          :aria-label="question.a11y_input_ariaLabel"
          :aria-labelledby="question.a11y_input_ariaLabelledBy"
          :aria-describedby="question.a11y_input_ariaDescribedBy"
          :aria-invalid="question.a11y_input_ariaInvalid"
          :aria-errormessage="question.a11y_input_ariaErrormessage"
        />
        <div v-if="question.maskTextParts.hint" :class="question.cssClasses.maskHint" aria-hidden="true">
          <span :class="question.cssClasses.maskHintOffset">{{ question.maskTextParts.text }}</span>
          <span>{{ question.maskTextParts.hint }}</span>
        </div>
      </component>
      <datalist v-if="question.dataListId" :id="question.dataListId">
        <option v-for="(item, index) in question.dataList" :key="index" :value="item"></option>
      </datalist>
      <SvComponent v-if="question.hasVisibleInputActions" :is="'sv-action-bar'" :model="question.inputActionsContainer"></SvComponent>
    </template>
  </div>
</template>

<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import type { QuestionTextModel } from "survey-core";
import { useQuestion } from "./base";
import { computed, nextTick, onMounted, ref, type FunctionalComponent } from "vue";
const props = defineProps<{ question: QuestionTextModel }>();
// renders the input without a wrapper when the mask has no hint
const NoWrapper: FunctionalComponent = (_props, { slots }) => slots.default?.();
const root = ref<HTMLElement>(null as any);
defineOptions({
  inheritAttrs: false,
});
useQuestion<QuestionTextModel>(props, root);
// The adapter clears the hint while a parent still holds the Vue update lock, so the template
// keeps the hint from the first render. Apply the stored parts again once updates are allowed.
onMounted(() => {
  nextTick(() => {
    props.question.updateInputValueFromMask();
    const parts = props.question.getPropertyValue("maskTextParts");
    if (parts) {
      props.question.setPropertyValue("maskTextParts", { text: parts.text, hint: parts.hint });
    }
  });
});
const inputStyle = computed(() => props.question.inputStyle);
</script>
