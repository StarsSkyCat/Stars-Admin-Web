<script setup lang="ts">
interface Props {
  url: string;
}

defineProps<Props>();
</script>

<template>
  <div class="h-full min-w-0">
    <iframe
      id="iframePage"
      class="card-wrapper size-full rounded-12px bg-container"
      :title="$t('route.iframe-page')"
      :src="url"
    ></iframe>
  </div>
</template>

<style scoped></style>
