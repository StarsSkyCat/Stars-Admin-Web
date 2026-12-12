<script setup lang="ts">
import { $t } from '@/locales';

interface Props {
  canAdd?: boolean;
  canDelete?: boolean;
  addLabel?: string;
  selectedCount?: number;
  loading?: boolean;
}

defineProps<Props>();
const emit = defineEmits<{ add: []; delete: []; refresh: [] }>();
const columns = defineModel<NaiveUI.TableColumnCheck[]>('columns', { required: true });
</script>

<template>
  <div class="mb-16px flex flex-wrap items-center gap-10px">
    <NButton v-if="canAdd" type="primary" @click="emit('add')">
      <template #icon><icon-ic-round-plus /></template>
      {{ addLabel || $t('common.add') }}
    </NButton>
    <NPopconfirm v-if="canDelete" @positive-click="emit('delete')">
      <template #trigger>
        <NButton secondary type="error" :disabled="!selectedCount || loading">
          <template #icon><icon-ic-round-delete /></template>
          {{ $t('common.batchDelete') }}{{ selectedCount ? ' (' + selectedCount + ')' : '' }}
        </NButton>
      </template>
      {{ $t('common.confirmDelete') }}
    </NPopconfirm>
    <slot />
    <div class="ml-auto flex items-center gap-8px">
      <NButton :aria-label="$t('common.refresh')" :loading="loading" @click="emit('refresh')">
        <template #icon><icon-mdi-refresh /></template>
        <span class="lt-md:hidden">{{ $t('common.refresh') }}</span>
      </NButton>
      <TableColumnSetting v-model:columns="columns" />
    </div>
  </div>
</template>
