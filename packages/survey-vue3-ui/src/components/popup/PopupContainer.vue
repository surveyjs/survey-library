<template>
  <div
    v-if="model.hasBeenShown"
    tabindex="-1"
    class="sv-popup"
    v-bind:class="model.styleClass"
    v-show="model.isVisible"
    v-on:keydown="
      (event) => {
        model.onKeyDown(event);
      }
    "
    v-on:focusout="
      (event) => {
        model.blur(event);
      }
    "
    v-on:click="
      (event) => {
        model.clickOutside(event);
      }
    "
  >
    <div
      class="sv-popup__container"
      v-bind:style="{
        left: model.left,
        top: model.top,
        height: model.height,
        width: model.width,
        minWidth: model.minWidth,
      }"
      v-on:click="clickInside"
    >
      <SvComponent
        v-if="model.showHeader && !model.showCloseButton"
        :is="model.popupHeaderTemplate"
        :model="model"
      ></SvComponent>
      <div class="sv-popup__body-content">
        <div class="sv-popup__body-header" v-if="!!model.title || model.showCloseButton">
          <div class="sv-popup__body-header-text" v-if="!!model.title || !!model.description">
            <div class="sv-popup__body-header-title" v-if="!!model.title">{{ model.title }}</div>
            <div v-if="!!model.description" class="sv-popup__body-header-description">{{ model.description }}</div>
          </div>
          <SvComponent v-if="model.showCloseButton" :is="'popup-close-button'" :model="model"></SvComponent>
        </div>
        <div class="sv-popup__scrolling-content">
          <div class="sv-popup__content">
            <SvComponent
              :is="model.contentComponentName"
              v-bind="model.contentComponentData"
            ></SvComponent>
          </div>
        </div>
        <div v-if="model.showFooter" class="sv-popup__body-footer">
          <SvComponent :is="'sv-action-bar'" :model="model.footerToolbar" />
        </div>
      </div>
    </div>
  </div>
</template>
<script lang="ts" setup>
import SvComponent from "@/SvComponent.vue";
import { useBase } from "@/base";
import type { PopupBaseViewModel } from "survey-core";
import { onMounted, onUpdated } from "vue";

const props = defineProps<{ model: PopupBaseViewModel }>();
const clickInside = (event: any) => {
  event.stopPropagation();
};

useBase(() => props.model);

onUpdated(() => {
  const model = props.model;
  if (model.isVisible && !model.isPositionSet) {
    props.model.updateOnShowing();
  }
});
onMounted(() => {
  if (props.model.isVisible) {
    props.model.updateOnShowing();
  }
});
</script>
