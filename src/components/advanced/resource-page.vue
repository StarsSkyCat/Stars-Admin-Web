<script setup lang="ts">
import { useRoute } from 'vue-router';
import { $t } from '@/locales';

const route = useRoute();
</script>

<template>
  <div class="min-w-0">
    <NCard class="card-wrapper">
      <template #header>
        <h1 class="flex-y-center gap-10px text-19px font-600">
          <span class="size-34px flex-center shrink-0 rounded-9px bg-primary/10 text-20px text-primary">
            <SvgIcon :icon="route.meta.icon || 'mdi:table'" />
          </span>
          <span class="break-words">{{ route.meta.i18nKey ? $t(route.meta.i18nKey) : route.meta.title }}</span>
        </h1>
      </template>
      <slot />
    </NCard>
  </div>
</template>

<style scoped>
/* Keep icon actions within the column widths used by the table hooks. */
.card-wrapper :deep(.n-data-table .button-icon) {
  width: 30px;
  height: 32px;
  padding: 0;
}
</style>
