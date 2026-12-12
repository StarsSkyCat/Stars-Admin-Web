<script setup lang="ts">
import { reactive, ref } from 'vue';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { auditLogsApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { rowKey, usePagedTable } from '@/hooks/business/table';

const { hasAuth } = useAuth();

const logsApi = auditLogsApi('oper');

const searchParams = reactive({
  username: '',
  status: null as number | null
});

const exporting = ref(false);

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData, search, getFilters } = usePagedTable({
  list: logsApi.list,
  filters: searchParams,
  columns: (): NaiveUI.TableColumn<Api.System.OperationLog>[] => [
    {
      key: 'username',
      title: $t('stars.fields.username'),
      minWidth: 120,
      render: row => formatCellValue(row.username)
    },
    {
      key: 'module',
      title: $t('stars.fields.module'),
      minWidth: 120,
      render: row => formatCellValue(row.module)
    },
    {
      key: 'method',
      title: $t('stars.fields.method'),
      minWidth: 110,
      render: row => formatCellValue(row.method)
    },
    { key: 'url', title: $t('stars.fields.url'), minWidth: 220, render: row => formatCellValue(row.url) },
    {
      key: 'status',
      title: $t('stars.fields.status'),
      minWidth: 90,
      render: row => formatCellValue(row.status)
    },
    {
      key: 'traceId',
      title: $t('stars.fields.traceId'),
      minWidth: 200,
      render: row => formatCellValue(row.traceId)
    },
    {
      key: 'costMs',
      title: $t('stars.fields.costMs'),
      minWidth: 120,
      render: row => formatCellValue(row.costMs)
    },
    {
      key: 'operAt',
      title: $t('stars.fields.operAt'),
      minWidth: 170,
      render: row => formatDateTime(row.operAt)
    }
  ]
});

function resetSearch() {
  searchParams.username = '';
  searchParams.status = null;
  void search();
}

async function handleExport() {
  if (exporting.value) return;
  exporting.value = true;
  try {
    await logsApi.export(getFilters());
  } finally {
    exporting.value = false;
  }
}

async function handleClean() {
  const { error } = await logsApi.clean();
  if (error) return;
  window.$message?.success($t('stars.actions.completed'));
  await getData();
}
</script>

<template>
  <div class="min-w-0">
    <TableFilters :model="searchParams" :loading="loading" @search="search" @reset="resetSearch">
      <NFormItem :label="$t('stars.fields.username')">
        <NInput v-model:value="searchParams.username" clearable :placeholder="$t('stars.fields.username')" />
      </NFormItem>
      <NFormItem :label="$t('stars.fields.status')">
        <NInputNumber v-model:value="searchParams.status" clearable :placeholder="$t('stars.fields.status')" />
      </NFormItem>
    </TableFilters>

    <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
      <NButton v-if="hasAuth('sys:audit:operExport')" :loading="exporting" @click="handleExport">
        <template #icon><icon-mdi-download-outline /></template>
        {{ $t('stars.actions.export') }}
      </NButton>
      <NPopconfirm v-if="hasAuth('sys:audit:operClean')" @positive-click="handleClean">
        <template #trigger>
          <NButton type="error" secondary>
            <template #icon><icon-mdi-delete-outline /></template>
            {{ $t('stars.actions.clean') }}
          </NButton>
        </template>
        {{ $t('stars.actions.confirmOperation') }}
      </NPopconfirm>
    </TableHeaderOperation>
    <NDataTable
      remote
      :columns="columns"
      :data="data"
      :loading="loading"
      :pagination="mobilePagination"
      :scroll-x="scrollX"
      :row-key="rowKey"
    />
  </div>
</template>
