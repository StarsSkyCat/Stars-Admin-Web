<script setup lang="ts">
import { computed, h, ref, shallowRef } from 'vue';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { configsApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { rowKey, usePagedTable, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import ConfigOperateDrawer from './modules/config-operate-drawer.vue';

const { hasAuth } = useAuth();

const refreshing = ref(false);
const lookupKey = ref('');
const lookupResult = shallowRef<Api.System.Config | null>(null);

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData } = usePagedTable({
  list: configsApi.list,
  columns: (): NaiveUI.TableColumn<Api.System.Config>[] => [
    { type: 'selection', align: 'center', width: 48, disabled: row => Boolean(row.isSystem) },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 140 },
    { key: 'key', title: $t('stars.fields.key'), minWidth: 160 },
    { key: 'value', title: $t('stars.fields.value'), minWidth: 160, render: row => formatCellValue(row.value) },
    {
      key: 'isSystem',
      title: $t('stars.fields.isSystem'),
      minWidth: 100,
      render: row => $t(row.isSystem ? 'stars.options.yes' : 'stars.options.no')
    },
    {
      key: 'updatedAt',
      title: $t('stars.fields.updatedAt'),
      minWidth: 170,
      render: row => formatDateTime(row.updatedAt)
    },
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
} = useResourceOperate(data, loading, getData, configsApi);

function renderOperate(row: Api.System.Config) {
  const buttons = [];

  if (hasAuth('sys:config:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:config:edit') && hasAuth('sys:config:get')) {
    buttons.push(editButton(() => openEdit(row)));
  }

  if (hasAuth('sys:config:remove') && !row.isSystem) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.name'), value: formatCellValue(detail.name) },
    { label: $t('stars.fields.key'), value: formatCellValue(detail.key) },
    { label: $t('stars.fields.value'), value: formatCellValue(detail.value) },
    {
      label: $t('stars.fields.isSystem'),
      value: $t(detail.isSystem ? 'stars.options.yes' : 'stars.options.no')
    },
    { label: $t('stars.fields.updatedAt'), value: formatDateTime(detail.updatedAt) }
  ];
});

async function handleRefreshCache() {
  if (refreshing.value) return;
  refreshing.value = true;
  try {
    const { error } = await configsApi.refresh();
    if (error) return;
    window.$message?.success($t('stars.actions.completed'));
  } finally {
    refreshing.value = false;
  }
}

async function lookup() {
  if (!lookupKey.value.trim()) return;
  const { data: config } = await configsApi.byKey(lookupKey.value.trim());
  lookupResult.value = config;
}
</script>

<template>
  <div class="min-w-0">
    <NCard :bordered="false" class="card-wrapper">
      <NSpace vertical :size="12">
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <template #prefix>
            <NButton
              v-if="hasAuth('sys:config:refresh')"
              size="small"
              ghost
              :loading="refreshing"
              @click="handleRefreshCache"
            >
              {{ $t('stars.actions.refreshCache') }}
            </NButton>
            <NInputGroup v-if="hasAuth('sys:config:get')">
              <NInput
                v-model:value="lookupKey"
                class="!w-180px"
                :placeholder="$t('stars.fields.key')"
                @keyup.enter="lookup"
              />
              <NButton @click="lookup">{{ $t('common.search') }}</NButton>
            </NInputGroup>
          </template>
          <template #default>
            <NButton v-if="hasAuth('sys:config:add')" size="small" ghost type="primary" @click="handleAdd">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:config:remove')" @positive-click="handleBatchDelete">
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
    <ConfigOperateDrawer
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
    <NModal
      :show="Boolean(lookupResult)"
      preset="card"
      :title="$t('stars.actions.detail')"
      class="max-w-[min(600px,94vw)]"
      @update:show="lookupResult = null"
    >
      <p>{{ lookupResult?.name }} · {{ lookupResult?.key }}</p>
      <pre class="whitespace-pre-wrap break-all">{{ lookupResult?.value }}</pre>
    </NModal>
  </div>
</template>
