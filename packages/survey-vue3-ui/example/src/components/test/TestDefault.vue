<script setup lang="ts">
import TestCommon from "./TestCommon.vue";
import { DefaultDark, DefaultDarkPanelless, DefaultLightPanelless } from "survey-core/themes";
(window as any).SurveyTheme = (window as any).SurveyTheme || {}; 
(window as any).SurveyTheme.DefaultLightPanelless = DefaultLightPanelless;
(window as any).SurveyTheme.DefaultDark = DefaultDark;
(window as any).SurveyTheme.DefaultDarkPanelless = DefaultDarkPanelless;
import("survey-core/survey-core.css");
</script>
<template>
  <TestCommon></TestCommon>
</template>