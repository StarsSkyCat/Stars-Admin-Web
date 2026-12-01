<script setup lang="ts">
import ResourcePanel from '@/components/business/resource-panel.vue';
import { postsConfig } from '../shared/resources';
</script>

<template>
  <ResourcePanel :config="postsConfig" />
</template>
