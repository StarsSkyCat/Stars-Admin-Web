<script setup lang="ts">
import { $t } from '@/locales';

interface Props {
  model: Record<string, unknown>;
  live?: boolean;
  loading?: boolean;
}

defineProps<Props>();
const emit = defineEmits<{ search: []; reset: [] }>();
</script>

<template>
  <NForm
    class="table-filters"
    :model="model"
    :show-feedback="false"
    label-placement="top"
    @submit.prevent="!live && emit('search')"
  >
    <slot />
    <div class="flex flex-wrap items-center gap-8px">
      <NButton v-if="!live" type="primary" attr-type="submit" :loading="loading">
        <template #icon><icon-mdi-magnify /></template>
        {{ $t('common.search') }}
      </NButton>
      <NButton @click="emit('reset')">
        <template #icon><icon-mdi-restore /></template>
        {{ $t('common.reset') }}
      </NButton>
    </div>
  </NForm>
</template>

<style scoped>
.table-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 12px 16px;
  padding-bottom: 20px;
  margin-bottom: 16px;
  border-bottom: 1px solid rgb(var(--base-text-color) / 9%);
}

.table-filters :deep(.n-form-item) {
  flex: 1 1 155px;
  min-width: 0;
  max-width: 260px;
}

@media (max-width: 640px) {
  .table-filters :deep(.n-form-item) {
    flex-basis: 130px;
    max-width: none;
  }
}
</style>
