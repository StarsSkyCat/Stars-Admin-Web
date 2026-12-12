<script setup lang="ts">
import { reactive } from 'vue';
import { useRoute } from 'vue-router';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { taskLogsApi } from '@/service/api/job';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { rowKey, usePagedTable } from '@/hooks/business/table';

const route = useRoute();
const { hasAuth } = useAuth();

const searchParams = reactive({
  taskId: typeof route.query.taskId === 'string' ? route.query.taskId : '',
  status: null as number | null
});

const errorCodeKeys: Record<string, App.I18n.I18nKey> = {
  skipped: 'stars.options.taskSkipped',
  timeout: 'stars.options.taskTimeout',
  canceled: 'stars.options.taskCanceled',
  failed: 'stars.options.taskFailed',
  panic: 'stars.options.taskPanic'
};

function renderErrorCode(code: unknown) {
  if (typeof code !== 'string') return formatCellValue(code);
  const key = errorCodeKeys[code];
  return key ? $t(key) : code;
}

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData, search } = usePagedTable({
  list: taskLogsApi.list,
  filters: searchParams,
  columns: (): NaiveUI.TableColumn<Api.Job.TaskLog>[] => [
    {
      key: 'taskId',
      title: $t('stars.fields.taskId'),
      minWidth: 120,
      render: row => formatCellValue(row.taskId)
    },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 140, render: row => formatCellValue(row.name) },
    {
      key: 'taskGroup',
      title: $t('stars.fields.taskGroup'),
      minWidth: 120,
      render: row => formatCellValue(row.taskGroup)
    },
    { key: 'target', title: $t('stars.fields.target'), minWidth: 180, render: row => formatCellValue(row.target) },
    {
      key: 'status',
      title: $t('stars.fields.status'),
      minWidth: 90,
      render: row => formatCellValue(row.status)
    },
    {
      key: 'errorCode',
      title: $t('stars.fields.errorCode'),
      minWidth: 120,
      render: row => renderErrorCode(row.errorCode)
    },
    { key: 'costMs', title: $t('stars.fields.costMs'), minWidth: 120, render: row => formatCellValue(row.costMs) },
    {
      key: 'startedAt',
      title: $t('stars.fields.startedAt'),
      minWidth: 170,
      render: row => formatDateTime(row.startedAt)
    }
  ]
});

function resetSearch() {
  searchParams.taskId = '';
  searchParams.status = null;
  void search();
}

async function handleClean() {
  const { error } = await taskLogsApi.clean();
  if (error) return;
  window.$message?.success($t('stars.actions.completed'));
  await getData();
}
</script>

<template>
  <div class="min-w-0">
    <ResourcePage>
      <TableFilters :model="searchParams" :loading="loading" @search="search" @reset="resetSearch">
        <NFormItem :label="$t('stars.fields.taskId')">
          <NInput v-model:value="searchParams.taskId" clearable :placeholder="$t('stars.fields.taskId')" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.status')">
          <NInputNumber v-model:value="searchParams.status" clearable :placeholder="$t('stars.fields.status')" />
        </NFormItem>
      </TableFilters>

      <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
        <NPopconfirm v-if="hasAuth('job:log:remove')" @positive-click="handleClean">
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
    </ResourcePage>
  </div>
</template>
