<template>
  <div :class="model.rootCss">
    <SvComponent v-for="list in model.sections" :key="list.listAriaLabel" :is="'sv-list'" :model="list"></SvComponent>
  </div>
</template>

<script lang="ts" setup>
import type { TimeSectionsModel } from "survey-core";
import SvComponent from "@/SvComponent.vue";
import { useBase } from "../../base";
import { onMounted, onUpdated } from "vue";

const props = defineProps<{ model: TimeSectionsModel }>();
useBase(() => props.model);

onMounted(() => props.model.scrollToSelected());
onUpdated(() => props.model.scrollToSelected());
</script>
