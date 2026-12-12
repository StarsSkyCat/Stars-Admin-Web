<script setup lang="ts">
import { computed, h, ref } from 'vue';
import { formatCellValue } from '@/utils/format';
import { dictionaryTypesApi, refreshDictionaryCache } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, usePagedTable, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import DictTypeOperateDrawer from './dict-type-operate-drawer.vue';

const { hasAuth } = useAuth();

const refreshing = ref(false);

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData } = usePagedTable({
  list: dictionaryTypesApi.list,
  columns: (): NaiveUI.TableColumn<Api.System.DictType>[] => [
    { type: 'selection', align: 'center', width: 48 },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 140 },
    { key: 'type', title: $t('stars.fields.type'), minWidth: 140 },
    { key: 'status', title: $t('stars.fields.status'), minWidth: 100, render: row => renderStatus(row.status) },
    { key: 'remark', title: $t('stars.fields.remark'), minWidth: 160, render: row => formatCellValue(row.remark) },
    {
      key: 'operate',
      title: $t('common.action'),
      width: 160,
      fixed: 'right',
      render: row => renderOperate(row)
    }
  ]
});

const {
  drawerVisible,
  openEdit,
  openDetail,
  detailVisible,
  detailLoading,
  detailRecord,
  operateType,
  editingData,
  handleAdd,
  checkedRowKeys,
  removeRows,
  handleBatchDelete
} = useResourceOperate(data, loading, getData, dictionaryTypesApi);

function renderOperate(row: Api.System.DictType) {
  const buttons = [];

  if (hasAuth('sys:dict:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:dict:edit') && hasAuth('sys:dict:get')) {
    buttons.push(editButton(() => openEdit(row)));
  }

  if (hasAuth('sys:dict:remove')) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.name'), value: formatCellValue(detail.name) },
    { label: $t('stars.fields.type'), value: formatCellValue(detail.type) },
    {
      label: $t('stars.fields.status'),
      value: $t(detail.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    },
    { label: $t('stars.fields.remark'), value: formatCellValue(detail.remark) }
  ];
});

async function handleRefreshCache() {
  if (refreshing.value) return;
  refreshing.value = true;
  try {
    const { error } = await refreshDictionaryCache();
    if (error) return;
    window.$message?.success($t('stars.actions.completed'));
    await getData();
  } finally {
    refreshing.value = false;
  }
}
</script>

<template>
  <div class="min-w-0">
    <NCard :bordered="false" class="card-wrapper">
      <NSpace vertical :size="12">
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <template #prefix>
            <NButton
              v-if="hasAuth('sys:dict:refresh')"
              size="small"
              ghost
              :loading="refreshing"
              @click="handleRefreshCache"
            >
              {{ $t('stars.actions.refreshCache') }}
            </NButton>
          </template>
          <template #default>
            <NButton v-if="hasAuth('sys:dict:add')" size="small" ghost type="primary" @click="handleAdd">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:dict:remove')" @positive-click="handleBatchDelete">
              <template #trigger>
                <NButton size="small" ghost type="error" :disabled="!checkedRowKeys.length">
                  <template #icon>
                    <icon-ic-round-delete class="text-icon" />
                  </template>
                  {{ $t('common.batchDelete') }}
                </NButton>
              </template>
              {{ $t('common.confirmDelete') }}
            </NPopconfirm>
          </template>
        </TableHeaderOperation>
        <NDataTable
          v-model:checked-row-keys="checkedRowKeys"
          remote
          :columns="columns"
          :data="data"
          :loading="loading"
          :pagination="mobilePagination"
          :scroll-x="scrollX"
          :row-key="rowKey"
        />
      </NSpace>
    </NCard>
    <DictTypeOperateDrawer
      v-model:show="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getData"
    />
    <RecordDetailDrawer
      v-model:show="detailVisible"
      :title="$t('stars.actions.detail')"
      :items="detailItems"
      :loading="detailLoading"
    />
  </div>
</template>
