<script setup lang="ts">
import ResourcePanel from '@/components/business/resource-panel.vue';
import { departmentsConfig } from '../shared/resources';
</script>

<template>
  <ResourcePanel :config="departmentsConfig" />
</template>
