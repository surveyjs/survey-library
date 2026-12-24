<template>
  <div :class="question.getRootClass()" @click="question.onContainerClick($event)" ref="root">
    <div v-if="question.isReadOnlyRenderDiv()">
      {{ question.value }}
    </div>
    <template v-else>
      <component :is="question.maskHintModel.hasHint ? 'div' : NoWrapper" v-bind="question.maskHintModel.hasHint ? { class: question.cssClasses.maskWrapper } : {}">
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
          :spellcheck="question.spellcheck"
          :value="question.maskHintModel.text"
          @input="onInput"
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
        <div v-if="question.maskHintModel.tail" :class="question.cssClasses.maskHint" aria-hidden="true">
          <span :class="question.cssClasses.maskHintOffset">{{ question.maskHintModel.text }}</span>
          <span>{{ question.maskHintModel.tail }}</span>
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
import { makeReactive, unMakeReactive, useQuestion } from "./base";
import { computed, onBeforeUnmount, ref, watch, type FunctionalComponent } from "vue";
const props = defineProps<{ question: QuestionTextModel }>();
// renders the input without a wrapper when the mask has no hint
const NoWrapper: FunctionalComponent = (_props, { slots }) => slots.default?.();
const root = ref<HTMLElement>(null as any);
defineOptions({
  inheritAttrs: false,
});
useQuestion<QuestionTextModel>(props, root);
// The hint lives on its own model object, which the question subscription does not cover.
watch(() => props.question?.maskHintModel, (model, prev) => {
  unMakeReactive(prev);
  makeReactive(model);
}, { immediate: true });
onBeforeUnmount(() => unMakeReactive(props.question?.maskHintModel));
const inputStyle = computed(() => props.question.inputStyle);
// React's onChange is the input event. onTyping has to follow it, or a value
// committed on blur re-renders the dialog and the Apply click never reaches the button.
function onInput(event: Event): void {
  if (props.question.isInputTextUpdate) props.question.onChange(event);
}
</script>
