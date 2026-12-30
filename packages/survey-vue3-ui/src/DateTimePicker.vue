<template>
  <div :class="question.getRootClass()" ref="root">
    <div v-if="question.isRange" :class="question.cssClasses.fields">
      <template v-for="(field, index) in fields" :key="field.id">
        <span v-if="index === 1" :class="question.cssClasses.rangeSeparator">{{ question.rangeSeparatorText }}</span>
        <div :class="question.cssClasses.rangePart">
          <label :id="field.labelId" :for="field.id" :class="question.getRangeLabelClass()">
            <SvComponent :is="'survey-string'" :locString="field.locLabel" />
          </label>
          <div :class="question.getFieldClass()">
            <input
              :id="field.id"
              type="text"
              autocomplete="off"
              :class="question.getControlClass()"
              :placeholder="field.placeholder"
              :disabled="question.isDisabledAttr"
              :readonly="question.isReadOnlyAttr"
              ref="inputs"
              @blur="question.onBlur"
              @focus="question.onFocus"
              @keydown="question.onKeyDown"
              @keyup="question.onKeyUp"
              :aria-required="question.a11y_input_ariaRequired"
              :aria-label="question.getRangeInputAriaLabel(index)"
              :aria-labelledby="question.getRangeInputAriaLabelledBy(index)"
              :aria-describedby="question.a11y_input_ariaDescribedBy"
              :aria-invalid="question.a11y_input_ariaInvalid"
              :aria-errormessage="question.a11y_input_ariaErrormessage"
            />
            <SvComponent :is="'sv-action-bar'" :model="question.getEditorButtons(index)"></SvComponent>
          </div>
        </div>
      </template>
    </div>
    <template v-else>
      <div v-for="(field, index) in fields" :key="field.id" :class="question.getFieldClass()">
        <input
          :id="field.id"
          type="text"
          autocomplete="off"
          :class="question.getControlClass()"
          :placeholder="field.placeholder"
          :disabled="question.isDisabledAttr"
          :readonly="question.isReadOnlyAttr"
          ref="inputs"
          @blur="question.onBlur"
          @focus="question.onFocus"
          @keydown="question.onKeyDown"
          @keyup="question.onKeyUp"
          :aria-required="question.a11y_input_ariaRequired"
          :aria-label="question.a11y_input_ariaLabel"
          :aria-labelledby="question.a11y_input_ariaLabelledBy"
          :aria-describedby="question.a11y_input_ariaDescribedBy"
          :aria-invalid="question.a11y_input_ariaInvalid"
          :aria-errormessage="question.a11y_input_ariaErrormessage"
        />
        <SvComponent :is="'sv-action-bar'" :model="question.getEditorButtons(index)"></SvComponent>
      </div>
    </template>
    <SvComponent v-if="!question.isInputReadOnly" :is="'sv-popup'" :model="question.popupModel"></SvComponent>
  </div>
</template>

<script lang="ts" setup>
import type { QuestionDateTimePickerModel } from "survey-core";
import SvComponent from "@/SvComponent.vue";
import { useQuestion } from "./base";
import { computed, nextTick, onMounted, onUpdated, ref, watch } from "vue";

const props = defineProps<{ question: QuestionDateTimePickerModel }>();
const root = ref<HTMLElement | null>(null);
const inputs = ref<Array<HTMLInputElement>>([]);
useQuestion(props, root);

const fields = computed(() => {
  const question = props.question;
  if (!question.isRange) {
    // The same shape as a range field, so the template reads the caption of either
    return [{ id: question.inputId, placeholder: question.renderedPlaceholder, labelId: undefined as string | undefined, locLabel: undefined as any }];
  }
  return [
    { id: question.startInputId, placeholder: question.renderedStartPlaceholder, labelId: question.startLabelId, locLabel: question.locRangeStartLabel },
    { id: question.endInputId, placeholder: question.renderedEndPlaceholder, labelId: question.endLabelId, locLabel: question.locRangeEndLabel }
  ];
});

function renderedTexts(): Array<string> {
  const question = props.question;
  return question.isRange ? [question.renderedStartInputValue, question.renderedEndInputValue] : [question.renderedInputValue];
}
function syncInputs(): void {
  renderedTexts().forEach((text, index) => {
    const input = inputs.value[index];
    if (!input) return;
    const isFocused = input.ownerDocument.activeElement === input;
    if (!isFocused && input.value !== text) {
      input.value = text;
    }
  });
}
onMounted(syncInputs);
onUpdated(syncInputs);
// The template does not read the drafts, so a calendar click has to sync the inputs on its own.
watch(() => renderedTexts().join("\0"), syncInputs);
// The inputs move to the masks and handlers of the current question: a new survey can reuse this
// component for another question, and a range switch replaces the inputs
watch([() => props.question, () => props.question.isRange], async (_, [oldQuestion]) => {
  await nextTick();
  if (!root.value) return;
  (oldQuestion || props.question).beforeDestroyQuestionElement(root.value);
  props.question.afterRenderQuestionElement(root.value);
  syncInputs();
});
</script>
