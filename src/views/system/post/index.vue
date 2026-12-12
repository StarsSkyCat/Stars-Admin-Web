<script setup lang="ts">
import { computed, h } from 'vue';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { postsApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, usePagedTable, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import PostOperateDrawer from './modules/post-operate-drawer.vue';

const { hasAuth } = useAuth();

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData } = usePagedTable({
  list: postsApi.list,
  columns: (): NaiveUI.TableColumn<Api.System.Post>[] => [
    { type: 'selection', align: 'center', width: 48 },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 120 },
    { key: 'code', title: $t('stars.fields.code'), minWidth: 120 },
    { key: 'status', title: $t('stars.fields.status'), minWidth: 100, render: row => renderStatus(row.status) },
    { key: 'sort', title: $t('stars.fields.sort'), minWidth: 90, render: row => formatCellValue(row.sort) },
    {
      key: 'createdAt',
      title: $t('stars.fields.createdAt'),
      minWidth: 170,
      render: row => formatDateTime(row.createdAt)
    },
    {
      key: 'operate',
      title: $t('common.action'),
      width: 140,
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
} = useResourceOperate(data, loading, getData, postsApi);

function renderOperate(row: Api.System.Post) {
  const buttons = [];

  if (hasAuth('sys:post:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:post:edit') && hasAuth('sys:post:get')) {
    buttons.push(editButton(() => openEdit(row)));
  }

  if (hasAuth('sys:post:remove')) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.name'), value: formatCellValue(detail.name) },
    { label: $t('stars.fields.code'), value: formatCellValue(detail.code) },
    {
      label: $t('stars.fields.status'),
      value: $t(detail.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    },
    { label: $t('stars.fields.sort'), value: formatCellValue(detail.sort) },
    { label: $t('stars.fields.createdAt'), value: formatDateTime(detail.createdAt) }
  ];
});
</script>

<template>
  <div class="min-w-0">
    <NCard :bordered="false" class="card-wrapper">
      <NSpace vertical :size="12">
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <template #default>
            <NButton v-if="hasAuth('sys:post:add')" size="small" ghost type="primary" @click="handleAdd">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:post:remove')" @positive-click="handleBatchDelete">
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
    <PostOperateDrawer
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
