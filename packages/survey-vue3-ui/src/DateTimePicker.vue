<template>
  <div :class="question.getRootClass()" ref="root">
    <component :is="question.range ? 'div' : NoWrapper" v-bind="question.range ? { class: question.cssClasses.fields } : {}">
      <template v-for="(field, index) in fields" :key="field.id">
        <span v-if="question.range && index === 1" :class="question.cssClasses.rangeSeparator">{{ question.rangeSeparatorText }}</span>
        <div :class="question.getFieldClass()">
          <component :is="question.getMaskHintModel(index).hasHint ? 'div' : NoWrapper" v-bind="question.getMaskHintModel(index).hasHint ? { class: question.cssClasses.maskWrapper } : {}">
            <input
              :id="field.id"
              type="text"
              autocomplete="off"
              spellcheck="false"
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
            <div v-if="question.getMaskHintModel(index).tail" :class="question.cssClasses.maskHint" aria-hidden="true">
              <span :class="question.cssClasses.maskHintOffset">{{ question.getMaskHintModel(index).text }}</span>
              <span>{{ question.getMaskHintModel(index).tail }}</span>
            </div>
          </component>
          <SvComponent :is="'sv-action-bar'" :model="question.getEditorButtons(index)"></SvComponent>
        </div>
      </template>
    </component>
    <SvComponent v-if="!question.isInputReadOnly" :is="'sv-popup'" :model="question.popupModel"></SvComponent>
  </div>
</template>

<script lang="ts" setup>
import type { QuestionDateTimePickerModel } from "survey-core";
import SvComponent from "@/SvComponent.vue";
import { makeReactive, unMakeReactive, useQuestion } from "./base";
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch, type FunctionalComponent } from "vue";

const props = defineProps<{ question: QuestionDateTimePickerModel }>();
const NoWrapper: FunctionalComponent = (_props, { slots }) => slots.default?.();
const root = ref<HTMLElement | null>(null);
const inputs = ref<Array<HTMLInputElement>>([]);
useQuestion(props, root);

const fields = computed(() => {
  const question = props.question;
  if (!question.range) {
    return [{ id: question.inputId, placeholder: question.renderedPlaceholder }];
  }
  return [
    { id: question.startInputId, placeholder: question.renderedStartPlaceholder },
    { id: question.endInputId, placeholder: question.renderedEndPlaceholder }
  ];
});

function hintModels() {
  return props.question.getMaskHintModels();
}
watch(hintModels, (models, prev) => {
  prev?.forEach(model => unMakeReactive(model));
  models.forEach(model => makeReactive(model));
}, { immediate: true });
onBeforeUnmount(() => hintModels().forEach(model => unMakeReactive(model)));

function displayedTexts(): Array<string> {
  return hintModels().map(model => model.text);
}
function syncInputs(): void {
  displayedTexts().forEach((text, index) => {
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
watch(() => displayedTexts().join("\0"), syncInputs);
watch(() => props.question.range, async () => {
  await nextTick();
  if (!root.value) return;
  props.question.beforeDestroyQuestionElement(root.value);
  props.question.afterRenderQuestionElement(root.value);
  syncInputs();
});
</script>
