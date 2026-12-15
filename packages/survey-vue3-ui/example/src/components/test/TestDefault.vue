<script setup lang="ts">
import TestCommon from "./TestCommon.vue";
import { DefaultLightPanelless, DefaultDark } from "survey-core/themes";
(window as any).SurveyTheme = (window as any).SurveyTheme || {}; 
(window as any).SurveyTheme.DefaultLightPanelless = DefaultLightPanelless;
(window as any).SurveyTheme.DefaultDark = DefaultDark;
import("survey-core/survey-core.css");
</script>
<template>
  <TestCommon></TestCommon>
</template>